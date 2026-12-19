"use client";

import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;
let lastKey = "";

function getRealtimeBaseUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001/api";
  return apiUrl.replace(/\/api(\/v\d+)?\/?$/, "");
}

export function getRealtimeSocket(role?: string): Socket {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("gelavu_auth_token") || ""
      : "";
  const key = `${token}:${role || ""}`;

  if (socket && lastKey === key) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  lastKey = key;
  socket = io(`${getRealtimeBaseUrl()}/realtime`, {
    transports: ["websocket", "polling"],
    auth: token ? { token } : undefined,
    query: role ? { role } : undefined,
    reconnection: true,
    reconnectionDelay: 1500,
  });

  return socket;
}

export function joinTournamentRoom(tournamentId: string) {
  if (!tournamentId || !socket) return;
  socket.emit("join_tournament", tournamentId);
}

export function leaveTournamentRoom(tournamentId: string) {
  if (!tournamentId || !socket) return;
  socket.emit("leave_tournament", tournamentId);
}
