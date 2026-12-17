import { useEffect, useMemo, useState } from 'react';
import {
  HEIGHT_PRESETS,
  WEIGHT_PRESETS,
  getDefaultSeatForRow,
} from '../../data/cinemas';
import { useLocale } from '../../i18n/LocaleContext';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type { CinemaHall, FeedbackReport, SelectedSeat, UserProfile } from '../../types/cinema';
import { evaluateSeatComfort } from '../../utils/comfort';
import {
  computeAllRowElevations,
  computeEyeLevelRecommendation,
  getSittingEyeOffset,
} from '../../utils/optics';
import { OdometerText } from '../chrome/OdometerText';
import { IconCalibrate, IconClose, IconEyeLevel } from '../icons/CinemaIcons';

interface BodyStudioPanelProps {
  cinema: CinemaHall;
  selectedSeat: SelectedSeat;
  onSelectSeat: (seat: SelectedSeat) => void;
  userProfile: UserProfile;
  onHeightChange: (cm: number) => void;
  onWeightChange: (kg: number | null) => void;
  reports: FeedbackReport[];
  onOpenCalibration: () => void;
}

export function BodyStudioPanel({
  cinema,
  selectedSeat,
  onSelectSeat,
  userProfile,
  onHeightChange,
  onWeightChange,
  reports,
  onOpenCalibration,
}: BodyStudioPanelProps) {
  const { locale, t } = useLocale();
  const st = t.studio;

  const [weightInput, setWeightInput] = useState(userProfile.weightKg === null ? '' : String(userProfile.weightKg));

  useEffect(() => {
    setWeightInput(userProfile.weightKg === null ? '' : String(userProfile.weightKg));
  }, [userProfile.weightKg]);

  const sittingEyeM = getSittingEyeOffset(userProfile.heightCm);
  const eyeLevelRec = useMemo(() => computeEyeLevelRecommendation(cinema, userProfile.heightCm), [cinema, userProfile.heightCm]);
  const rowElevations = useMemo(() => computeAllRowElevations(cinema, userProfile.heightCm), [cinema, userProfile.heightCm]);
  const comfort = useMemo(
    () => evaluateSeatComfort(cinema, selectedSeat, userProfile, reports, t),
    [cinema, selectedSeat, userProfile, reports, t]
  );

  const maxAbsDeg = useMemo(
    () => Math.max(25, ...rowElevations.map((r) => Math.abs(r.elevationDeg))),
    [rowElevations]
  );

  const handleWeightPreset = (kg: number) => {
    if (userProfile.weightKg === kg) {
      onWeightChange(null);
      setWeightInput('');
    } else {
      onWeightChange(kg);
      setWeightInput(String(kg));
    }
  };

  const handleWeightInputChange = (val: string) => {
    setWeightInput(val);
    if (val.trim() === '') {
      onWeightChange(null);
      return;
    }
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed >= 35 && parsed <= 150) {
      onWeightChange(Math.round(parsed));
    }
  };

  const handleWeightInputBlur = () => {
    if (weightInput.trim() === '') {
      onWeightChange(null);
      setWeightInput('');
      return;
    }
    const parsed = Number(weightInput);
    if (!Number.isFinite(parsed)) {
      onWeightChange(null);
      setWeightInput('');
      return;
    }
    const clamped = Math.min(150, Math.max(35, Math.round(parsed)));
    onWeightChange(clamped);
    setWeightInput(String(clamped));
  };

  const profileSummary =
    userProfile.weightKg === null
      ? locale === 'en'
        ? `${userProfile.heightCm}cm`
        : `約 ${userProfile.heightCm}cm`
      : locale === 'en'
      ? `${userProfile.heightCm}cm / ${userProfile.weightKg}kg`
      : `約 ${userProfile.heightCm}cm / ${userProfile.weightKg}kg`;

  const reportProgressPct = Math.min(100, Math.round((comfort.realReportCount / 10) * 100));
  const rangeWithUnit = locale === 'zh-HK' ? `${eyeLevelRec.rangeText} 排` : eyeLevelRec.rangeText;

  return (
    <div className="rl-scroll h-full w-full space-y-3 overflow-y-auto px-4 pb-5">
      {/* Hero Sitting Eye Height */}
      <div className="px-1 pt-0.5">
        <div className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
          {st.sittingEyeLabel}
        </div>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <div className="rl-type-figure text-[var(--rl-text-ink)]">
            <OdometerText value={`+${sittingEyeM.toFixed(2)}m`} />
          </div>

          <button
            type="button"
            onClick={() => onSelectSeat(getDefaultSeatForRow(cinema, eyeLevelRec.bestRowIndex))}
            className="rl-press rl-type-caps inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1"
            style={{
              backgroundColor: RUST_LETTERBOX_TOKENS.colors.amberTint,
              color: RUST_LETTERBOX_TOKENS.colors.amber,
            }}
          >
            <IconEyeLevel className="h-3.5 w-3.5" />
            <span>{st.eyeLevelButton(rangeWithUnit)}</span>
          </button>
        </div>
      </div>

      {/* Interactive Row Viewing-Angle Capsule Bar Chart */}
      <section
        aria-label={st.chartSectionAria}
        className="rounded-[20px] p-4"
        style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
      >
        <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="rl-type-caps text-[var(--rl-text-ink)]">{st.chartTitle}</h2>
          <span className="rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
            {st.chartHint}
          </span>
        </div>

        <div className="flex w-full items-end justify-between gap-[3px] pt-2 pb-1 sm:gap-1.5">
          {rowElevations.map((pt) => {
            const isSelected = pt.rowIndex === selectedSeat.rowIndex;
            const absDeg = Math.abs(pt.elevationDeg);
            const barPx = Math.max(16, Math.round((absDeg / maxAbsDeg) * 78));
            const isDense = rowElevations.length > 14;
            const barColor = isSelected
              ? RUST_LETTERBOX_TOKENS.colors.amber
              : pt.isDanger
              ? RUST_LETTERBOX_TOKENS.colors.vermilion
              : 'rgba(255, 255, 255, 0.30)';

            return (
              <button
                key={`${pt.rowLabel}-${pt.rowIndex}`}
                type="button"
                aria-pressed={isSelected}
                aria-label={st.chartBarAria(pt.rowLabel, pt.elevationDeg.toFixed(1))}
                onClick={() => onSelectSeat(getDefaultSeatForRow(cinema, pt.rowIndex))}
                className="rl-press flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-end gap-1"
              >
                <span
                  className={`rl-tabular font-extrabold leading-none ${isDense ? 'text-[8.5px]' : 'text-[9.5px] sm:text-[10px]'}`}
                  style={{
                    color: isSelected
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : RUST_LETTERBOX_TOKENS.colors.meta,
                  }}
                >
                  {Math.round(pt.elevationDeg)}°
                </span>

                <span
                  className="w-full max-w-[18px] rounded-full transition-all sm:max-w-[22px]"
                  style={{
                    height: `${barPx}px`,
                    backgroundColor: barColor,
                  }}
                />

                <span
                  className={`rl-tabular font-extrabold leading-none ${isDense ? 'text-[9.5px]' : 'text-[10.5px] sm:text-[11px]'}`}
                  style={{
                    color: isSelected
                      ? RUST_LETTERBOX_TOKENS.colors.ink
                      : RUST_LETTERBOX_TOKENS.colors.meta,
                  }}
                >
                  {pt.rowLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3-Column Metric Tiles */}
      <div className="grid grid-cols-3 gap-2.5">
        <div
          className="rounded-[18px] p-3.5"
          style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
        >
          <div className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
            {st.tileAccuracyTitle}
          </div>
          <div className="mt-1.5 rl-type-card-title rl-tabular text-[var(--rl-text-ink)]">
            {comfort.hasSufficientRealData ? `${comfort.accuracyPercentage}%` : st.tileAccuracyBuilding}
          </div>
          <div className="mt-0.5 truncate rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
            {comfort.hasSufficientRealData ? comfort.accuracySummary : st.tileAccuracySub}
          </div>
        </div>

        <div
          className="rounded-[18px] p-3.5"
          style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
        >
          <div className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
            {st.tileLegroomTitle}
          </div>
          <div className="mt-1.5 rl-type-card-title rl-tabular text-[var(--rl-text-ink)]">
            {cinema.rowPitch}m
          </div>
          <div className="mt-0.5 truncate rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
            {comfort.legroomSummary.replace(/（.*?）|\(.*?\)/g, '').trim()}
          </div>
        </div>

        <div
          className="rounded-[18px] p-3.5"
          style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
        >
          <div className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
            {st.tileSeatWidthTitle}
          </div>
          <div className="mt-1.5 rl-type-card-title rl-tabular text-[var(--rl-text-ink)]">
            {cinema.seatWidth}m
          </div>
          <div className="mt-0.5 truncate rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.lime }}>
            {comfort.seatWidthSummary.replace(/（.*?）|\(.*?\)/g, '').trim()}
          </div>
        </div>
      </div>

      {/* Biomechanical Profile Controls Card */}
      <section
        aria-label={st.profileSectionAria}
        className="rounded-[20px] p-4"
        style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="rl-type-row-title text-[var(--rl-text-ink)]">{st.profileTitle}</h2>
          <span className="rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
            {st.profileHint}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="studio-height-slider" className="rl-type-meta text-[var(--rl-text-secondary)]">
              {st.heightLabel}
            </label>
            <span
              className="rl-type-chip rl-tabular rounded-full px-2.5 py-1"
              style={{
                backgroundColor: RUST_LETTERBOX_TOKENS.colors.amber,
                color: RUST_LETTERBOX_TOKENS.colors.inkInverse,
              }}
            >
              {userProfile.heightCm}cm
            </span>
          </div>

          <input
            id="studio-height-slider"
            type="range"
            min={145}
            max={195}
            step={1}
            value={userProfile.heightCm}
            onPointerDown={(e) => e.stopPropagation()}
            onInput={(e) => onHeightChange(Number((e.target as HTMLInputElement).value))}
            onChange={(e) => onHeightChange(Number(e.target.value))}
            className="rl-slider w-full touch-none"
          />

          <div className="grid grid-cols-4 gap-2">
            {HEIGHT_PRESETS.map((cm) => {
              const active = userProfile.heightCm === cm;
              return (
                <button
                  key={cm}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onHeightChange(cm)}
                  className="rl-press rl-type-chip rl-tabular min-h-[40px] rounded-[12px]"
                  style={{
                    backgroundColor: active
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : RUST_LETTERBOX_TOKENS.colors.panelHi,
                    color: active ? RUST_LETTERBOX_TOKENS.colors.inkInverse : RUST_LETTERBOX_TOKENS.colors.ink,
                  }}
                >
                  {cm}cm
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 pt-1">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor="studio-weight-input" className="rl-type-meta text-[var(--rl-text-secondary)]">
              {st.weightLabel}
            </label>
            <div className="relative flex items-center">
              <input
                id="studio-weight-input"
                type="number"
                min={35}
                max={150}
                placeholder={st.weightPlaceholder}
                value={weightInput}
                onChange={(e) => handleWeightInputChange(e.target.value)}
                onBlur={handleWeightInputBlur}
                className="rl-type-chip rl-tabular h-[40px] w-[100px] rounded-[12px] px-3 pr-8 text-[var(--rl-text-ink)] placeholder:text-[var(--rl-text-meta)]"
                style={{
                  backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi,
                }}
              />
              {weightInput !== '' ? (
                <button
                  type="button"
                  aria-label={st.weightClearAria}
                  onClick={() => {
                    onWeightChange(null);
                    setWeightInput('');
                  }}
                  className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full text-[var(--rl-text-meta)] hover:text-[var(--rl-text-ink)]"
                >
                  <IconClose className="h-3.5 w-3.5" />
                </button>
              ) : (
                <span
                  className="pointer-events-none absolute right-2.5 rl-type-meta"
                  style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}
                >
                  {st.weightUnit}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {WEIGHT_PRESETS.map((kg) => {
              const active = userProfile.weightKg === kg;
              return (
                <button
                  key={kg}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleWeightPreset(kg)}
                  className="rl-press rl-type-chip rl-tabular min-h-[40px] rounded-[12px]"
                  style={{
                    backgroundColor: active
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : RUST_LETTERBOX_TOKENS.colors.panelHi,
                    color: active ? RUST_LETTERBOX_TOKENS.colors.inkInverse : RUST_LETTERBOX_TOKENS.colors.ink,
                  }}
                >
                  {kg}kg
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Physical Evaluation & Audience Feedback Aggregation Card */}
      <section
        aria-label={st.comfortSectionAria}
        className="rounded-[20px] p-4"
        style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
            {comfort.isCrowdVerified ? st.crowdVerifiedBadge : st.physicalEstimateBadge}
          </span>
          <button
            type="button"
            onClick={onOpenCalibration}
            className="rl-press rl-type-meta inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1 font-bold"
            style={{
              backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi,
              color: RUST_LETTERBOX_TOKENS.colors.amber,
            }}
          >
            <IconCalibrate className="h-3.5 w-3.5" />
            <span>{st.calibrateAction}</span>
          </button>
        </div>

        <p className="mt-2 rl-type-body text-[var(--rl-text-secondary)]">
          {comfort.isCrowdVerified
            ? st.crowdVerifiedBody(
                profileSummary,
                comfort.comfortableCount,
                comfort.comfortPercentage,
                comfort.matchedCount
              )
            : st.physicalEstimateBody(
                cinema.rowPitch,
                cinema.seatWidth,
                profileSummary,
                comfort.legroomSummary,
                comfort.seatWidthSummary
              )}
        </p>

        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between rl-type-meta">
            <span style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>{st.reportProgressLabel}</span>
            <span className="rl-tabular text-[var(--rl-text-ink)]">
              {st.reportCount(comfort.realReportCount)}
            </span>
          </div>
          <div
            className="flex h-[10px] w-full overflow-hidden rounded-full p-[2px]"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(comfort.realReportCount > 0 ? 10 : 0, reportProgressPct)}%`,
                backgroundColor: comfort.hasSufficientRealData
                  ? RUST_LETTERBOX_TOKENS.colors.lime
                  : RUST_LETTERBOX_TOKENS.colors.amber,
              }}
            />
          </div>
          <p className="mt-1.5 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
            {st.reportThresholdHint}
          </p>
        </div>

        <div className="mt-4 pt-1">
          <div className="mb-2 flex items-center justify-between">
            <span className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
              {st.envTagsTitle}
            </span>
            <span className="rl-type-meta rl-tabular" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
              {st.envTagsCount(comfort.realReportCount)}
            </span>
          </div>

          {comfort.topTags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {comfort.topTags.map((item) => {
                const mapped = t.calibration.envTagLabels[item.tag];
                const hasCjk = /[\u4e00-\u9fff]/.test(item.tag);
                const displayTag = mapped
                  ? mapped
                  : locale === 'en' && hasCjk
                  ? '#ViewerTag'
                  : locale === 'zh-HK' && !hasCjk
                  ? '#觀眾標籤'
                  : item.tag;
                return (
                  <span
                    key={item.tag}
                    className="rl-type-meta rl-tabular inline-flex items-center gap-1 rounded-full px-2.5 py-1"
                    style={{
                      backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi,
                      color: RUST_LETTERBOX_TOKENS.colors.ink,
                    }}
                  >
                    <span style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>{displayTag}</span>
                    <span style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>{item.count}</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] px-3 py-2"
              style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi }}
            >
              <span className="rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                {st.envTagsEmpty}
              </span>
              <button
                type="button"
                onClick={onOpenCalibration}
                className="rl-press rl-type-meta min-h-[36px] rounded-full px-3.5 py-1 font-bold"
                style={{
                  background: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryGradient,
                  color: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryInk,
                  boxShadow: RUST_LETTERBOX_TOKENS.shadows.ctaLuminous,
                }}
              >
                {st.reportNow}
              </button>
            </div>
          )}
        </div>
      </section>

      <p className="px-1 text-center rl-type-meta leading-relaxed" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
        {st.legalDisclaimer}
      </p>
    </div>
  );
}
