"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
}

const NUMBER_WORDS: Record<string, number> = {
  love: 0, lov: 0, zero: 0, nil: 0, oh: 0, nothing: 0,
  one: 1, won: 1, two: 2, too: 2, to: 2, three: 3, four: 4, for: 4, five: 5,
  six: 6, seven: 7, eight: 8, ate: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  "twenty-one": 21, "twenty one": 21, "twenty-two": 22, "twenty two": 22,
  "twenty-three": 23, "twenty three": 23, "twenty-four": 24, "twenty four": 24,
  "twenty-five": 25, "twenty five": 25, "twenty-six": 26, "twenty six": 26,
  "twenty-seven": 27, "twenty seven": 27, "twenty-eight": 28, "twenty eight": 28,
  "twenty-nine": 29, "twenty nine": 29, thirty: 30,
};

function teamTokens(name: string): string[] {
  return name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && w !== "and" && w !== "vs" && w !== "the");
}

function matchPlayerScore(spokenWords: string[], ownTokens: string[], otherTokens: string[]): number {
  let hits = 0;
  for (const tok of ownTokens) {
    if (otherTokens.includes(tok)) continue;
    const matched = spokenWords.some(
      (sw) =>
        sw === tok ||
        (sw.length >= 3 && tok.length >= 3 && (tok.startsWith(sw) || sw.startsWith(tok)))
    );
    if (matched) hits += 1;
  }
  return hits;
}

function extractScorePair(text: string): [number, number] | null {
  let normalized = text.toLowerCase();
  // Replace "all / equal / same / barabar" first when preceded by a number
  for (const [word, num] of Object.entries(NUMBER_WORDS)) {
    // Only replace "to"/"for" as numbers if they are surrounded by numbers or "all", so "point to Harish" isn't corrupted
    if (word === "to" || word === "for" || word === "too" || word === "won" || word === "ate") continue;
    normalized = normalized.replace(new RegExp(`\\b${word}\\b`, "g"), String(num));
  }
  const allMatch = normalized.match(/\b(\d{1,2})\s+(?:all|equal|barabar|each|same)\b/);
  if (allMatch) {
    const n = Number(allMatch[1]);
    return [n, n];
  }
  const pairMatch = normalized.match(/\b(\d{1,2})\s*(?:-|to|vs|and|by|\s)\s*(\d{1,2})\b/);
  if (pairMatch) {
    return [Number(pairMatch[1]), Number(pairMatch[2])];
  }
  return null;
}

function matchScoreTransition(
  a: number,
  b: number,
  t1: number,
  t2: number,
  servingSide: 1 | 2
): { side: 1 | 2; label: string } | null {
  if (a === t1 + 1 && b === t2) return { side: 1, label: `${a}–${b}` };
  if (b === t2 + 1 && a === t1) return { side: 2, label: `${a}–${b}` };
  if (servingSide === 2 && a === t2 + 1 && b === t1) return { side: 2, label: `${a}–${b}` };
  if (servingSide === 1 && b === t1 + 1 && a === t2) return { side: 1, label: `${a}–${b}` };
  return null;
}

export type VoiceAction =
  | { type: "POINT"; side: 1 | 2; reason: string }
  | { type: "UNDO"; reason: string }
  | { type: "START"; reason: string }
  | null;

