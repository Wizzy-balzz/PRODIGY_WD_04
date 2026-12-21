import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService.js';
import { asyncHandler } from '../utils/errors.js';

export const list = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    listNotifications(req.session.userId),
    getUnreadNotificationCount(req.session.userId),
  ]);
  res.json({ success: true, data: { notifications, unreadCount } });
});

export const markRead = asyncHandler(async (req, res) => {
  const result = await markNotificationAsRead(Number(req.params.id), req.session.userId);
  res.json({ success: true, data: result });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsAsRead(req.session.userId);
  res.json({ success: true, data: result });
});
