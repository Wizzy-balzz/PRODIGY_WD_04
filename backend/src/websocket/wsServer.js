import { WebSocketServer, WebSocket } from 'ws';
import { sessionMiddleware } from '../config/session.js';
import { getUserById } from '../services/authService.js';
import {
  addUserConnection,
  getConnectionsForUser,
  getOnlineUserIds,
  removeUserConnection,
  setUserPresenceStatus,
} from '../services/presenceService.js';
import {
  getConversationMemberIds,
  isConversationMember,
} from '../services/conversationService.js';
import {
  getRoomMemberIds,
  isRoomMember,
} from '../services/roomService.js';
import {
  createMessage,
  markMessageDelivered,
  markMessagesRead,
} from '../services/messageService.js';
import { createNotification } from '../services/notificationService.js';
import { sendMessageSchema } from '../validators/chatValidators.js';

let wssInstance = null;

function sendJson(ws, event, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ event, payload }));
  }
}

export function emitToUser(userId, event, payload) {
  const sockets = getConnectionsForUser(userId);
  for (const sock of sockets) {
    sendJson(sock, event, payload);
  }
}

export function emitToUsers(userIds, event, payload, excludeUserId = null) {
  const uniqueIds = new Set(userIds.map(Number));
  for (const uid of uniqueIds) {
    if (excludeUserId && uid === Number(excludeUserId)) continue;
    emitToUser(uid, event, payload);
  }
}

export function broadcastToAllOnline(event, payload, excludeUserId = null) {
  for (const uid of getOnlineUserIds()) {
    if (excludeUserId && uid === Number(excludeUserId)) continue;
    emitToUser(uid, event, payload);
  }
}

export function setupWebSocketServer(httpServer) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  wssInstance = wss;

  // Authenticate WebSocket upgrade using the HTTP-only Express session cookie
  httpServer.on('upgrade', (req, socket, head) => {
    if (!req.url || !req.url.startsWith('/ws')) {
      socket.destroy();
      return;
    }

    const resStub = {
      getHeader: () => undefined,
      setHeader: () => {},
      writeHead: () => {},
      end: () => {},
    };

    sessionMiddleware(req, resStub, async () => {
      try {
        const userId = req.session?.userId;
        if (!userId) {
          socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
          socket.destroy();
          return;
        }
        const user = await getUserById(userId);
        if (!user) {
          socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
          socket.destroy();
          return;
        }

        wss.handleUpgrade(req, socket, head, (ws) => {
          ws.userId = Number(user.id);
          ws.user = user;
          ws.isAlive = true;
          wss.emit('connection', ws, req);
        });
      } catch (err) {
        socket.write('HTTP/1.1 500 Internal Server Error\r\n\r\n');
        socket.destroy();
      }
    });
  });

  wss.on('connection', async (ws) => {
    const userId = ws.userId;
    const { becameOnline } = await addUserConnection(userId, ws);

    sendJson(ws, 'connection:ready', {
      userId,
      username: ws.user.username,
      fullName: ws.user.fullName,
      onlineUserIds: getOnlineUserIds(),
      serverTime: new Date().toISOString(),
    });

    if (becameOnline) {
      broadcastToAllOnline(
        'presence:update',
        {
          userId,
          status: 'online',
          lastSeenAt: new Date().toISOString(),
        },
        userId
      );
    }

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (rawData) => {
      let parsed;
      try {
        parsed = JSON.parse(rawData.toString('utf8'));
      } catch {
        sendJson(ws, 'message:error', {
          code: 'INVALID_JSON',
          message: 'WebSocket payload must be valid JSON',
        });
        return;
      }

      const { event, payload = {} } = parsed || {};
      if (!event || typeof event !== 'string') {
        sendJson(ws, 'message:error', {
          code: 'MISSING_EVENT',
          message: 'Event name is required',
        });
        return;
      }

      try {
        await handleWsEvent(ws, event, payload);
      } catch (err) {
        sendJson(ws, 'message:error', {
          code: err.code || 'WS_EVENT_ERROR',
          message: err.message || 'Failed to process event',
          clientMessageId: payload?.clientMessageId || null,
        });
      }
    });

    ws.on('close', async () => {
      const { becameOffline, lastSeenAt } = await removeUserConnection(userId, ws);
      if (becameOffline) {
        broadcastToAllOnline('presence:update', {
          userId,
          status: 'offline',
          lastSeenAt,
        });
      }
    });
  });

  // Heartbeat interval for stale connection detection
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        ws.terminate();
        return;
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  return wss;
}

