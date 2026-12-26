/**
 * Lightweight auto-reconnecting WebSocket client for BONK TV!!
 */
export class SocketClient {
  constructor() {
    this.ws = null;
    this.handlers = new Map();
    this.queue = [];
    this.connected = false;
  }

  connect() {
    if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.ws = new WebSocket(`${proto}//${location.host}/ws`);
    this.ws.onopen = () => {
      this.connected = true;
      while (this.queue.length) this.ws.send(this.queue.shift());
      this._emit('_open', {});
    };
    this.ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        this._emit(msg.type, msg);
      } catch { /* ignore */ }
    };
    this.ws.onclose = () => {
      this.connected = false;
      this._emit('_close', {});
      setTimeout(() => this.connect(), 1600);
    };
  }

  on(type, fn) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type).add(fn);
  }

  send(payload) {
    const raw = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === 1) this.ws.send(raw);
    else this.queue.push(raw);
  }

  _emit(type, msg) {
    const set = this.handlers.get(type);
    if (set) set.forEach((fn) => fn(msg));
  }
}
