export type EntryStatus = 'CONFIRMED' | 'PENDING_PAYMENT' | 'WAITLIST';

export type EntrySourceBadge =
  | 'PUBLIC'
  | 'HOST_MANUAL'
  | 'EXCEL_IMPORT'
  | 'AI_OCR';

/** API-facing registration row (host entries UI). */
export interface MappedEntry {
  id: string;
  name: string;
  phone: string;
  email?: string;
  category: string;
  partnerName?: string;
  playerId?: string;
  partnerId?: string;
  skillLevel: string;
  hostSkillAvg?: number | null;
  hostSkillCount?: number;
  partnerSkillAvg?: number | null;
  partnerSkillLevel?: string;
  partnerHostSkillAvg?: number | null;
  partnerHostSkillCount?: number;
  partnerGenuineSkillScore?: number | null;
  partnerGenuineSkillSource?: string;
  genuineSkillScore?: number | null;
  genuineSkillSource?: string;
  badges: string[];
  status: EntryStatus;
  fee: string;
  method: string;
  sourceBadge: EntrySourceBadge;
}

export interface EntryDeleteResult {
  id: string;
  deleted: true;
}

export interface EntryResetResult {
  reset: true;
  count?: number;
  tournamentId?: string;
}
