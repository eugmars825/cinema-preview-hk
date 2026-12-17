import { CINEMAS, getSeatNumber, isSelectableSeat } from '../data/cinemas';
import type { Translations } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  CinemaHall,
  ComfortEvaluation,
  FeedbackReport,
  LegroomOption,
  SeatWidthOption,
  SelectedSeat,
  UserProfile,
  VisualAccuracyOption,
} from '../types/cinema';

const STORAGE_KEY_V3 = 'hk-cinema-view-user-feedback-v3';
const LEGACY_STORAGE_KEYS = [
  'hk-cinema-view-stage2-feedback-by-cinema-v1',
  'hk-cinema-view-stage2-feedback-by-cinema-v2',
];

const ACCURACY_SCORES: Record<VisualAccuracyOption, number> = {
  非常準確: 100,
  大致準確: 85,
  '模擬比實際更斜（個頭無咁辛苦）': 60,
  '實際比模擬更斜（昂得更辛苦）': 50,
};

export function normalizeVisualAccuracy(value: string): VisualAccuracyOption {
  if (
    value === '非常準確' ||
    value === '大致準確' ||
    value === '模擬比實際更斜（個頭無咁辛苦）' ||
    value === '實際比模擬更斜（昂得更辛苦）'
  ) {
    return value;
  }
  if (value === '仰角比模擬更斜') {
    return '實際比模擬更斜（昂得更辛苦）';
  }
  return '大致準確';
}

export function normalizeLegroom(value: string): LegroomOption {
  if (value === '寬闊（可伸直腳）' || value === '標準適中' || value === '偏窄（易頂膝頭）') {
    return value;
  }
  return '標準適中';
}

export function normalizeSeatWidth(value: string): SeatWidthOption {
  if (value === '寬敞舒適' || value === '標準' || value === '偏窄（易撞手肘）') {
    return value;
  }
  return '標準';
}

function hasValidSeat(hall: CinemaHall, rowLabel: string, seatNumber: number): boolean {
  return hall.rows.some(
    (row, rIdx) =>
      row.rowLabel === rowLabel &&
      row.seats.some((cell, cIdx) => isSelectableSeat(cell) && getSeatNumber(hall, rIdx, cIdx) === seatNumber)
  );
}

function sanitizeReports(hall: CinemaHall, rawList: unknown): FeedbackReport[] {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  return rawList
    .filter((item): item is Record<string, unknown> => {
      if (!item || typeof item !== 'object') return false;
      const rec = item as Record<string, unknown>;
      return (
        typeof rec.id === 'string' &&
        rec.id.startsWith('user-') &&
        !rec.id.includes('-seed-') &&
        typeof rec.rowLabel === 'string' &&
        typeof rec.seatNumber === 'number' &&
        hasValidSeat(hall, rec.rowLabel, rec.seatNumber)
      );
    })
    .map((rec) => ({
      id: String(rec.id),
      cinemaId: hall.id,
      rowLabel: String(rec.rowLabel),
      seatNumber: Number(rec.seatNumber),
      heightCm: typeof rec.heightCm === 'number' && Number.isFinite(rec.heightCm) ? rec.heightCm : null,
      weightKg: typeof rec.weightKg === 'number' && Number.isFinite(rec.weightKg) ? rec.weightKg : null,
      visualAccuracy: normalizeVisualAccuracy(String(rec.visualAccuracy ?? '')),
      legroom: normalizeLegroom(String(rec.legroom ?? '')),
      seatWidth: normalizeSeatWidth(String(rec.seatWidth ?? '')),
      tags: Array.isArray(rec.tags) ? rec.tags.map((t) => String(t)) : [],
      note: typeof rec.note === 'string' && rec.note.trim() ? rec.note.trim() : undefined,
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : new Date().toISOString(),
    }));
}

export function loadFeedbackReports(halls: CinemaHall[] = CINEMAS): Record<string, FeedbackReport[]> {
  const result: Record<string, FeedbackReport[]> = {};
  try {
    const hallMap = new Map(halls.map((h) => [h.id, h]));
    const rawV3 = window.localStorage.getItem(STORAGE_KEY_V3);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as unknown;
      if (parsed && typeof parsed === 'object') {
        for (const [hallId, list] of Object.entries(parsed as Record<string, unknown>)) {
          const hall = hallMap.get(hallId);
          if (!hall) continue;
          const clean = sanitizeReports(hall, list);
          if (clean.length > 0) result[hallId] = clean;
        }
      }
    }

    let migrated = false;
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const rawLegacy = window.localStorage.getItem(legacyKey);
      if (!rawLegacy) continue;
      try {
        const parsed = JSON.parse(rawLegacy) as unknown;
        if (parsed && typeof parsed === 'object') {
          for (const [hallId, list] of Object.entries(parsed as Record<string, unknown>)) {
            const hall = hallMap.get(hallId);
            if (!hall) continue;
            const clean = sanitizeReports(hall, list);
            if (clean.length > 0) {
              const existingIds = new Set((result[hallId] ?? []).map((r) => r.id));
              const fresh = clean.filter((r) => !existingIds.has(r.id));
              if (fresh.length > 0) {
                result[hallId] = [...(result[hallId] ?? []), ...fresh];
                migrated = true;
              }
            }
          }
        }
      } catch {
        // Ignore malformed legacy entries
      }
      window.localStorage.removeItem(legacyKey);
    }

    if (migrated) saveFeedbackReports(result);
    return result;
  } catch {
    return {};
  }
}

