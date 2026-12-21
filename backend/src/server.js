import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { setupWebSocketServer } from './websocket/wsServer.js';

const app = createApp();
const server = http.createServer(app);
const wss = setupWebSocketServer(server);

server.listen(env.port, () => {
  console.log(`MILO backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
  console.log(`MILO WebSocket endpoint ready at ws://localhost:${env.port}/ws`);
});

async function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down MILO server gracefully...`);
  wss.close();
  server.close(async () => {
    try {
      await pool.end();
    } catch {
      // ignore pool close errors on shutdown
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
