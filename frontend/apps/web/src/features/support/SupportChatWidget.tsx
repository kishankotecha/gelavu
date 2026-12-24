"use client";

import React, { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from "lucide-react";

const MASCOT_OPTIONS = [
  {
    id: "cyber",
    label: "Cyber Coach",
    src: "/images/support-bot/mascot-cyber-coach.jpg",
  },
  {
    id: "street",
    label: "Street Champ",
    src: "/images/support-bot/mascot-street-champ.jpg",
  },
  {
    id: "orb",
    label: "AI Orb",
    src: "/images/support-bot/mascot-ai-orb.jpg",
  },
] as const;
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";
import { getRealtimeSocket } from "@/lib/realtime";
import {
  backendApi,
  supportApi,
  type SupportTicketItem,
} from "@/lib/api";
import { Select } from "@/features/host/courts/Select";

interface BotMessage {
  id: string;
  sender: "USER" | "BOT";
  text: string;
  canEscalate?: boolean;
  sourceQuestion?: string;
}

const QUICK_PROMPTS: Record<"PLAYER" | "HOST", string[]> = {
  PLAYER: [
    "How does Gelavu Wallet refund work?",
    "Partner split UPI failed or cancelled",
    "How does Court QR & live scoring work?",
    "Tournament schedule or court delay",
  ],
  HOST: [
    "How do Host Studio, Public Circuit and Private Room work?",
    "When do Razorpay escrow payouts settle?",
    "Offline umpire scoring & QR transfer",
    "Need extra team/player slots",
  ],
};

export function SupportChatWidget({
  forcedRole,
}: {
  forcedRole?: "PLAYER" | "HOST";
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"BOT" | "TICKETS">("BOT");
  const [hasUnread, setHasUnread] = useState(false);
  const [mascotId, setMascotId] = useState<string>("cyber");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("gelavu_support_mascot");
      if (saved && MASCOT_OPTIONS.some((m) => m.id === saved)) {
        setMascotId(saved);
      }
    }
  }, []);

  const activeMascot =
    MASCOT_OPTIONS.find((m) => m.id === mascotId) ?? MASCOT_OPTIONS[0];

  const isBossOrUmpire =
    pathname?.startsWith("/boss") || pathname?.startsWith("/umpire");

  const roleSource: "PLAYER" | "HOST" =
    forcedRole || (pathname?.startsWith("/host") ? "HOST" : "PLAYER");

  // Query Bot state
  const [botInput, setBotInput] = useState("");
  const [botBusy, setBotBusy] = useState(false);
  const [botChat, setBotChat] = useState<BotMessage[]>([
    {
      id: "welcome",
      sender: "BOT",
      text:
        roleSource === "HOST"
          ? "Hi Host! Ask me about Host Studio, Public Circuit checkout, Private Room Pass, KYC, or Court QRs — or escalate straight to Boss Support (no email needed)."
          : "Hi! Ask me about Gelavu Wallet refunds, Split UPI, Court QRs, or matchday issues — or message a Tournament Host / Gelavu Support directly.",
    },
  ]);

  // Ticket creation & thread state
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [threadReply, setThreadReply] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);
  const [typingLabel, setTypingLabel] = useState<string | null>(null);

  const [tournaments, setTournaments] = useState<Array<{ id: string; title: string }>>([]);
  const [targetChannel, setTargetChannel] = useState<"GELAVU_SUPPORT" | "HOST_SUPPORT">(
    "GELAVU_SUPPORT"
  );
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = useCallback(async () => {
    if (!user) return;
    const res =
      roleSource === "HOST" ? await supportApi.hostTickets() : await supportApi.mine();
    if (res.ok && Array.isArray(res.data)) {
      setTickets(res.data);
    }
  }, [user, roleSource]);

  useEffect(() => {
    if (!user || isBossOrUmpire) return;
    const socket = getRealtimeSocket(user.role);
    const onNotif = (payload: { type?: string }) => {
      if (
        payload?.type === "SUPPORT_TICKET_REPLIED" ||
        payload?.type === "SUPPORT_TICKET_CREATED"
      ) {
        if (!open) setHasUnread(true);
        void loadTickets();
      }
    };
    socket.on("notification", onNotif);
    return () => {
      socket.off("notification", onNotif);
    };
  }, [user, isBossOrUmpire, open, loadTickets]);

  // Live 2-way WebSocket room for the currently open ticket
  useEffect(() => {
    if (!open || !activeTicketId || !user) return;
    const socket = getRealtimeSocket(user.role);
    socket.emit("join_support_ticket", activeTicketId);

    const onSupportMsg = (payload: {
      ticketId?: string;
      status?: SupportTicketItem["status"];
      messages?: SupportTicketItem["messages"];
    }) => {
      if (payload?.ticketId !== activeTicketId) return;
      setTypingLabel(null);
      setTickets((prev) =>
        prev.map((t) =>
          t.id === activeTicketId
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
      if (payload?.ticketId !== activeTicketId) return;
      if (!payload.isTyping) {
        setTypingLabel(null);
        return;
      }
      const role = payload.senderRole?.toUpperCase();
      const who =
        role === "BOSS"
          ? "Gelavu"
          : role === "HOST"
            ? "Host"
            : payload.senderName || "Player";
      setTypingLabel(`${who} is typing...`);
    };

    socket.on("support_message", onSupportMsg);
    socket.on("support_typing", onTyping);

    return () => {
      socket.emit("leave_support_ticket", activeTicketId);
      socket.off("support_message", onSupportMsg);
      socket.off("support_typing", onTyping);
      setTypingLabel(null);
    };
  }, [open, activeTicketId, user]);

  useEffect(() => {
    if (!open || !user) return;
    setHasUnread(false);
    void loadTickets();
    if (roleSource === "PLAYER" && tournaments.length === 0) {
      backendApi.listTournaments().then((list) => {
        if (Array.isArray(list)) {
          setTournaments(
            list.slice(0, 15).map((t) => ({
              id: String(t.id),
              title: String(t.title),
            }))
          );
        }
      });
    }
  }, [open, user, roleSource, loadTickets, tournaments.length]);

  if (isBossOrUmpire || !user) {
    return null;
  }

  const askBot = async (question: string) => {
    const clean = question.trim();
    if (!clean || botBusy) return;
    setBotChat((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "USER", text: clean },
    ]);
    setBotInput("");
    setBotBusy(true);
    const res = await supportApi.askBot(clean, roleSource);
    setBotBusy(false);

    setBotChat((prev) => [
      ...prev,
      {
        id: `b-${Date.now()}`,
        sender: "BOT",
        text:
          res.ok && res.data?.reply
            ? res.data.reply
            : "I can connect this straight to Gelavu Support — tap 'Escalate to Live Ticket' below!",
        canEscalate: res.ok && res.data ? res.data.canEscalate : true,
        sourceQuestion: clean,
      },
    ]);
  };

  const escalateFromBot = (sourceQuestion?: string) => {
    if (sourceQuestion) {
      setSubject(sourceQuestion.slice(0, 80));
      setMessage(sourceQuestion);
    }
    setActiveTicketId(null);
    setTab("TICKETS");
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    const res = await supportApi.createTicket({
      roleSource,
      targetChannel: roleSource === "HOST" ? "GELAVU_SUPPORT" : targetChannel,
      tournamentId:
        targetChannel === "HOST_SUPPORT" && selectedTournamentId
          ? selectedTournamentId
          : null,
      subject: subject.trim(),
      message: message.trim(),
    });
    setSubmitting(false);

    if (!res.ok || !res.data) {
      showToast(res.error || "Could not submit support ticket.", "error");
      return;
    }

    showToast(
      targetChannel === "HOST_SUPPORT"
        ? "Sent live to Tournament Host & Gelavu Boss!"
        : "Sent live to Gelavu Boss Support!",
      "success"
    );
    setSubject("");
    setMessage("");
    await loadTickets();
    setActiveTicketId(res.data.id);
  };

  const handleSendThreadReply = async (
    ticketId: string,
    resolve = false
  ) => {
    const clean = threadReply.trim();
    if (!clean && !resolve) return;
    setReplyBusy(true);
    const res = await supportApi.reply(ticketId, {
      text: clean || "Marked resolved.",
      status: resolve ? "RESOLVED" : undefined,
    });
    setReplyBusy(false);
    if (!res.ok) {
      showToast(res.error || "Could not send reply.", "error");
      return;
    }
    setThreadReply("");
    await loadTickets();
  };

  const activeTicket = activeTicketId
    ? tickets.find((t) => t.id === activeTicketId) ?? null
    : null;

  return (
    <>
      {/* Floating Support Launcher */}
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setHasUnread(false);
        }}
        aria-label="Open Gelavu Support & Query Bot"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#0A0A0A] pl-1.5 pr-4 py-1.5 text-xs font-black text-white shadow-2xl border border-white/15 hover:bg-zinc-900 transition-transform hover:scale-105 cursor-pointer"
      >
        <span className="relative">
          <img
            src={activeMascot.src}
            alt={activeMascot.label}
            className="h-9 w-9 rounded-full object-cover ring-2 ring-[#FF5A47]"
          />
          <span
            className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-[#0A0A0A] ${
              hasUnread ? "bg-[#FF5A47] animate-ping" : "bg-[#3BF0B0]"
            }`}
          />
        </span>
        <span className="hidden sm:inline">Ask Gelavu</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-end bg-black/45 sm:p-5 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full sm:w-[440px] h-[85vh] sm:h-[640px] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] border border-[#E4E4E7] bg-white shadow-2xl">
            {/* Header */}
            <div className="bg-[#0A0A0A] px-5 py-4 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={activeMascot.src}
                  alt={activeMascot.label}
                  className="h-11 w-11 rounded-2xl object-cover ring-2 ring-[#FF5A47]"
                />
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#3BF0B0]">
                    {roleSource === "HOST" ? "Host Support Desk" : "Player Support Desk"}
                  </p>
                  <h2 className="text-sm font-black">Gelavu Live Copilot</h2>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {MASCOT_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    title={`Switch avatar: ${m.label}`}
                    onClick={() => {
                      setMascotId(m.id);
                      if (typeof window !== "undefined") {
                        localStorage.setItem("gelavu_support_mascot", m.id);
                      }
                    }}
                    className={`h-6 w-6 overflow-hidden rounded-full border transition-transform cursor-pointer ${
                      mascotId === m.id
                        ? "border-[#3BF0B0] scale-110"
                        : "border-white/25 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={m.src} alt={m.label} className="h-full w-full object-cover" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close support chat"
                  className="ml-1 grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-2 gap-1 bg-[#F6F6F4] p-1.5 border-b border-[#E4E4E7]">
              <button
                type="button"
                onClick={() => setTab("BOT")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold cursor-pointer ${
                  tab === "BOT" ? "bg-[#0A0A0A] text-white" : "text-[#3F3F46]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#3BF0B0]" />
                Query Bot
              </button>
              <button
                type="button"
                onClick={() => setTab("TICKETS")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold cursor-pointer ${
                  tab === "TICKETS" ? "bg-[#0A0A0A] text-white" : "text-[#3F3F46]"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#FF5A47]" />
                Live Tickets ({tickets.length})
              </button>
            </div>

            {tab === "BOT" ? (
              <>
                <div className="flex-1 overflow-y-auto bg-[#F6F6F4] p-4 space-y-3">
                  {botChat.map((m) => (
                    <div key={m.id} className="space-y-1.5">
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 text-xs font-medium leading-relaxed max-w-[88%] ${
                          m.sender === "USER"
                            ? "ml-auto bg-[#0A0A0A] text-white rounded-br-sm"
                            : "bg-white border border-[#E4E4E7] text-[#0A0A0A] rounded-bl-sm"
                        }`}
                      >
                        {m.text}
                      </div>
                      {m.sender === "BOT" && m.canEscalate && (
                        <button
                          type="button"
                          onClick={() => escalateFromBot(m.sourceQuestion)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FFF7F5] border border-[#FF5A47]/30 px-3 py-1 text-[11px] font-extrabold text-[#FF5A47] hover:bg-[#FF5A47] hover:text-white transition-colors cursor-pointer"
                        >
                          Escalate this to Live Ticket →
                        </button>
                      )}
                    </div>
                  ))}

                  <div className="pt-2 space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#6B6B70]">
                      Quick Topics
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_PROMPTS[roleSource].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void askBot(q)}
                          className="rounded-full border border-[#E4E4E7] bg-white px-3 py-1.5 text-[11px] font-bold text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#E4E4E7] bg-white p-3 space-y-2">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void askBot(botInput);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={botInput}
                      onChange={(e) => setBotInput(e.target.value)}
                      placeholder="Ask any question..."
                      className="flex-1 h-10 rounded-xl border border-[#E4E4E7] bg-[#F6F6F4] px-3 text-xs font-medium text-[#0A0A0A] focus:bg-white focus:border-[#0A0A0A] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={botBusy || !botInput.trim()}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0A0A0A] text-white disabled:opacity-40 cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() => escalateFromBot()}
                    className="w-full rounded-xl bg-[#FFF7F5] border border-[#FF5A47]/30 py-2 text-xs font-extrabold text-[#FF5A47] hover:bg-[#FF5A47] hover:text-white transition-colors cursor-pointer"
                  >
                    Need human help? Raise Live Ticket (Notifies Boss instantly)
                  </button>
                </div>
              </>
            ) : activeTicket ? (
              /* Full 2-Way Ticket Thread View */
              <div className="flex-1 flex flex-col bg-[#F6F6F4] overflow-hidden">
                <div className="bg-white border-b border-[#E4E4E7] px-4 py-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTicketId(null)}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0A0A0A] hover:text-[#FF5A47] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    All Tickets
                  </button>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                      activeTicket.status === "RESOLVED"
                        ? "bg-[#E9FFF7] text-[#087A58]"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {activeTicket.status.replace("_", " ")}
                  </span>
                </div>

                <div className="px-4 py-2.5 bg-white/80 border-b border-[#E4E4E7]">
                  <p className="text-xs font-black text-[#0A0A0A]">{activeTicket.subject}</p>
                  {activeTicket.tournamentTitle && (
                    <p className="text-[11px] font-semibold text-[#3F3F46]">
                      Event: {activeTicket.tournamentTitle}
                    </p>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {activeTicket.messages.map((m) => {
                    const isMine =
                      (roleSource === "HOST" && m.senderRole === "HOST") ||
                      (roleSource === "PLAYER" && m.senderRole === "PLAYER");
                    return (
                      <div
                        key={m.id}
                        className={`rounded-2xl px-3.5 py-2.5 text-xs max-w-[88%] ${
                          isMine
                            ? "ml-auto bg-[#0A0A0A] text-white rounded-br-sm"
                            : "bg-white border border-[#E4E4E7] text-[#0A0A0A] rounded-bl-sm"
                        }`}
                      >
                        <p className="text-[10px] font-black opacity-75">
                          {m.senderName} ({m.senderRole})
                        </p>
                        <p className="mt-0.5 font-medium leading-relaxed">{m.text}</p>
                      </div>
                    );
                  })}
                  {typingLabel && (
                    <p className="text-[11px] font-bold text-[#087A58] animate-pulse px-1">
                      {typingLabel}
                    </p>
                  )}
                </div>

                <div className="border-t border-[#E4E4E7] bg-white p-3 space-y-2">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (user) {
                        getRealtimeSocket(user.role).emit("support_typing", {
                          ticketId: activeTicket.id,
                          senderName: roleSource === "HOST" ? "Host" : user.name || "Player",
                          senderRole: roleSource,
                          isTyping: false,
                        });
                      }
                      void handleSendThreadReply(activeTicket.id, false);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={threadReply}
                      onChange={(e) => {
                        setThreadReply(e.target.value);
                        if (user) {
                          getRealtimeSocket(user.role).emit("support_typing", {
                            ticketId: activeTicket.id,
                            senderName: roleSource === "HOST" ? "Host" : user.name || "Player",
                            senderRole: roleSource,
                            isTyping: e.target.value.trim().length > 0,
                          });
                        }
                      }}
                      placeholder="Write a live reply..."
                      className="flex-1 h-10 rounded-xl border border-[#E4E4E7] bg-[#F6F6F4] px-3 text-xs font-medium text-[#0A0A0A] focus:bg-white focus:border-[#0A0A0A] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={replyBusy || !threadReply.trim()}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FF5A47] text-white disabled:opacity-40 cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                  {roleSource === "HOST" && activeTicket.status !== "RESOLVED" && (
                    <button
                      type="button"
                      disabled={replyBusy}
                      onClick={() => void handleSendThreadReply(activeTicket.id, true)}
                      className="w-full rounded-xl bg-[#E9FFF7] border border-[#3BF0B0]/50 py-1.5 text-[11px] font-extrabold text-[#087A58] cursor-pointer"
                    >
                      Mark Issue Resolved
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto bg-[#F6F6F4] p-4 space-y-4">
                <form
                  onSubmit={handleCreateTicket}
                  className="rounded-2xl border border-[#E4E4E7] bg-white p-4 space-y-3"
                >
                  <p className="text-xs font-black text-[#0A0A0A]">
                    {roleSource === "HOST"
                      ? "Message Gelavu Boss Support"
                      : "Raise a Live Issue (No Email Needed)"}
                  </p>

                  {roleSource === "PLAYER" && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTargetChannel("GELAVU_SUPPORT")}
                        className={`rounded-xl py-2 text-[11px] font-extrabold border cursor-pointer ${
                          targetChannel === "GELAVU_SUPPORT"
                            ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                            : "border-[#E4E4E7] bg-[#F6F6F4] text-[#3F3F46]"
                        }`}
                      >
                        Gelavu Support
                      </button>
                      <button
                        type="button"
                        onClick={() => setTargetChannel("HOST_SUPPORT")}
                        className={`rounded-xl py-2 text-[11px] font-extrabold border cursor-pointer ${
                          targetChannel === "HOST_SUPPORT"
                            ? "border-[#FF5A47] bg-[#FF5A47] text-white"
                            : "border-[#E4E4E7] bg-[#F6F6F4] text-[#3F3F46]"
                        }`}
                      >
                        Tournament Host
                      </button>
                    </div>
                  )}

                  {roleSource === "PLAYER" && targetChannel === "HOST_SUPPORT" && tournaments.length > 0 && (
                    <Select
                      label="Select tournament"
                      size="compact"
                      value={selectedTournamentId}
                      onChange={setSelectedTournamentId}
                      options={[
                        { value: "", label: "Select tournament (optional)" },
                        ...tournaments.map((t) => ({ value: t.id, label: t.title })),
                      ]}
                    />
                  )}

                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Short subject (e.g. Refund pending / Court delay)"
                    className="w-full h-9 rounded-xl border border-[#E4E4E7] bg-[#F6F6F4] px-3 text-xs font-semibold text-[#0A0A0A]"
                  />

                  <textarea
                    rows={2}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe what happened..."
                    className="w-full rounded-xl border border-[#E4E4E7] bg-[#F6F6F4] p-2.5 text-xs font-medium text-[#0A0A0A]"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-10 rounded-xl bg-[#FF5A47] hover:bg-[#e94b39] text-xs font-black text-white cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? "Sending Live..." : "Send Live Ticket"}
                  </button>
                </form>

                {/* Ticket History */}
                <div className="space-y-2.5">
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#6B6B70]">
                    Your Tickets ({tickets.length}) — Tap to reply
                  </p>
                  {tickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTicketId(t.id)}
                      className="w-full text-left rounded-2xl border border-[#E4E4E7] bg-white hover:border-[#0A0A0A] p-3.5 space-y-2 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#0A0A0A] truncate">
                          {t.subject}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase shrink-0 ${
                            t.status === "RESOLVED"
                              ? "bg-[#E9FFF7] text-[#087A58]"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {t.status === "RESOLVED" && <CheckCircle2 className="h-3 w-3" />}
                          {t.status}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {t.messages.slice(-1).map((m) => (
                          <p key={m.id} className="text-[11px] text-[#3F3F46] truncate">
                            <strong className="text-[#0A0A0A]">{m.senderName}:</strong> {m.text}
                          </p>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
