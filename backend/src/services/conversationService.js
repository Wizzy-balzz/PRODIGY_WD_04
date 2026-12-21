import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/errors.js';

export function buildDirectKey(userA, userB) {
  const a = Number(userA);
  const b = Number(userB);
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

export async function isConversationMember(conversationId, userId) {
  const rows = await query(
    'SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ? LIMIT 1',
    [conversationId, userId]
  );
  return rows.length > 0;
}

export async function getConversationMemberIds(conversationId) {
  const rows = await query(
    'SELECT user_id AS userId FROM conversation_members WHERE conversation_id = ?',
    [conversationId]
  );
  return rows.map((r) => Number(r.userId));
}

export async function getOrCreateDirectConversation(currentUserId, targetUserId) {
  if (Number(currentUserId) === Number(targetUserId)) {
    throw new AppError(400, 'Cannot start a private conversation with yourself', 'SELF_CONVERSATION');
  }

  const targetExists = await query(
    'SELECT id FROM users WHERE id = ? AND is_active = 1 LIMIT 1',
    [targetUserId]
  );
  if (targetExists.length === 0) {
    throw new AppError(404, 'Target user not found', 'USER_NOT_FOUND');
  }

  const directKey = buildDirectKey(currentUserId, targetUserId);
  const existing = await query(
    'SELECT id FROM conversations WHERE direct_key = ? LIMIT 1',
    [directKey]
  );

  let conversationId;
  if (existing.length > 0) {
    conversationId = existing[0].id;
  } else {
    try {
      conversationId = await withTransaction(async (conn) => {
        const [res] = await conn.execute(
          'INSERT INTO conversations (direct_key) VALUES (?)',
          [directKey]
        );
        const newId = res.insertId;
        await conn.execute(
          'INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?), (?, ?)',
          [newId, currentUserId, newId, targetUserId]
        );
        return newId;
      });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        const retry = await query(
          'SELECT id FROM conversations WHERE direct_key = ? LIMIT 1',
          [directKey]
        );
        conversationId = retry[0].id;
      } else {
        throw err;
      }
    }
  }

  return getConversationByIdForUser(conversationId, currentUserId);
}

export async function getConversationByIdForUser(conversationId, userId) {
  const rows = await query(
    `SELECT c.id, c.created_at AS createdAt, c.updated_at AS updatedAt,
            cm_self.is_muted AS isMuted, cm_self.is_archived AS isArchived,
            CASE WHEN pc.id IS NOT NULL THEN 1 ELSE 0 END AS isPinned,
            u.id AS partnerId, u.full_name AS partnerFullName, u.username AS partnerUsername,
            up.avatar_url AS partnerAvatarUrl, up.bio AS partnerBio, up.status_text AS partnerStatusText,
            upr.status AS partnerPresence, upr.last_seen_at AS partnerLastSeenAt
     FROM conversations c
     INNER JOIN conversation_members cm_self
       ON cm_self.conversation_id = c.id AND cm_self.user_id = ?
     INNER JOIN conversation_members cm_other
       ON cm_other.conversation_id = c.id AND cm_other.user_id != ?
     INNER JOIN users u ON u.id = cm_other.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     LEFT JOIN user_presence upr ON upr.user_id = u.id
     LEFT JOIN pinned_conversations pc
       ON pc.user_id = ? AND pc.target_type = 'conversation' AND pc.target_id = c.id
     WHERE c.id = ?
     LIMIT 1`,
    [userId, userId, userId, conversationId]
  );

  if (rows.length === 0) {
    throw new AppError(403, 'You do not have access to this conversation', 'FORBIDDEN');
  }

  const r = rows[0];
  return {
    id: r.id,
    type: 'conversation',
    isMuted: Boolean(r.isMuted),
    isArchived: Boolean(r.isArchived),
    isPinned: Boolean(r.isPinned),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    partner: {
      id: r.partnerId,
      fullName: r.partnerFullName,
      username: r.partnerUsername,
      avatarUrl: r.partnerAvatarUrl,
      bio: r.partnerBio || '',
      statusText: r.partnerStatusText || '',
      presenceStatus: r.partnerPresence || 'offline',
      lastSeenAt: r.partnerLastSeenAt,
    },
  };
}

