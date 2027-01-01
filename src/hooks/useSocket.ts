import { useEffect, useRef, useState, useCallback } from 'react';
import { webSocketUrl } from '../utils/api';

export type SocketStatus = 'connecting' | 'open' | 'closed';

export interface ServerMessage {
  type: string;
  [key: string]: any;
}

type Listener = (msg: ServerMessage) => void;

class SharedSocketClient {
  private ws: WebSocket | null = null;
  private status: SocketStatus = 'closed';
  private listeners = new Set<Listener>();
  private statusListeners = new Set<(s: SocketStatus) => void>();
  private reconnectTimer: number | null = null;
  private queue: string[] = [];
  public clientId: string | null = null;
  public playerName = '';
  public avatarColor = '#2563eb';

  private setStatus(next: SocketStatus) {
    this.status = next;
    for (const cb of this.statusListeners) cb(next);
  }

  public connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    if (typeof window === 'undefined') return;
    const url = webSocketUrl();
    this.setStatus('connecting');
    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.setStatus('open');
        while (this.queue.length > 0) {
          const item = this.queue.shift();
          if (item) ws.send(item);
        }
      };

      ws.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data) as ServerMessage;
          if (parsed.type === 'welcome') {
            this.clientId = parsed.clientId || null;
            if (!this.playerName && parsed.name) this.playerName = parsed.name;
            if (parsed.avatarColor) this.avatarColor = parsed.avatarColor;
          }
          for (const cb of this.listeners) cb(parsed);
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        this.setStatus('closed');
        this.ws = null;
        if (this.reconnectTimer === null) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
          }, 1800);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      this.setStatus('closed');
    }
  }

  public send(payload: Record<string, unknown>) {
    const data = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(data);
    } else {
      this.queue.push(data);
      this.connect();
    }
  }

  public subscribe(cb: Listener): () => void {
    this.listeners.add(cb);
    this.connect();
    return () => {
      this.listeners.delete(cb);
    };
  }

  public subscribeStatus(cb: (s: SocketStatus) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  public getStatus(): SocketStatus {
    return this.status;
  }
}

export const sharedSocket = new SharedSocketClient();

export function useSocket(onMessage: (msg: ServerMessage) => void) {
  const cbRef = useRef(onMessage);
  cbRef.current = onMessage;
  const [status, setStatus] = useState<SocketStatus>(sharedSocket.getStatus());

  useEffect(() => {
    const unsubStatus = sharedSocket.subscribeStatus(setStatus);
    const unsubMsg = sharedSocket.subscribe((msg) => cbRef.current(msg));
    return () => {
      unsubStatus();
      unsubMsg();
    };
  }, []);

  const send = useCallback((payload: Record<string, unknown>) => {
    sharedSocket.send(payload);
  }, []);

  return { status, send, socket: sharedSocket };
}
