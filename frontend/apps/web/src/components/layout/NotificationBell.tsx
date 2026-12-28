"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Bell, BellRing, CheckCheck } from "lucide-react";
import { useLiveNotifications } from "@/store/notifications-store";

export function NotificationBell({
  placement = "auto",
}: {
  placement?: "auto" | "sidebar";
}) {
  const { notifications, unreadCount, markAllRead } = useLiveNotifications();
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState<string>("default");
  const [coords, setCoords] = useState<{
    left: number;
    top?: number;
    bottom?: number;
    width: number;
  } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPerm(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    const updateCoords = () => {
      const btn = buttonRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(320, vw - 24);
      const isBottomHalf = rect.top > vh / 2;

      if (placement === "sidebar" && vw >= 768) {
        const left = Math.min(rect.right + 16, vw - width - 12);
        if (isBottomHalf) {
          setCoords({ left, bottom: Math.max(12, vh - rect.bottom), width });
        } else {
          setCoords({ left, top: Math.max(12, rect.top), width });
        }
        return;
      }

      const left = Math.max(12, Math.min(rect.right - width, vw - width - 12));
      if (isBottomHalf) {
        setCoords({ left, bottom: Math.max(12, vh - rect.top + 8), width });
      } else {
        setCoords({ left, top: Math.max(12, rect.bottom + 8), width });
      }
    };

    updateCoords();
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        ref.current &&
        !ref.current.contains(target) &&
        (!panelRef.current || !panelRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("resize", updateCoords);
    document.addEventListener("mousedown", onDoc);
    return () => {
      window.removeEventListener("resize", updateCoords);
      document.removeEventListener("mousedown", onDoc);
    };
  }, [open, placement]);

  const requestPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPerm(result);
  };

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next && unreadCount > 0) markAllRead();
        }}
        aria-label="Live notifications"
        className="relative grid h-9 w-9 place-items-center rounded-full text-white/85 hover:bg-white/10 transition-colors cursor-pointer"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-coral px-1 text-[10px] font-black text-white shadow-sm">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            style={{
              left: coords.left,
              top: coords.top,
              bottom: coords.bottom,
              width: coords.width,
            }}
            className="fixed z-[90] rounded-2xl border border-white/15 bg-[#14212D] p-3 shadow-2xl text-white"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-white/80">
                Live Alerts
              </span>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark read</span>
                </button>
              )}
            </div>

            {perm === "default" && (
              <button
                type="button"
                onClick={requestPush}
                className="mb-2.5 w-full flex items-center justify-center gap-1.5 rounded-xl bg-coral/15 border border-coral/35 py-2 px-3 text-[11px] font-bold text-coral hover:bg-coral/25 transition-colors cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Enable browser &amp; mobile alerts</span>
              </button>
            )}

            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-white/50">
                No live notifications yet. Draws, court calls, and approvals appear here in real time.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto space-y-1.5">
                {notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.href || "/tournaments"}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl bg-white/[0.05] hover:bg-white/[0.1] p-2.5 transition-colors"
                  >
                    <p className="text-xs font-bold text-white">{n.title}</p>
                    <p className="text-[11px] text-white/70 mt-0.5 leading-snug">
                      {n.message}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