export async function listUserConversations(userId) {
  const rows = await query(
    `SELECT c.id, c.created_at AS createdAt, c.updated_at AS updatedAt,
            cm_self.is_muted AS isMuted, cm_self.is_archived AS isArchived,
            CASE WHEN pc.id IS NOT NULL THEN 1 ELSE 0 END AS isPinned,
            u.id AS partnerId, u.full_name AS partnerFullName, u.username AS partnerUsername,
            up.avatar_url AS partnerAvatarUrl, up.bio AS partnerBio, up.status_text AS partnerStatusText,
            upr.status AS partnerPresence, upr.last_seen_at AS partnerLastSeenAt,
            lm.id AS lastMessageId, lm.content AS lastMessageContent,
            lm.message_type AS lastMessageType, lm.sender_id AS lastMessageSenderId,
            lm.created_at AS lastMessageAt, lm.is_deleted AS lastMessageDeleted,
            (
              SELECT COUNT(*)
              FROM messages m2
              LEFT JOIN message_receipts mr2 ON mr2.message_id = m2.id AND mr2.user_id = ?
              WHERE m2.conversation_id = c.id
                AND m2.sender_id != ?
                AND m2.is_deleted = 0
                AND (mr2.status IS NULL OR mr2.status != 'read')
            ) AS unreadCount
     FROM conversations c
     INNER JOIN conversation_members cm_self
       ON cm_self.conversation_id = c.id AND cm_self.user_id = ?
     INNER JOIN conversation_members cm_other
       ON cm_other.conversation_id = c.id AND cm_other.user_id != ?
     INNER JOIN users u ON u.id = cm_other.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     LEFT JOIN user_presence upr ON upr.user_id = u.id
     LEFT JOIN pinned_conversations pc
       ON pc.user_id = ? AND pc.target_type = 'conversation' AND pc.target_id = c.id
     LEFT JOIN messages lm ON lm.id = (
       SELECT m1.id FROM messages m1
       WHERE m1.conversation_id = c.id
       ORDER BY m1.created_at DESC, m1.id DESC
       LIMIT 1
     )
     ORDER BY isPinned DESC, COALESCE(lm.created_at, c.updated_at) DESC`,
    [userId, userId, userId, userId, userId]
  );

  return rows.map((r) => ({
    id: r.id,
    type: 'conversation',
    isMuted: Boolean(r.isMuted),
    isArchived: Boolean(r.isArchived),
    isPinned: Boolean(r.isPinned),
    unreadCount: Number(r.unreadCount || 0),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    partner: {
      id: r.partnerId,
      fullName: r.partnerFullName,
      username: r.partnerUsername,
      avatarUrl: r.partnerAvatarUrl,
      bio: r.partnerBio || '',
      statusText: r.partnerStatusText || '',
      presenceStatus: r.partnerPresence || 'offline',
      lastSeenAt: r.partnerLastSeenAt,
    },
    lastMessage: r.lastMessageId
      ? {
          id: r.lastMessageId,
          content: r.lastMessageDeleted ? 'Message deleted' : r.lastMessageContent,
          messageType: r.lastMessageType,
          senderId: r.lastMessageSenderId,
          createdAt: r.lastMessageAt,
          isDeleted: Boolean(r.lastMessageDeleted),
        }
      : null,
  }));
}

export async function updateConversationMemberFlags(conversationId, userId, { isMuted, isArchived }) {
  const member = await isConversationMember(conversationId, userId);
  if (!member) {
    throw new AppError(403, 'Not a member of this conversation', 'FORBIDDEN');
  }
  const updates = [];
  const values = [];
  if (isMuted !== undefined) {
    updates.push('is_muted = ?');
    values.push(isMuted ? 1 : 0);
  }
  if (isArchived !== undefined) {
    updates.push('is_archived = ?');
    values.push(isArchived ? 1 : 0);
  }
  if (updates.length > 0) {
    values.push(conversationId, userId);
    await query(
      `UPDATE conversation_members SET ${updates.join(', ')} WHERE conversation_id = ? AND user_id = ?`,
      values
    );
  }
  return getConversationByIdForUser(conversationId, userId);
}

export async function togglePinTarget(userId, targetType, targetId) {
  const existing = await query(
    'SELECT id FROM pinned_conversations WHERE user_id = ? AND target_type = ? AND target_id = ? LIMIT 1',
    [userId, targetType, targetId]
  );

  if (existing.length > 0) {
    await query('DELETE FROM pinned_conversations WHERE id = ?', [existing[0].id]);
    return { isPinned: false };
  }

  await query(
    'INSERT INTO pinned_conversations (user_id, target_type, target_id) VALUES (?, ?, ?)',
    [userId, targetType, targetId]
  );
  return { isPinned: true };
}
