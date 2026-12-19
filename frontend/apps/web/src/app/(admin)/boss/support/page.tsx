"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, LifeBuoy, Send, Sparkles } from "lucide-react";
import { supportApi, type SupportTicketItem } from "@/lib/api";
import { getRealtimeSocket } from "@/lib/realtime";
import { useToast } from "@/components/ui/toast";
import { AdminPageShell } from "@/components/layout/DashboardTypography";
import { BossCommandHeader } from "@/features/admin/BossCommandHeader";

export default function BossSupportPage() {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<"ALL" | "PLAYER" | "HOST">("ALL");
  const [channelFilter, setChannelFilter] = useState<"ALL" | "GELAVU_SUPPORT" | "HOST_SUPPORT">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "IN_PROGRESS" | "RESOLVED">("ALL");
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});
  const [typingByTicket, setTypingByTicket] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    const res = await supportApi.bossList({
      role: roleFilter,
      channel: channelFilter,
      status: statusFilter,
    });
    if (res.ok && Array.isArray(res.data)) setTickets(res.data);
    setLoading(false);
  }, [roleFilter, channelFilter, statusFilter]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    const socket = getRealtimeSocket("ADMIN");
    const onNotif = (payload: { type?: string }) => {
      if (
        payload?.type === "SUPPORT_TICKET_CREATED" ||
        payload?.type === "SUPPORT_TICKET_REPLIED"
      ) {
        void loadTickets();
      }
    };
    socket.on("notification", onNotif);
    return () => {
      socket.off("notification", onNotif);
    };
  }, [loadTickets]);

  useEffect(() => {
    if (tickets.length === 0) return;
    const socket = getRealtimeSocket("ADMIN");
    tickets.forEach((t) => socket.emit("join_support_ticket", t.id));

    const onSupportMsg = (payload: {
      ticketId?: string;
      status?: SupportTicketItem["status"];
      messages?: SupportTicketItem["messages"];
    }) => {
      if (!payload?.ticketId) return;
      setTypingByTicket((prev) => {
        const next = { ...prev };
        delete next[payload.ticketId!];
        return next;
      });
      setTickets((prev) =>
        prev.map((t) =>
          t.id === payload.ticketId
            ? {
                ...t,
                status: payload.status ?? t.status,
                messages: payload.messages ?? t.messages,
              }
            : t
        )
      );
    };

    const onTyping = (payload: {
      ticketId?: string;
      senderName?: string;
      senderRole?: string;
      isTyping?: boolean;
    }) => {
      if (!payload?.ticketId) return;
      setTypingByTicket((prev) => {
        const next = { ...prev };
        if (!payload.isTyping) {
          delete next[payload.ticketId!];
        } else {
          const role = payload.senderRole?.toUpperCase();
          const who =
            role === "BOSS"
              ? "Gelavu"
              : role === "HOST"
                ? "Host"
                : payload.senderName || "Player";
          next[payload.ticketId!] = `${who} is typing...`;
        }
        return next;
      });
    };

    socket.on("support_message", onSupportMsg);
    socket.on("support_typing", onTyping);

    return () => {
      tickets.forEach((t) => socket.emit("leave_support_ticket", t.id));
      socket.off("support_message", onSupportMsg);
      socket.off("support_typing", onTyping);
    };
  }, [tickets.map((t) => t.id).join(",")]);

  const handleReply = async (
    ticket: SupportTicketItem,
    resolve = false
  ) => {
    const text = (replyDraft[ticket.id] || "").trim();
    if (!text && !resolve) return;
    setBusyId(ticket.id);
    const res = await supportApi.reply(ticket.id, {
      text: text || "Resolved by Gelavu Boss Support.",
      status: resolve ? "RESOLVED" : "IN_PROGRESS",
    });
    setBusyId(null);
    if (!res.ok) {
      showToast("Could not send reply.", "error");
      return;
    }
    setReplyDraft((prev) => ({ ...prev, [ticket.id]: "" }));
    showToast(
      resolve ? "Ticket resolved & user notified live!" : "Reply sent live via WebSocket!",
      "success"
    );
    await loadTickets();
  };

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const hostIssuesCount = tickets.filter((t) => t.roleSource === "HOST").length;
  const playerToHostCount = tickets.filter((t) => t.targetChannel === "HOST_SUPPORT").length;

  return (
    <AdminPageShell>
      <BossCommandHeader
        eyebrow="Live Support & Escalations"
        title="Support Desk"
        subtitle="Zero-email live support inbox. Monitor Player → Gelavu, Player → Host, and Host → Gelavu tickets with instant WebSocket replies."
        icon={<LifeBuoy className="h-5 w-5" />}
        metrics={[
          { label: "Open", value: openCount, flap: true, accent: "coral" },
          { label: "Host Tickets", value: hostIssuesCount, flap: true },
          { label: "Player→Host", value: playerToHostCount, flap: true, accent: "mint" },
        ]}
        onRefresh={() => void loadTickets()}
        refreshing={loading}
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E4E7] bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "PLAYER", "HOST"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                roleFilter === r ? "bg-[#0A0A0A] text-white" : "bg-[#F6F6F4] text-[#3F3F46]"
              }`}
            >
              {r === "ALL" ? "All Senders" : `${r}s`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: "ALL", label: "All Channels" },
              { key: "GELAVU_SUPPORT", label: "To Gelavu" },
              { key: "HOST_SUPPORT", label: "Player → Host" },
            ] as const
          ).map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setChannelFilter(c.key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                channelFilter === c.key ? "bg-[#FF5A47] text-white" : "bg-[#F6F6F4] text-[#3F3F46]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "OPEN", "IN_PROGRESS", "RESOLVED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                statusFilter === st ? "bg-[#087A58] text-white" : "bg-[#F6F6F4] text-[#3F3F46]"
              }`}
            >
              {st.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Ticket List */}
      <div className="space-y-4">
        {loading && tickets.length === 0 ? (
          <div className="rounded-[24px] border border-[#E4E4E7] bg-white p-10 text-center text-xs text-[#6B6B70]">
            Loading live support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-[24px] border border-[#E4E4E7] bg-white p-10 text-center text-xs font-semibold text-[#6B6B70]">
            No support tickets match these filters.
          </div>
        ) : (
          tickets.map((t) => (
            <article
              key={t.id}
              className="rounded-[24px] border-2 border-[#E4E4E7] bg-white p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[10px] font-black uppercase ${
                        t.roleSource === "HOST"
                          ? "bg-[#FF5A47]/15 text-[#FF5A47]"
                          : "bg-[#0A0A0A] text-white"
                      }`}
                    >
                      {t.roleSource}
                    </span>
                    <span className="rounded-lg border border-[#E4E4E7] bg-[#F6F6F4] px-2.5 py-0.5 text-[10px] font-black uppercase">
                      {t.targetChannel === "HOST_SUPPORT" ? "Player → Host" : "To Gelavu Boss"}
                    </span>
                    {t.tournamentTitle && (
                      <span className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[10px] font-bold text-sky-900">
                        {t.tournamentTitle}
                        {t.hostName ? ` · Host: ${t.hostName}` : ""}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-black text-[#0A0A0A]">{t.subject}</h3>
                  <p className="text-xs font-medium text-[#3F3F46]">
                    From <strong>{t.userName}</strong> ({t.userEmail})
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-black uppercase ${
                    t.status === "RESOLVED"
                      ? "bg-[#E9FFF7] text-[#087A58]"
                      : t.status === "IN_PROGRESS"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {t.status.replace("_", " ")}
                </span>
              </div>

              {/* Message Thread */}
              <div className="space-y-2 rounded-2xl bg-[#F6F6F4] p-3.5 border border-[#E4E4E7]">
                {t.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl px-3.5 py-2.5 text-xs ${
                      m.senderRole === "BOSS"
                        ? "bg-[#0A0A0A] text-white ml-6"
                        : "bg-white border border-[#E4E4E7] text-[#0A0A0A] mr-6"
                    }`}
                  >
                    <p className="font-black text-[11px] opacity-80">
                      {m.senderName} ({m.senderRole})
                    </p>
                    <p className="mt-0.5 font-medium">{m.text}</p>
                  </div>
                ))}
                {typingByTicket[t.id] && (
                  <p className="text-[11px] font-bold text-[#087A58] animate-pulse px-1">
                    {typingByTicket[t.id]}
                  </p>
                )}
              </div>

              {/* Boss Reply Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={replyDraft[t.id] || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReplyDraft((prev) => ({ ...prev, [t.id]: val }));
                    getRealtimeSocket("ADMIN").emit("support_typing", {
                      ticketId: t.id,
                      senderName: "Gelavu",
                      senderRole: "BOSS",
                      isTyping: val.trim().length > 0,
                    });
                  }}
                  placeholder="Write live reply (streams instantly via WebSocket)..."
                  className="flex-1 h-10 rounded-xl border border-[#E4E4E7] bg-[#F6F6F4] px-3.5 text-xs font-medium text-[#0A0A0A] focus:bg-white focus:border-[#0A0A0A] focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={async () => {
                      setBusyId(t.id);
                      const res = await supportApi.aiDraft(t.id);
                      setBusyId(null);
                      if (res.ok && res.data?.draft) {
                        setReplyDraft((prev) => ({ ...prev, [t.id]: res.data!.draft }));
                      }
                    }}
                    className="inline-flex items-center gap-1.5 h-10 rounded-xl border border-[#FF5A47]/30 bg-[#FFF7F5] px-3 text-xs font-extrabold text-[#FF5A47] hover:bg-[#FF5A47] hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Draft
                  </button>
                  <button
                    type="button"
                    disabled={busyId === t.id || !(replyDraft[t.id] || "").trim()}
                    onClick={() => {
                      getRealtimeSocket("ADMIN").emit("support_typing", {
                        ticketId: t.id,
                        senderName: "Gelavu",
                        senderRole: "BOSS",
                        isTyping: false,
                      });
                      void handleReply(t, false);
                    }}
                    className="inline-flex items-center gap-1.5 h-10 rounded-xl bg-[#0A0A0A] px-4 text-xs font-extrabold text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Reply
                  </button>
                  {t.status !== "RESOLVED" && (
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => void handleReply(t, true)}
                      className="inline-flex items-center gap-1.5 h-10 rounded-xl bg-[#087A58] px-4 text-xs font-extrabold text-white disabled:opacity-40 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </AdminPageShell>
  );
}
