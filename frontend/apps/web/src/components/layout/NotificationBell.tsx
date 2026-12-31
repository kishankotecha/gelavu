"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, CheckCheck } from "lucide-react";
import { useLiveNotifications } from "@/store/notifications-store";

export function NotificationBell() {
  const { notifications, unreadCount, markAllRead } = useLiveNotifications();
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }
    return Notification.permission;
  });
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const requestAlerts = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const res = await Notification.requestPermission();
      setPerm(res);
    } catch {
      // Ignore
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
        }}
        aria-label="Notifications"
        aria-expanded={open}
        className={`relative grid h-9 w-9 place-items-center rounded-full border transition-all cursor-pointer ${
          open
            ? "border-[#ffc300]/70 bg-white/[0.08] text-[#ffc300]"
            : "border-white/15 bg-white/[0.04] text-[#eef0f3] hover:border-white/30 hover:bg-white/[0.08]"
        }`}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 grid min-w-[18px] h-[18px] place-items-center rounded-full bg-[#ffc300] px-1 text-[10px] font-black text-[#06070a] shadow-sm">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2.5 w-80 sm:w-96 animate-[fade-up_0.16s_ease_both] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-[#131726]/98 to-[#090b10]/98 backdrop-blur-xl shadow-[0_24px_65px_rgba(0,0,0,0.8)] text-[#eef0f3]">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#ffc300]/15 px-2 py-0.5 text-[10px] font-bold text-[#ffc300]">
                  {unreadCount} new
                </span>
              )}
            </div>
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#c7dad9] hover:text-[#ffc300] transition cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark read</span>
              </button>
            )}
          </div>

          {perm === "default" && (
            <div className="border-b border-white/10 bg-[#192b88]/25 px-4 py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs text-[#c7dad9]">
                Get alerts in your browser &amp; phone bar
              </span>
              <button
                type="button"
                onClick={() => void requestAlerts()}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#ffc300] hover:bg-white text-[#06070a] px-3 py-1 text-[11px] font-bold transition cursor-pointer"
              >
                <BellRing className="h-3 w-3" />
                <span>Enable</span>
              </button>
            </div>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-white/10">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#9aa0a9]">
                No live notifications yet. Invites and match alerts will appear here.
              </div>
            ) : (
              notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.href || "/partner-finder?tab=requests"}
                  onClick={() => {
                    markAllRead();
                    setOpen(false);
                  }}
                  className={`block px-4 py-3 hover:bg-white/[0.05] transition-colors ${
                    !n.read ? "bg-[#ffc300]/[0.05]" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-white">{n.title}</p>
                    {!n.read && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#ffc300]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#c7dad9] leading-snug">
                    {n.message}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
