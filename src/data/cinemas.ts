import rawData from './rawCinemasData.json';
import {
  FORMAT_DESCRIPTIONS_EN,
  localizeCinemaName,
  localizeFormatTag,
  localizeHallName,
} from '../i18n/cinemaNamesEn';
import type { Locale } from '../i18n/cinemaNamesEn';
import type {
  CinemaHall,
  CoverageItem,
  CoverageRegionGroup,
  DirectoryVenue,
  FormatFilterId,
  LegroomOption,
  SeatCellType,
  SeatWidthOption,
  SelectedSeat,
  VenueEntry,
  VenueRegionGroup,
  VisualAccuracyOption,
} from '../types/cinema';

interface RawCinemasBundle {
  lastUpdated: string;
  seatBaseHeightM: number;
  specDisclaimer: string;
  formatDescriptions: Record<string, string>;
  bookingUrls: Record<string, string>;
  halls: CinemaHall[];
  directoryVenues: DirectoryVenue[];
}

const parsedBundle = rawData as RawCinemasBundle;

export const LAST_UPDATED = parsedBundle.lastUpdated;
export const SEAT_BASE_HEIGHT_M = parsedBundle.seatBaseHeightM;
export const SPEC_DISCLAIMER = parsedBundle.specDisclaimer;
export const FORMAT_DESCRIPTIONS = parsedBundle.formatDescriptions;
export const BOOKING_URLS = parsedBundle.bookingUrls;
export const CINEMAS: CinemaHall[] = parsedBundle.halls;
export const DIRECTORY_VENUES: DirectoryVenue[] = parsedBundle.directoryVenues;

export const TOTAL_HK_CINEMAS = DIRECTORY_VENUES.length; // 54

export const FORMAT_FILTERS: { id: FormatFilterId; label: string; shortLabel: string }[] = [
  { id: 'all', label: '全部', shortLabel: 'ALL' },
  { id: 'imax', label: 'IMAX', shortLabel: 'IMAX' },
  { id: 'infinity-vision', label: 'Infinity Vision', shortLabel: 'INFINITY' },
  { id: 'luxe-thx', label: 'LUXE · THX', shortLabel: 'LUXE' },
  { id: '4dx-mx4d', label: '4DX · MX4D', shortLabel: '4DX' },
];

export const ACCURACY_OPTIONS: VisualAccuracyOption[] = [
  '非常準確',
  '大致準確',
  '模擬比實際更斜（個頭無咁辛苦）',
  '實際比模擬更斜（昂得更辛苦）',
];

export const LEGROOM_OPTIONS: LegroomOption[] = [
  '寬闊（可伸直腳）',
  '標準適中',
  '偏窄（易頂膝頭）',
];

export const SEAT_WIDTH_OPTIONS: SeatWidthOption[] = [
  '寬敞舒適',
  '標準',
  '偏窄（易撞手肘）',
];

export const ENVIRONMENT_TAGS: string[] = [
  '#近出入口人流干擾',
  '#安全出口綠光刺眼',
  '#冷氣極凍',
  '#冷氣唔夠',
  '#低音音響震撼',
  '#扶手可拉起',
  '#固定扶手',
  '#視線完全無遮擋',
  '#前排輕微遮字幕',
  '#走廊地燈刺眼',
];

export const HEIGHT_PRESETS = [158, 165, 173, 182] as const;
export const WEIGHT_PRESETS = [50, 60, 72, 85] as const;

export const OCCLUDER_PRESETS: { value: number | null; label: string; short: string; sub: string }[] = [
  { value: null, label: '無人', short: 'NONE', sub: '淨空視線' },
  { value: 160, label: '160cm 港女平均', short: '160CM', sub: '港女平均' },
  { value: 173, label: '173cm 港男平均', short: '173CM', sub: '港男平均' },
  { value: 182, label: '182cm 高大觀眾', short: '182CM', sub: '高大觀眾' },
];

export const PLAYBACK_SOURCES = {
  optics: {
    id: 'optics' as const,
    label: '銀幕參考畫面',
    shortLabel: '參考畫面',
  },
  antipiracy: {
    id: 'antipiracy' as const,
    label: '反盜錄宣傳片',
    shortLabel: '反盜錄',
    url: 'https://www.youtube.com/embed/VspX9Zy6GxI?autoplay=1&mute=0&controls=1&rel=0&playsinline=1&enablejsapi=1',
    title: '香港知識產權署《反戲院盜錄宣傳片》',
  },
  trailer: {
    id: 'trailer' as const,
    label: '電影官方預告',
    shortLabel: '電影預告',
    url: 'https://www.youtube.com/embed/3_9vCamtuPY?autoplay=1&mute=0&controls=1&rel=0&playsinline=1&enablejsapi=1',
    title: '官方預告片',
  },
};

