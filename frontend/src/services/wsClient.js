/**
 * Dedicated WebSocket Client Service for MILO
 * Manages a single persistent WebSocket connection with:
 *  - State tracking: connecting | connected | disconnected | reconnecting | failed
 *  - Exponential backoff reconnection with max retries
 *  - Heartbeat keepalive
 *  - Event subscription pub/sub
 */
class MiloWsClient {
  constructor() {
    this.ws = null;
    this.status = 'disconnected';
    this.listeners = new Map();
    this.statusListeners = new Set();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 8;
    this.reconnectTimer = null;
    this.heartbeatTimer = null;
    this.shouldReconnect = false;
  }

  getWsUrl() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  setStatus(nextStatus) {
    this.status = nextStatus;
    for (const cb of this.statusListeners) {
      cb(nextStatus);
    }
  }

  onStatusChange(cb) {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => this.statusListeners.delete(cb);
  }

  on(event, handler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(handler);
    return () => {
      this.listeners.get(event)?.delete(handler);
    };
  }

  emitLocal(event, payload) {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }

  connect() {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.shouldReconnect = true;
    clearTimeout(this.reconnectTimer);
    this.setStatus(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    const socket = new WebSocket(this.getWsUrl());
    this.ws = socket;

    socket.onopen = () => {
      this.reconnectAttempts = 0;
      this.setStatus('connected');
      this.startHeartbeat();
      this.send('connection:authenticate', {});
    };

    socket.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed?.event) {
          this.emitLocal(parsed.event, parsed.payload || {});
        }
      } catch {
        // Ignore malformed frames
      }
    };

    socket.onclose = (evt) => {
      this.stopHeartbeat();
      this.ws = null;

      if (!this.shouldReconnect || evt.code === 1008) {
        this.setStatus('disconnected');
        return;
      }

      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        this.setStatus('failed');
        return;
      }

      const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 20000);
      this.reconnectAttempts += 1;
      this.setStatus('reconnecting');
      this.reconnectTimer = setTimeout(() => {
        this.connect();
      }, delay);
    };

    socket.onerror = () => {
      // onclose handles reconnection
    };
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      this.send('ping', { ts: Date.now() });
    }, 25000);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  send(event, payload = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.ws.send(JSON.stringify({ event, payload }));
    return true;
  }

  disconnect() {
    this.shouldReconnect = false;
    this.reconnectAttempts = 0;
    clearTimeout(this.reconnectTimer);
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
    this.setStatus('disconnected');
  }
}

export const wsClient = new MiloWsClient();
