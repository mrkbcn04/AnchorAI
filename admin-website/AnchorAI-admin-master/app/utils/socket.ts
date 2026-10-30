import { io, Socket } from 'socket.io-client';

const API_URL = 'https://mrkbcn04-anchorai-backend.hf.space';
const HF_API_TOKEN = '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'; // ⚡ ADDED TOKEN

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  // ⚠️  Only create once. NEVER check .connected here.
  // socket.io manages its own reconnection — recreating the instance
  // orphans the old one and kills all registered listeners.
  if (!socketInstance) {
    console.log('[SOCKET] Creating singleton (polling-only)...');

    socketInstance = io(API_URL, {
      // ── THE CRITICAL FIX FOR HUGGING FACE ──────────────────────────────
      // HF's reverse proxy silently drops WebSocket UPGRADE handshakes.
      // Polling-only = plain HTTP, works through every proxy, still real-time.
      transports: ['polling'],
      upgrade: false,
      // ───────────────────────────────────────────────────────────────────

      // ⚡ THE MISSING AUTHORIZATION TOKENS ⚡
      auth: {
        token: HF_API_TOKEN
      },
      extraHeaders: {
        Authorization: `Bearer ${HF_API_TOKEN}`
      },

      path: '/socket.io/',
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 15000,
      randomizationFactor: 0.3,
      timeout: 30000,
      forceNew: false,
      autoConnect: true,
    });

    socketInstance.on('connect', () =>
      console.log('[SOCKET] ✅ Connected id:', socketInstance?.id)
    );
    
    socketInstance.on('connect_error', (err: Error) =>
      console.warn('[SOCKET] ⚠️  connect_error:', err.message)
    );
    
    socketInstance.on('disconnect', (reason: string) => {
      console.log('[SOCKET] 🔌 Disconnected:', reason);
      if (reason === 'io server disconnect') socketInstance?.connect();
    });
    
    socketInstance.on('reconnect', (n: number) =>
      console.log(`[SOCKET] 🔄 Reconnected after ${n} attempt(s)`)
    );
  }

  return socketInstance;
}

// Only call this on explicit logout — NOT on screen unmount.
export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
    console.log('[SOCKET] 🛑 Cleared on logout.');
  }
}