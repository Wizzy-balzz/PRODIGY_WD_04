import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import { AppError } from '../utils/errors.js';

const BCRYPT_ROUNDS = 12;

export async function registerUser({ fullName, username, email, password, avatarUrl }) {
  const existing = await query(
    'SELECT id, username, email FROM users WHERE username = ? OR email = ? LIMIT 1',
    [username, email]
  );

  if (existing.length > 0) {
    const match = existing[0];
    if (match.username === username) {
      throw new AppError(409, 'Username is already taken', 'USERNAME_TAKEN');
    }
    throw new AppError(409, 'Email is already registered', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const userId = await withTransaction(async (conn) => {
    const [res] = await conn.execute(
      'INSERT INTO users (full_name, username, email, password_hash) VALUES (?, ?, ?, ?)',
      [fullName, username, email, passwordHash]
    );
    const newUserId = res.insertId;

    await conn.execute(
      'INSERT INTO user_profiles (user_id, avatar_url, bio, status_text) VALUES (?, ?, ?, ?)',
      [newUserId, avatarUrl || null, '', 'Hey there! I am using MILO.']
    );

    await conn.execute(
      'INSERT INTO user_presence (user_id, status, last_seen_at) VALUES (?, ?, UTC_TIMESTAMP(3))',
      [newUserId, 'offline']
    );

    await conn.execute(
      'INSERT INTO user_settings (user_id, theme, browser_notifications, sound_enabled, show_read_receipts) VALUES (?, ?, 0, 1, 1)',
      [newUserId, 'light']
    );

    return newUserId;
  });

  return getUserById(userId);
}

export async function loginUser({ identifier, password }) {
  const normalized = identifier.trim().toLowerCase();
  const rows = await query(
    `SELECT id, full_name, username, email, password_hash, is_active
     FROM users
     WHERE email = ? OR username = ?
     LIMIT 1`,
    [normalized, normalized]
  );

  if (rows.length === 0) {
    throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  const user = rows[0];
  if (!user.is_active) {
    throw new AppError(403, 'Account is deactivated', 'ACCOUNT_INACTIVE');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  return getUserById(user.id);
}

export async function getUserById(userId) {
  const rows = await query(
    `SELECT u.id, u.full_name AS fullName, u.username, u.email, u.created_at AS createdAt,
            p.avatar_url AS avatarUrl, p.bio, p.status_text AS statusText,
            pr.status AS presenceStatus, pr.last_seen_at AS lastSeenAt,
            s.theme, s.browser_notifications AS browserNotifications,
            s.sound_enabled AS soundEnabled, s.show_read_receipts AS showReadReceipts
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     LEFT JOIN user_presence pr ON pr.user_id = u.id
     LEFT JOIN user_settings s ON s.user_id = u.id
     WHERE u.id = ?
     LIMIT 1`,
    [userId]
  );

  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    id: r.id,
    fullName: r.fullName,
    username: r.username,
    email: r.email,
    createdAt: r.createdAt,
    avatarUrl: r.avatarUrl,
    bio: r.bio || '',
    statusText: r.statusText || '',
    presenceStatus: r.presenceStatus || 'offline',
    lastSeenAt: r.lastSeenAt,
    settings: {
      theme: r.theme || 'light',
      browserNotifications: Boolean(r.browserNotifications),
      soundEnabled: Boolean(r.soundEnabled),
      showReadReceipts: Boolean(r.showReadReceipts),
    },
  };
}

export async function getPublicUserProfile(targetUserId) {
  const rows = await query(
    `SELECT u.id, u.full_name AS fullName, u.username, u.created_at AS createdAt,
            p.avatar_url AS avatarUrl, p.bio, p.status_text AS statusText,
            pr.status AS presenceStatus, pr.last_seen_at AS lastSeenAt
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     LEFT JOIN user_presence pr ON pr.user_id = u.id
     WHERE u.id = ? AND u.is_active = 1
     LIMIT 1`,
    [targetUserId]
  );
  if (rows.length === 0) {
    throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
  }
  return rows[0];
}

export async function searchUsers(searchTerm, currentUserId, limit = 20) {
  const term = `%${(searchTerm || '').trim()}%`;
  const rows = await query(
    `SELECT u.id, u.full_name AS fullName, u.username,
            p.avatar_url AS avatarUrl, p.bio, p.status_text AS statusText,
            pr.status AS presenceStatus, pr.last_seen_at AS lastSeenAt
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     LEFT JOIN user_presence pr ON pr.user_id = u.id
     WHERE u.id != ? AND u.is_active = 1
       AND (u.username LIKE ? OR u.full_name LIKE ?)
     ORDER BY pr.status = 'online' DESC, u.full_name ASC
     LIMIT ?`,
    [currentUserId, term, term, Number(limit)]
  );
  return rows;
}

export async function updateUserProfile(userId, { fullName, bio, statusText, avatarUrl }) {
  await withTransaction(async (conn) => {
    if (fullName !== undefined) {
      await conn.execute('UPDATE users SET full_name = ? WHERE id = ?', [fullName, userId]);
    }
    const updates = [];
    const values = [];
    if (bio !== undefined) {
      updates.push('bio = ?');
      values.push(bio);
    }
    if (statusText !== undefined) {
      updates.push('status_text = ?');
      values.push(statusText);
    }
    if (avatarUrl !== undefined) {
      updates.push('avatar_url = ?');
      values.push(avatarUrl);
    }
    if (updates.length > 0) {
      values.push(userId);
      await conn.execute(
        `UPDATE user_profiles SET ${updates.join(', ')} WHERE user_id = ?`,
        values
      );
    }
  });
  return getUserById(userId);
}

export async function updateUserSettings(userId, { theme, browserNotifications, soundEnabled, showReadReceipts }) {
  const updates = [];
  const values = [];
  if (theme !== undefined) {
    updates.push('theme = ?');
    values.push(theme);
  }
  if (browserNotifications !== undefined) {
    updates.push('browser_notifications = ?');
    values.push(browserNotifications ? 1 : 0);
  }
  if (soundEnabled !== undefined) {
    updates.push('sound_enabled = ?');
    values.push(soundEnabled ? 1 : 0);
  }
  if (showReadReceipts !== undefined) {
    updates.push('show_read_receipts = ?');
    values.push(showReadReceipts ? 1 : 0);
  }
  if (updates.length > 0) {
    values.push(userId);
    await query(`UPDATE user_settings SET ${updates.join(', ')} WHERE user_id = ?`, values);
  }
  return getUserById(userId);
}
