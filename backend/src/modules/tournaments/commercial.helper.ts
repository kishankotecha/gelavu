import { BadRequestException } from '@nestjs/common';
import { Tournament } from '../../database/entities/tournament.entity';

export const COMMERCIAL_MODES = ['PUBLIC_CIRCUIT', 'PRIVATE_ROOM'] as const;
export type CommercialMode = (typeof COMMERCIAL_MODES)[number];

export const PRIVATE_ROOM_PASS_RUPEES = 1499;

export function normalizeCommercialMode(value?: string | null): CommercialMode {
  return value === 'PRIVATE_ROOM' ? 'PRIVATE_ROOM' : 'PUBLIC_CIRCUIT';
}

export function isPrivateRoom(tournament: Pick<Tournament, 'commercial_mode'>) {
  return tournament.commercial_mode === 'PRIVATE_ROOM';
}

export function canHostAddPlayers(
  tournament: Pick<Tournament, 'commercial_mode' | 'room_pass_paid'>,
) {
  return isPrivateRoom(tournament) && Boolean(tournament.room_pass_paid);
}

export function assertHostCanAddPlayers(
  tournament: Pick<Tournament, 'commercial_mode' | 'room_pass_paid' | 'title'>,
) {
  if (!isPrivateRoom(tournament)) {
    throw new BadRequestException(
      `"${tournament.title}" is a Public Circuit event. Players must register and pay online. Buy a Private Room Pass if you need to add players and collect cash yourself.`,
    );
  }
  if (!tournament.room_pass_paid) {
    throw new BadRequestException(
      `Private Room Pass (₹${PRIVATE_ROOM_PASS_RUPEES}) is required before adding players to "${tournament.title}".`,
    );
  }
}
