import crypto from 'crypto';
import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/errors.js';

function slugify(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'room'}-${suffix}`;
}

export async function isRoomMember(roomId, userId) {
  const rows = await query(
    'SELECT role FROM room_members WHERE room_id = ? AND user_id = ? LIMIT 1',
    [roomId, userId]
  );
  return rows[0] || null;
}

export async function getRoomMemberIds(roomId) {
  const rows = await query(
    'SELECT user_id AS userId FROM room_members WHERE room_id = ?',
    [roomId]
  );
  return rows.map((r) => Number(r.userId));
}

export async function createRoom(userId, { name, description, isPrivate, avatarUrl }) {
  const slug = slugify(name);
  const roomId = await withTransaction(async (conn) => {
    const [res] = await conn.execute(
      `INSERT INTO chat_rooms (name, slug, description, avatar_url, is_private, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, slug, description || '', avatarUrl || null, isPrivate ? 1 : 0, userId]
    );
    const newRoomId = res.insertId;
    await conn.execute(
      'INSERT INTO room_members (room_id, user_id, role) VALUES (?, ?, ?)',
      [newRoomId, userId, 'owner']
    );
    return newRoomId;
  });

  return getRoomDetails(roomId, userId);
}

export async function listPublicRooms(userId, search = '') {
  const term = `%${search.trim()}%`;
  const rows = await query(
    `SELECT r.id, r.name, r.slug, r.description, r.avatar_url AS avatarUrl,
            r.is_private AS isPrivate, r.created_by AS createdBy, r.created_at AS createdAt,
            COUNT(DISTINCT rm_all.user_id) AS memberCount,
            CASE WHEN rm_self.id IS NOT NULL THEN 1 ELSE 0 END AS isMember,
            rm_self.role AS myRole
     FROM chat_rooms r
     LEFT JOIN room_members rm_all ON rm_all.room_id = r.id
     LEFT JOIN room_members rm_self ON rm_self.room_id = r.id AND rm_self.user_id = ?
     WHERE (r.is_private = 0 OR rm_self.id IS NOT NULL)
       AND (r.name LIKE ? OR r.description LIKE ?)
     GROUP BY r.id
     ORDER BY isMember DESC, memberCount DESC, r.created_at DESC`,
    [userId, term, term]
  );

  return rows.map((r) => ({
    ...r,
    isPrivate: Boolean(r.isPrivate),
    isMember: Boolean(r.isMember),
    memberCount: Number(r.memberCount || 0),
  }));
}

export async function listUserRooms(userId) {
  const rows = await query(
    `SELECT r.id, r.name, r.slug, r.description, r.avatar_url AS avatarUrl,
            r.is_private AS isPrivate, r.created_by AS createdBy, r.created_at AS createdAt,
            rm_self.role AS myRole, rm_self.is_muted AS isMuted,
            CASE WHEN pc.id IS NOT NULL THEN 1 ELSE 0 END AS isPinned,
            (SELECT COUNT(*) FROM room_members rm_c WHERE rm_c.room_id = r.id) AS memberCount,
            lm.id AS lastMessageId, lm.content AS lastMessageContent,
            lm.message_type AS lastMessageType, lm.sender_id AS lastMessageSenderId,
            lm.created_at AS lastMessageAt, lm.is_deleted AS lastMessageDeleted,
            u_lm.full_name AS lastMessageSenderName,
            (
              SELECT COUNT(*)
              FROM messages m2
              LEFT JOIN message_receipts mr2 ON mr2.message_id = m2.id AND mr2.user_id = ?
              WHERE m2.room_id = r.id
                AND m2.sender_id != ?
                AND m2.is_deleted = 0
                AND (mr2.status IS NULL OR mr2.status != 'read')
            ) AS unreadCount
     FROM chat_rooms r
     INNER JOIN room_members rm_self ON rm_self.room_id = r.id AND rm_self.user_id = ?
     LEFT JOIN pinned_conversations pc
       ON pc.user_id = ? AND pc.target_type = 'room' AND pc.target_id = r.id
     LEFT JOIN messages lm ON lm.id = (
       SELECT m1.id FROM messages m1
       WHERE m1.room_id = r.id
       ORDER BY m1.created_at DESC, m1.id DESC
       LIMIT 1
     )
     LEFT JOIN users u_lm ON u_lm.id = lm.sender_id
     ORDER BY isPinned DESC, COALESCE(lm.created_at, r.updated_at) DESC`,
    [userId, userId, userId, userId]
  );

  return rows.map((r) => ({
    id: r.id,
    type: 'room',
    name: r.name,
    slug: r.slug,
    description: r.description || '',
    avatarUrl: r.avatarUrl,
    isPrivate: Boolean(r.isPrivate),
    createdBy: r.createdBy,
    createdAt: r.createdAt,
    myRole: r.myRole,
    isMuted: Boolean(r.isMuted),
    isPinned: Boolean(r.isPinned),
    memberCount: Number(r.memberCount || 0),
    unreadCount: Number(r.unreadCount || 0),
    lastMessage: r.lastMessageId
      ? {
          id: r.lastMessageId,
          content: r.lastMessageDeleted ? 'Message deleted' : r.lastMessageContent,
          messageType: r.lastMessageType,
          senderId: r.lastMessageSenderId,
          senderName: r.lastMessageSenderName,
          createdAt: r.lastMessageAt,
          isDeleted: Boolean(r.lastMessageDeleted),
        }
      : null,
  }));
}

