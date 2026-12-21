import bcrypt from 'bcryptjs';
import { pool, query, withTransaction } from '../config/db.js';

const DEMO_USERS = [
  {
    fullName: 'Maya Lin',
    username: 'maya',
    email: 'maya@milo.local',
    bio: 'Product designer & matcha enthusiast. Crafting calm interfaces.',
    statusText: 'Sketching new ideas',
  },
  {
    fullName: 'Arjun Mehta',
    username: 'arjun',
    email: 'arjun@milo.local',
    bio: 'Full-stack engineer exploring real-time systems and WebSockets.',
    statusText: 'Shipping code',
  },
  {
    fullName: 'Chloe Vance',
    username: 'chloe',
    email: 'chloe@milo.local',
    bio: 'Editorial writer, bookworm, and weekend photographer.',
    statusText: 'Reading by the window',
  },
  {
    fullName: 'Dev Kapoor',
    username: 'dev',
    email: 'dev@milo.local',
    bio: 'Systems architect. Big fan of clean APIs and lo-fi beats.',
    statusText: 'In deep focus',
  },
  {
    fullName: 'Hana Sato',
    username: 'hana',
    email: 'hana@milo.local',
    bio: 'Illustrator & motion designer. Bringing characters to life.',
    statusText: 'Drawing Milo',
  },
  {
    fullName: 'Liam OConnor',
    username: 'liam',
    email: 'liam@milo.local',
    bio: 'Computer science student building side projects.',
    statusText: 'Studying algorithms',
  },
  {
    fullName: 'Noor Al-Mansoor',
    username: 'noor',
    email: 'noor@milo.local',
    bio: 'Community lead & coffee connoisseur.',
    statusText: 'Online & chatting',
  },
  {
    fullName: 'Owen Brooks',
    username: 'owen',
    email: 'owen@milo.local',
    bio: 'Frontend crafter obsessed with micro-interactions.',
    statusText: 'Tweaking CSS',
  },
  {
    fullName: 'Priya Nair',
    username: 'priya',
    email: 'priya@milo.local',
    bio: 'Data & security engineer. Keeping things safe.',
    statusText: 'Reviewing PRs',
  },
  {
    fullName: 'Sora Takahashi',
    username: 'sora',
    email: 'sora@milo.local',
    bio: 'Music producer & sound designer.',
    statusText: 'Mixing tracks',
  },
];

