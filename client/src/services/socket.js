import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 12,
      reconnectionDelay: 1000,
    });
  }
  return socketInstance;
}

export function saveRoomSession(roomCode, sessionToken, slot) {
  try {
    sessionStorage.setItem('arko_room_session', JSON.stringify({ roomCode, sessionToken, slot }));
  } catch {}
}

export function loadRoomSession() {
  try {
    const raw = sessionStorage.getItem('arko_room_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearRoomSession() {
  try {
    sessionStorage.removeItem('arko_room_session');
  } catch {}
}
