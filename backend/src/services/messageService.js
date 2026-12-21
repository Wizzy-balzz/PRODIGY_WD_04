import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/errors.js';
import { isConversationMember } from './conversationService.js';
import { isRoomMember } from './roomService.js';

async function assertChatAccess({ conversationId, roomId, userId }) {
  if (conversationId) {
    const ok = await isConversationMember(conversationId, userId);
    if (!ok) {
      throw new AppError(403, 'You do not have access to this conversation', 'FORBIDDEN');
    }
    return 'conversation';
  }
  if (roomId) {
    const member = await isRoomMember(roomId, userId);
    if (!member) {
      throw new AppError(403, 'You are not a member of this room', 'FORBIDDEN');
    }
    return 'room';
  }
  throw new AppError(400, 'conversationId or roomId is required', 'INVALID_TARGET');
}

async function hydrateMessages(rawMessages, viewerUserId) {
  if (rawMessages.length === 0) return [];
  const messageIds = rawMessages.map((m) => m.id);
  const placeholders = messageIds.map(() => '?').join(',');

  const [attachments, reactions, receipts] = await Promise.all([
    query(
      `SELECT id, message_id AS messageId, original_name AS originalName,
              mime_type AS mimeType, file_size AS fileSize, file_kind AS fileKind,
              created_at AS createdAt
       FROM attachments
       WHERE message_id IN (${placeholders})`,
      messageIds
    ),
    query(
      `SELECT mr.message_id AS messageId, mr.user_id AS userId, mr.emoji,
              u.username, u.full_name AS fullName
       FROM message_reactions mr
       INNER JOIN users u ON u.id = mr.user_id
       WHERE mr.message_id IN (${placeholders})
       ORDER BY mr.created_at ASC`,
      messageIds
    ),
    query(
      `SELECT message_id AS messageId, user_id AS userId, status, delivered_at AS deliveredAt, read_at AS readAt
       FROM message_receipts
       WHERE message_id IN (${placeholders})`,
      messageIds
    ),
  ]);

  const attByMsg = new Map();
  for (const att of attachments) {
    if (!attByMsg.has(att.messageId)) attByMsg.set(att.messageId, []);
    attByMsg.get(att.messageId).push({
      id: att.id,
      originalName: att.originalName,
      mimeType: att.mimeType,
      fileSize: Number(att.fileSize),
      fileKind: att.fileKind,
      url: `/api/attachments/${att.id}/download`,
    });
  }

  const reactByMsg = new Map();
  for (const r of reactions) {
    if (!reactByMsg.has(r.messageId)) reactByMsg.set(r.messageId, new Map());
    const emojiMap = reactByMsg.get(r.messageId);
    if (!emojiMap.has(r.emoji)) {
      emojiMap.set(r.emoji, { emoji: r.emoji, count: 0, reactedByMe: false, users: [] });
    }
    const entry = emojiMap.get(r.emoji);
    entry.count += 1;
    if (Number(r.userId) === Number(viewerUserId)) {
      entry.reactedByMe = true;
    }
    entry.users.push({ id: r.userId, username: r.username, fullName: r.fullName });
  }

  const recByMsg = new Map();
  for (const rec of receipts) {
    if (!recByMsg.has(rec.messageId)) recByMsg.set(rec.messageId, []);
    recByMsg.get(rec.messageId).push(rec);
  }

  return rawMessages.map((m) => {
    const msgReceipts = recByMsg.get(m.id) || [];
    const readCount = msgReceipts.filter((r) => r.status === 'read').length;
    const deliveredCount = msgReceipts.length;
    let deliveryStatus = 'sent';
    if (readCount > 0) deliveryStatus = 'read';
    else if (deliveredCount > 0) deliveryStatus = 'delivered';

    const emojiMap = reactByMsg.get(m.id);

    return {
      id: m.id,
      conversationId: m.conversationId,
      roomId: m.roomId,
      senderId: m.senderId,
      sender: {
        id: m.senderId,
        fullName: m.senderFullName,
        username: m.senderUsername,
        avatarUrl: m.senderAvatarUrl,
      },
      replyTo: m.replyToMessageId
        ? {
            id: m.replyToMessageId,
            content: m.replyDeleted ? 'Message deleted' : m.replyContent,
            senderName: m.replySenderName,
            isDeleted: Boolean(m.replyDeleted),
          }
        : null,
      clientMessageId: m.clientMessageId,
      messageType: m.messageType,
      content: m.isDeleted ? 'This message was deleted' : m.content,
      isDeleted: Boolean(m.isDeleted),
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      attachments: m.isDeleted ? [] : attByMsg.get(m.id) || [],
      reactions: m.isDeleted || !emojiMap ? [] : Array.from(emojiMap.values()),
      deliveryStatus,
      readByCount: readCount,
    };
  });
}

