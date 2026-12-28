"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const PRESET_TIMES = ["07:00 AM", "08:00 AM", "08:30 AM", "09:00 AM"];
const HOURS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
const MINUTES = ["00", "15", "30", "45"];

function parseTimeParts(val: string): { hour: string; minute: string; period: "AM" | "PM" } {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((val || "").trim());
  if (!m) return { hour: "09", minute: "00", period: "AM" };
  return {
    hour: m[1].padStart(2, "0"),
    minute: m[2],
    period: m[3].toUpperCase() as "AM" | "PM",
  };
}

export function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const d = parseIsoDate(isoDate) || new Date();
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function formatShortRegDate(isoDate: string, time = "11:59 PM"): string {
  const d = parseIsoDate(isoDate) || new Date();
  return `${String(d.getDate()).padStart(2, "0")} ${SHORT_MONTHS[d.getMonth()]} - ${time}`;
}

export function parseRegDateToIso(val: string, fallbackYear = new Date().getFullYear()): string | null {
  const datePart = (val || "").split(" - ")[0]?.trim();
  if (!datePart) return null;
  const m = /^(\d{1,2})\s+([A-Za-z]{3})(?:\s+(\d{4}))?$/.exec(datePart);
  if (!m) return null;
  const monthIdx = SHORT_MONTHS.findIndex((sm) => sm.toLowerCase() === m[2].toLowerCase());
  if (monthIdx < 0) return null;
  const year = m[3] ? Number(m[3]) : fallbackYear;
  const d = new Date(year, monthIdx, Number(m[1]));
  return Number.isNaN(d.getTime()) ? null : toIsoDate(d);
}

