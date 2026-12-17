import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  getDefaultSeatForRow,
  getSeatNumber,
  isSelectableSeat,
} from '../../data/cinemas';
import { localizeChain, localizeHallName } from '../../i18n/cinemaNamesEn';
import { useLocale } from '../../i18n/LocaleContext';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type { AspectRatioOption, CinemaHall, SelectedSeat } from '../../types/cinema';
import { computeEyeLevelRecommendation, computeOpticsMetrics } from '../../utils/optics';
import {
  IconBody,
  IconChevronRight,
  IconCouple,
  IconExpand,
  IconEyeLevel,
  IconFit,
  IconWheelchair,
} from '../icons/CinemaIcons';

interface SeatMapPanelProps {
  cinema: CinemaHall;
  selectedSeat: SelectedSeat;
  onSelectSeat: (seat: SelectedSeat) => void;
  userHeightCm: number;
  frontOccluderHeightCm: number | null;
  aspectRatio: AspectRatioOption;
  onOpenBodyStudio: () => void;
  onProceedToView: () => void;
}

export function SeatMapPanel({
  cinema,
  selectedSeat,
  onSelectSeat,
  userHeightCm,
  frontOccluderHeightCm,
  aspectRatio,
  onOpenBodyStudio,
  onProceedToView,
}: SeatMapPanelProps) {
  const { locale, t } = useLocale();
  const sm = t.seatmap;
  const vf = t.viewfinder;
  const j = t.journey;

  const [fitToWidth, setFitToWidth] = useState(true);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(340);

  useEffect(() => {
    const el = scrollWrapRef.current;
    if (!el) return;
    const update = () => {
      setContainerWidth(Math.max(220, el.clientWidth));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hallMeta = useMemo(() => {
    const maxCols = Math.max(...cinema.rows.map((r) => r.seats.length));
    const wheelchairRows = cinema.rows.filter((r) => r.seats.includes(2)).map((r) => r.rowLabel);
    const hasCouple = cinema.rows.some((r) => r.seats.includes(3) || r.seats.includes(4));
    const hasReserved = cinema.rows.some((r) => r.seats.includes(5));
    return { maxCols, wheelchairRows, hasCouple, hasReserved };
  }, [cinema]);

  const eyeLevelRec = useMemo(() => computeEyeLevelRecommendation(cinema, userHeightCm), [cinema, userHeightCm]);
  const eyeLevelRowSet = useMemo(
    () => new Set(eyeLevelRec.recommendedRows.map((r) => r.rowIndex)),
    [eyeLevelRec.recommendedRows]
  );

  const metrics = useMemo(
    () => computeOpticsMetrics(cinema, selectedSeat, userHeightCm, frontOccluderHeightCm, aspectRatio, vf),
    [cinema, selectedSeat, userHeightCm, frontOccluderHeightCm, aspectRatio, vf]
  );

  const quickJumps = useMemo(() => {
    const totalRows = cinema.rows.length;
    const frontIdx = Math.min(totalRows - 1, 1);
    const midIdx = Math.floor(totalRows / 2);
    const bestIdx = eyeLevelRec.bestRowIndex;
    return [
      { id: 'front', rowIndex: frontIdx, label: sm.jumpFront(cinema.rows[frontIdx].rowLabel), isEyeLevel: false },
      { id: 'mid', rowIndex: midIdx, label: sm.jumpMid(cinema.rows[midIdx].rowLabel), isEyeLevel: false },
      { id: 'eye', rowIndex: bestIdx, label: sm.jumpEye(eyeLevelRec.bestRowLabel), isEyeLevel: true },
    ];
  }, [cinema, eyeLevelRec, sm]);

  useEffect(() => {
    if (fitToWidth) return;
    const wrap = scrollWrapRef.current;
    if (!wrap) return;
    const raf = window.requestAnimationFrame(() => {
      const maxScroll = wrap.scrollWidth - wrap.clientWidth;
      if (maxScroll <= 0) return;
      const selectedEl = wrap.querySelector('[data-selected-seat="true"]');
      if (selectedEl) {
        const wrapRect = wrap.getBoundingClientRect();
        const seatRect = selectedEl.getBoundingClientRect();
        const target = wrap.scrollLeft + (seatRect.left - wrapRect.left) + seatRect.width / 2 - wrap.clientWidth / 2;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        wrap.scrollTo({ left: Math.min(maxScroll, Math.max(0, target)), behavior: reduced ? 'auto' : 'smooth' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [cinema.id, selectedSeat.rowIndex, selectedSeat.colIndex, fitToWidth]);

  const { cellWidthPx, cellHeightPx, cellGapPx, cellFontPx, isDenseWide } = useMemo(() => {
    if (!fitToWidth) {
      return { cellWidthPx: 22, cellHeightPx: 24, cellGapPx: 3, cellFontPx: 10, isDenseWide: false };
    }
    const cols = Math.max(1, hallMeta.maxCols);
    const dense = cols >= 26;
    const rowLabelColsWidth = dense ? 42 : 52;
    const available = Math.max(180, containerWidth - rowLabelColsWidth);
    const gap = dense ? 1 : 2;
    const rawW = Math.floor((available - (cols - 1) * gap) / cols);
    const w = Math.min(24, Math.max(6, rawW));
    const h = w <= 9 ? 18 : w <= 14 ? 20 : 24;
    const font = w <= 8 ? 6.5 : w <= 11 ? 7.5 : w <= 14 ? 8.5 : 9.5;
    return { cellWidthPx: w, cellHeightPx: h, cellGapPx: gap, cellFontPx: font, isDenseWide: dense };
  }, [fitToWidth, containerWidth, hallMeta.maxCols]);

  const handleSeatClick = (rowIndex: number, colIndex: number) => {
    const row = cinema.rows[rowIndex];
    const cellType = row?.seats[colIndex] ?? 0;
    if (!isSelectableSeat(cellType)) return;
    onSelectSeat({
      rowIndex,
      colIndex,
      rowLabel: row.rowLabel,
      seatNumber: getSeatNumber(cinema, rowIndex, colIndex),
      seatType: cellType,
    });
  };

  const localizedChain = localizeChain(cinema.chain, locale);
  const localizedHall = localizeHallName(cinema.hallName, locale);
  const rangeWithUnit = locale === 'zh-HK' ? `${eyeLevelRec.rangeText} 排` : eyeLevelRec.rangeText;

  const angleColor =
    metrics.elevationTier === 'danger'
      ? RUST_LETTERBOX_TOKENS.colors.vermilion
      : metrics.elevationTier === 'mild'
      ? RUST_LETTERBOX_TOKENS.colors.amber
      : RUST_LETTERBOX_TOKENS.colors.lime;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      {/* Borderless Header Controls */}
      <div className="shrink-0 space-y-2.5 px-4 pt-4 pb-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="rl-type-meta truncate" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
              {localizedHall} · {sm.hallMeta(localizedChain, cinema.rowPitch, cinema.rowRiser)}
            </p>
            <p className="mt-0.5 rl-type-meta text-[var(--rl-text-secondary)]">{j.seatStepHelper}</p>
          </div>

          <button
            type="button"
            data-testid="open-body-fit-btn"
            onClick={onOpenBodyStudio}
            className="rl-press vp-gaze rl-type-meta inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 font-semibold"
            style={{
              backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile,
              color: RUST_LETTERBOX_TOKENS.colors.amber,
            }}
          >
            <IconBody className="h-3.5 w-3.5" />
            <span>{t.dock.bodyFitShort(userHeightCm)}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {quickJumps.map((jump) => {
              const target = getDefaultSeatForRow(cinema, jump.rowIndex);
              const isActive =
                selectedSeat.rowIndex === target.rowIndex && selectedSeat.colIndex === target.colIndex;
              return (
                <button
                  key={jump.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectSeat(target)}
                  className="rl-press vp-gaze rl-type-meta inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 font-semibold"
                  style={{
                    backgroundColor: isActive
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : RUST_LETTERBOX_TOKENS.colors.glassTile,
                    color: isActive
                      ? RUST_LETTERBOX_TOKENS.colors.inkInverse
                      : jump.isEyeLevel
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : RUST_LETTERBOX_TOKENS.colors.ink,
                  }}
                >
                  {jump.isEyeLevel && <IconEyeLevel className="h-3 w-3" />}
                  <span>{jump.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={!fitToWidth}
            onClick={() => setFitToWidth((v) => !v)}
            className="rl-press vp-gaze rl-type-meta inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 font-semibold"
            style={{
              backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile,
              color: RUST_LETTERBOX_TOKENS.colors.secondary,
            }}
          >
            {fitToWidth ? <IconExpand className="h-3.5 w-3.5" /> : <IconFit className="h-3.5 w-3.5" />}
            <span>{fitToWidth ? sm.zoomIn : sm.fitWidth}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Interactive Borderless Seat Map */}
      <div className="rl-scroll flex-1 overflow-y-auto px-4 py-3">
        <div
          ref={scrollWrapRef}
          className={`w-full ${fitToWidth ? 'overflow-x-hidden' : 'rl-scroll overflow-x-auto pb-2'}`}
        >
          <div className="mx-auto flex w-max min-w-full flex-col items-center">
            <div className="mb-3 w-full max-w-[320px] px-2">
              <svg viewBox="0 0 360 36" preserveAspectRatio="none" className="h-6 w-full" aria-hidden="true">
                <defs>
                  <linearGradient id="rlScreenArc" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
                    <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.96" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.32" />
                  </linearGradient>
                  <linearGradient id="rlScreenCone" x1="50%" y1="0%" x2="50%" y2="100%">
                    <stop offset="0%" stopColor="#FFB454" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#FFB454" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M 16 20 Q 180 2 344 20 L 354 36 Q 180 18 6 36 Z" fill="url(#rlScreenCone)" />
                <path d="M 16 20 Q 180 2 344 20" fill="none" stroke="url(#rlScreenArc)" strokeWidth="4" strokeLinecap="round" />
              </svg>
              <div
                className="-mt-1 text-center rl-type-caps rl-tabular"
                style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}
              >
                {sm.screenDirection(cinema.screenWidth, cinema.screenHeight)}
              </div>
            </div>

            <div className="flex flex-col gap-[5px]">
              {cinema.rows.map((row, rowIndex) => {
                const isRowSelected = selectedSeat.rowIndex === rowIndex;
                const isEyeSweetRow = eyeLevelRowSet.has(rowIndex);
                return (
                  <Fragment key={`${row.rowLabel}-${rowIndex}`}>
                    {row.walkwayBefore && (
                      <div className="my-1.5 flex items-center justify-center gap-2 px-6" aria-label={sm.walkwayAria}>
                        <div
                          className="h-px flex-1"
                          style={{
                            background: 'linear-gradient(90deg, transparent, rgba(255, 180, 84, 0.42), transparent)',
                          }}
                        />
                        <span className="rl-type-rail-label" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                          {sm.walkway}
                        </span>
                        <div
                          className="h-px flex-1"
                          style={{
                            background: 'linear-gradient(90deg, transparent, rgba(255, 180, 84, 0.42), transparent)',
                          }}
                        />
                      </div>
                    )}

                    <div
                      className={`flex items-center justify-center rounded-xl px-1 py-0.5 ${isDenseWide ? 'gap-1' : 'gap-1.5'}`}
                      style={{
                        backgroundColor: isEyeSweetRow ? RUST_LETTERBOX_TOKENS.colors.eyeRowBand : 'transparent',
                      }}
                    >
                      <span
                        className={`rl-tabular flex shrink-0 items-center justify-center gap-0.5 font-semibold ${isDenseWide ? 'w-[18px] text-[10px]' : 'w-[22px] text-[11px]'}`}
                        style={{
                          color: isRowSelected
                            ? RUST_LETTERBOX_TOKENS.colors.amber
                            : isEyeSweetRow
                            ? RUST_LETTERBOX_TOKENS.colors.amber
                            : RUST_LETTERBOX_TOKENS.colors.meta,
                        }}
                      >
                        {row.rowLabel}
                      </span>

                      <div className="flex items-center" style={{ gap: `${cellGapPx}px` }}>
                        {row.seats.map((cell, colIndex) => {
                          if (cell === 0 || cell === 6) {
                            return (
                              <div
                                key={colIndex}
                                aria-hidden="true"
                                style={{ width: `${cellWidthPx}px`, height: `${cellHeightPx}px` }}
                              />
                            );
                          }

                          if (cell === 5) {
                            return (
                              <div
                                key={colIndex}
                                title={sm.reservedTitle(row.rowLabel)}
                                aria-label={sm.reservedAria(row.rowLabel)}
                                className="cursor-not-allowed rounded-t-[5px] rounded-b-[3px]"
                                style={{
                                  width: `${cellWidthPx}px`,
                                  height: `${cellHeightPx}px`,
                                  backgroundColor: RUST_LETTERBOX_TOKENS.colors.seatReserved,
                                }}
                              />
                            );
                          }

                          const seatNum = getSeatNumber(cinema, rowIndex, colIndex);
                          const isSelected = selectedSeat.rowIndex === rowIndex && selectedSeat.colIndex === colIndex;
                          const isWheelchair = cell === 2;
                          const isCoupleLeft = cell === 3;
                          const isCoupleRight = cell === 4;
                          const isCouple = isCoupleLeft || isCoupleRight;
                          const typeSuffix = isWheelchair
                            ? sm.seatSuffixWheelchair
                            : isCouple
                            ? sm.seatSuffixCouple
                            : '';

                          const bg = isSelected
                            ? RUST_LETTERBOX_TOKENS.colors.seatSelected
                            : isWheelchair
                            ? RUST_LETTERBOX_TOKENS.colors.seatWheelchair
                            : isCouple
                            ? RUST_LETTERBOX_TOKENS.colors.seatCouple
                            : RUST_LETTERBOX_TOKENS.colors.seatRegular;

                          const fg = isSelected
                            ? RUST_LETTERBOX_TOKENS.colors.inkInverse
                            : isWheelchair
                            ? RUST_LETTERBOX_TOKENS.colors.seatWheelchairInk
                            : isCouple
                            ? RUST_LETTERBOX_TOKENS.colors.coupleIconInk
                            : RUST_LETTERBOX_TOKENS.colors.ink;

                          const radiusClass = isCoupleLeft
                            ? 'rounded-tl-[6px] rounded-bl-[3px] rounded-tr-none rounded-br-none'
                            : isCoupleRight
                            ? 'rounded-tr-[6px] rounded-br-[3px] rounded-tl-none rounded-bl-none'
                            : 'rounded-t-[6px] rounded-b-[3px]';

                          return (
                            <button
                              key={colIndex}
                              type="button"
                              data-selected-seat={isSelected ? 'true' : undefined}
                              aria-pressed={isSelected}
                              aria-label={sm.seatAria(row.rowLabel, seatNum, typeSuffix)}
                              title={sm.seatAria(row.rowLabel, seatNum, typeSuffix)}
                              onClick={() => handleSeatClick(rowIndex, colIndex)}
                              className={`rl-press rl-tabular relative flex shrink-0 items-center justify-center leading-none font-semibold hover:brightness-125 ${radiusClass}`}
                              style={{
                                width: `${cellWidthPx}px`,
                                height: `${cellHeightPx}px`,
                                fontSize: `${cellFontPx}px`,
                                backgroundColor: bg,
                                border: 'none',
                                boxShadow: isSelected
                                  ? RUST_LETTERBOX_TOKENS.shadows.seatSelectedGlow
                                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.14)',
                                color: fg,
                                zIndex: isSelected ? 10 : 1,
                                transform: isSelected ? 'scale(1.12)' : undefined,
                              }}
                            >
                              {isWheelchair ? <IconWheelchair className="h-2.5 w-2.5" /> : <span>{seatNum}</span>}
                            </button>
                          );
                        })}
                      </div>

                      <span
                        className={`rl-tabular shrink-0 text-center font-semibold ${isDenseWide ? 'w-[18px] text-[10px]' : 'w-[22px] text-[11px]'}`}
                        style={{
                          color: isRowSelected
                            ? RUST_LETTERBOX_TOKENS.colors.amber
                            : isEyeSweetRow
                            ? RUST_LETTERBOX_TOKENS.colors.amber
                            : RUST_LETTERBOX_TOKENS.colors.meta,
                        }}
                      >
                        {row.rowLabel}
                      </span>
                    </div>
                  </Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Compact Borderless Legend Row */}
        <div
          className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pt-2 rl-type-meta"
          style={{
            color: RUST_LETTERBOX_TOKENS.colors.meta,
          }}
        >
          <span className="inline-flex items-center gap-1" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
            <IconEyeLevel className="h-3 w-3" />
            <span>{sm.eyeLevelBadge(rangeWithUnit)}</span>
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-t-[4px] rounded-b-[2px]"
              style={{
                backgroundColor: RUST_LETTERBOX_TOKENS.colors.seatRegular,
              }}
            />
            <span>{sm.legendRegular}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-t-[4px] rounded-b-[2px]"
              style={{
                backgroundColor: RUST_LETTERBOX_TOKENS.colors.seatSelected,
                boxShadow: RUST_LETTERBOX_TOKENS.shadows.seatSelectedGlow,
              }}
            />
            <span className="text-[var(--rl-text-ink)]">{sm.legendSelected}</span>
          </div>
          {hallMeta.hasCouple && (
            <div className="flex items-center gap-1.5">
              <span
                className="inline-flex h-3 w-5 items-center justify-center rounded-t-[4px] rounded-b-[2px]"
                style={{
                  backgroundColor: RUST_LETTERBOX_TOKENS.colors.seatCouple,
                  color: RUST_LETTERBOX_TOKENS.colors.coupleIconInk,
                }}
              >
                <IconCouple className="h-2 w-2" />
              </span>
              <span>{sm.legendCouple}</span>
            </div>
          )}
          {hallMeta.wheelchairRows.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span
                className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-[4px]"
                style={{
                  backgroundColor: RUST_LETTERBOX_TOKENS.colors.seatWheelchair,
                  color: RUST_LETTERBOX_TOKENS.colors.seatWheelchairInk,
                }}
              >
                <IconWheelchair className="h-2.5 w-2.5" />
              </span>
              <span>{sm.legendWheelchair(hallMeta.wheelchairRows.join(', '))}</span>
            </div>
          )}
          {hallMeta.hasReserved && (
            <div className="flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded-t-[4px] rounded-b-[2px]"
                style={{
                  backgroundColor: RUST_LETTERBOX_TOKENS.colors.seatReserved,
                }}
              />
              <span>{sm.legendReserved}</span>
            </div>
          )}
          <span className="rl-tabular">{cinema.numberingDirection === 'RTL' ? sm.numberingRtl : sm.numberingLtr}</span>
        </div>
      </div>

      {/* Integrated Frosted Seat Verdict & Luminous White CTA */}
      <div
        className="flex shrink-0 items-center justify-between gap-3 px-4 py-3.5"
        style={{
          backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassFooter,
        }}
      >
        <div className="min-w-0">
          <div className="rl-type-row-title rl-tabular truncate" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
            {sm.seatReadout(selectedSeat.rowLabel, selectedSeat.seatNumber)}
          </div>
          <div className="rl-type-meta rl-tabular truncate" style={{ color: angleColor }}>
            {metrics.elevationDeg.toFixed(1)}° {metrics.elevationLabel} · {metrics.directDistance.toFixed(1)}m
          </div>
        </div>

        <button
          type="button"
          data-testid="step-to-view-btn"
          onClick={onProceedToView}
          className="rl-press rl-type-chip inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full px-5 font-semibold hover:brightness-105"
          style={{
            background: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryGradient,
            color: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryInk,
            boxShadow: RUST_LETTERBOX_TOKENS.shadows.ctaLuminous,
          }}
        >
          <span>{j.ctaToView}</span>
          <IconChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
