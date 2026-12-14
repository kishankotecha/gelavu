"use client";

import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { getRealtimeSocket } from "@/lib/realtime";
import {
  pushLiveNotification,
  type LiveNotification,
} from "@/store/notifications-store";

export function triggerBrowserNotification(n: Pick<LiveNotification, "title" | "message">) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(n.title, {
      body: n.message,
      icon: "/favicon.ico",
      tag: n.title,
    });
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
  }
}

export function RealtimeNotificationsProvider() {
  const { user } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    const socket = getRealtimeSocket(user?.role);

    const onNotification = (payload: LiveNotification) => {
      pushLiveNotification(payload);
      showToast(`${payload.title}: ${payload.message}`, "info");
      triggerBrowserNotification(payload);
    };

    socket.on("notification", onNotification);
    return () => {
      socket.off("notification", onNotification);
    };
  }, [user?.id, user?.role, showToast]);

  return null;
}
