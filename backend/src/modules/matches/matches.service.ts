import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { Match, MatchStatus } from '../../database/entities/match.entity';
import {
  EndMatchDto,
  NotifyPlayersDto,
  StartMatchDto,
} from './dto/match-actions.dto';
import { NotificationsService } from '../notifications/notifications.service';

export interface CourtReadyAlertRecord {
  id: string;
  tournamentId: string;
  matchId: string;
  team1: string;
  team2: string;
  court: string;
  venueName: string;
  etaWindow: string;
  message: string;
  sentAt: number;
}

interface DurationSample {
  tournamentId: string;
  matchId: string;
  durationMinutes: number;
  completedAt: number;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BASELINE_MINUTES = 22;

@Injectable()
export class MatchesService {
  private readonly liveTimers = new Map<
    string,
    { tournamentId: string; court: string; startedAt: number }
  >();
  private readonly durationHistory: DurationSample[] = [];
  private readonly alerts: CourtReadyAlertRecord[] = [];

  constructor(
    @InjectRepository(Match)
    private readonly matchRepo: Repository<Match>,
    private readonly notifications: NotificationsService,
  ) {}

  async startMatch(matchId: string, dto: StartMatchDto) {
    const startedAt = new Date();
    this.liveTimers.set(matchId, {
      tournamentId: dto.tournamentId ?? 'default',
      court: dto.court ?? 'Court 1',
      startedAt: startedAt.getTime(),
    });

    if (UUID_RE.test(matchId)) {
      await this.matchRepo.update(
        { id: matchId },
        {
          status: MatchStatus.IN_PROGRESS,
          actual_start_time: startedAt,
        },
      );
    }

    return {
      matchId,
      status: MatchStatus.IN_PROGRESS,
      startedAt: startedAt.toISOString(),
      court: dto.court ?? 'Court 1',
    };
  }

  async endMatch(matchId: string, dto: EndMatchDto) {
    const endedAt = new Date();
    const timer = this.liveTimers.get(matchId);
    const startedAtMs =
      timer?.startedAt ??
      endedAt.getTime() - (dto.fallbackMinutes ?? BASELINE_MINUTES) * 60_000;
    const rawMin = Math.round((endedAt.getTime() - startedAtMs) / 60_000);
    const durationMinutes = Math.max(
      8,
      Math.min(90, rawMin || dto.fallbackMinutes || BASELINE_MINUTES),
    );

    this.liveTimers.delete(matchId);
    const tournamentId = dto.tournamentId ?? timer?.tournamentId ?? 'default';

    this.durationHistory.push({
      tournamentId,
      matchId,
      durationMinutes,
      completedAt: endedAt.getTime(),
    });

    if (UUID_RE.test(matchId)) {
      await this.matchRepo.update(
        { id: matchId },
        {
          status: MatchStatus.COMPLETED,
          actual_end_time: endedAt,
        },
      );
    }

    const pace = await this.getPaceSummary(tournamentId);
    return {
      matchId,
      status: MatchStatus.COMPLETED,
      endedAt: endedAt.toISOString(),
      durationMinutes,
      pace,
    };
  }

  async getPaceSummary(tournamentId: string) {
    // Combine in-memory samples with completed DB matches that have start & end timestamps
    let dbCompletedDurations: number[] = [];
    try {
      const dbCompleted = await this.matchRepo.find({
        where: {
          actual_start_time: Not(IsNull()),
          actual_end_time: Not(IsNull()),
        },
        select: { id: true, actual_start_time: true, actual_end_time: true },
        take: 100,
      });
      dbCompletedDurations = dbCompleted
        .map((m) =>
          Math.round(
            (m.actual_end_time!.getTime() - m.actual_start_time!.getTime()) /
              60_000,
          ),
        )
        .filter((d) => d >= 5 && d <= 120);
    } catch {
      // Proceed with in-memory history
    }

    const currentSamples = this.durationHistory
      .filter((s) => s.tournamentId === tournamentId)
      .map((s) => s.durationMinutes);
    const pastSamples = [
      ...this.durationHistory
        .filter((s) => s.tournamentId !== tournamentId)
        .map((s) => s.durationMinutes),
      ...dbCompletedDurations,
    ];

    const avg = (arr: number[]) =>
      arr.reduce((sum, v) => sum + v, 0) / arr.length;

    if (currentSamples.length >= 3) {
      const liveAvg = avg(currentSamples);
      const histAvg = pastSamples.length > 0 ? avg(pastSamples) : liveAvg;
      return {
        avgMinutes: Math.round(liveAvg * 0.8 + histAvg * 0.2),
        currentTournamentSamples: currentSamples.length,
        historicalSamples: pastSamples.length,
        confidenceLabel: 'High · Live tournament pace',
        confidenceLevel: 'high' as const,
      };
    }

    if (currentSamples.length > 0 || pastSamples.length >= 3) {
      const livePart =
        currentSamples.length > 0 ? avg(currentSamples) : BASELINE_MINUTES;
      const histPart =
        pastSamples.length > 0 ? avg(pastSamples) : BASELINE_MINUTES;
      const avgMinutes = Math.round(
        currentSamples.length > 0
          ? livePart * 0.55 + histPart * 0.3 + BASELINE_MINUTES * 0.15
          : histPart * 0.75 + BASELINE_MINUTES * 0.25,
      );
      return {
        avgMinutes,
        currentTournamentSamples: currentSamples.length,
        historicalSamples: pastSamples.length,
        confidenceLabel:
          currentSamples.length > 0
            ? 'Adapting · Early matches + history'
            : 'Historical · Past tournaments',
        confidenceLevel: 'medium' as const,
      };
    }

    return {
      avgMinutes: BASELINE_MINUTES,
      currentTournamentSamples: 0,
      historicalSamples: pastSamples.length,
      confidenceLabel: 'Baseline · 22m BWF avg',
      confidenceLevel: 'baseline' as const,
    };
  }

  async notifyPlayers(matchId: string, dto: NotifyPlayersDto) {
    if (UUID_RE.test(matchId)) {
      await this.matchRepo.update(
        { id: matchId },
        { status: MatchStatus.CALLED },
      );
    }

    const venue = dto.venueName || 'Tournament Venue';
    const alert: CourtReadyAlertRecord = {
      id: `alert-${Date.now()}`,
      tournamentId: dto.tournamentId,
      matchId,
      team1: dto.team1,
      team2: dto.team2,
      court: dto.court || 'Court 1',
      venueName: venue,
      etaWindow: '5–10 mins',
      message: `Be ready! Your match (${dto.team1} vs ${dto.team2}) starts in 5–10 mins on ${dto.court || 'Court 1'} at ${venue}. Please report to the court.`,
      sentAt: Date.now(),
    };

    const idx = this.alerts.findIndex(
      (a) => a.tournamentId === dto.tournamentId && a.matchId === matchId,
    );
    if (idx >= 0) this.alerts.splice(idx, 1);
    this.alerts.unshift(alert);
    if (this.alerts.length > 50) this.alerts.pop();

    const payload = {
      type: 'COURT_CALL' as const,
      title: `Court Call · ${alert.court}`,
      message: alert.message,
      href: `/tournaments/${encodeURIComponent(dto.tournamentId)}/bracket`,
      tournamentId: dto.tournamentId,
    };
    this.notifications.notifyTournament(dto.tournamentId, payload);
    this.notifications.notifyRole('PLAYER', payload);

    return alert;
  }

  getAlerts(tournamentId?: string) {
    if (!tournamentId) return this.alerts;
    return this.alerts.filter((a) => a.tournamentId === tournamentId);
  }
}
