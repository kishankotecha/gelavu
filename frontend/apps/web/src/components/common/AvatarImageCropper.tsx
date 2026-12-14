"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Move, RotateCcw, ZoomIn } from "lucide-react";

interface AvatarImageCropperProps {
  src: string;
  onApply: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

const VIEW_SIZE = 220;
const OUT_SIZE = 400;

export function AvatarImageCropper({
  src,
  onApply,
  onCancel,
}: AvatarImageCropperProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const [natural, setNatural] = useState({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [src]);

  const baseScale = Math.max(VIEW_SIZE / natural.w, VIEW_SIZE / natural.h);
  const drawW = natural.w * baseScale * zoom;
  const drawH = natural.h * baseScale * zoom;

  const clampOffset = (x: number, y: number, w = drawW, h = drawH) => {
    const maxX = Math.max(0, (w - VIEW_SIZE) / 2);
    const maxY = Math.max(0, (h - VIEW_SIZE) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  const handleZoomChange = (nextZoom: number) => {
    const nextW = natural.w * baseScale * nextZoom;
    const nextH = natural.h * baseScale * nextZoom;
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextW, nextH));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setOffset(clampOffset(dragStart.current.ox + dx, dragStart.current.oy + dy));
  };

  const handlePointerUp = () => {
    dragStart.current = null;
  };

  const handleApply = () => {
    const img = imgRef.current;
    if (!img) return;
    const canvas = document.createElement("canvas");
    canvas.width = OUT_SIZE;
    canvas.height = OUT_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const ratio = OUT_SIZE / VIEW_SIZE;
    const left = (VIEW_SIZE - drawW) / 2 + offset.x;
    const top = (VIEW_SIZE - drawH) / 2 + offset.y;

    ctx.fillStyle = "#0F1722";
    ctx.fillRect(0, 0, OUT_SIZE, OUT_SIZE);
    ctx.drawImage(img, left * ratio, top * ratio, drawW * ratio, drawH * ratio);
    onApply(canvas.toDataURL("image/jpeg", 0.9));
  };

  return (
    <div className="rounded-2xl bg-[#161D2E] border border-white/10 p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between text-xs text-white/75">
        <span className="inline-flex items-center gap-1.5 font-bold text-white">
          <Move className="w-3.5 h-3.5 text-coral" />
          <span>Drag &amp; zoom to fit inside circle</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setOffset({ x: 0, y: 0 });
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/60 hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ width: VIEW_SIZE, height: VIEW_SIZE }}
        className="relative mx-auto rounded-full overflow-hidden border-2 border-coral shadow-xl bg-black touch-none select-none cursor-grab active:cursor-grabbing"
      >
        <img
          ref={imgRef}
          src={src}
          alt="Adjust avatar"
          draggable={false}
          onLoad={(e) => {
            const el = e.currentTarget;
            setNatural({ w: el.naturalWidth || 1, h: el.naturalHeight || 1 });
          }}
          style={{
            width: drawW,
            height: drawH,
            left: (VIEW_SIZE - drawW) / 2 + offset.x,
            top: (VIEW_SIZE - drawH) / 2 + offset.y,
          }}
          className="absolute max-w-none pointer-events-none"
        />
      </div>

      <div className="flex items-center gap-3 px-2">
        <ZoomIn className="w-4 h-4 text-white/60 shrink-0" />
        <input
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
          aria-label="Zoom avatar"
          className="w-full accent-coral cursor-pointer"
        />
        <span className="text-[11px] font-bold text-white/70 w-10 text-right">
          {zoom.toFixed(1)}x
        </span>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-white/15 text-xs font-bold text-white/75 hover:text-white cursor-pointer"
        >
          Choose another
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coral hover:bg-[#f05648] text-xs font-extrabold text-white cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Set Photo</span>
        </button>
      </div>
    </div>
  );
}
