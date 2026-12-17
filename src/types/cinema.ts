export type SeatCellType = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WingAngles {
  left?: number;
  center?: number;
  right?: number;
}

export interface CinemaRow {
  rowLabel: string;
  seats: SeatCellType[];
  seatNumbers?: number[];
  walkwayBefore?: boolean;
  wingAngles?: WingAngles;
}

export type NumberingDirection = 'RTL' | 'LTR';
export type AspectRatioOption = '2.39:1' | '1.90:1' | '1.85:1';

export interface CinemaHall {
  id: string;
  name: string;
  cinemaName: string;
  hallName: string;
  chain: string;
  region: string;
  district: string;
  formatTags: string[];
  bookingUrl?: string;
  defaultAspectRatio: AspectRatioOption;
  numberingDirection: NumberingDirection;
  wingAngles?: WingAngles;
  curveAngle?: number;
  specDisclaimer: string;
  screenWidth: number;
  screenHeight: number;
  screenBottomHeight: number;
  firstRowDistance: number;
  rowPitch: number;
  rowRiser: number;
  seatWidth: number;
  rows: CinemaRow[];
}

export interface DirectoryVenue {
  cinemaName: string;
  region: string;
  district: string;
  chain: string;
}

export interface CoverageItem extends DirectoryVenue {
  venueKey: string;
  isCovered: boolean;
  hallCount: number;
  firstHallId?: string;
}

export interface CoverageRegionGroup {
  region: string;
  items: CoverageItem[];
  coveredCount: number;
}

export interface VenueEntry {
  venueKey: string;
  cinemaName: string;
  district: string;
  region: string;
  halls: CinemaHall[];
}

export interface VenueRegionGroup {
  region: string;
  venues: VenueEntry[];
  hallCount: number;
}

export interface SelectedSeat {
  rowIndex: number;
  colIndex: number;
  rowLabel: string;
  seatNumber: number;
  seatType: SeatCellType;
}

export interface UserProfile {
  heightCm: number;
  weightKg: number | null;
}

export type VisualAccuracyOption =
  | '非常準確'
  | '大致準確'
  | '模擬比實際更斜（個頭無咁辛苦）'
  | '實際比模擬更斜（昂得更辛苦）';

export type LegroomOption =
  | '寬闊（可伸直腳）'
  | '標準適中'
  | '偏窄（易頂膝頭）';

export type SeatWidthOption =
  | '寬敞舒適'
  | '標準'
  | '偏窄（易撞手肘）';

export interface FeedbackReport {
  id: string;
  cinemaId: string;
  rowLabel: string;
  seatNumber: number;
  heightCm: number | null;
  weightKg: number | null;
  visualAccuracy: VisualAccuracyOption;
  legroom: LegroomOption;
  seatWidth: SeatWidthOption;
  tags: string[];
  note?: string;
  createdAt: string;
}

export interface TagStat {
  tag: string;
  count: number;
  percentage: number;
}

export interface ComfortEvaluation {
  isCrowdVerified: boolean;
  hasSufficientRealData: boolean;
  realReportCount: number;
  totalHallReports: number;
  matchedCount: number;
  comfortableCount: number;
  comfortPercentage: number;
  accuracyPercentage: number;
  accuracySummary: string;
  legroomSummary: string;
  seatWidthSummary: string;
  topTags: TagStat[];
}

export type PlaybackMode = 'optics' | 'antipiracy' | 'trailer';
export type FormatFilterId = 'all' | 'imax' | 'infinity-vision' | 'luxe-thx' | '4dx-mx4d';
export type StageView = 'viewfinder' | 'seatmap' | 'studio' | 'directory';
export type DesktopRightTab = 'seatmap' | 'studio' | 'directory';
export type JourneyStep = 'cinema' | 'seat' | 'view' | 'book';
export type MovieReleaseStatus = 'now_showing' | 'upcoming';
export type MoviePaletteId = 'desert' | 'cosmos' | 'ocean' | 'rose' | 'jungle' | 'concert' | 'mecha';

export interface HKMovie {
  id: string;
  status: MovieReleaseStatus;
  releaseDate: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  aspectRatio: AspectRatioOption;
  recommendedFilter: FormatFilterId;
  formats: string[];
  seatingTipZh: string;
  seatingTipEn: string;
  trailerYoutubeId: string;
  trailerTitleZh: string;
  trailerTitleEn: string;
  palette: MoviePaletteId;
}

export interface ScreenFrame {
  activeWidth: number;
  activeHeight: number;
  centerY: number;
  bottomY: number;
  topY: number;
  subtitleLineY: number;
}

export interface EyeLevelRecommendation {
  recommendedRows: { rowIndex: number; rowLabel: string; elevationDeg: number }[];
  rangeText: string;
  bestRowIndex: number;
  bestRowLabel: string;
  bestElevationDeg: number;
}

export interface OpticsMetrics {
  eyeY: number;
  directDistance: number;
  elevationDeg: number;
  horizontalFovDeg: number;
  projectedHeadOnScreenY: number | null;
  elevationTier: 'optimal' | 'mild' | 'danger';
  elevationLabel: string;
  fovLabel: string;
  obstructionStatus: {
    text: string;
    severity: 'neutral' | 'safe' | 'warn' | 'danger';
  };
}

export interface RowElevationPoint {
  rowIndex: number;
  rowLabel: string;
  elevationDeg: number;
  isOptimal: boolean;
  isDanger: boolean;
}
