import { create } from 'zustand';
import { api } from '../services/api';
import { wsClient } from '../services/wsClient';

export function targetKey(target) {
  if (!target) return '';
  return `${target.type}:${target.id}`;
}

export const useChatStore = create((set, get) => ({
  conversations: [],
  rooms: [],
  publicRooms: [],
  activeTarget: null, // { type: 'conversation' | 'room', id: number }
  activeRoomDetails: null,
  messagesByKey: {},
  hasMoreByKey: {},
  typingByKey: {}, // { [key]: { [userId]: { fullName, timeoutId } } }
  onlineUserIds: new Set(),
  notifications: [],
  unreadNotifications: 0,
  toasts: [],
  wsStatus: 'disconnected',
  replyingTo: null,

  addToast: (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3600);
  },

  removeToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  setWsStatus: (wsStatus) => set({ wsStatus }),

  setReplyingTo: (msg) => set({ replyingTo: msg }),

  loadSidebarData: async () => {
    const [convRes, roomRes, notifRes] = await Promise.all([
      api.get('/conversations'),
      api.get('/rooms/mine'),
      api.get('/notifications'),
    ]);
    set({
      conversations: convRes.data.data.conversations,
      rooms: roomRes.data.data.rooms,
      notifications: notifRes.data.data.notifications,
      unreadNotifications: notifRes.data.data.unreadCount,
    });
  },

  loadPublicRooms: async (q = '') => {
    const res = await api.get('/rooms/public', { params: { q } });
    set({ publicRooms: res.data.data.rooms });
    return res.data.data.rooms;
  },

  selectTarget: async (type, id) => {
    const target = { type, id: Number(id) };
    const key = targetKey(target);
    set({ activeTarget: target, replyingTo: null });

    if (type === 'room') {
      try {
        const roomRes = await api.get(`/rooms/${id}`);
        set({ activeRoomDetails: roomRes.data.data.room });
      } catch {
        set({ activeRoomDetails: null });
      }
    } else {
      set({ activeRoomDetails: null });
    }

    await get().loadMessages(type, id);

    // Mark messages as read
    const msgs = get().messagesByKey[key] || [];
    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg) {
      wsClient.send('message:read', {
        conversationId: type === 'conversation' ? id : null,
        roomId: type === 'room' ? id : null,
        upToMessageId: lastMsg.id,
      });
    }

    // Clear local unread counter
    if (type === 'conversation') {
      set((s) => ({
        conversations: s.conversations.map((c) =>
          c.id === id ? { ...c, unreadCount: 0 } : c
        ),
      }));
    } else {
      set((s) => ({
        rooms: s.rooms.map((r) => (r.id === id ? { ...r, unreadCount: 0 } : r)),
      }));
    }
  },

  loadMessages: async (type, id, beforeId = null) => {
    const key = `${type}:${id}`;
    const params = {
      limit: 30,
      ...(type === 'conversation' ? { conversationId: id } : { roomId: id }),
      ...(beforeId ? { beforeId } : {}),
    };
    const res = await api.get('/messages', { params });
    const { messages, hasMore } = res.data.data;

    set((s) => {
      const existing = beforeId ? s.messagesByKey[key] || [] : [];
      const merged = beforeId ? [...messages, ...existing] : messages;
      return {
        messagesByKey: { ...s.messagesByKey, [key]: merged },
        hasMoreByKey: { ...s.hasMoreByKey, [key]: hasMore },
      };
    });
  },

  startDirectConversation: async (targetUserId) => {
    const res = await api.post('/conversations', { targetUserId });
    const conv = res.data.data.conversation;
    set((s) => {
      const exists = s.conversations.some((c) => c.id === conv.id);
      return {
        conversations: exists
          ? s.conversations
          : [{ ...conv, unreadCount: 0, lastMessage: null }, ...s.conversations],
      };
    });
    await get().selectTarget('conversation', conv.id);
    return conv;
  },

  createRoom: async (payload) => {
    const res = await api.post('/rooms', payload);
    const room = res.data.data.room;
    await get().loadSidebarData();
    await get().selectTarget('room', room.id);
    return room;
  },

  joinRoom: async (roomId) => {
    await api.post(`/rooms/${roomId}/join`);
    await get().loadSidebarData();
    await get().loadPublicRooms();
    await get().selectTarget('room', roomId);
  },

  leaveRoom: async (roomId) => {
    await api.post(`/rooms/${roomId}/leave`);
    set((s) => ({
      activeTarget:
        s.activeTarget?.type === 'room' && s.activeTarget?.id === roomId
          ? null
          : s.activeTarget,
      rooms: s.rooms.filter((r) => r.id !== roomId),
    }));
  },

  sendMessage: ({ content, messageType = 'text', attachmentIds = [], optimisticAttachments = [] }, currentUser) => {
    const target = get().activeTarget;
    if (!target) return null;

    const clientMessageId = `milo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const key = targetKey(target);
    const replyTo = get().replyingTo;

    // Optimistic local message
    const optimisticMsg = {
      id: clientMessageId,
      clientMessageId,
      conversationId: target.type === 'conversation' ? target.id : null,
      roomId: target.type === 'room' ? target.id : null,
      senderId: currentUser.id,
      sender: {
        id: currentUser.id,
        fullName: currentUser.fullName,
        username: currentUser.username,
        avatarUrl: currentUser.avatarUrl,
      },
      replyTo: replyTo
        ? { id: replyTo.id, content: replyTo.content, senderName: replyTo.sender.fullName }
        : null,
      messageType,
      content,
      createdAt: new Date().toISOString(),
      attachments: optimisticAttachments,
      reactions: [],
      deliveryStatus: 'sending',
      isOptimistic: true,
    };

    set((s) => ({
      messagesByKey: {
        ...s.messagesByKey,
        [key]: [...(s.messagesByKey[key] || []), optimisticMsg],
      },
      replyingTo: null,
    }));

    const sent = wsClient.send('message:send', {
      conversationId: target.type === 'conversation' ? target.id : null,
      roomId: target.type === 'room' ? target.id : null,
      content,
      messageType,
      replyToMessageId: replyTo?.id || null,
      clientMessageId,
      attachmentIds,
    });

    if (!sent) {
      set((s) => ({
        messagesByKey: {
          ...s.messagesByKey,
          [key]: (s.messagesByKey[key] || []).map((m) =>
            m.clientMessageId === clientMessageId ? { ...m, deliveryStatus: 'failed' } : m
          ),
        },
      }));
    }

    return clientMessageId;
  },

  retryMessage: (failedMsg) => {
    const key = failedMsg.conversationId
      ? `conversation:${failedMsg.conversationId}`
      : `room:${failedMsg.roomId}`;

    set((s) => ({
      messagesByKey: {
        ...s.messagesByKey,
        [key]: (s.messagesByKey[key] || []).map((m) =>
          m.clientMessageId === failedMsg.clientMessageId
            ? { ...m, deliveryStatus: 'sending' }
            : m
        ),
      },
    }));

    const sent = wsClient.send('message:send', {
      conversationId: failedMsg.conversationId,
      roomId: failedMsg.roomId,
      content: failedMsg.content,
      messageType: failedMsg.messageType,
      replyToMessageId: failedMsg.replyTo?.id || null,
      clientMessageId: failedMsg.clientMessageId,
      attachmentIds: (failedMsg.attachments || []).map((a) => a.id),
    });

    if (!sent) {
      set((s) => ({
        messagesByKey: {
          ...s.messagesByKey,
          [key]: (s.messagesByKey[key] || []).map((m) =>
            m.clientMessageId === failedMsg.clientMessageId
              ? { ...m, deliveryStatus: 'failed' }
              : m
          ),
        },
      }));
    }
  },

  handleWsMessageSent: ({ clientMessageId, message }) => {
    const key = message.conversationId
      ? `conversation:${message.conversationId}`
      : `room:${message.roomId}`;

    set((s) => {
      const list = s.messagesByKey[key] || [];
      const idx = list.findIndex((m) => m.clientMessageId === clientMessageId);
      if (idx >= 0) {
        const updated = [...list];
        updated[idx] = message;
        return { messagesByKey: { ...s.messagesByKey, [key]: updated } };
      }
      return s;
    });
  },

  handleWsNewMessage: ({ message }, currentUserId) => {
    const key = message.conversationId
      ? `conversation:${message.conversationId}`
      : `room:${message.roomId}`;

    const active = get().activeTarget;
    const isActiveChat =
      active &&
      ((active.type === 'conversation' && active.id === message.conversationId) ||
        (active.type === 'room' && active.id === message.roomId));

    set((s) => {
      const list = s.messagesByKey[key] || [];
      const exists = list.some(
        (m) => m.id === message.id || (message.clientMessageId && m.clientMessageId === message.clientMessageId)
      );
      const nextList = exists
        ? list.map((m) =>
            m.clientMessageId === message.clientMessageId || m.id === message.id ? message : m
          )
        : [...list, message];

      const nextConversations = message.conversationId
        ? s.conversations.map((c) =>
            c.id === message.conversationId
              ? {
                  ...c,
                  lastMessage: {
                    id: message.id,
                    content: message.content,
                    messageType: message.messageType,
                    senderId: message.senderId,
                    createdAt: message.createdAt,
                  },
                  unreadCount:
                    isActiveChat || message.senderId === currentUserId
                      ? c.unreadCount
                      : (c.unreadCount || 0) + 1,
                }
              : c
          )
        : s.conversations;

      const nextRooms = message.roomId
        ? s.rooms.map((r) =>
            r.id === message.roomId
              ? {
                  ...r,
                  lastMessage: {
                    id: message.id,
                    content: message.content,
                    messageType: message.messageType,
                    senderId: message.senderId,
                    senderName: message.sender.fullName,
                    createdAt: message.createdAt,
                  },
                  unreadCount:
                    isActiveChat || message.senderId === currentUserId
                      ? r.unreadCount
                      : (r.unreadCount || 0) + 1,
                }
              : r
          )
        : s.rooms;

      return {
        messagesByKey: { ...s.messagesByKey, [key]: nextList },
        conversations: nextConversations,
        rooms: nextRooms,
      };
    });

    if (isActiveChat && message.senderId !== currentUserId) {
      wsClient.send('message:read', {
        conversationId: message.conversationId,
        roomId: message.roomId,
        upToMessageId: message.id,
      });
    }
  },

  handleWsTyping: ({ conversationId, roomId, userId, fullName, isTyping }) => {
    const key = conversationId ? `conversation:${conversationId}` : `room:${roomId}`;
    set((s) => {
      const current = { ...(s.typingByKey[key] || {}) };
      if (current[userId]?.timeoutId) {
        clearTimeout(current[userId].timeoutId);
      }
      if (!isTyping) {
        delete current[userId];
      } else {
        const timeoutId = setTimeout(() => {
          set((inner) => {
            const innerMap = { ...(inner.typingByKey[key] || {}) };
            delete innerMap[userId];
            return { typingByKey: { ...inner.typingByKey, [key]: innerMap } };
          });
        }, 4000);
        current[userId] = { fullName, timeoutId };
      }
      return { typingByKey: { ...s.typingByKey, [key]: current } };
    });
  },

  handleWsReadReceipt: ({ conversationId, roomId, messageIds }) => {
    const key = conversationId ? `conversation:${conversationId}` : `room:${roomId}`;
    const idSet = new Set(messageIds);
    set((s) => ({
      messagesByKey: {
        ...s.messagesByKey,
        [key]: (s.messagesByKey[key] || []).map((m) =>
          idSet.has(m.id) ? { ...m, deliveryStatus: 'read' } : m
        ),
      },
    }));
  },

  handleWsPresence: ({ userId, status, lastSeenAt }) => {
    set((s) => {
      const nextOnline = new Set(s.onlineUserIds);
      if (status === 'online' || status === 'away') {
        nextOnline.add(Number(userId));
      } else {
        nextOnline.delete(Number(userId));
      }

      const nextConvs = s.conversations.map((c) =>
        c.partner.id === Number(userId)
          ? {
              ...c,
              partner: {
                ...c.partner,
                presenceStatus: status,
                lastSeenAt: lastSeenAt || c.partner.lastSeenAt,
              },
            }
          : c
      );

      return { onlineUserIds: nextOnline, conversations: nextConvs };
    });
  },

  handleWsMessageDeleted: ({ id, conversationId, roomId }) => {
    const key = conversationId ? `conversation:${conversationId}` : `room:${roomId}`;
    set((s) => ({
      messagesByKey: {
        ...s.messagesByKey,
        [key]: (s.messagesByKey[key] || []).map((m) =>
          m.id === id
            ? { ...m, isDeleted: true, content: 'This message was deleted', attachments: [] }
            : m
        ),
      },
    }));
  },

  handleWsReactionUpdated: ({ message }) => {
    const key = message.conversationId
      ? `conversation:${message.conversationId}`
      : `room:${message.roomId}`;
    set((s) => ({
      messagesByKey: {
        ...s.messagesByKey,
        [key]: (s.messagesByKey[key] || []).map((m) => (m.id === message.id ? message : m)),
      },
    }));
  },

  handleWsNotification: ({ notification }) => {
    set((s) => ({
      notifications: [notification, ...s.notifications],
      unreadNotifications: s.unreadNotifications + 1,
    }));
  },

  markNotificationRead: async (id) => {
    await api.post(`/notifications/${id}/read`);
    set((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      unreadNotifications: Math.max(0, s.unreadNotifications - 1),
    }));
  },

  markAllNotificationsRead: async () => {
    await api.post('/notifications/read-all');
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
      unreadNotifications: 0,
    }));
  },
}));
