import { query } from '../config/db.js';
import { AppError } from '../utils/errors.js';

export async function createNotification({
  userId,
  type,
  title,
  body,
  referenceType = 'none',
  referenceId = null,
}) {
  const res = await query(
    `INSERT INTO notifications (user_id, type, title, body, reference_type, reference_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, type, title.slice(0, 160), body.slice(0, 500), referenceType, referenceId]
  );

  const rows = await query(
    `SELECT id, user_id AS userId, type, title, body,
            reference_type AS referenceType, reference_id AS referenceId,
            is_read AS isRead, created_at AS createdAt
     FROM notifications WHERE id = ? LIMIT 1`,
    [res.insertId]
  );
  const n = rows[0];
  return { ...n, isRead: Boolean(n.isRead) };
}

export async function listNotifications(userId, limit = 40) {
  const rows = await query(
    `SELECT id, user_id AS userId, type, title, body,
            reference_type AS referenceType, reference_id AS referenceId,
            is_read AS isRead, created_at AS createdAt
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [userId, Number(limit)]
  );
  return rows.map((n) => ({ ...n, isRead: Boolean(n.isRead) }));
}

export async function getUnreadNotificationCount(userId) {
  const rows = await query(
    'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0',
    [userId]
  );
  return Number(rows[0]?.count || 0);
}

export async function markNotificationAsRead(notificationId, userId) {
  const res = await query(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
    [notificationId, userId]
  );
  if (res.affectedRows === 0) {
    throw new AppError(404, 'Notification not found', 'NOT_FOUND');
  }
  return { id: Number(notificationId), isRead: true };
}

export async function markAllNotificationsAsRead(userId) {
  await query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [userId]);
  return { allRead: true };
}
