import { io } from 'socket.io-client';
import { API_ORIGIN } from './http/baseApi';

let socket = null;

export function connectSocket(token) {
  if (socket) {
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }
  socket = io(API_ORIGIN || '/', { auth: { token }, transports: ['websocket'], reconnectionDelayMax: 8000 });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
