# MILO — Real-Time Chat Application

> **Conversations Feel Better Here.**  
> Prodigy InfoTech Full-Stack Web Development Internship — Task 04

MILO is a full-stack, real-time messaging platform built with **React**, **Node.js**, **Express**, **WebSockets (`ws`)**, and **MySQL**. It features private 1-to-1 conversations, public and private group chat rooms, persistent message history, live typing indicators, online/offline presence tracking, read receipts, real-time notifications, secure multimedia file sharing, and an original editorial design system with a custom anime-inspired mascot.

---

## Key Features

- **Secure Authentication**: Registration & login with `bcryptjs` password hashing, server-side MySQL session storage (`express-session` + `express-mysql-session`), `HTTP-only` cookies, CSRF protection (`X-CSRF-Token`), Zod validation, and login rate limiting.
- **Real-Time WebSocket Engine (`ws`)**: Persistent authenticated WebSocket connections with heartbeat/ping-pong stale detection, exponential backoff reconnection, delivery acknowledgements, and duplicate message protection (`client_message_id`).
- **Private Messaging**: Search users, start 1-to-1 conversations, view online/last-seen status, typing indicators, read receipts, message replies, reactions, copy, and delete own messages.
- **Group Chat Rooms**: Create public or private rooms, discover and join public rooms, manage members (owner/admin controls), leave rooms, and broadcast messages in real time.
- **Multimedia & Document Sharing**: Upload images, PDFs, and common documents with extension + magic-byte validation, unique UUID filenames, path traversal protection, and participant-only download authorization.
- **Conversation Management**: Pin, mute, archive conversations, search messages within a conversation, and view shared media/files.
- **Notifications & Preferences**: In-app real-time notification feed, unread counters, mark-as-read, optional browser notifications (with explicit permission), and Light/Dark theme persistence.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Zustand, Axios, Lucide React
- **Backend**: Node.js, Express.js, `ws` (WebSocket Server), Zod, Helmet, CORS, `express-rate-limit`, `multer`, `bcryptjs`, `express-session`
- **Database**: MySQL 8+ (`mysql2/promise` with parameterized queries & transactions)

---

## System Architecture

```text
React Client (Vite + Zustand + wsClient)
   │
   ├── HTTP REST APIs (/api/*) ──► Express + Session + CSRF + Zod + Rate Limiter
   │
   └── Persistent WebSocket (/ws) ──► ws Server (Session-authenticated upgrade)
                                         │
                                         ├── Presence & Heartbeat Tracker
                                         ├── Room & Conversation Authorization
                                         └── MySQL Database (milo_chat_db)
```

---

## Database Design (`milo_chat_db`)

Normalized 15-table MySQL schema in [database/schema.sql](database/schema.sql):

1. `users` — Core user accounts and `password_hash`
2. `sessions` — Server-side session store
3. `user_profiles` — Avatar URL, bio, status text
4. `chat_rooms` — Group rooms with slug, privacy flag, and owner
5. `room_members` — Room membership and roles (`owner`, `admin`, `member`)
6. `conversations` — Private 1-to-1 threads with unique `direct_key`
7. `conversation_members` — Conversation participants, mute/archive flags
8. `messages` — Persistent messages, reply references, and `(sender_id, client_message_id)` dedup key
9. `message_receipts` — `delivered` and `read` timestamps
10. `attachments` — Validated file metadata and safe stored names
11. `notifications` — User notifications and read state
12. `user_presence` — Online/away/offline status and `last_seen_at`
13. `message_reactions` — Unique `(message_id, user_id, emoji)` reactions
14. `pinned_conversations` — Pinned DMs and rooms per user
15. `user_settings` — Theme (`light`/`dark`), notification, sound, and receipt preferences

---

## WebSocket Events (`/ws`)

All WebSocket connections are authenticated on HTTP upgrade using the `milo.sid` HTTP-only session cookie.

### Client → Server
| Event | Payload | Description |
|---|---|---|
| `connection:authenticate` | `{}` | Syncs authenticated session and online users |
| `message:send` | `{ conversationId?, roomId?, content, messageType?, replyToMessageId?, clientMessageId?, attachmentIds? }` | Validates, persists, and broadcasts a message |
| `typing:start` / `typing:stop` | `{ conversationId?, roomId? }` | Broadcasts typing state to conversation/room members |
| `message:read` | `{ conversationId?, roomId?, upToMessageId? }` | Marks messages read and notifies senders |
| `room:join` / `room:leave` | `{ roomId }` | Room presence notifications |
| `presence:update` | `{ status: 'online' \| 'away' }` | Updates user presence |

