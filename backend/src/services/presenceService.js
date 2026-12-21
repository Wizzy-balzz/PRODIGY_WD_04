import { query } from '../config/db.js';

// Map<userId, Set<WebSocket>>
const userConnections = new Map();

export function getConnectionsForUser(userId) {
  return userConnections.get(Number(userId)) || new Set();
}

export function isUserOnline(userId) {
  const set = userConnections.get(Number(userId));
  return Boolean(set && set.size > 0);
}

export function getOnlineUserIds() {
  return Array.from(userConnections.keys());
}

export async function addUserConnection(userId, ws) {
  const uid = Number(userId);
  let set = userConnections.get(uid);
  const wasOffline = !set || set.size === 0;
  if (!set) {
    set = new Set();
    userConnections.set(uid, set);
  }
  set.add(ws);

  if (wasOffline) {
    await query(
      `INSERT INTO user_presence (user_id, status, last_seen_at)
       VALUES (?, 'online', UTC_TIMESTAMP(3))
       ON DUPLICATE KEY UPDATE status = 'online', last_seen_at = UTC_TIMESTAMP(3)`,
      [uid]
    );
  }

  return { becameOnline: wasOffline };
}

export async function removeUserConnection(userId, ws) {
  const uid = Number(userId);
  const set = userConnections.get(uid);
  if (!set) return { becameOffline: false };

  set.delete(ws);
  if (set.size === 0) {
    userConnections.delete(uid);
    await query(
      `INSERT INTO user_presence (user_id, status, last_seen_at)
       VALUES (?, 'offline', UTC_TIMESTAMP(3))
       ON DUPLICATE KEY UPDATE status = 'offline', last_seen_at = UTC_TIMESTAMP(3)`,
      [uid]
    );
    return { becameOffline: true, lastSeenAt: new Date().toISOString() };
  }

  return { becameOffline: false };
}

export async function setUserPresenceStatus(userId, status) {
  const uid = Number(userId);
  if (!['online', 'away', 'offline'].includes(status)) return;
  await query(
    `INSERT INTO user_presence (user_id, status, last_seen_at)
     VALUES (?, ?, UTC_TIMESTAMP(3))
     ON DUPLICATE KEY UPDATE status = ?, last_seen_at = UTC_TIMESTAMP(3)`,
    [uid, status, status]
  );
}