export const REGIONS_SELECTOR_ORDER = ['九龍', '香港島', '新界及離島'] as const;
export const REGIONS_DIRECTORY_ORDER = ['香港島', '九龍', '新界及離島'] as const;

export function isSelectableSeat(cellType: SeatCellType): boolean {
  return cellType === 1 || cellType === 2 || cellType === 3 || cellType === 4;
}

export function getSeatNumber(cinema: CinemaHall, rowIndex: number, colIndex: number): number {
  const row = cinema.rows[rowIndex];
  if (!row || !isSelectableSeat(row.seats[colIndex])) return 0;
  if (row.seatNumbers && row.seatNumbers[colIndex] !== undefined) {
    return row.seatNumbers[colIndex];
  }
  if (cinema.numberingDirection === 'RTL') {
    let count = 0;
    for (let c = row.seats.length - 1; c >= colIndex; c--) {
      if (isSelectableSeat(row.seats[c])) count++;
    }
    return count;
  }
  let count = 0;
  for (let c = 0; c <= colIndex; c++) {
    if (isSelectableSeat(row.seats[c])) count++;
  }
  return count;
}

export function getDefaultSeatForRow(cinema: CinemaHall, rowIndex: number): SelectedSeat {
  const clampedRow = Math.min(cinema.rows.length - 1, Math.max(0, rowIndex));
  const row = cinema.rows[clampedRow];
  const centerCol = Math.floor(row.seats.length / 2);

  const findNearest = (predicate: (cell: SeatCellType) => boolean): number | null => {
    for (let offset = 0; offset < row.seats.length; offset++) {
      if (centerCol - offset >= 0 && predicate(row.seats[centerCol - offset])) {
        return centerCol - offset;
      }
      if (centerCol + offset < row.seats.length && predicate(row.seats[centerCol + offset])) {
        return centerCol + offset;
      }
    }
    return null;
  };

  const colIndex =
    findNearest((c) => c === 1 || c === 3 || c === 4) ??
    findNearest((c) => isSelectableSeat(c)) ??
    centerCol;

  return {
    rowIndex: clampedRow,
    colIndex,
    rowLabel: row.rowLabel,
    seatNumber: getSeatNumber(cinema, clampedRow, colIndex),
    seatType: row.seats[colIndex],
  };
}

export function getVenueKey(venue: { region: string; district: string; cinemaName: string }): string {
  return `${venue.region}::${venue.district}::${venue.cinemaName}`;
}

export function matchesFormatFilter(cinema: CinemaHall, filterId: FormatFilterId): boolean {
  switch (filterId) {
    case 'all':
      return true;
    case 'imax':
      return cinema.formatTags.some((t) => t.startsWith('IMAX'));
    case 'infinity-vision':
      return cinema.formatTags.includes('Infinity Vision');
    case 'luxe-thx':
      return cinema.formatTags.includes('LUXE') || cinema.formatTags.includes('THX');
    case '4dx-mx4d':
      return cinema.formatTags.includes('4DX') || cinema.formatTags.includes('MX4D');
  }
}

export function groupVenuesByFormat(filterId: FormatFilterId): {
  venueMap: Map<string, VenueEntry>;
  groupedVenues: VenueRegionGroup[];
} {
  const venueMap = new Map<string, VenueEntry>();
  for (const hall of CINEMAS) {
    if (!matchesFormatFilter(hall, filterId)) continue;
    const key = getVenueKey(hall);
    const existing = venueMap.get(key);
    if (existing) {
      existing.halls.push(hall);
    } else {
      venueMap.set(key, {
        venueKey: key,
        cinemaName: hall.cinemaName,
        district: hall.district,
        region: hall.region,
        halls: [hall],
      });
    }
  }
  const entries = Array.from(venueMap.values());
  const groupedVenues = REGIONS_SELECTOR_ORDER.map((region) => {
    const venues = entries.filter((v) => v.region === region);
    return {
      region,
      venues,
      hallCount: venues.reduce((sum, v) => sum + v.halls.length, 0),
    };
  }).filter((g) => g.venues.length > 0);

  return { venueMap, groupedVenues };
}

