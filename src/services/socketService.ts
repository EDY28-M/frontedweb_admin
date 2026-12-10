import { io, Socket } from 'socket.io-client';
import { getAreaForPath, getTokenForPath, type AuthArea } from './api';

// Payload shape for the 'order_status_changed' event emitted by the backend.
export interface OrderStatusChangedEvent {
  order_id: string;
  order_code: string;
  status: string;
  previous_status: string | null;
  source: string;
  store_id: string | null;
  merchant_id: string | null;
  customer_user_id: string | null;
  rider_user_id: string | null;
  changed_at: string;
  notes: string | null;
}

type OrderStatusChangedListener = (event: OrderStatusChangedEvent) => void;
type ReconnectListener = () => void;

// The server itself decides room membership from the JWT (admin_room,
// merchant_<id>, riders_pool_room + own user room) — we only need to
// connect with the right token for the current area. Pitfall: passing a
// path in the socket URL is treated as a Socket.IO NAMESPACE, so we
// always connect to the bare origin.
class SocketService {
  private socket: Socket | null = null;
  private area: AuthArea | null = null;
  private statusListeners = new Set<OrderStatusChangedListener>();
  private reconnectListeners = new Set<ReconnectListener>();

  /**
   * Ensures a socket connection exists for the CURRENT area/token
   * (read from window.location.pathname, same as the axios interceptor).
   * If the area or token changed since the last connect, reconnects with
   * a fresh token.
   */
  connect(): Socket | null {
    const pathname = window.location.pathname;
    const area = getAreaForPath(pathname);
    const token = getTokenForPath(pathname);

    if (!token) {
      this.disconnect();
      return null;
    }

    const needsReconnect =
      !this.socket || this.area !== area || (this.socket.auth as { token?: string })?.token !== token;

    if (needsReconnect) {
      this.teardownSocket();
      this.area = area;

      const origin = new URL(
        (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:3001'
      ).origin;

      this.socket = io(origin, {
        auth: { token },
        transports: ['websocket'],
      });

      this.socket.on('connect', () => {
        console.log(`[Socket] Conectado como ${area}: ${this.socket?.id}`);
      });

      this.socket.on('disconnect', () => {
        console.log('[Socket] Desconectado');
      });

      this.socket.io.on('reconnect', () => {
        this.reconnectListeners.forEach((cb) => cb());
      });

      this.socket.on('order_status_changed', (event: OrderStatusChangedEvent) => {
        this.statusListeners.forEach((cb) => cb(event));
      });
    }

    return this.socket;
  }

  private teardownSocket() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onOrderStatusChanged(cb: OrderStatusChangedListener): () => void {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  onReconnect(cb: ReconnectListener): () => void {
    this.reconnectListeners.add(cb);
    return () => this.reconnectListeners.delete(cb);
  }

  disconnect() {
    this.teardownSocket();
    this.area = null;
  }

  getSocket() {
    return this.socket;
  }
}

export const socketService = new SocketService();
