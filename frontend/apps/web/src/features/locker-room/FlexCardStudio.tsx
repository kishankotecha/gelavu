"use client";

import React, { useState } from "react";
import { Download, Flame, Share2, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/toast";

interface FlexCardStudioProps {
  homeTurf: string;
  respectCount: number;
}

export function FlexCardStudio({ homeTurf, respectCount }: FlexCardStudioProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [theme, setTheme] = useState<"obsidian" | "coral" | "emerald">("obsidian");
  const [downloading, setDownloading] = useState(false);

  const playerName = user?.name || "Gelavu Athlete";
  const elo = user?.rating || 1420;
  const city = user?.city || "Bengaluru";

  const themes = {
    obsidian: {
      bg: "bg-[#0A0A0A] text-white",
      accent: "text-[#3BF0B0]",
      pill: "bg-white/10 text-white border-white/15",
      canvasBg: "#0A0A0A",
      canvasAccent: "#3BF0B0",
      canvasSub: "#FF5A47",
    },
    coral: {
      bg: "bg-[#FF5A47] text-white",
      accent: "text-[#0A0A0A]",
      pill: "bg-black/15 text-white border-white/25",
      canvasBg: "#FF5A47",
      canvasAccent: "#FFFFFF",
      canvasSub: "#0A0A0A",
    },
    emerald: {
      bg: "bg-[#087A58] text-white",
      accent: "text-[#3BF0B0]",
      pill: "bg-black/15 text-white border-white/25",
      canvasBg: "#087A58",
      canvasAccent: "#3BF0B0",
      canvasSub: "#FFFFFF",
    },
  }[theme];

  const renderCanvasBlob = async (): Promise<Blob | null> => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Background
    ctx.fillStyle = themes.canvasBg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle court lines
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 6;
    ctx.strokeRect(70, 70, 940, 1210);
    ctx.beginPath();
    ctx.moveTo(70, 675);
    ctx.lineTo(1010, 675);
    ctx.stroke();

    // Brand badge
    ctx.fillStyle = themes.canvasAccent;
    ctx.font = "900 34px system-ui, sans-serif";
    ctx.fillText("GELAVU · LOCKER ROOM", 110, 160);

    // Player Name
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 84px system-ui, sans-serif";
    ctx.fillText(playerName.slice(0, 22), 110, 340);

    // Turf & City
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "700 40px system-ui, sans-serif";
    ctx.fillText(`${homeTurf} · ${city}`, 110, 415);

    // ELO Box
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(110, 520, 410, 260);
    ctx.fillStyle = themes.canvasAccent;
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.fillText("OFFICIAL ELO", 145, 585);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 110px system-ui, sans-serif";
    ctx.fillText(String(elo), 145, 725);

    // Respect Box
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(560, 520, 410, 260);
    ctx.fillStyle = themes.canvasAccent;
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.fillText("RESPECT CALLS", 595, 585);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 110px system-ui, sans-serif";
    ctx.fillText(String(respectCount), 595, 725);

    // Footer CTA
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 36px system-ui, sans-serif";
    ctx.fillText("VERIFIED FAIR-PLAY ATHLETE", 110, 1130);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "600 30px system-ui, sans-serif";
    ctx.fillText("Challenge me on gelavu.in", 110, 1190);

    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  };

  const handleDownload = async () => {
    setDownloading(true);
    const blob = await renderCanvasBlob();
    setDownloading(false);
    if (!blob) {
      showToast("Could not generate card image.", "error");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gelavu-flex-${playerName.toLowerCase().replace(/\s+/g, "-")}.png`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Flex Card downloaded! Ready for IG Story or WhatsApp Status.", "success");
  };

  const handleWhatsAppShare = async () => {
    const shareText = `🏆 ${playerName} · ${elo} ELO (${homeTurf}, ${city}) on Gelavu!\n${respectCount} Verified Fair-Play Respect calls.\nThink you can take our turf? Join on Gelavu!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${playerName} · Gelavu Flex Card`, text: shareText });
        return;
      } catch {
        // fallback to WhatsApp URL
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="rounded-[24px] border border-white/15 bg-[#0d1016]/90 backdrop-blur-sm p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#ffc300]">
            <Sparkles className="h-3.5 w-3.5" />
            Viral Flex Card
          </span>
          <h3 className="text-lg font-bold text-[#eef0f3]">
            Share your Player Card
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          {(["obsidian", "coral", "emerald"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              aria-label={`Select ${t} theme`}
              className={`h-6 w-6 rounded-full border-2 transition-transform cursor-pointer ${
                t === "obsidian"
                  ? "bg-[#0A0A0A]"
                  : t === "coral"
                    ? "bg-[#FF5A47]"
                    : "bg-[#087A58]"
              } ${theme === t ? "scale-110 border-[#0A0A0A] ring-2 ring-[#0A0A0A]/25" : "border-white"}`}
            />
          ))}
        </div>
      </div>

      {/* Live Card Preview */}
      <div className={`relative overflow-hidden rounded-2xl p-5 shadow-md ${themes.bg}`}>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[11px] font-black uppercase tracking-[0.14em] ${themes.accent}`}>
            Gelavu Verified
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${themes.pill}`}>
            <Flame className="h-3 w-3" />
            {homeTurf}
          </span>
        </div>

        <div className="mt-4">
          <p className="text-xl font-black tracking-tight">{playerName}</p>
          <p className="text-xs opacity-80 font-medium">{city} · Active Competitor</p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
              Official ELO
            </p>
            <p className="text-2xl font-black tabular-nums mt-0.5">{elo}</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
              Respect Calls
            </p>
            <p className="text-2xl font-black tabular-nums mt-0.5">{respectCount}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-[11px] font-bold opacity-85">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Fair-Play Tracked
          </span>
          <span className="inline-flex items-center gap-1">
            <Trophy className="h-3.5 w-3.5" />
            Turf Ranked
          </span>
        </div>
      </div>

      {/* 1-Tap Share Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={downloading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-[#eef0f3] transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>{downloading ? "Saving..." : "Download Story"}</span>
        </button>
        <button
          type="button"
          onClick={() => void handleWhatsAppShare()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#ffc300] hover:bg-white text-xs font-bold text-[#06070a] transition-colors cursor-pointer"
        >
          <Share2 className="h-4 w-4" />
          <span>WhatsApp / Share</span>
        </button>
      </div>
    </div>
  );
}