export async function getRoomDetails(roomId, userId) {
  const rooms = await query(
    `SELECT r.id, r.name, r.slug, r.description, r.avatar_url AS avatarUrl,
            r.is_private AS isPrivate, r.created_by AS createdBy, r.created_at AS createdAt
     FROM chat_rooms r
     WHERE r.id = ?
     LIMIT 1`,
    [roomId]
  );

  if (rooms.length === 0) {
    throw new AppError(404, 'Room not found', 'ROOM_NOT_FOUND');
  }

  const room = rooms[0];
  const membership = await isRoomMember(roomId, userId);

  if (room.isPrivate && !membership) {
    throw new AppError(403, 'You do not have access to this private room', 'FORBIDDEN');
  }

  const members = await query(
    `SELECT u.id, u.full_name AS fullName, u.username,
            up.avatar_url AS avatarUrl, up.status_text AS statusText,
            upr.status AS presenceStatus, upr.last_seen_at AS lastSeenAt,
            rm.role, rm.joined_at AS joinedAt
     FROM room_members rm
     INNER JOIN users u ON u.id = rm.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     LEFT JOIN user_presence upr ON upr.user_id = u.id
     WHERE rm.room_id = ?
     ORDER BY FIELD(rm.role, 'owner', 'admin', 'member'), upr.status = 'online' DESC, u.full_name ASC`,
    [roomId]
  );

  return {
    id: room.id,
    type: 'room',
    name: room.name,
    slug: room.slug,
    description: room.description || '',
    avatarUrl: room.avatarUrl,
    isPrivate: Boolean(room.isPrivate),
    createdBy: room.createdBy,
    createdAt: room.createdAt,
    isMember: Boolean(membership),
    myRole: membership?.role || null,
    memberCount: members.length,
    members,
  };
}

export async function joinRoom(roomId, userId) {
  const rooms = await query(
    'SELECT id, is_private AS isPrivate FROM chat_rooms WHERE id = ? LIMIT 1',
    [roomId]
  );
  if (rooms.length === 0) {
    throw new AppError(404, 'Room not found', 'ROOM_NOT_FOUND');
  }
  if (rooms[0].isPrivate) {
    throw new AppError(403, 'Cannot join a private room without an invitation', 'FORBIDDEN');
  }

  const existing = await isRoomMember(roomId, userId);
  if (!existing) {
    await query(
      'INSERT INTO room_members (room_id, user_id, role) VALUES (?, ?, ?)',
      [roomId, userId, 'member']
    );
  }
  return getRoomDetails(roomId, userId);
}

export async function leaveRoom(roomId, userId) {
  const membership = await isRoomMember(roomId, userId);
  if (!membership) {
    throw new AppError(400, 'You are not a member of this room', 'NOT_A_MEMBER');
  }

  await withTransaction(async (conn) => {
    await conn.execute('DELETE FROM room_members WHERE room_id = ? AND user_id = ?', [roomId, userId]);

    if (membership.role === 'owner') {
      const [remaining] = await conn.execute(
        'SELECT id, user_id FROM room_members WHERE room_id = ? ORDER BY joined_at ASC LIMIT 1',
        [roomId]
      );
      if (remaining.length > 0) {
        await conn.execute('UPDATE room_members SET role = ? WHERE id = ?', ['owner', remaining[0].id]);
      } else {
        await conn.execute('DELETE FROM chat_rooms WHERE id = ?', [roomId]);
      }
    }
  });

  return { left: true, roomId: Number(roomId) };
}

export async function removeRoomMember(roomId, actorUserId, targetUserId) {
  const actorMembership = await isRoomMember(roomId, actorUserId);
  if (!actorMembership || !['owner', 'admin'].includes(actorMembership.role)) {
    throw new AppError(403, 'Only room owners or admins can remove members', 'FORBIDDEN');
  }
  if (Number(actorUserId) === Number(targetUserId)) {
    throw new AppError(400, 'Use leave room to remove yourself', 'INVALID_ACTION');
  }

  const targetMembership = await isRoomMember(roomId, targetUserId);
  if (!targetMembership) {
    throw new AppError(404, 'User is not a member of this room', 'NOT_A_MEMBER');
  }
  if (targetMembership.role === 'owner') {
    throw new AppError(403, 'Cannot remove the room owner', 'FORBIDDEN');
  }

  await query('DELETE FROM room_members WHERE room_id = ? AND user_id = ?', [roomId, targetUserId]);
  return getRoomDetails(roomId, actorUserId);
}

export async function updateRoom(roomId, actorUserId, { name, description, avatarUrl }) {
  const membership = await isRoomMember(roomId, actorUserId);
  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    throw new AppError(403, 'Only room owners or admins can update room info', 'FORBIDDEN');
  }
  const updates = [];
  const values = [];
  if (name !== undefined) {
    updates.push('name = ?');
    values.push(name);
  }
  if (description !== undefined) {
    updates.push('description = ?');
    values.push(description);
  }
  if (avatarUrl !== undefined) {
    updates.push('avatar_url = ?');
    values.push(avatarUrl);
  }
  if (updates.length > 0) {
    values.push(roomId);
    await query(`UPDATE chat_rooms SET ${updates.join(', ')} WHERE id = ?`, values);
  }
  return getRoomDetails(roomId, actorUserId);
}

export async function toggleRoomMute(roomId, userId, isMuted) {
  const membership = await isRoomMember(roomId, userId);
  if (!membership) {
    throw new AppError(403, 'Not a member of this room', 'FORBIDDEN');
  }
  await query(
    'UPDATE room_members SET is_muted = ? WHERE room_id = ? AND user_id = ?',
    [isMuted ? 1 : 0, roomId, userId]
  );
  return { roomId: Number(roomId), isMuted: Boolean(isMuted) };
}
