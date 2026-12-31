"use client";

import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { getRealtimeSocket } from "@/lib/realtime";
import {
  pushLiveNotification,
  type LiveNotification,
} from "@/store/notifications-store";

export function triggerBrowserNotification(
  n: Pick<LiveNotification, "title" | "message"> & { id?: string; href?: string }
) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const opts: NotificationOptions = {
    body: n.message,
    icon: "/Logo.png",
    badge: "/Logo.png",
    tag: n.id || n.title,
    data: { href: n.href || "/partner-finder?tab=requests" },
  };

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready
      .then((reg) => reg.showNotification(n.title, opts))
      .catch(() => {
        try {
          new Notification(n.title, opts);
        } catch {
          // Ignore on restricted browsers
        }
      });
    return;
  }

  try {
    new Notification(n.title, opts);
  } catch {
    // Ignore on restricted browsers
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