### Server → Client
- `connection:ready` — Initial session confirmation and `onlineUserIds`
- `message:sent` — Delivery acknowledgement to sender
- `message:new` — Real-time message broadcast to participants
- `message:error` — Validation or authorization error
- `message:deleted` — Soft-delete broadcast
- `message:reaction_updated` — Updated message reactions
- `message:read_receipt` — Read receipt update to message senders
- `typing:update` — Live typing indicator update
- `presence:update` — Online/offline/away status broadcast
- `notification:new` — Instant in-app notification
- `room:member_joined` / `room:member_left` — Room membership updates

---

## REST API Endpoints

- **Auth & Users**: `GET /api/auth/csrf`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/users/profile`, `PATCH /api/users/settings`, `GET /api/users/search`, `GET /api/users/:id`
- **Conversations**: `GET /api/conversations`, `POST /api/conversations`, `GET /api/conversations/:id`, `PATCH /api/conversations/:id/flags`, `POST /api/conversations/pin`
- **Rooms**: `GET /api/rooms/public`, `GET /api/rooms/mine`, `POST /api/rooms`, `GET /api/rooms/:id`, `PATCH /api/rooms/:id`, `POST /api/rooms/:id/join`, `POST /api/rooms/:id/leave`, `POST /api/rooms/:id/mute`, `DELETE /api/rooms/:id/members/:userId`
- **Messages**: `GET /api/messages`, `GET /api/messages/search`, `GET /api/messages/media`, `POST /api/messages/read`, `DELETE /api/messages/:id`, `POST /api/messages/:id/reactions`
- **Notifications**: `GET /api/notifications`, `POST /api/notifications/:id/read`, `POST /api/notifications/read-all`
- **Attachments**: `POST /api/attachments/upload`, `GET /api/attachments/:id/download`
- **Health**: `GET /api/health`

---

## Local Setup & Installation

### 1. Prerequisites
- Node.js 18+ (tested with Node `node:test` runner)
- MySQL 8.0+

### 2. Environment Configuration
Copy `.env.example` to `.env` in `C:\prodigy\task4\.env` and fill in your MySQL credentials and a strong `SESSION_SECRET`:

```powershell
Copy-Item .env.example .env
```

### 3. Initialize MySQL Database
Run the schema script in MySQL:

```powershell
mysql -u root -p < database/schema.sql
```

### 4. Install Dependencies

```powershell
cd C:\prodigy\task4\backend
npm install
cd ..\frontend
npm install
```

### 5. Seed Demo Data (Development Only)

```powershell
cd C:\prodigy\task4\backend
npm run seed
```

#### Development Demo Accounts
All 10 seeded accounts (`maya`, `arjun`, `chloe`, `dev`, `hana`, `liam`, `noor`, `owen`, `priya`, `sora`) use the local development password:

- **Password**: `MiloDemo123!`
- Example: `maya` or `maya@milo.local`

> Never use demo credentials in production.

### 6. Run Development Servers
In two terminals:

```powershell
# Terminal 1 (Backend + WebSocket Server on :5000)
cd C:\prodigy\task4\backend
npm run dev

# Terminal 2 (Frontend Vite Dev Server on :5173)
cd C:\prodigy\task4\frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing & Production Build

### Run Backend Unit & Integration Tests
Ensure MySQL is running and `database/schema.sql` has been applied, then run:

```powershell
cd C:\prodigy\task4\backend
npm test
```

### Build Frontend for Production

```powershell
cd C:\prodigy\task4\frontend
npm run build
```

### Manual Real-Time Verification
1. Open two separate browser windows (e.g. normal + incognito).
2. Log in as `maya` in Window A and `arjun` in Window B.
3. Send a private message from `maya` to `arjun` — verify instant delivery without page refresh, typing indicators, read receipts, and presence changes on disconnect.
4. Repeat inside a group room (e.g. `Design Lounge`).

---

## Security Considerations

- Passwords hashed with `bcryptjs` (cost factor 12).
- Sessions stored server-side in MySQL with `httpOnly` and `sameSite: 'lax'` cookies.
- CSRF tokens (`X-CSRF-Token`) enforced on state-changing authenticated requests.
- Every REST endpoint and WebSocket event verifies server-side session identity and room/conversation membership.
- Parameterized SQL queries throughout (`mysql2/promise`).
- File uploads validated by extension whitelist and magic-byte signatures, stored outside public web roots with UUID filenames, and served only to authorized participants.