export function saveFeedbackReports(reportsByHall: Record<string, FeedbackReport[]>): void {
  try {
    const cleaned: Record<string, FeedbackReport[]> = {};
    for (const [hallId, list] of Object.entries(reportsByHall)) {
      const userOnly = list.filter((r) => r.id.startsWith('user-'));
      if (userOnly.length > 0) cleaned[hallId] = userOnly;
    }
    if (Object.keys(cleaned).length === 0) {
      window.localStorage.removeItem(STORAGE_KEY_V3);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(cleaned));
  } catch {
    // Ignore storage quota errors
  }
}

function getModeValue<T extends string>(values: T[], fallback: T): T {
  if (values.length === 0) return fallback;
  const counts = new Map<T, number>();
  for (const val of values) counts.set(val, (counts.get(val) ?? 0) + 1);
  let best = values[0];
  let bestCount = 0;
  for (const [val, count] of counts.entries()) {
    if (count > bestCount) {
      best = val;
      bestCount = count;
    }
  }
  return best;
}

export function evaluateSeatComfort(
  cinema: CinemaHall,
  selectedSeat: SelectedSeat,
  userProfile: UserProfile,
  reports: FeedbackReport[],
  t: Translations = TRANSLATIONS['zh-HK']
): ComfortEvaluation {
  const hallReports = reports.filter((r) => r.cinemaId === cinema.id);
  const totalCount = hallReports.length;
  const hasSufficientRealData = totalCount >= 10;

  const matched = hallReports.filter((r) => {
    if (r.heightCm === null || Math.abs(r.heightCm - userProfile.heightCm) > 6) return false;
    if (userProfile.weightKg !== null && (r.weightKg === null || Math.abs(r.weightKg - userProfile.weightKg) > 10)) {
      return false;
    }
    return true;
  });

  const accuracyPool = matched.length > 0 ? matched : hallReports;
  const accuracyPercentage =
    accuracyPool.length > 0
      ? Math.round(
          accuracyPool.reduce((sum, r) => sum + ACCURACY_SCORES[normalizeVisualAccuracy(r.visualAccuracy)], 0) /
            accuracyPool.length
        )
      : 0;
  const accuracyKey =
    accuracyPool.length > 0
      ? getModeValue(
          accuracyPool.map((r) => normalizeVisualAccuracy(r.visualAccuracy)),
          '大致準確'
        )
      : null;
  const accuracySummary = accuracyKey ? t.calibration.accuracyOptions[accuracyKey] : t.studio.tileAccuracyBuilding;

  const tagCounts = new Map<string, number>();
  for (const report of hallReports) {
    for (const tag of new Set(report.tags)) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const topTags = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({
      tag,
      count,
      percentage: totalCount > 0 ? Math.round((count / totalCount) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  if (hasSufficientRealData && matched.length > 0) {
    const comfortableCount = matched.filter(
      (r) => r.legroom !== '偏窄（易頂膝頭）' && r.seatWidth !== '偏窄（易撞手肘）'
    ).length;
    const comfortPercentage = Math.round((comfortableCount / matched.length) * 100);
    const legKey = getModeValue(
      matched.map((r) => r.legroom),
      '標準適中'
    );
    const seatKey = getModeValue(
      matched.map((r) => r.seatWidth),
      '標準'
    );
    return {
      isCrowdVerified: true,
      hasSufficientRealData,
      realReportCount: totalCount,
      totalHallReports: totalCount,
      matchedCount: matched.length,
      comfortableCount,
      comfortPercentage,
      accuracyPercentage,
      accuracySummary,
      legroomSummary: t.calibration.legroomOptions[legKey],
      seatWidthSummary: t.calibration.seatWidthOptions[seatKey],
      topTags,
    };
  }

  // Biomechanical fallback calculation (100% parity with live site)
  const effectiveWeight = userProfile.weightKg ?? Math.round(Math.max(45, (userProfile.heightCm - 105) * 0.96));
  const kneeClearanceReq = 0.94 + Math.max(0, (userProfile.heightCm - 165) * 0.0075);
  const legDelta = cinema.rowPitch - kneeClearanceReq;
  const legScore = Math.min(98, Math.max(35, Math.round(78 + legDelta * 125)));

  const hipWidthReq = 0.51 + Math.max(0, (effectiveWeight - 65) * 0.0022);
  const widthDelta = cinema.seatWidth - hipWidthReq;
  const widthScore = Math.min(98, Math.max(35, Math.round(78 + widthDelta * 230)));

  const rowSeats = cinema.rows[selectedSeat.rowIndex]?.seats ?? [];
  const nextToAisle = rowSeats[selectedSeat.colIndex - 1] === 0 || rowSeats[selectedSeat.colIndex + 1] === 0;
  const seatBonus = selectedSeat.seatType === 2 ? 8 : nextToAisle ? 4 : 0;

  return {
    isCrowdVerified: false,
    hasSufficientRealData,
    realReportCount: totalCount,
    totalHallReports: totalCount,
    matchedCount: 0,
    comfortableCount: 0,
    comfortPercentage: Math.min(97, Math.max(38, Math.round(legScore * 0.55 + widthScore * 0.45 + seatBonus))),
    accuracyPercentage,
    accuracySummary,
    legroomSummary:
      legScore >= 85
        ? t.studio.legroomWide(cinema.rowPitch)
        : legScore >= 65
        ? t.studio.legroomMedium(cinema.rowPitch)
        : t.studio.legroomTight(cinema.rowPitch),
    seatWidthSummary:
      widthScore >= 85
        ? t.studio.widthWide(cinema.seatWidth)
        : widthScore >= 65
        ? t.studio.widthMedium(cinema.seatWidth)
        : t.studio.widthNarrow(cinema.seatWidth),
    topTags,
  };
}