export function buildCoverageDirectory(halls: CinemaHall[] = CINEMAS): CoverageRegionGroup[] {
  const coveredMap = new Map<string, { hallCount: number; firstHallId: string }>();
  for (const hall of halls) {
    const key = getVenueKey(hall);
    const prev = coveredMap.get(key);
    if (prev) {
      prev.hallCount += 1;
    } else {
      coveredMap.set(key, { hallCount: 1, firstHallId: hall.id });
    }
  }

  return REGIONS_DIRECTORY_ORDER.map((region) => {
    const items: CoverageItem[] = DIRECTORY_VENUES.filter((v) => v.region === region).map((v) => {
      const venueKey = getVenueKey(v);
      const info = coveredMap.get(venueKey);
      return {
        ...v,
        venueKey,
        isCovered: Boolean(info),
        hallCount: info?.hallCount ?? 0,
        firstHallId: info?.firstHallId,
      };
    });

    const seen = new Set(items.map((item) => item.venueKey));
    for (const hall of halls) {
      if (hall.region !== region) continue;
      const key = getVenueKey(hall);
      if (!seen.has(key)) {
        seen.add(key);
        const info = coveredMap.get(key);
        items.push({
          cinemaName: hall.cinemaName,
          region: hall.region,
          district: hall.district,
          chain: hall.chain,
          venueKey: key,
          isCovered: true,
          hallCount: info?.hallCount ?? 1,
          firstHallId: info?.firstHallId ?? hall.id,
        });
      }
    }

    return {
      region,
      items,
      coveredCount: items.filter((item) => item.isCovered).length,
    };
  });
}

export function formatHallLabel(hall: CinemaHall, locale: Locale = 'zh-HK'): string {
  const hallDisplay = localizeHallName(hall.hallName, locale);
  const tags = hall.formatTags.map((tag) => localizeFormatTag(tag, locale)).join(' · ');
  return `${hallDisplay} (${tags})`;
}

/**
 * Formats cinema & hall title using middle dot (never em-dash per R-02).
 */
export function formatCinemaDisplayTitle(hall: CinemaHall, locale: Locale = 'zh-HK'): string {
  return `${localizeCinemaName(hall.cinemaName, locale)} · ${localizeHallName(hall.hallName, locale)}`;
}

export function getFormatDescription(tag: string, locale: Locale): string | undefined {
  return locale === 'en' ? FORMAT_DESCRIPTIONS_EN[tag] : FORMAT_DESCRIPTIONS[tag];
}

export function countTotalSeats(hall: CinemaHall): number {
  return hall.rows.reduce((sum, row) => sum + row.seats.filter((c) => isSelectableSeat(c)).length, 0);
}

export function getAdjacentSelectableSeat(
  cinema: CinemaHall,
  seat: SelectedSeat,
  deltaCol: number
): SelectedSeat | null {
  const row = cinema.rows[seat.rowIndex];
  if (!row) return null;
  let c = seat.colIndex + deltaCol;
  while (c >= 0 && c < row.seats.length) {
    const cell = row.seats[c];
    if (isSelectableSeat(cell)) {
      return {
        rowIndex: seat.rowIndex,
        colIndex: c,
        rowLabel: row.rowLabel,
        seatNumber: getSeatNumber(cinema, seat.rowIndex, c),
        seatType: cell,
      };
    }
    c += deltaCol;
  }
  return null;
}

export function getBackupSeats(
  cinema: CinemaHall,
  selectedSeat: SelectedSeat,
  preferredRowIndex: number
): SelectedSeat[] {
  const results: SelectedSeat[] = [];
  const seen = new Set<string>([`${selectedSeat.rowIndex}:${selectedSeat.colIndex}`]);

  const tryPush = (candidate: SelectedSeat | null) => {
    if (!candidate) return;
    const key = `${candidate.rowIndex}:${candidate.colIndex}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push(candidate);
  };

  tryPush(getAdjacentSelectableSeat(cinema, selectedSeat, -1));
  tryPush(getAdjacentSelectableSeat(cinema, selectedSeat, 1));

  const dir = selectedSeat.rowIndex > preferredRowIndex ? -1 : 1;
  const candidateRows = [selectedSeat.rowIndex + dir, selectedSeat.rowIndex - dir];
  for (const rIdx of candidateRows) {
    if (rIdx >= 0 && rIdx < cinema.rows.length && results.length < 3) {
      const rowSeat = getDefaultSeatForRow(cinema, rIdx);
      tryPush(rowSeat);
    }
  }

  return results.slice(0, 3);
}
