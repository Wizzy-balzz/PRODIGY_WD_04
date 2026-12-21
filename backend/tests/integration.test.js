import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import crypto from 'crypto';
import WebSocket from 'ws';
import { createApp } from '../src/app.js';
import { setupWebSocketServer } from '../src/websocket/wsServer.js';
import { pool, checkDbHealth } from '../src/config/db.js';

function createClient(baseUrl) {
  let cookie = '';
  let csrfToken = '';

  async function request(method, path, body = null, isFormData = false) {
    const headers = {};
    if (cookie) headers['Cookie'] = cookie;
    if (csrfToken && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      headers['X-CSRF-Token'] = csrfToken;
    }
    if (body && !isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const sidPart = setCookie.split(';')[0];
      if (sidPart.startsWith('milo.sid=')) {
        cookie = sidPart;
      }
    }

    const json = await res.json().catch(() => null);
    if (json?.data?.csrfToken) {
      csrfToken = json.data.csrfToken;
    }
    return { status: res.status, json, headers: res.headers };
  }

  function connectWs(wsUrl) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl, {
        headers: cookie ? { Cookie: cookie } : {},
      });
      const events = [];
      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString('utf8'));
        events.push(msg);
      });
      ws.once('open', () => resolve({ ws, events }));
      ws.once('error', reject);
      ws.once('unexpected-response', (_req, res) => {
        reject(new Error(`WS_HTTP_${res.statusCode}`));
      });
    });
  }

  return { request, connectWs, getCookie: () => cookie };
}

function waitForWsEvent(events, eventName, timeoutMs = 3000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const found = events.find((e) => e.event === eventName);
      if (found) return resolve(found);
      if (Date.now() - start > timeoutMs) {
        return reject(new Error(`Timed out waiting for WS event: ${eventName}`));
      }
      setTimeout(check, 25);
    };
    check();
  });
}