export async function getMessageById(messageId, viewerUserId) {
  const rows = await query(
    `SELECT m.id, m.conversation_id AS conversationId, m.room_id AS roomId,
            m.sender_id AS senderId, m.reply_to_message_id AS replyToMessageId,
            m.client_message_id AS clientMessageId, m.message_type AS messageType,
            m.content, m.is_deleted AS isDeleted, m.created_at AS createdAt, m.updated_at AS updatedAt,
            u.full_name AS senderFullName, u.username AS senderUsername, up.avatar_url AS senderAvatarUrl,
            rm.content AS replyContent, rm.is_deleted AS replyDeleted, ru.full_name AS replySenderName
     FROM messages m
     INNER JOIN users u ON u.id = m.sender_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     LEFT JOIN messages rm ON rm.id = m.reply_to_message_id
     LEFT JOIN users ru ON ru.id = rm.sender_id
     WHERE m.id = ?
     LIMIT 1`,
    [messageId]
  );
  if (rows.length === 0) return null;
  const hydrated = await hydrateMessages(rows, viewerUserId);
  return hydrated[0];
}

export async function createMessage({
  senderId,
  conversationId = null,
  roomId = null,
  content,
  messageType = 'text',
  replyToMessageId = null,
  clientMessageId = null,
  attachmentIds = [],
}) {
  await assertChatAccess({ conversationId, roomId, userId: senderId });

  // Duplicate message protection
  if (clientMessageId) {
    const existing = await query(
      'SELECT id FROM messages WHERE sender_id = ? AND client_message_id = ? LIMIT 1',
      [senderId, clientMessageId]
    );
    if (existing.length > 0) {
      const msg = await getMessageById(existing[0].id, senderId);
      return { message: msg, duplicate: true };
    }
  }

  const messageId = await withTransaction(async (conn) => {
    const [res] = await conn.execute(
      `INSERT INTO messages
       (conversation_id, room_id, sender_id, reply_to_message_id, client_message_id, message_type, content)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        conversationId || null,
        roomId || null,
        senderId,
        replyToMessageId || null,
        clientMessageId || null,
        messageType,
        content,
      ]
    );
    const newId = res.insertId;

    if (attachmentIds.length > 0) {
      const placeholders = attachmentIds.map(() => '?').join(',');
      await conn.execute(
        `UPDATE attachments SET message_id = ?
         WHERE id IN (${placeholders}) AND uploader_id = ? AND message_id IS NULL`,
        [newId, ...attachmentIds, senderId]
      );
    }

    if (conversationId) {
      await conn.execute('UPDATE conversations SET updated_at = UTC_TIMESTAMP(3) WHERE id = ?', [
        conversationId,
      ]);
    } else if (roomId) {
      await conn.execute('UPDATE chat_rooms SET updated_at = UTC_TIMESTAMP(3) WHERE id = ?', [roomId]);
    }

    return newId;
  });

  const message = await getMessageById(messageId, senderId);
  return { message, duplicate: false };
}

export async function getMessages({ conversationId = null, roomId = null, userId, beforeId = null, limit = 30 }) {
  await assertChatAccess({ conversationId, roomId, userId });

  const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
  const whereTarget = conversationId ? 'm.conversation_id = ?' : 'm.room_id = ?';
  const targetVal = conversationId || roomId;

  const params = [targetVal];
  let cursorClause = '';
  if (beforeId) {
    cursorClause = 'AND m.id < ?';
    params.push(Number(beforeId));
  }
  params.push(safeLimit + 1);

  const rows = await query(
    `SELECT m.id, m.conversation_id AS conversationId, m.room_id AS roomId,
            m.sender_id AS senderId, m.reply_to_message_id AS replyToMessageId,
            m.client_message_id AS clientMessageId, m.message_type AS messageType,
            m.content, m.is_deleted AS isDeleted, m.created_at AS createdAt, m.updated_at AS updatedAt,
            u.full_name AS senderFullName, u.username AS senderUsername, up.avatar_url AS senderAvatarUrl,
            rm.content AS replyContent, rm.is_deleted AS replyDeleted, ru.full_name AS replySenderName
     FROM messages m
     INNER JOIN users u ON u.id = m.sender_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     LEFT JOIN messages rm ON rm.id = m.reply_to_message_id
     LEFT JOIN users ru ON ru.id = rm.sender_id
     WHERE ${whereTarget} ${cursorClause}
     ORDER BY m.id DESC
     LIMIT ?`,
    params
  );

  const hasMore = rows.length > safeLimit;
  const sliced = hasMore ? rows.slice(0, safeLimit) : rows;
  sliced.reverse();

  const messages = await hydrateMessages(sliced, userId);
  return {
    messages,
    hasMore,
    nextCursor: messages.length > 0 ? messages[0].id : null,
  };
}

export async function searchMessages({ conversationId = null, roomId = null, userId, q, limit = 25 }) {
  const term = `%${(q || '').trim()}%`;
  if (!q || q.trim().length < 1) return [];

  if (conversationId || roomId) {
    await assertChatAccess({ conversationId, roomId, userId });
    const whereTarget = conversationId ? 'm.conversation_id = ?' : 'm.room_id = ?';
    const targetVal = conversationId || roomId;

    const rows = await query(
      `SELECT m.id, m.conversation_id AS conversationId, m.room_id AS roomId,
              m.sender_id AS senderId, m.reply_to_message_id AS replyToMessageId,
              m.client_message_id AS clientMessageId, m.message_type AS messageType,
              m.content, m.is_deleted AS isDeleted, m.created_at AS createdAt, m.updated_at AS updatedAt,
              u.full_name AS senderFullName, u.username AS senderUsername, up.avatar_url AS senderAvatarUrl,
              NULL AS replyContent, NULL AS replyDeleted, NULL AS replySenderName
       FROM messages m
       INNER JOIN users u ON u.id = m.sender_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE ${whereTarget} AND m.is_deleted = 0 AND m.content LIKE ?
       ORDER BY m.created_at DESC
       LIMIT ?`,
      [targetVal, term, Number(limit)]
    );
    return hydrateMessages(rows, userId);
  }

  // Global search across user's conversations and rooms
  const rows = await query(
    `SELECT m.id, m.conversation_id AS conversationId, m.room_id AS roomId,
            m.sender_id AS senderId, m.reply_to_message_id AS replyToMessageId,
            m.client_message_id AS clientMessageId, m.message_type AS messageType,
            m.content, m.is_deleted AS isDeleted, m.created_at AS createdAt, m.updated_at AS updatedAt,
            u.full_name AS senderFullName, u.username AS senderUsername, up.avatar_url AS senderAvatarUrl,
            NULL AS replyContent, NULL AS replyDeleted, NULL AS replySenderName
     FROM messages m
     INNER JOIN users u ON u.id = m.sender_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     LEFT JOIN conversation_members cm ON cm.conversation_id = m.conversation_id AND cm.user_id = ?
     LEFT JOIN room_members rm ON rm.room_id = m.room_id AND rm.user_id = ?
     WHERE (cm.id IS NOT NULL OR rm.id IS NOT NULL)
       AND m.is_deleted = 0 AND m.content LIKE ?
     ORDER BY m.created_at DESC
     LIMIT ?`,
    [userId, userId, term, Number(limit)]
  );
  return hydrateMessages(rows, userId);
}

export async function deleteMessage(messageId, userId) {
  const rows = await query(
    'SELECT id, sender_id AS senderId, conversation_id AS conversationId, room_id AS roomId FROM messages WHERE id = ? LIMIT 1',
    [messageId]
  );
  if (rows.length === 0) {
    throw new AppError(404, 'Message not found', 'MESSAGE_NOT_FOUND');
  }
  const msg = rows[0];
  if (Number(msg.senderId) !== Number(userId)) {
    throw new AppError(403, 'You can only delete your own messages', 'FORBIDDEN');
  }
  await query('UPDATE messages SET is_deleted = 1, content = "" WHERE id = ?', [messageId]);
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    roomId: msg.roomId,
    isDeleted: true,
  };
}

export async function toggleMessageReaction(messageId, userId, emoji) {
  const rows = await query(
    'SELECT id, conversation_id AS conversationId, room_id AS roomId, is_deleted AS isDeleted FROM messages WHERE id = ? LIMIT 1',
    [messageId]
  );
  if (rows.length === 0 || rows[0].isDeleted) {
    throw new AppError(404, 'Message not found', 'MESSAGE_NOT_FOUND');
  }
  const msg = rows[0];
  await assertChatAccess({
    conversationId: msg.conversationId,
    roomId: msg.roomId,
    userId,
  });

  const existing = await query(
    'SELECT id FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ? LIMIT 1',
    [messageId, userId, emoji]
  );

  if (existing.length > 0) {
    await query('DELETE FROM message_reactions WHERE id = ?', [existing[0].id]);
  } else {
    await query(
      'INSERT INTO message_reactions (message_id, user_id, emoji) VALUES (?, ?, ?)',
      [messageId, userId, emoji]
    );
  }

  return getMessageById(messageId, userId);
}

export async function markMessageDelivered(messageId, recipientUserId) {
  await query(
    `INSERT IGNORE INTO message_receipts (message_id, user_id, status, delivered_at)
     VALUES (?, ?, 'delivered', UTC_TIMESTAMP(3))`,
    [messageId, recipientUserId]
  );
}

export async function markMessagesRead({ conversationId = null, roomId = null, userId, upToMessageId = null }) {
  await assertChatAccess({ conversationId, roomId, userId });

  const whereTarget = conversationId ? 'm.conversation_id = ?' : 'm.room_id = ?';
  const targetVal = conversationId || roomId;
  const params = [targetVal, userId];
  let upToClause = '';
  if (upToMessageId) {
    upToClause = 'AND m.id <= ?';
    params.push(Number(upToMessageId));
  }

  const unread = await query(
    `SELECT m.id, m.sender_id AS senderId
     FROM messages m
     LEFT JOIN message_receipts mr ON mr.message_id = m.id AND mr.user_id = ?
     WHERE ${whereTarget}
       AND m.sender_id != ?
       AND m.is_deleted = 0
       ${upToClause}
       AND (mr.status IS NULL OR mr.status != 'read')`,
    [userId, ...params]
  );

  if (unread.length === 0) return [];

  for (const row of unread) {
    await query(
      `INSERT INTO message_receipts (message_id, user_id, status, delivered_at, read_at)
       VALUES (?, ?, 'read', UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))
       ON DUPLICATE KEY UPDATE status = 'read', read_at = UTC_TIMESTAMP(3)`,
      [row.id, userId]
    );
  }

  return unread.map((u) => ({ messageId: u.id, senderId: u.senderId }));
}

export async function getSharedMediaAndFiles({ conversationId = null, roomId = null, userId }) {
  await assertChatAccess({ conversationId, roomId, userId });
  const whereTarget = conversationId ? 'm.conversation_id = ?' : 'm.room_id = ?';
  const targetVal = conversationId || roomId;

  const rows = await query(
    `SELECT a.id, a.message_id AS messageId, a.original_name AS originalName,
            a.mime_type AS mimeType, a.file_size AS fileSize, a.file_kind AS fileKind,
            a.created_at AS createdAt
     FROM attachments a
     INNER JOIN messages m ON m.id = a.message_id
     WHERE ${whereTarget} AND m.is_deleted = 0
     ORDER BY a.created_at DESC
     LIMIT 60`,
    [targetVal]
  );

  return rows.map((a) => ({
    ...a,
    fileSize: Number(a.fileSize),
    url: `/api/attachments/${a.id}/download`,
  }));
}
