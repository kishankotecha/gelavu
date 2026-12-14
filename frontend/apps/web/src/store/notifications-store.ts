"use client";

import { useEffect, useState } from "react";

export interface LiveNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  href?: string;
  tournamentId?: string;
  createdAt: string;
  read?: boolean;
}

let items: LiveNotification[] = [];
const listeners = new Set<() => void>();

function notifyAll() {
  listeners.forEach((fn) => fn());
}

export function pushLiveNotification(n: LiveNotification) {
  if (items.some((x) => x.id === n.id)) return;
  items = [{ ...n, read: false }, ...items].slice(0, 30);
  notifyAll();
}

export function markAllNotificationsRead() {
  items = items.map((n) => ({ ...n, read: true }));
  notifyAll();
}

export function useLiveNotifications() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  const unreadCount = items.filter((n) => !n.read).length;
  return {
    notifications: items,
    unreadCount,
    markAllRead: markAllNotificationsRead,
  };
}