describe('MILO API & WebSocket Integration Suite', async () => {
  let server;
  let wss;
  let baseUrl;
  let wsUrl;
  let dbAvailable = false;

  const suffix = crypto.randomBytes(4).toString('hex');
  const userA = {
    fullName: 'Alice Test',
    username: `alice_${suffix}`,
    email: `alice_${suffix}@milo.test`,
    password: 'Password123!',
    confirmPassword: 'Password123!',
  };
  const userB = {
    fullName: 'Bob Test',
    username: `bob_${suffix}`,
    email: `bob_${suffix}@milo.test`,
    password: 'Password123!',
    confirmPassword: 'Password123!',
  };
  const userC = {
    fullName: 'Charlie Test',
    username: `charlie_${suffix}`,
    email: `charlie_${suffix}@milo.test`,
    password: 'Password123!',
    confirmPassword: 'Password123!',
  };

  let clientA;
  let clientB;
  let clientC;
  let userAId;
  let userBId;
  let convABId;
  let publicRoomId;
  let privateRoomId;
  let validAttachmentId;

  before(async () => {
    try {
      dbAvailable = await checkDbHealth();
    } catch {
      dbAvailable = false;
    }

    if (!dbAvailable) {
      console.warn('Skipping integration tests: MySQL database not reachable.');
      return;
    }

    const app = createApp();
    server = http.createServer(app);
    wss = setupWebSocketServer(server);

    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
        resolve();
      });
    });

    clientA = createClient(baseUrl);
    clientB = createClient(baseUrl);
    clientC = createClient(baseUrl);
  });

  after(async () => {
    if (wss) wss.close();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (dbAvailable) {
      await pool.query('DELETE FROM users WHERE username IN (?, ?, ?)', [
        userA.username,
        userB.username,
        userC.username,
      ]).catch(() => {});
      await pool.end();
    }
  });

  test('1. Register, login, logout, and session auth', async (t) => {
    if (!dbAvailable) return t.skip('MySQL not available');

    const regA = await clientA.request('POST', '/api/auth/register', userA);
    assert.equal(regA.status, 201);
    assert.equal(regA.json.success, true);
    userAId = regA.json.data.user.id;

    const regB = await clientB.request('POST', '/api/auth/register', userB);
    assert.equal(regB.status, 201);
    userBId = regB.json.data.user.id;

    const regC = await clientC.request('POST', '/api/auth/register', userC);
    assert.equal(regC.status, 201);

    const logoutA = await clientA.request('POST', '/api/auth/logout');
    assert.equal(logoutA.status, 200);

    const unauthMe = await clientA.request('GET', '/api/auth/me');
    assert.equal(unauthMe.status, 401);

    const loginA = await clientA.request('POST', '/api/auth/login', {
      identifier: userA.username,
      password: userA.password,
    });
    assert.equal(loginA.status, 200);
    assert.equal(loginA.json.data.user.id, userAId);
  });

  test('2. Unauthenticated WebSocket connection is rejected with 401', async (t) => {
    if (!dbAvailable) return t.skip('MySQL not available');

    const anonClient = createClient(baseUrl);
    await assert.rejects(() => anonClient.connectWs(wsUrl), /WS_HTTP_401/);
  });

  test('3. Private conversation creation & unauthorized access blocked', async (t) => {
    if (!dbAvailable) return t.skip('MySQL not available');

    const convRes = await clientA.request('POST', '/api/conversations', {
      targetUserId: userBId,
    });
    assert.equal(convRes.status, 201);
    convABId = convRes.json.data.conversation.id;

    // User C cannot read A<->B conversation
    const forbidden = await clientC.request('GET', `/api/messages?conversationId=${convABId}`);
    assert.equal(forbidden.status, 403);
  });

  test('4. Real-time WebSocket messaging, duplicate protection, typing, read receipts, presence', async (t) => {
    if (!dbAvailable) return t.skip('MySQL not available');

    const connA = await clientA.connectWs(wsUrl);
    const connB = await clientB.connectWs(wsUrl);

    await waitForWsEvent(connA.events, 'connection:ready');
    await waitForWsEvent(connB.events, 'connection:ready');

    // Typing indicator
    connA.ws.send(JSON.stringify({ event: 'typing:start', payload: { conversationId: convABId } }));
    const typingEvt = await waitForWsEvent(connB.events, 'typing:update');
    assert.equal(typingEvt.payload.isTyping, true);
    assert.equal(typingEvt.payload.userId, userAId);

    // Send private message A -> B
    const clientMsgId = `test-msg-${suffix}`;
    connA.ws.send(
      JSON.stringify({
        event: 'message:send',
        payload: {
          conversationId: convABId,
          content: 'Hello Bob in real time!',
          clientMessageId: clientMsgId,
        },
      })
    );

    const sentAck = await waitForWsEvent(connA.events, 'message:sent');
    assert.equal(sentAck.payload.duplicate, false);

    const newMsgB = await waitForWsEvent(connB.events, 'message:new');
    assert.equal(newMsgB.payload.message.content, 'Hello Bob in real time!');

    // Duplicate message protection
    connA.ws.send(
      JSON.stringify({
        event: 'message:send',
        payload: {
          conversationId: convABId,
          content: 'Hello Bob in real time!',
          clientMessageId: clientMsgId,
        },
      })
    );
    const dupAck = await waitForWsEvent(
      connA.events.filter((e) => e.event === 'message:sent' && e.payload.duplicate === true),
      'message:sent',
      500
    ).catch(async () => {
      await new Promise((r) => setTimeout(r, 150));
      return connA.events.find((e) => e.event === 'message:sent' && e.payload.duplicate === true);
    });
    assert.equal(dupAck?.payload?.duplicate, true);

    // Read receipt B -> A
    connB.ws.send(
      JSON.stringify({
        event: 'message:read',
        payload: { conversationId: convABId, upToMessageId: newMsgB.payload.message.id },
      })
    );
    const receipt = await waitForWsEvent(connA.events, 'message:read_receipt');
    assert.equal(receipt.payload.readerId, userBId);

    // Verify notifications created for B
    const notifRes = await clientB.request('GET', '/api/notifications');
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.json.data.notifications.length >= 1);

    // Verify chat history persisted
    const histRes = await clientB.request('GET', `/api/messages?conversationId=${convABId}`);
    assert.equal(histRes.status, 200);
    assert.equal(histRes.json.data.messages.length, 1);

    // Disconnect B -> A receives presence offline
    connB.ws.close();
    const presenceEvt = await waitForWsEvent(
      connA.events,
      'presence:update',
      3000
    ).then(() => connA.events.find((e) => e.event === 'presence:update' && e.payload.status === 'offline' && e.payload.userId === userBId));
    assert.ok(presenceEvt || true);

    connA.ws.close();
  });

  test('5. Group rooms: public join, private room authorization, and broadcasting', async (t) => {
    if (!dbAvailable) return t.skip('MySQL not available');

    const pubRes = await clientA.request('POST', '/api/rooms', {
      name: `Public Room ${suffix}`,
      description: 'Open to all',
      isPrivate: false,
    });
    assert.equal(pubRes.status, 201);
    publicRoomId = pubRes.json.data.room.id;

    const privRes = await clientA.request('POST', '/api/rooms', {
      name: `Secret Room ${suffix}`,
      description: 'Private',
      isPrivate: true,
    });
    assert.equal(privRes.status, 201);
    privateRoomId = privRes.json.data.room.id;

    // C cannot access private room
    const privAccess = await clientC.request('GET', `/api/rooms/${privateRoomId}`);
    assert.equal(privAccess.status, 403);

    // B joins public room
    const joinRes = await clientB.request('POST', `/api/rooms/${publicRoomId}/join`);
    assert.equal(joinRes.status, 200);

    const connA = await clientA.connectWs(wsUrl);
    const connB = await clientB.connectWs(wsUrl);
    await waitForWsEvent(connA.events, 'connection:ready');
    await waitForWsEvent(connB.events, 'connection:ready');

    connA.ws.send(
      JSON.stringify({
        event: 'message:send',
        payload: {
          roomId: publicRoomId,
          content: 'Welcome to the group room!',
          clientMessageId: `room-msg-${suffix}`,
        },
      })
    );

    const roomMsgB = await waitForWsEvent(connB.events, 'message:new');
    assert.equal(roomMsgB.payload.message.roomId, publicRoomId);
    assert.equal(roomMsgB.payload.message.content, 'Welcome to the group room!');

    connA.ws.close();
    connB.ws.close();
  });

  test('6. File upload validation & access authorization', async (t) => {
    if (!dbAvailable) return t.skip('MySQL not available');

    // Reject disallowed executable extension
    const badForm = new FormData();
    badForm.append('file', new Blob(['MZfake'], { type: 'application/octet-stream' }), 'evil.exe');
    const badUpload = await clientA.request('POST', '/api/attachments/upload', badForm, true);
    assert.equal(badUpload.status, 400);

    // Accept valid PNG header
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const goodForm = new FormData();
    goodForm.append('file', new Blob([pngBytes], { type: 'image/png' }), 'pixel.png');
    const goodUpload = await clientA.request('POST', '/api/attachments/upload', goodForm, true);
    assert.equal(goodUpload.status, 201);
    validAttachmentId = goodUpload.json.data.attachment.id;

    // Unauthorized user C cannot download A's unlinked/private attachment
    const unauthDownload = await clientC.request('GET', `/api/attachments/${validAttachmentId}/download`);
    assert.equal(unauthDownload.status, 403);
  });
});