function parseIsoDate(val: string): Date | null {
  if (!val) return null;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val.trim());
  if (isoMatch) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDisplayDate(val: string): string {
  const d = parseIsoDate(val);
  if (!d) return val || "Select date";
  return `${String(d.getDate()).padStart(2, "0")} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function useOutsideClose(
  ref: React.RefObject<HTMLDivElement | null>,
  open: boolean,
  onClose: () => void
) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, onClose]);
}

function CalendarGrid({
  selectedDate,
  minDate,
  maxDate,
  onSelect,
}: {
  selectedDate: Date | null;
  minDate?: Date | null;
  maxDate?: Date | null;
  onSelect: (d: Date) => void;
}) {
  const initial = selectedDate || minDate || new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const arr: Array<Date | null> = [];
    for (let i = 0; i < firstDay; i += 1) arr.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      arr.push(new Date(viewYear, viewMonth, day));
    }
    return arr;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const minKey = minDate ? toIsoDate(minDate) : null;
  const maxKey = maxDate ? toIsoDate(maxDate) : null;
  const selKey = selectedDate ? toIsoDate(selectedDate) : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          aria-label="Previous month"
          className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-black text-slate-900">
          {MONTHS[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          aria-label="Next month"
          className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="text-[10px] font-black uppercase text-slate-400 py-1">
            {w}
          </span>
        ))}
        {cells.map((d, idx) => {
          if (!d) return <span key={`empty-${idx}`} />;
          const key = toIsoDate(d);
          const isSelected = key === selKey;
          const isDisabled = Boolean((minKey && key < minKey) || (maxKey && key > maxKey));
          return (
            <button
              key={key}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelect(d)}
              className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                isSelected
                  ? "bg-[#0A0A0A] text-white"
                  : isDisabled
                    ? "text-slate-300 cursor-not-allowed"
                    : "text-slate-800 hover:bg-[#FFF7F5] hover:text-[#FF5A47] cursor-pointer"
              }`}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DatePickerField({
  label,
  value,
  onChange,
  minDate,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  minDate?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useOutsideClose(rootRef, open, () => setOpen(false));

  const selected = parseIsoDate(value);
  const minD = minDate ? parseIsoDate(minDate) : null;

  return (
    <div ref={rootRef} className="relative">
      <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 block mb-1">
        {label}
      </label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full h-10 items-center justify-between gap-2 px-3.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${
          open
            ? "border-[#0A0A0A] bg-white text-slate-900"
            : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"
        }`}
      >
        <span className="truncate">{formatDisplayDate(value)}</span>
        <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
      </button>

      {open && !disabled && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setOpen(false)}
          />
          <div className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 md:absolute md:inset-x-auto md:bottom-auto md:top-full md:mt-1.5 md:w-72 md:left-0">
            <CalendarGrid
              selectedDate={selected}
              minDate={minD}
              onSelect={(d) => {
                onChange(toIsoDate(d));
                setOpen(false);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

export function RegistrationDeadlineField({
  label,
  value,
  onChange,
  minDate,
  maxDate,
}: {
  label: string;
  value: string;
  onChange: (formatted: string) => void;
  minDate?: string;
  maxDate?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useOutsideClose(rootRef, open, () => setOpen(false));

  const parts = value.split(" - ");
  const timePart = parts[1]?.trim() || "11:59 PM";
  const minD = minDate ? parseIsoDate(minDate) : null;
  const maxD = maxDate ? parseIsoDate(maxDate) : null;
  const refYear = (maxD || minD || new Date()).getFullYear();
  const parsedIso = parseRegDateToIso(value, refYear);
  const parsedDate = (parsedIso ? parseIsoDate(parsedIso) : null) || minD || new Date();

  const commit = (d: Date, t: string) => {
    const dayStr = `${String(d.getDate()).padStart(2, "0")} ${SHORT_MONTHS[d.getMonth()]}`;
    onChange(`${dayStr} - ${t}`);
  };

  return (
    <div ref={rootRef} className="relative">
      <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 block mb-1">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full h-10 items-center justify-between gap-2 px-3.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
          open
            ? "border-[#0A0A0A] bg-white text-slate-900"
            : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"
        }`}
      >
        <span className="truncate">{value || "Select cut-off"}</span>
        <Clock className="w-4 h-4 text-slate-500 shrink-0" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setOpen(false)}
          />
          <div className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl space-y-3 animate-in fade-in zoom-in-95 duration-150 md:absolute md:inset-x-auto md:bottom-auto md:top-full md:mt-1.5 md:w-80 md:right-0">
            <CalendarGrid
              selectedDate={parsedDate}
              minDate={minD}
              maxDate={maxD}
              onSelect={(d) => commit(d, timePart)}
            />
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Cut-off Time
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {["06:00 PM", "09:00 PM", "10:00 PM", "11:59 PM"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      commit(parsedDate, t);
                      setOpen(false);
                    }}
                    className={`rounded-lg py-1.5 text-[11px] font-bold border cursor-pointer ${
                      timePart === t
                        ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function TimeSlotField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (time: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useOutsideClose(rootRef, open, () => setOpen(false));

  const { hour, minute, period } = parseTimeParts(value);

  const toggleOpen = () => {
    if (!open && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      setOpenUp(window.innerHeight - rect.bottom < 320 && rect.top > 320);
    }
    setOpen((o) => !o);
  };

  const updatePart = (next: Partial<{ hour: string; minute: string; period: "AM" | "PM" }>) => {
    const h = next.hour ?? hour;
    const m = next.minute ?? minute;
    const p = next.period ?? period;
    onChange(`${h}:${m} ${p}`);
  };

  return (
    <div ref={rootRef} className="relative">
      <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 block mb-1">
        {label}
      </label>
      <button
        type="button"
        onClick={toggleOpen}
        className={`flex w-full h-10 items-center justify-between gap-2 px-3.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer ${
          open
            ? "border-[#0A0A0A] bg-white text-slate-900"
            : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"
        }`}
      >
        <span className="truncate">{value || "Select time"}</span>
        <Clock className="w-4 h-4 text-slate-500 shrink-0" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setOpen(false)}
          />
          <div
            className={`fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl space-y-3.5 animate-in fade-in zoom-in-95 duration-150 md:absolute md:inset-x-auto md:w-80 md:left-0 ${
              openUp
                ? "md:bottom-full md:mb-1.5 md:top-auto"
                : "md:bottom-auto md:top-full md:mt-1.5"
            }`}
          >
            {/* Header + current selection */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                {label}
              </span>
              <span className="rounded-lg bg-[#0A0A0A] px-2.5 py-1 text-xs font-black text-white tabular-nums">
                {hour}:{minute} {period}
              </span>
            </div>

            {/* 1-tap quick presets */}
            <div className="grid grid-cols-4 gap-1.5">
              {PRESET_TIMES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    onChange(preset);
                    setOpen(false);
                  }}
                  className={`rounded-lg py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                    value === preset
                      ? "bg-[#FF5A47] border-[#FF5A47] text-white"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            {/* Hour grid (no scroll) */}
            <div className="space-y-1.5 pt-1 border-t border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Hour
              </span>
              <div className="grid grid-cols-6 gap-1">
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => updatePart({ hour: h })}
                    className={`h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      hour === h
                        ? "bg-[#0A0A0A] text-white"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            {/* Minute + AM/PM row */}
            <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Minute
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {MINUTES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updatePart({ minute: m })}
                      className={`h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        minute === m
                          ? "bg-[#0A0A0A] text-white"
                          : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      :{m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Period
                </span>
                <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                  {(["AM", "PM"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => updatePart({ period: p })}
                      className={`h-7 px-2.5 rounded-md text-xs font-black transition-colors cursor-pointer ${
                        period === p
                          ? "bg-[#FF5A47] text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full h-9 rounded-xl bg-[#0A0A0A] text-xs font-extrabold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </>
      )}
    </div>
  );
}
