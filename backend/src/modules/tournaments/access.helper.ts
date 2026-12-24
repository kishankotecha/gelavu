import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { User } from '../../database/entities/user.entity';
import { Tournament } from '../../database/entities/tournament.entity';

export function requireUser(user?: User | null): User {
  if (!user?.id) throw new UnauthorizedException('Sign in to continue.');
  return user;
}

export function isAdmin(user?: User | null): boolean {
  return Boolean(user?.roles?.includes('ADMIN'));
}

export function isHostOrAdmin(user: User, tournament: Pick<Tournament, 'host_id'>): boolean {
  return isAdmin(user) || tournament.host_id === user.id;
}

export function assertHostOrAdmin(
  user: User | null | undefined,
  tournament: Pick<Tournament, 'host_id' | 'title'>,
) {
  const actor = requireUser(user);
  if (!isHostOrAdmin(actor, tournament)) {
    throw new ForbiddenException(`Only the host of "${tournament.title}" can do this.`);
  }
  return actor;
}

export function assertAdmin(user: User | null | undefined) {
  const actor = requireUser(user);
  if (!isAdmin(actor)) {
    throw new ForbiddenException('Boss access is required.');
  }
  return actor;
}
