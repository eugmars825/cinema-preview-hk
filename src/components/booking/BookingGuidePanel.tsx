import { useMemo, useState } from 'react';
import { getBackupSeats } from '../../data/cinemas';
import {
  localizeChain,
  localizeCinemaName,
  localizeDistrict,
  localizeFormatTag,
  localizeHallName,
} from '../../i18n/cinemaNamesEn';
import { useLocale } from '../../i18n/LocaleContext';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type { AspectRatioOption, CinemaHall, HKMovie, SelectedSeat } from '../../types/cinema';
import { computeEyeLevelRecommendation, computeOpticsMetrics } from '../../utils/optics';
import { MoviePosterArt } from '../directory/MoviePosterArt';
import {
  IconCalibrate,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconExternal,
  IconTicket,
  IconViewfinder,
} from '../icons/CinemaIcons';

interface BookingGuidePanelProps {
  cinema: CinemaHall;
  selectedMovie: HKMovie | null;
  selectedSeat: SelectedSeat;
  onSelectSeat: (seat: SelectedSeat) => void;
  userHeightCm: number;
  frontOccluderHeightCm: number | null;
  aspectRatio: AspectRatioOption;
  onBackToView: () => void;
  onChangeSeat: () => void;
  onOpenCalibration: () => void;
}

