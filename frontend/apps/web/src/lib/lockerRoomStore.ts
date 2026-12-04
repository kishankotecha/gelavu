"use client";

import type { RespectTagId } from "@/types/locker-room";

const RESPECT_KEY = "gelavu_locker_respect_votes";
const HOME_TURF_KEY = "gelavu_home_turf";
const LOUNGE_KEY = "gelavu_lounge_phrases";

export interface RespectVote {
  matchId: string;
  targetPlayerId: string;
  tags: RespectTagId[];
  at: string;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("gelavu-locker-updated"));
}

export function getRespectVotes(): RespectVote[] {
  return readJson<RespectVote[]>(RESPECT_KEY, []);
}

export function saveRespectVote(vote: RespectVote) {
  const existing = getRespectVotes().filter(
    (v) => !(v.matchId === vote.matchId && v.targetPlayerId === vote.targetPlayerId)
  );
  writeJson(RESPECT_KEY, [vote, ...existing]);
}

export function getHomeTurf(): string {
  return readJson<string>(HOME_TURF_KEY, "Indiranagar");
}

export function setHomeTurf(name: string) {
  writeJson(HOME_TURF_KEY, name);
}

export function getLoungePhrasesSent(tournamentId: string): string[] {
  const all = readJson<Record<string, string[]>>(LOUNGE_KEY, {});
  return all[tournamentId] ?? [];
}

export function appendLoungePhrase(tournamentId: string, phraseId: string) {
  const all = readJson<Record<string, string[]>>(LOUNGE_KEY, {});
  const list = all[tournamentId] ?? [];
  all[tournamentId] = [...list, phraseId];
  writeJson(LOUNGE_KEY, all);
}