async function handleWsEvent(ws, event, payload) {
  const userId = ws.userId;

  switch (event) {
    case 'connection:authenticate': {
      sendJson(ws, 'connection:ready', {
        userId,
        username: ws.user.username,
        fullName: ws.user.fullName,
        onlineUserIds: getOnlineUserIds(),
        serverTime: new Date().toISOString(),
      });
      return;
    }

    case 'ping': {
      sendJson(ws, 'pong', { ts: Date.now() });
      return;
    }

    case 'message:send': {
      const validation = sendMessageSchema.safeParse(payload);
      if (!validation.success) {
        sendJson(ws, 'message:error', {
          code: 'VALIDATION_ERROR',
          message: validation.error.issues[0]?.message || 'Invalid message payload',
          clientMessageId: payload?.clientMessageId || null,
        });
        return;
      }

      const data = validation.data;
      const { message, duplicate } = await createMessage({
        senderId: userId,
        conversationId: data.conversationId || null,
        roomId: data.roomId || null,
        content: data.content,
        messageType: data.messageType,
        replyToMessageId: data.replyToMessageId || null,
        clientMessageId: data.clientMessageId || null,
        attachmentIds: data.attachmentIds || [],
      });

      // Acknowledge to sender (including all sender's tabs)
      sendJson(ws, 'message:sent', {
        clientMessageId: data.clientMessageId || null,
        message,
        duplicate,
      });

      if (duplicate) return;

      const recipientIds = data.conversationId
        ? await getConversationMemberIds(data.conversationId)
        : await getRoomMemberIds(data.roomId);

      const otherRecipients = recipientIds.filter((id) => Number(id) !== Number(userId));

      // Broadcast message to all participants (including sender's other tabs)
      emitToUsers(recipientIds, 'message:new', { message });

      // Mark delivered for online recipients & create notifications
      for (const recipientId of otherRecipients) {
        const isOnline = getConnectionsForUser(recipientId).size > 0;
        if (isOnline) {
          await markMessageDelivered(message.id, recipientId);
        }

        const notifType = data.conversationId ? 'private_message' : 'room_message';
        const notifTitle = data.conversationId
          ? `New message from ${ws.user.fullName}`
          : `${ws.user.fullName} in room`;
        const notifBody =
          message.messageType === 'text'
            ? message.content.slice(0, 140)
            : `Sent a ${message.messageType}`;

        const notification = await createNotification({
          userId: recipientId,
          type: notifType,
          title: notifTitle,
          body: notifBody,
          referenceType: data.conversationId ? 'conversation' : 'room',
          referenceId: data.conversationId || data.roomId,
        });

        emitToUser(recipientId, 'notification:new', { notification });
      }
      return;
    }

    case 'typing:start':
    case 'typing:stop': {
      const isTyping = event === 'typing:start';
      const conversationId = payload.conversationId ? Number(payload.conversationId) : null;
      const roomId = payload.roomId ? Number(payload.roomId) : null;

      if (!conversationId && !roomId) return;

      let memberIds = [];
      if (conversationId) {
        const ok = await isConversationMember(conversationId, userId);
        if (!ok) return;
        memberIds = await getConversationMemberIds(conversationId);
      } else if (roomId) {
        const member = await isRoomMember(roomId, userId);
        if (!member) return;
        memberIds = await getRoomMemberIds(roomId);
      }

      emitToUsers(
        memberIds,
        'typing:update',
        {
          conversationId,
          roomId,
          userId,
          username: ws.user.username,
          fullName: ws.user.fullName,
          isTyping,
        },
        userId
      );
      return;
    }

    case 'message:read': {
      const conversationId = payload.conversationId ? Number(payload.conversationId) : null;
      const roomId = payload.roomId ? Number(payload.roomId) : null;
      const upToMessageId = payload.upToMessageId ? Number(payload.upToMessageId) : null;

      if (!conversationId && !roomId) return;

      const updated = await markMessagesRead({
        conversationId,
        roomId,
        userId,
        upToMessageId,
      });

      if (updated.length > 0) {
        const senderIds = [...new Set(updated.map((u) => Number(u.senderId)))];
        emitToUsers(senderIds, 'message:read_receipt', {
          conversationId,
          roomId,
          readerId: userId,
          messageIds: updated.map((u) => u.messageId),
          readAt: new Date().toISOString(),
        });
      }
      return;
    }

    case 'room:join': {
      const roomId = Number(payload.roomId);
      if (!roomId) return;
      const membership = await isRoomMember(roomId, userId);
      if (!membership) {
        sendJson(ws, 'message:error', {
          code: 'FORBIDDEN',
          message: 'You are not a member of this room',
        });
        return;
      }
      sendJson(ws, 'room:joined', { roomId });
      return;
    }

    case 'room:leave': {
      const roomId = Number(payload.roomId);
      if (!roomId) return;
      const memberIds = await getRoomMemberIds(roomId);
      emitToUsers(
        memberIds,
        'room:member_left',
        { roomId, userId, username: ws.user.username },
        userId
      );
      return;
    }

    case 'presence:update': {
      const status = payload.status;
      if (['online', 'away'].includes(status)) {
        await setUserPresenceStatus(userId, status);
        broadcastToAllOnline(
          'presence:update',
          {
            userId,
            status,
            lastSeenAt: new Date().toISOString(),
          },
          userId
        );
      }
      return;
    }

    default: {
      sendJson(ws, 'message:error', {
        code: 'UNKNOWN_EVENT',
        message: `Unsupported event: ${event}`,
      });
    }
  }
}

export function getWss() {
  return wssInstance;
}