export function BookingGuidePanel({
  cinema,
  selectedMovie,
  selectedSeat,
  onSelectSeat,
  userHeightCm,
  frontOccluderHeightCm,
  aspectRatio,
  onBackToView,
  onChangeSeat,
  onOpenCalibration,
}: BookingGuidePanelProps) {
  const { locale, t } = useLocale();
  const bk = t.booking;
  const vf = t.viewfinder;

  const [copied, setCopied] = useState(false);

  const eyeLevelRec = useMemo(() => computeEyeLevelRecommendation(cinema, userHeightCm), [cinema, userHeightCm]);
  const metrics = useMemo(
    () => computeOpticsMetrics(cinema, selectedSeat, userHeightCm, frontOccluderHeightCm, aspectRatio, vf),
    [cinema, selectedSeat, userHeightCm, frontOccluderHeightCm, aspectRatio, vf]
  );

  const backupSeats = useMemo(
    () => getBackupSeats(cinema, selectedSeat, eyeLevelRec.bestRowIndex),
    [cinema, selectedSeat, eyeLevelRec.bestRowIndex]
  );

  const localizedCinema = localizeCinemaName(cinema.cinemaName, locale);
  const localizedHall = localizeHallName(cinema.hallName, locale);
  const localizedChain = localizeChain(cinema.chain, locale);
  const localizedDistrict = localizeDistrict(cinema.district, locale);
  const localizedFormats = cinema.formatTags.map((tag) => localizeFormatTag(tag, locale)).join(' · ');
  const movieTitle = selectedMovie ? (locale === 'zh-HK' ? selectedMovie.titleZh : selectedMovie.titleEn) : null;
  const seatDisplay = t.topTitles.seat(selectedSeat.rowLabel, selectedSeat.seatNumber);

  const angleColor =
    metrics.elevationTier === 'danger'
      ? RUST_LETTERBOX_TOKENS.colors.vermilion
      : metrics.elevationTier === 'mild'
      ? RUST_LETTERBOX_TOKENS.colors.amber
      : RUST_LETTERBOX_TOKENS.colors.lime;

  const handleCopySummary = async () => {
    const backupList = backupSeats.map((s) => t.topTitles.seat(s.rowLabel, s.seatNumber)).join(', ');
    const lines = [
      movieTitle ? `${movieTitle} (${aspectRatio})` : null,
      `${localizedCinema} · ${localizedHall}`,
      `${seatDisplay} (${metrics.elevationDeg.toFixed(1)}° ${metrics.elevationLabel} · ${metrics.directDistance.toFixed(1)}m)`,
      backupList ? `${bk.backupTitle}: ${backupList}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      className="rl-scroll h-full w-full overflow-y-auto px-3 pt-[102px] pb-6 sm:px-5 md:pt-[70px]"
      style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex w-full max-w-[560px] flex-col items-center">
        {/* Unified Borderless visionOS Spatial Ticket Pass Window */}
        <section className="vp-glass-window w-full overflow-hidden rounded-[28px] sm:rounded-[32px]">
          {/* Poster Key-Art Strip Top when Movie is Selected */}
          {selectedMovie && (
            <div className="relative">
              <MoviePosterArt palette={selectedMovie.palette} aspectRatio={aspectRatio} className="h-[74px] w-full" />
              <div className="absolute inset-x-5 bottom-2.5 flex items-end justify-between gap-2">
                <span className="rl-type-row-title truncate text-[var(--rl-text-ink)] drop-shadow">
                  {movieTitle}
                </span>
                <span className="rl-type-caps rl-tabular shrink-0" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                  {selectedMovie.releaseDate}
                </span>
              </div>
            </div>
          )}

          {/* Main Ticket Body */}
          <div className="p-5 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                {bk.eyebrow}
              </span>
              <span className="rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                {localizedChain} · {localizedDistrict}
              </span>
            </div>

            <h2 className="mt-1.5 rl-type-card-title text-[var(--rl-text-ink)]">
              {bk.title(localizedCinema)}
            </h2>
            <p className="mt-0.5 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}>
              {localizedHall} · {localizedFormats}
            </p>

            {/* Seat & Movie Borderless Tonal Sub-Tiles */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div
                className="rounded-[18px] p-4"
                style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
              >
                <div className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                  {bk.seatLabel}
                </div>
                <div className="mt-1 rl-type-display rl-tabular" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                  {seatDisplay}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 rl-type-meta rl-tabular">
                  <span style={{ color: angleColor }}>
                    {metrics.elevationDeg.toFixed(1)}° {metrics.elevationLabel}
                  </span>
                  <span style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                    {metrics.directDistance.toFixed(1)}m · {metrics.horizontalFovDeg.toFixed(0)}°
                  </span>
                </div>
              </div>

              <div
                className="flex flex-col justify-between rounded-[18px] p-4"
                style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
              >
                <div>
                  <div className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                    {bk.movieSelectedLabel}
                  </div>
                  <div className="mt-1 rl-type-row-title text-[var(--rl-text-ink)]">
                    {movieTitle ?? bk.movieNotChosen}
                  </div>
                </div>
                <div className="mt-2 rl-type-meta rl-tabular" style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}>
                  {bk.aspectLabel}: {aspectRatio}
                  {selectedMovie ? ` · ${selectedMovie.releaseDate}` : ''}
                </div>
              </div>
            </div>
          </div>

          {/* Perforated Tear Seam with Semicircular Stub Cutouts (borderless dot pattern) */}
          <div className="rl-ticket-seam px-5 py-1">
            <div
              className="h-[2px] w-full"
              style={{
                backgroundImage: 'radial-gradient(circle, rgba(255, 255, 255, 0.24) 1px, transparent 1.5px)',
                backgroundSize: '10px 3px',
                backgroundRepeat: 'repeat-x',
              }}
            />
          </div>

          {/* Ticket Stub Action Footer */}
          <div className="p-5 pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {cinema.bookingUrl ? (
                <a
                  href={cinema.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rl-press rl-type-chip inline-flex h-[46px] min-w-[200px] flex-1 items-center justify-center gap-2 rounded-full px-5 font-semibold no-underline hover:brightness-105"
                  style={{
                    background: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryGradient,
                    color: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryInk,
                    boxShadow: RUST_LETTERBOX_TOKENS.shadows.ctaLuminous,
                  }}
                >
                  <IconTicket className="h-4 w-4 shrink-0" />
                  <span>{bk.openOfficial(localizedChain)}</span>
                  <IconExternal className="h-3.5 w-3.5 shrink-0" />
                </a>
              ) : (
                <div
                  className="flex-1 rounded-[16px] px-4 py-2.5 rl-type-meta"
                  style={{
                    backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile,
                    color: RUST_LETTERBOX_TOKENS.colors.secondary,
                  }}
                >
                  {bk.noOfficialUrl}
                </div>
              )}

              <button
                type="button"
                data-testid="copy-seat-btn"
                onClick={handleCopySummary}
                className="rl-press vp-gaze rl-type-meta inline-flex h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-full px-4 font-semibold"
                style={{
                  backgroundColor: copied
                    ? RUST_LETTERBOX_TOKENS.colors.limeTint
                    : RUST_LETTERBOX_TOKENS.colors.glassTile,
                  color: copied ? RUST_LETTERBOX_TOKENS.colors.lime : RUST_LETTERBOX_TOKENS.colors.ink,
                }}
              >
                {copied && <IconCheck className="h-3.5 w-3.5" />}
                <span>{copied ? bk.copiedSeat : bk.copySeat}</span>
              </button>
            </div>
          </div>

          {/* Smart Backup Seats & 3-Step Checklist Inside Unified Glass Window */}
          <div className="space-y-3 px-5 pb-5">
            {backupSeats.length > 0 && (
              <div
                className="rounded-[20px] p-4"
                style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
              >
                <div className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                  {bk.backupTitle}
                </div>
                <p className="mt-1 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                  {bk.backupHint}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {backupSeats.map((seat) => {
                    const label = t.topTitles.seat(seat.rowLabel, seat.seatNumber);
                    return (
                      <button
                        key={`${seat.rowIndex}-${seat.colIndex}`}
                        type="button"
                        onClick={() => onSelectSeat(seat)}
                        className="rl-press vp-gaze rl-type-chip rl-tabular inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[var(--rl-text-ink)]"
                        style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTileHover }}
                      >
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3-Step Circuit-Aware Checklist + Visual Seat Direction Indicator */}
            <div
              className="rounded-[20px] p-4"
              style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
            >
              <div className="mb-3 rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                {bk.checklistTitle}
              </div>
              <div className="space-y-3.5">
                <div className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="rl-tabular mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                    style={{
                      backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassPillActive,
                      color: RUST_LETTERBOX_TOKENS.colors.amber,
                    }}
                  >
                    1
                  </span>
                  <div>
                    <div className="rl-type-body font-semibold text-[var(--rl-text-ink)]">{bk.step1Title}</div>
                    <p className="mt-0.5 rl-type-meta text-[var(--rl-text-secondary)]">
                      {bk.step1Desc(localizedChain, movieTitle)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="rl-tabular mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                    style={{
                      backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassPillActive,
                      color: RUST_LETTERBOX_TOKENS.colors.amber,
                    }}
                  >
                    2
                  </span>
                  <div>
                    <div className="rl-type-body font-semibold text-[var(--rl-text-ink)]">{bk.step2Title}</div>
                    <p className="mt-0.5 rl-type-meta text-[var(--rl-text-secondary)]">
                      {bk.step2Desc(localizedHall, localizedFormats)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="rl-tabular mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                    style={{
                      backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassPillActive,
                      color: RUST_LETTERBOX_TOKENS.colors.amber,
                    }}
                  >
                    3
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rl-type-body font-semibold text-[var(--rl-text-ink)]">{bk.step3Title}</span>
                      <span
                        className="rl-tabular inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: RUST_LETTERBOX_TOKENS.colors.amberTint,
                          color: RUST_LETTERBOX_TOKENS.colors.amber,
                        }}
                      >
                        {cinema.numberingDirection === 'RTL' ? (
                          <>
                            <IconChevronLeft className="h-3 w-3" />
                            <span>1 · 2 · 3</span>
                          </>
                        ) : (
                          <>
                            <span>1 · 2 · 3</span>
                            <IconChevronRight className="h-3 w-3" />
                          </>
                        )}
                      </span>
                    </div>
                    <p className="mt-0.5 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                      {cinema.numberingDirection === 'RTL'
                        ? bk.step3DescRtl(selectedSeat.rowLabel, selectedSeat.seatNumber)
                        : bk.step3DescLtr(selectedSeat.rowLabel, selectedSeat.seatNumber)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Floating Spatial Ornament Adjustments */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onBackToView}
            className="vp-glass-ornament rl-press rl-type-meta inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[var(--rl-text-ink)]"
          >
            <IconViewfinder className="h-3.5 w-3.5" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }} />
            <span>{bk.backTo3d}</span>
          </button>

          <button
            type="button"
            onClick={onChangeSeat}
            className="vp-glass-ornament rl-press rl-type-meta inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[var(--rl-text-ink)]"
          >
            <IconChevronLeft className="h-3.5 w-3.5" />
            <span>{bk.changeSeat}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCalibration}
            className="vp-glass-ornament rl-press rl-type-meta inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1 text-[var(--rl-text-secondary)] hover:text-[var(--rl-text-ink)]"
          >
            <IconCalibrate className="h-3.5 w-3.5" />
            <span>{bk.calibratePrompt}</span>
          </button>
        </div>

        <div aria-hidden="true" className="vp-window-bar mt-3 hidden sm:block" />
      </div>
    </div>
  );
}