async function seed() {
  console.log('Seeding MILO database (development demo data)...');
  const passwordHash = await bcrypt.hash('MiloDemo123!', 10);

  await withTransaction(async (conn) => {
    const userIds = [];

    for (const u of DEMO_USERS) {
      const [existing] = await conn.execute(
        'SELECT id FROM users WHERE username = ? LIMIT 1',
        [u.username]
      );
      if (existing.length > 0) {
        userIds.push(existing[0].id);
        continue;
      }

      const [res] = await conn.execute(
        'INSERT INTO users (full_name, username, email, password_hash) VALUES (?, ?, ?, ?)',
        [u.fullName, u.username, u.email, passwordHash]
      );
      const uid = res.insertId;
      userIds.push(uid);

      await conn.execute(
        'INSERT INTO user_profiles (user_id, bio, status_text) VALUES (?, ?, ?)',
        [uid, u.bio, u.statusText]
      );
      await conn.execute(
        'INSERT INTO user_presence (user_id, status, last_seen_at) VALUES (?, ?, UTC_TIMESTAMP(3))',
        [uid, 'offline']
      );
      await conn.execute(
        'INSERT INTO user_settings (user_id, theme, browser_notifications, sound_enabled, show_read_receipts) VALUES (?, ?, 0, 1, 1)',
        [uid, 'light']
      );
    }

    const [mayaId, arjunId, chloeId, devId, hanaId, liamId, noorId, owenId, priyaId, soraId] =
      userIds;

    // Seed group rooms
    const roomsData = [
      {
        name: 'Design Lounge',
        slug: 'design-lounge',
        description: 'Share UI inspirations, typography finds, and pastel palettes.',
        owner: mayaId,
        members: [mayaId, arjunId, hanaId, owenId, chloeId],
      },
      {
        name: 'Weekend Builders',
        slug: 'weekend-builders',
        description: 'Side projects, WebSockets, hackathons, and shipping fast.',
        owner: arjunId,
        members: [arjunId, devId, liamId, priyaId, mayaId, owenId],
      },
      {
        name: 'Late Night Study',
        slug: 'late-night-study',
        description: 'Quiet accountability, notes sharing, and lo-fi focus sessions.',
        owner: liamId,
        members: [liamId, chloeId, noorId, soraId, hanaId],
      },
      {
        name: 'Coffee & Music',
        slug: 'coffee-and-music',
        description: 'Favorite playlists, pour-over recipes, and casual chats.',
        owner: noorId,
        members: userIds,
      },
    ];

    const roomIds = [];
    for (const r of roomsData) {
      const [existingRoom] = await conn.execute(
        'SELECT id FROM chat_rooms WHERE slug = ? LIMIT 1',
        [r.slug]
      );
      let rid;
      if (existingRoom.length > 0) {
        rid = existingRoom[0].id;
      } else {
        const [res] = await conn.execute(
          'INSERT INTO chat_rooms (name, slug, description, is_private, created_by) VALUES (?, ?, ?, 0, ?)',
          [r.name, r.slug, r.description, r.owner]
        );
        rid = res.insertId;
      }
      roomIds.push(rid);

      for (const memberId of r.members) {
        const role = memberId === r.owner ? 'owner' : 'member';
        await conn.execute(
          'INSERT IGNORE INTO room_members (room_id, user_id, role) VALUES (?, ?, ?)',
          [rid, memberId, role]
        );
      }
    }

    // Seed private conversations
    const pairs = [
      [mayaId, arjunId],
      [mayaId, hanaId],
      [arjunId, devId],
      [chloeId, noorId],
      [liamId, priyaId],
    ];

    const convIds = [];
    for (const [a, b] of pairs) {
      const directKey = a < b ? `${a}:${b}` : `${b}:${a}`;
      const [existingConv] = await conn.execute(
        'SELECT id FROM conversations WHERE direct_key = ? LIMIT 1',
        [directKey]
      );
      let cid;
      if (existingConv.length > 0) {
        cid = existingConv[0].id;
      } else {
        const [res] = await conn.execute('INSERT INTO conversations (direct_key) VALUES (?)', [
          directKey,
        ]);
        cid = res.insertId;
        await conn.execute(
          'INSERT IGNORE INTO conversation_members (conversation_id, user_id) VALUES (?, ?), (?, ?)',
          [cid, a, cid, b]
        );
      }
      convIds.push(cid);
    }

    // Seed messages only if messages table is empty
    const [msgCountRows] = await conn.execute('SELECT COUNT(*) AS cnt FROM messages');
    if (Number(msgCountRows[0].cnt) === 0) {
      const samplePrivateMsgs = [
        [convIds[0], mayaId, 'Hey Arjun! Did you get a chance to test the new WebSocket heartbeat?'],
        [convIds[0], arjunId, 'Yes! Reconnection and delivery acks are super snappy now.'],
        [convIds[0], mayaId, 'Awesome, the warm ivory & lavender palette feels so calm in the chat view.'],
        [convIds[1], hanaId, 'Just finished the Milo mascot expressions for empty states!'],
        [convIds[1], mayaId, 'Cannot wait to see them in the hero and onboarding screens.'],
        [convIds[2], devId, 'Remember to check the parameterized SQL queries before we deploy.'],
        [convIds[2], arjunId, 'All queries use mysql2 prepared placeholders and Zod validation.'],
      ];

      for (const [cid, sid, content] of samplePrivateMsgs) {
        const [mRes] = await conn.execute(
          'INSERT INTO messages (conversation_id, sender_id, message_type, content) VALUES (?, ?, "text", ?)',
          [cid, sid, content]
        );
        await conn.execute(
          'INSERT IGNORE INTO message_reactions (message_id, user_id, emoji) VALUES (?, ?, ?)',
          [mRes.insertId, sid === mayaId ? arjunId : mayaId, '✨']
        );
      }

      const sampleRoomMsgs = [
        [roomIds[0], mayaId, 'Welcome to Design Lounge! Drop your favorite color pairings here.'],
        [roomIds[0], owenId, 'Warm Ivory (#FAF9F6) + Soft Lavender (#B8AEF4) + Light Cyan (#8DE2EB) is undefeated.'],
        [roomIds[0], hanaId, 'Agreed! Adding subtle 3D floating bubbles makes it feel alive without clutter.'],
        [roomIds[1], arjunId, 'Weekend Builders thread is open! What is everyone shipping?'],
        [roomIds[1], priyaId, 'Finished reviewing the session cookie + CSRF protection layer.'],
        [roomIds[3], noorId, 'Good morning everyone! Pour-over coffee and lo-fi beats kind of day.'],
        [roomIds[3], soraId, 'Just dropped a new chill synth loop—happy Friday!'],
      ];

      for (const [rid, sid, content] of sampleRoomMsgs) {
        await conn.execute(
          'INSERT INTO messages (room_id, sender_id, message_type, content) VALUES (?, ?, "text", ?)',
          [rid, sid, content]
        );
      }

      // Sample notifications
      await conn.execute(
        `INSERT INTO notifications (user_id, type, title, body, reference_type, reference_id)
         VALUES
         (?, 'private_message', 'New message from Arjun Mehta', 'Yes! Reconnection and delivery acks are super snappy now.', 'conversation', ?),
         (?, 'room_message', 'Owen Brooks in Design Lounge', 'Warm Ivory + Soft Lavender + Light Cyan is undefeated.', 'room', ?),
         (?, 'private_message', 'New message from Maya Lin', 'Awesome, the warm ivory & lavender palette feels so calm.', 'conversation', ?)`,
        [mayaId, convIds[0], mayaId, roomIds[0], arjunId, convIds[0]]
      );

      // Pin Design Lounge for Maya
      await conn.execute(
        'INSERT IGNORE INTO pinned_conversations (user_id, target_type, target_id) VALUES (?, "room", ?)',
        [mayaId, roomIds[0]]
      );
    }
  });

  console.log('MILO database seeded successfully! Demo password for all accounts: MiloDemo123!');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
