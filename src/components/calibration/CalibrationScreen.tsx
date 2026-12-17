import { useEffect, useRef, useState } from 'react';
import {
  ACCURACY_OPTIONS,
  ENVIRONMENT_TAGS,
  LEGROOM_OPTIONS,
  SEAT_WIDTH_OPTIONS,
} from '../../data/cinemas';
import { localizeCinemaName, localizeHallName } from '../../i18n/cinemaNamesEn';
import { useLocale } from '../../i18n/LocaleContext';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type {
  CinemaHall,
  FeedbackReport,
  LegroomOption,
  SeatWidthOption,
  SelectedSeat,
  UserProfile,
  VisualAccuracyOption,
} from '../../types/cinema';
import { IconCheck, IconClose, IconRecenter } from '../icons/CinemaIcons';

interface CalibrationScreenProps {
  cinema: CinemaHall;
  selectedSeat: SelectedSeat;
  userProfile: UserProfile;
  onCancel: () => void;
  onSubmitReport: (report: FeedbackReport) => Promise<void>;
}

export function CalibrationScreen({
  cinema,
  selectedSeat,
  userProfile,
  onCancel,
  onSubmitReport,
}: CalibrationScreenProps) {
  const { locale, t } = useLocale();
  const cal = t.calibration;

  const [heightInput, setHeightInput] = useState(String(userProfile.heightCm));
  const [weightInput, setWeightInput] = useState(userProfile.weightKg === null ? '' : String(userProfile.weightKg));
  const [visualAccuracy, setVisualAccuracy] = useState<VisualAccuracyOption>('非常準確');
  const [legroom, setLegroom] = useState<LegroomOption>('標準適中');
  const [seatWidth, setSeatWidth] = useState<SeatWidthOption>('標準');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [showCustomTagInput, setShowCustomTagInput] = useState(false);
  const [customTagText, setCustomTagText] = useState('');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const customInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showCustomTagInput) customInputRef.current?.focus();
  }, [showCustomTagInput]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const cleanTag = (raw: string) => Array.from(raw.replace(/^[#\s]+/, '').trim()).slice(0, 15).join('');

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((tItem) => tItem !== tag) : [...prev, tag]));
  };

  const addCustomTag = () => {
    const cleaned = cleanTag(customTagText);
    if (!cleaned) return;
    const formatted = `#${cleaned}`;
    if (!ENVIRONMENT_TAGS.includes(formatted) && !customTags.includes(formatted)) {
      setCustomTags((prev) => [...prev, formatted]);
    }
    setSelectedTags((prev) => (prev.includes(formatted) ? prev : [...prev, formatted]));
    setCustomTagText('');
  };

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setErrorMsg(null);

    let parsedHeight: number | null = null;
    if (heightInput.trim() !== '') {
      const n = Number(heightInput);
      if (!Number.isFinite(n) || n < 145 || n > 195) {
        setErrorMsg(cal.errHeight);
        return;
      }
      parsedHeight = Math.round(n);
    }

    let parsedWeight: number | null = null;
    if (weightInput.trim() !== '') {
      const n = Number(weightInput);
      if (!Number.isFinite(n) || n < 35 || n > 150) {
        setErrorMsg(cal.errWeight);
        return;
      }
      parsedWeight = Math.round(n);
    }

    const pendingTag = cleanTag(customTagText);
    const finalTags = [...selectedTags];
    if (pendingTag) {
      const formatted = `#${pendingTag}`;
      if (!finalTags.includes(formatted)) finalTags.push(formatted);
    }

    const trimmedNote = note.trim().slice(0, 400);
    const report: FeedbackReport = {
      id: `user-${Date.now()}`,
      cinemaId: cinema.id,
      rowLabel: selectedSeat.rowLabel,
      seatNumber: selectedSeat.seatNumber,
      heightCm: parsedHeight,
      weightKg: parsedWeight,
      visualAccuracy,
      legroom,
      seatWidth,
      tags: finalTags,
      ...(trimmedNote ? { note: trimmedNote } : {}),
      createdAt: new Date().toISOString(),
    };

    setIsSubmitting(true);
    try {
      await onSubmitReport(report);
    } finally {
      setIsSubmitting(false);
    }
  };

  const seatDisplay = t.topTitles.seat(selectedSeat.rowLabel, selectedSeat.seatNumber);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-2.5 sm:items-center sm:p-4"
      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.scrimStrong }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="calibration-heading"
        className="vp-glass-window flex max-h-[88dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-[28px] sm:rounded-[32px]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 px-5 pt-4 pb-2.5">
          <div className="min-w-0">
            <div className="rl-type-caps truncate" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
              {localizeCinemaName(cinema.cinemaName, locale)} · {localizeHallName(cinema.hallName, locale)}
            </div>
            <h2 id="calibration-heading" className="mt-0.5 truncate rl-type-card-title text-[var(--rl-text-ink)]">
              {cal.heading(selectedSeat.rowLabel, selectedSeat.seatNumber)}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label={cal.cancelAria}
            className="rl-press flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-[var(--rl-text-ink)]"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi }}
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form */}
        <div className="rl-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-[16px] px-4 py-3 rl-type-meta text-[var(--rl-text-ink)]"
              style={{
                backgroundColor: RUST_LETTERBOX_TOKENS.colors.vermilionTint,
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Body Profile Optional */}
          <section
            className="rounded-[20px] p-4"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="rl-type-row-title text-[var(--rl-text-ink)]">{cal.bodyTitle}</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setHeightInput(String(userProfile.heightCm));
                    setWeightInput(userProfile.weightKg === null ? '' : String(userProfile.weightKg));
                    setErrorMsg(null);
                  }}
                  className="rl-press rl-type-meta inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1 font-bold"
                  style={{
                    backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi,
                    color: RUST_LETTERBOX_TOKENS.colors.amber,
                  }}
                >
                  <IconRecenter className="h-3 w-3" />
                  <span>{cal.prefillBody}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeightInput('');
                    setWeightInput('');
                    setErrorMsg(null);
                  }}
                  className="rl-press rl-type-meta inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1 font-bold"
                  style={{
                    backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi,
                    color: RUST_LETTERBOX_TOKENS.colors.secondary,
                  }}
                >
                  <IconClose className="h-3 w-3" />
                  <span>{cal.clearBody}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cal-height-input" className="mb-1 block rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                  {cal.heightLabel}
                </label>
                <div className="relative">
                  <input
                    id="cal-height-input"
                    type="number"
                    min={145}
                    max={195}
                    placeholder={cal.optionalPlaceholder}
                    value={heightInput}
                    onChange={(e) => setHeightInput(e.target.value)}
                    className="rl-type-body rl-tabular h-[42px] w-full rounded-[14px] px-3 pr-10 text-[var(--rl-text-ink)] placeholder:text-[var(--rl-text-meta)]"
                    style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi }}
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                    cm
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="cal-weight-input" className="mb-1 block rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                  {cal.weightLabel}
                </label>
                <div className="relative">
                  <input
                    id="cal-weight-input"
                    type="number"
                    min={35}
                    max={150}
                    placeholder={cal.optionalPlaceholder}
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="rl-type-body rl-tabular h-[42px] w-full rounded-[14px] px-3 pr-10 text-[var(--rl-text-ink)] placeholder:text-[var(--rl-text-meta)]"
                    style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi }}
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                    kg
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 3D Accuracy Single Choice */}
          <section
            className="rounded-[20px] p-4"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
          >
            <div className="mb-2.5 rl-type-row-title text-[var(--rl-text-ink)]">{cal.accuracyQuestion}</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ACCURACY_OPTIONS.map((opt) => {
                const active = visualAccuracy === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setVisualAccuracy(opt)}
                    className="rl-press rl-type-meta min-h-[42px] rounded-[14px] px-3.5 py-2 text-left font-bold"
                    style={{
                      backgroundColor: active
                        ? RUST_LETTERBOX_TOKENS.colors.amber
                        : RUST_LETTERBOX_TOKENS.colors.panelHi,
                      color: active ? RUST_LETTERBOX_TOKENS.colors.inkInverse : RUST_LETTERBOX_TOKENS.colors.ink,
                    }}
                  >
                    {cal.accuracyOptions[opt]}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Legroom & Seat Width Single Choices */}
          <section
            className="space-y-3.5 rounded-[20px] p-4"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
          >
            <div>
              <div className="mb-2 rl-type-row-title text-[var(--rl-text-ink)]">{cal.legroomQuestion}</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {LEGROOM_OPTIONS.map((opt) => {
                  const active = legroom === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLegroom(opt)}
                      className="rl-press rl-type-meta min-h-[42px] rounded-[14px] px-3 py-2 text-center font-bold"
                      style={{
                        backgroundColor: active
                          ? RUST_LETTERBOX_TOKENS.colors.amber
                          : RUST_LETTERBOX_TOKENS.colors.panelHi,
                        color: active ? RUST_LETTERBOX_TOKENS.colors.inkInverse : RUST_LETTERBOX_TOKENS.colors.ink,
                      }}
                    >
                      {cal.legroomOptions[opt]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <div className="mb-2 rl-type-row-title text-[var(--rl-text-ink)]">{cal.seatWidthQuestion}</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SEAT_WIDTH_OPTIONS.map((opt) => {
                  const active = seatWidth === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSeatWidth(opt)}
                      className="rl-press rl-type-meta min-h-[42px] rounded-[14px] px-3 py-2 text-center font-bold"
                      style={{
                        backgroundColor: active
                          ? RUST_LETTERBOX_TOKENS.colors.amber
                          : RUST_LETTERBOX_TOKENS.colors.panelHi,
                        color: active ? RUST_LETTERBOX_TOKENS.colors.inkInverse : RUST_LETTERBOX_TOKENS.colors.ink,
                      }}
                    >
                      {cal.seatWidthOptions[opt]}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Multi-Select Environment Tags + Custom Tag */}
          <section
            className="rounded-[20px] p-4"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
          >
            <div className="mb-2.5 rl-type-row-title text-[var(--rl-text-ink)]">{cal.envTagsQuestion}</div>
            <div className="flex flex-wrap gap-1.5">
              {[...ENVIRONMENT_TAGS, ...customTags].map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    className="rl-press rl-type-meta inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 py-1 font-bold"
                    style={{
                      backgroundColor: active
                        ? RUST_LETTERBOX_TOKENS.colors.amber
                        : RUST_LETTERBOX_TOKENS.colors.panelHi,
                      color: active ? RUST_LETTERBOX_TOKENS.colors.inkInverse : RUST_LETTERBOX_TOKENS.colors.ink,
                    }}
                  >
                    {active && <IconCheck className="h-3 w-3" />}
                    <span>{cal.envTagLabels[tag] ?? tag}</span>
                  </button>
                );
              })}

              <button
                type="button"
                aria-expanded={showCustomTagInput}
                onClick={() => setShowCustomTagInput((v) => !v)}
                className="rl-press rl-type-meta min-h-[38px] rounded-full px-3 py-1 font-bold"
                style={{
                  backgroundColor: showCustomTagInput
                    ? RUST_LETTERBOX_TOKENS.colors.vermilion
                    : RUST_LETTERBOX_TOKENS.colors.panelHi,
                  color: RUST_LETTERBOX_TOKENS.colors.ink,
                }}
              >
                {cal.otherTagButton}
              </button>
            </div>

            {showCustomTagInput && (
              <div className="mt-3 flex items-center gap-2">
                <div className="relative flex-1">
                  <label htmlFor="cal-custom-tag-input" className="sr-only">
                    {cal.customTagAria}
                  </label>
                  <span
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 rl-type-chip"
                    style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}
                  >
                    #
                  </span>
                  <input
                    id="cal-custom-tag-input"
                    ref={customInputRef}
                    type="text"
                    maxLength={customTagText.startsWith('#') ? 16 : 15}
                    placeholder={cal.customTagPlaceholder}
                    value={customTagText}
                    onChange={(e) => setCustomTagText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        addCustomTag();
                      }
                    }}
                    className="rl-type-meta h-[42px] w-full rounded-[14px] pr-12 pl-7 text-[var(--rl-text-ink)] placeholder:text-[var(--rl-text-meta)]"
                    style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi }}
                  />
                  <span
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rl-type-meta rl-tabular"
                    style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}
                  >
                    {Array.from(customTagText.replace(/^[#\s]+/, '')).length}/15
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!cleanTag(customTagText)}
                  onClick={addCustomTag}
                  className="rl-press rl-type-chip h-[42px] shrink-0 rounded-[14px] px-4 disabled:opacity-40"
                  style={{
                    backgroundColor: RUST_LETTERBOX_TOKENS.colors.amber,
                    color: RUST_LETTERBOX_TOKENS.colors.inkInverse,
                  }}
                >
                  {cal.addTagButton}
                </button>
              </div>
            )}
          </section>

          <section
            className="rounded-[20px] p-4"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panel }}
          >
            <label htmlFor="cal-note-input" className="mb-2 block rl-type-row-title text-[var(--rl-text-ink)]">
              {cal.noteLabel}
            </label>
            <textarea
              id="cal-note-input"
              rows={2}
              maxLength={400}
              placeholder={cal.notePlaceholder}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rl-type-meta w-full resize-none rounded-[14px] p-3 text-[var(--rl-text-ink)] placeholder:text-[var(--rl-text-meta)]"
              style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.panelHi }}
            />
            <p className="mt-2 rl-type-meta leading-relaxed" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
              {cal.disclaimer}
            </p>
          </section>
        </div>

        {/* Pinned Tactile Decision Bar */}
        <div
          className="flex shrink-0 items-center justify-between px-5 py-3"
          style={{
            backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassFooter,
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            aria-label={cal.cancelAria}
            className="rl-press vp-gaze flex h-[40px] w-[62px] items-center justify-center rounded-full text-[var(--rl-text-ink)]"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTileHover }}
          >
            <IconClose className="h-[18px] w-[18px]" />
          </button>

          <div className="min-w-0 px-2 text-center">
            <div className="rl-type-caps truncate" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
              {cal.decisionLabel}
            </div>
            <div className="rl-type-meta rl-tabular truncate font-bold text-[var(--rl-text-ink)]">
              {seatDisplay}
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            aria-label={cal.confirmAria}
            className="rl-press flex h-[40px] w-[62px] items-center justify-center rounded-full hover:brightness-110 disabled:opacity-40"
            style={{
              backgroundColor: RUST_LETTERBOX_TOKENS.colors.lime,
              color: RUST_LETTERBOX_TOKENS.colors.inkInverse,
            }}
          >
            <IconCheck className="h-[19px] w-[19px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
