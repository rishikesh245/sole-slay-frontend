
import { io } from "socket.io-client";

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 
  import.meta.env.VITE_API_BASE_URL;

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,    
  reconnectionDelayMax: 5000,
  timeout: 10000,
});