export function parseVoiceCommand(
  raw: string,
  ctx: {
    team1: string;
    team2: string;
    t1Score: number;
    t2Score: number;
    servingSide: 1 | 2;
  }
): VoiceAction {
  const text = raw.toLowerCase().trim();
  if (!text) return null;

  if (/\b(undo|cancel|mistake|go back|revert|wrong|sorry|galat)\b/.test(text)) {
    return { type: "UNDO", reason: "Undo last point" };
  }

  if (/\b(start match|begin match|play on|love all play)\b/.test(text)) {
    return { type: "START", reason: "Start match" };
  }

  // Direct side calls & color slang
  if (/\b(side a|team a|team one|team 1|left side|coral|red)\b/.test(text)) {
    return { type: "POINT", side: 1, reason: `Side A (${ctx.team1})` };
  }
  if (/\b(side b|team b|team two|team 2|right side|black)\b/.test(text)) {
    return { type: "POINT", side: 2, reason: `Side B (${ctx.team2})` };
  }

  // Player / pair name matching (including partial/phonetic prefix matches)
  const t1Words = teamTokens(ctx.team1);
  const t2Words = teamTokens(ctx.team2);
  const spokenWords = text.split(/[^a-z0-9]+/).filter(Boolean);

  const t1Hits = matchPlayerScore(spokenWords, t1Words, t2Words);
  const t2Hits = matchPlayerScore(spokenWords, t2Words, t1Words);

  if (t1Hits > t2Hits) {
    return { type: "POINT", side: 1, reason: `Matched ${ctx.team1}` };
  }
  if (t2Hits > t1Hits) {
    return { type: "POINT", side: 2, reason: `Matched ${ctx.team2}` };
  }

  // Shorthand & full score callouts (supports "1 all" after 10 -> 11-11, "2 all" -> 12-12, etc.)
  const pair = extractScorePair(text);
  if (pair) {
    const [a, b] = pair;
    const direct = matchScoreTransition(a, b, ctx.t1Score, ctx.t2Score, ctx.servingSide);
    if (direct) {
      return { type: "POINT", side: direct.side, reason: `Score ${direct.label}` };
    }

    // Continuation after 10 / 20: e.g. at 10-11, calling "1 all" means 11-11; at 11-11, "2 1" means 12-11
    if ((ctx.t1Score >= 10 || ctx.t2Score >= 10) && a < 10 && b < 10) {
      const bases = Array.from(
        new Set([
          Math.floor(Math.max(ctx.t1Score, ctx.t2Score) / 10) * 10,
          Math.floor(Math.min(ctx.t1Score, ctx.t2Score) / 10) * 10,
        ])
      ).filter((base) => base >= 10);

      for (const base of bases) {
        const cont = matchScoreTransition(
          base + a,
          base + b,
          ctx.t1Score,
          ctx.t2Score,
          ctx.servingSide
        );
        if (cont) {
          return { type: "POINT", side: cont.side, reason: `Continuation ${cont.label}` };
        }
      }
    }
  }

  // Court slang: "deuce / equal / barabar" when trailing by 1
  if (/\b(deuce|due|juice|equal|barabar|tie)\b/.test(text)) {
    if (ctx.t1Score === ctx.t2Score - 1) {
      return { type: "POINT", side: 1, reason: `Equalized ${ctx.t2Score}–${ctx.t2Score}` };
    }
    if (ctx.t2Score === ctx.t1Score - 1) {
      return { type: "POINT", side: 2, reason: `Equalized ${ctx.t1Score}–${ctx.t1Score}` };
    }
  }

  // Court slang: "service over / change / service fault / out" -> receiver wins rally
  if (/\b(service over|side change|change|service fault|fault)\b/.test(text)) {
    const receiver: 1 | 2 = ctx.servingSide === 1 ? 2 : 1;
    return { type: "POINT", side: receiver, reason: "Service over" };
  }

  // Court slang: "same / server / point" -> current server wins rally
  if (/\b(same|server|service)\b/.test(text)) {
    return { type: "POINT", side: ctx.servingSide, reason: "Server point" };
  }

  return null;
}

export function speakScoreCall(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.05;
    utter.pitch = 1.0;
    utter.volume = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on unsupported devices
  }
}

export function useAiVoiceScoring({
  enabled,
  canScore,
  team1,
  team2,
  t1Score,
  t2Score,
  servingSide,
  onPoint,
  onUndo,
  onStart,
}: {
  enabled: boolean;
  canScore: boolean;
  team1: string;
  team2: string;
  t1Score: number;
  t2Score: number;
  servingSide: 1 | 2;
  onPoint: (side: 1 | 2) => void;
  onUndo: () => void;
  onStart: () => void;
}) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [lastHeard, setLastHeard] = useState("");
  const [lastAction, setLastAction] = useState("");
  const [micError, setMicError] = useState<string | null>(null);

  const ctxRef = useRef({ canScore, team1, team2, t1Score, t2Score, servingSide, onPoint, onUndo, onStart });
  ctxRef.current = { canScore, team1, team2, t1Score, t2Score, servingSide, onPoint, onUndo, onStart };

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const lastTriggerAtRef = useRef(0);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    setListening(false);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      return;
    }

    if (!enabled) {
      stop();
      return;
    }

    setMicError(null);
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-IN";
    rec.maxAlternatives = 3;

    rec.onstart = () => setListening(true);
    rec.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setMicError("Microphone blocked by browser settings");
        setListening(false);
      }
    };
    rec.onend = () => {
      setListening(false);
      if (enabledRef.current) {
        setTimeout(() => {
          if (enabledRef.current && recognitionRef.current === rec) {
            try {
              rec.start();
            } catch {
              // Ignore restart race
            }
          }
        }, 250);
      }
    };

    rec.onresult = (ev) => {
      const idx = ev.resultIndex;
      const res = ev.results[idx];
      if (!res?.isFinal) return;

      const primary = res[0]?.transcript?.trim() || "";
      if (primary) setLastHeard(primary);

      const now = Date.now();
      if (now - lastTriggerAtRef.current < 650) return;

      const c = ctxRef.current;
      let action: VoiceAction = null;
      let matchedText = primary;

      for (let i = 0; i < (res.length || 1); i++) {
        const alt = res[i]?.transcript?.trim() || "";
        if (!alt) continue;
        action = parseVoiceCommand(alt, {
          team1: c.team1,
          team2: c.team2,
          t1Score: c.t1Score,
          t2Score: c.t2Score,
          servingSide: c.servingSide,
        });
        if (action) {
          matchedText = alt;
          break;
        }
      }

      if (!action) return;
      if (matchedText) setLastHeard(matchedText);
      lastTriggerAtRef.current = now;

      if (action.type === "POINT" && c.canScore) {
        c.onPoint(action.side);
        setLastAction(`+1 ${action.reason}`);
      } else if (action.type === "UNDO") {
        c.onUndo();
        setLastAction("Undid last point");
      } else if (action.type === "START") {
        c.onStart();
        setLastAction("Match started");
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      // Ignore if already started
    }

    return () => {
      recognitionRef.current = null;
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    };
  }, [enabled, stop]);

  return { supported, listening, lastHeard, lastAction, micError };
}
