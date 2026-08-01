// src/services/socket.js
import { io } from "socket.io-client";

// In production set VITE_SOCKET_URL to your deployed backend URL
// (e.g. https://parkme-backend.onrender.com). Falls back to localhost for dev.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket;
try {
  socket = io(SOCKET_URL, {
    transports:          ["polling", "websocket"],
    autoConnect:         true,
    reconnection:        true,
    reconnectionAttempts:10,
    reconnectionDelay:   3000,
    timeout:             5000,
  });
  socket.on("connect",       () => console.log("[ws] connected:", socket.id));
  socket.on("disconnect",    () => console.log("[ws] disconnected"));
  socket.on("connect_error", (e) => console.warn("[ws] Backend not reachable:", e.message));
} catch (e) {
  console.warn("[ws] Socket init failed:", e.message);
  socket = { on:()=>{}, off:()=>{}, emit:()=>{}, connected:false, id:null };
}

export default socket;
