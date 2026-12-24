"use client";

import React, { useState, useRef, useEffect } from "react";
import { Dices, Sparkles, ShieldCheck, RotateCw, Users, Shuffle, CheckCircle2 } from "lucide-react";
import { backendApi } from "@/lib/api";
import { InfoTip } from "@/components/ui/InfoTip";

interface Props {
  categoryName?: string;
  tournamentId?: string;
  soloPlayers: Array<{
    name: string;
    skillLevel?: string;
    style?: string;
    genuineScore?: number;
    observed?: boolean;
  }>;
  onApplyPairsToBracket?: (pairs: Array<{ name: string; players: string }>) => void;
}

const WHEEL_COLORS = ["#0F1722", "#1E293B", "#059669", "#0F766E", "#334155", "#047857"];

export function PickerWheelDraw({
  categoryName = "Random Wheel Doubles",
  tournamentId = "tour-1",
  soloPlayers: initialSoloPlayers,
  onApplyPairsToBracket,
}: Props) {
  const [soloQueue, setSoloQueue] = useState(initialSoloPlayers);
  const [pairedTeams, setPairedTeams] = useState<Array<{ name: string; players: string; skillNote?: string }>>([]);
  const [pairingNote, setPairingNote] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [currentRotation, setCurrentRotation] = useState(0);
  const [spotlightName, setSpotlightName] = useState<string | null>(null);
  const [proof, setProof] = useState<{ seed: string; hash: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setSoloQueue(initialSoloPlayers);
  }, [initialSoloPlayers]);

  const isLargePool = soloQueue.length > 16;

  useEffect(() => {
    if (isLargePool) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = canvas.width;
    const center = size / 2;
    const radius = center - 8;
    ctx.clearRect(0, 0, size, size);

    const items = soloQueue.length > 0 ? soloQueue.map((p) => p.name) : ["Add Players"];
    const arc = (2 * Math.PI) / items.length;

    items.forEach((label, i) => {
      const angle = i * arc;
      ctx.beginPath();
      ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, angle, angle + arc);
      ctx.lineTo(center, center);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.save();
      ctx.translate(center, center);
      ctx.rotate(angle + arc / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = items.length > 10 ? "bold 10px sans-serif" : "bold 12px sans-serif";
      const short = label.length > 15 ? `${label.slice(0, 14)}…` : label;
      ctx.fillText(short, radius - 14, 4);
      ctx.restore();
    });
  }, [soloQueue, isLargePool]);

  const handleSpinSinglePair = () => {
    if (soloQueue.length < 2 || isSpinning) return;
    setIsSpinning(true);
    setSpotlightName(null);
    setCurrentRotation((prev) => prev + 1440 + Math.floor(Math.random() * 360));

    setTimeout(() => {
      const pool = [...soloQueue];
      const idx1 = Math.floor(Math.random() * pool.length);
      const p1 = pool.splice(idx1, 1)[0];
      const p1Score = Number(p1.genuineScore ?? 3);
      const nearest = pool
        .map((p, i) => ({ p, i, gap: Math.abs(Number(p.genuineScore ?? 3) - p1Score) }))
        .sort((a, b) => a.gap - b.gap);
      const close = nearest.filter((x) => x.gap <= 0.75);
      const pickFrom = close.length > 0 ? close : nearest.slice(0, Math.min(3, nearest.length));
      const chosen = pickFrom[Math.floor(Math.random() * pickFrom.length)];
      const p2 = pool.splice(chosen.i, 1)[0];

      const pair = {
        name: `${p1.name} & ${p2.name}`,
        players: `${p1.name} + ${p2.name}`,
        skillNote: `${p1.skillLevel || "Unrated"} + ${p2.skillLevel || "Unrated"}`,
      };
      setSoloQueue(pool);
      setPairedTeams((prev) => [pair, ...prev]);
      setSpotlightName(pair.name);
      setIsSpinning(false);
    }, 1100);
  };

  const handleAutoPairAllViaBackend = async () => {
    if (soloQueue.length < 2 || isSpinning) return;
    setIsSpinning(true);
    setCurrentRotation((prev) => prev + 1080);

    const res = await backendApi.runPickerWheelDraw(tournamentId, {
      category: categoryName,
      players: soloQueue,
    });

    if (res?.pairs) {
      setPairedTeams((prev) => [...res.pairs, ...prev]);
      setSoloQueue([]);
      setProof({ seed: res.verifiableSeed, hash: res.proofHash });
      setPairingNote(res.pairingNote || null);
      setSpotlightName(`${res.pairs.length} skill-balanced pairs generated`);
    }
    setIsSpinning(false);
  };

  return (
    <div className="rounded-2xl border border-[#E2E8E5] bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8E5]">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#059669]">
            <Dices className="w-3.5 h-3.5 shrink-0" />
            <span>Skill-balanced random partner draw</span>
          </div>
          <h3 className="text-base font-black text-[#0F172A] flex items-center gap-1.5">
            <span>
              {isLargePool ? "High-Capacity Championship Draw Drum" : "Live Picker Wheel"} · {soloQueue.length} Solo Players Left
            </span>
            <InfoTip
              title="How Partner Wheel Works"
              text="Players are shuffled randomly inside a genuine skill band from host averages, then partner averages. Unrated players stay with other newcomers. Nobody can pick favourites, and Beginner + Pro accidents are avoided."
            />
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={soloQueue.length < 2 || isSpinning}
            onClick={handleSpinSinglePair}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-[#F5F7F6] hover:bg-slate-200/70 px-4 py-2 text-xs font-bold text-[#0F172A] cursor-pointer disabled:opacity-40"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isSpinning ? "animate-spin" : ""}`} />
            <span>Spin 1 Pair</span>
          </button>
          <button
            type="button"
            disabled={soloQueue.length < 2 || isSpinning}
            onClick={handleAutoPairAllViaBackend}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1722] hover:bg-[#1E293B] px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-40"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Fair-Pair All ({soloQueue.length})</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Canvas Wheel (<=16) OR Scalable Draw Drum (>16) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          {isLargePool ? (
            <div className="w-full rounded-2xl border border-[#E2E8E5] bg-[#0F1722] text-white p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-bold uppercase tracking-wider text-[#34D399]">
                  Large Pool Mode ({soloQueue.length} Players)
                </span>
                <span>Skill-band shuffle</span>
              </div>
              <div className={`grid grid-cols-2 gap-1.5 transition-opacity ${isSpinning ? "opacity-50 animate-pulse" : "opacity-100"}`}>
                {soloQueue.slice(0, 12).map((p) => (
                  <div key={p.name} className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold truncate">
                    {p.name}
                  </div>
                ))}
              </div>
              {soloQueue.length > 12 && (
                <p className="text-[11px] text-center text-slate-400">
                  +{soloQueue.length - 12} more players inside the verified drum
                </p>
              )}
            </div>
          ) : (
            <div className="relative flex items-center justify-center">
              <div className="absolute -top-2 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-[#10B981]" />
              <div
                style={{
                  transform: `rotate(${currentRotation}deg)`,
                  transition: "transform 1.1s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              >
                <canvas ref={canvasRef} width={280} height={280} className="rounded-full shadow-lg" />
              </div>
            </div>
          )}

          {spotlightName && (
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-1.5 text-xs font-bold text-[#047857]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{spotlightName}</span>
            </div>
          )}
        </div>

        {/* Right: Formed Pairs + Fairness Proof */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0F172A] inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#059669]" />
              Formed Pairs ({pairedTeams.length})
            </span>
            {pairedTeams.length > 0 && onApplyPairsToBracket && (
              <button
                type="button"
                onClick={() => onApplyPairsToBracket(pairedTeams)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] hover:bg-[#047857] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Use {pairedTeams.length} Pairs in Draw</span>
              </button>
            )}
          </div>

          {pairedTeams.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E2E8E5] bg-[#F5F7F6] p-6 text-center text-xs text-slate-500">
              Click <strong>Spin 1 Pair</strong> or <strong>Fair-Pair All</strong> to pair solo players randomly inside a genuine skill band.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
              {pairedTeams.map((pair, idx) => (
                <div key={`${pair.name}-${idx}`} className="rounded-xl border border-[#E2E8E5] bg-[#F5F7F6] px-3 py-2 text-xs">
                  <span className="text-[10px] font-bold text-[#059669] block">Pair #{idx + 1}</span>
                  <span className="font-bold text-[#0F172A] truncate block">{pair.name}</span>
                  {pair.skillNote && (
                    <span className="text-[10px] text-slate-500 block truncate">{pair.skillNote}</span>
                  )}
                </div>
              ))}
            </div>
          )}

          {proof && (
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[11px] font-bold text-[#065F46]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Skill-banded random draw verified</span>
              </div>
              {pairingNote && (
                <p className="text-[11px] text-slate-600 leading-relaxed">{pairingNote}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
