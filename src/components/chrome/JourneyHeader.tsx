import { useLocale } from '../../i18n/LocaleContext';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type { JourneyStep } from '../../types/cinema';
import { IconChevronLeft, IconCinemaPin, IconExpand, IconEyeOff, IconFit, IconRecenter } from '../icons/CinemaIcons';

interface JourneyHeaderProps {
  step: JourneyStep;
  onSelectStep: (step: JourneyStep) => void;
  cinemaLabel: string;
  hallShortLabel?: string;
  isPureMode: boolean;
  onTogglePureMode: () => void;
  dimmed?: boolean;
  lensMode?: 'whole' | 'eye';
  onToggleLens?: () => void;
  arMotionEnabled?: boolean;
  onToggleArMotion?: () => void;
}

export function JourneyHeader({
  step,
  onSelectStep,
  cinemaLabel,
  hallShortLabel,
  isPureMode,
  onTogglePureMode,
  dimmed = false,
  lensMode = 'whole',
  onToggleLens,
  arMotionEnabled = false,
  onToggleArMotion,
}: JourneyHeaderProps) {
  const { toggleLocale, t } = useLocale();
  const j = t.journey;
  const dk = t.dock;

  if (isPureMode) return null;

  const steps: { id: JourneyStep; num: number; label: string }[] = [
    { id: 'cinema', num: 1, label: j.stepCinema },
    { id: 'seat', num: 2, label: j.stepSeat },
    { id: 'view', num: 3, label: j.stepView },
    { id: 'book', num: 4, label: j.stepBook },
  ];

  const activeIdx = steps.findIndex((s) => s.id === step);

  return (
    <header
      className={`pointer-events-none fixed top-0 right-0 left-0 z-30 transition-opacity duration-150 ${
        dimmed ? 'opacity-10' : 'opacity-100'
      }`}
      style={{
        backgroundColor: 'transparent',
        borderBottom: 'none',
        paddingTop: 'max(10px, env(safe-area-inset-top))',
      }}
    >
      {/* Top Row: Detached Floating visionOS Glass Capsules */}
      <div className="mx-auto flex h-[44px] w-full max-w-[1440px] items-center justify-between gap-2 px-2.5 sm:px-5">
        {/* Left: Back-to-Seat on mobile Step 3, or clickable Cinema Crumb */}
        {step === 'view' ? (
          <>
            <button
              type="button"
              onClick={() => onSelectStep('seat')}
              className="vp-glass-ornament pointer-events-auto rl-press inline-flex h-[36px] min-w-0 max-w-[132px] items-center gap-1 rounded-full px-3 text-left md:hidden"
            >
              <IconChevronLeft className="h-3.5 w-3.5 shrink-0 text-[var(--rl-text-secondary)]" />
              <span className="rl-type-meta truncate font-semibold text-[var(--rl-text-ink)]">
                {hallShortLabel || dk.backToSeatShort}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectStep('cinema')}
              className="vp-glass-ornament pointer-events-auto rl-press hidden h-[36px] min-w-0 max-w-[260px] items-center gap-1.5 rounded-full px-3 py-1 text-left md:inline-flex"
            >
              <IconCinemaPin
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}
              />
              <span className="rl-type-meta truncate font-semibold text-[var(--rl-text-ink)]">
                {cinemaLabel}
              </span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onSelectStep('cinema')}
            className="vp-glass-ornament pointer-events-auto rl-press inline-flex h-[36px] min-w-0 max-w-[220px] items-center gap-1.5 rounded-full px-3 py-1 text-left sm:max-w-[280px]"
          >
            <IconCinemaPin
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}
            />
            <span className="rl-type-meta truncate font-semibold text-[var(--rl-text-ink)]">
              {cinemaLabel}
            </span>
          </button>
        )}

        {/* Center: Desktop 4-Step Segmented Spatial Glass Pill */}
        <nav
          aria-label={t.modePill.navAria}
          className="vp-glass-ornament pointer-events-auto hidden items-center gap-0.5 rounded-full p-1 md:flex"
        >
          {steps.map((item, idx) => {
            const active = item.id === step;
            const visited = idx < activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelectStep(item.id)}
                className="rl-press flex h-[30px] items-center gap-1.5 rounded-full px-3 transition-colors"
                style={{
                  backgroundColor: active
                    ? RUST_LETTERBOX_TOKENS.colors.glassPillActive
                    : 'transparent',
                }}
              >
                <span
                  className="rl-tabular flex h-[18px] w-[18px] items-center justify-center rounded-full text-[11px] font-semibold"
                  style={{
                    backgroundColor: active
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : visited
                      ? RUST_LETTERBOX_TOKENS.colors.glassTile
                      : 'transparent',
                    color: active
                      ? RUST_LETTERBOX_TOKENS.colors.inkInverse
                      : visited
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : RUST_LETTERBOX_TOKENS.colors.meta,
                  }}
                >
                  {item.num}
                </span>
                <span
                  className="rl-type-meta font-semibold whitespace-nowrap"
                  style={{
                    color: active
                      ? RUST_LETTERBOX_TOKENS.colors.ink
                      : visited
                      ? RUST_LETTERBOX_TOKENS.colors.secondary
                      : RUST_LETTERBOX_TOKENS.colors.meta,
                  }}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right: Step 3 Whole-Hall Lens + AR Motion + Locale + Pure View */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          {step === 'view' && onToggleLens && (
            <button
              type="button"
              data-testid="lens-toggle-btn"
              aria-label={dk.lensToggleAria}
              aria-pressed={lensMode === 'whole'}
              onClick={onToggleLens}
              className="vp-glass-ornament rl-press inline-flex h-[36px] items-center gap-1 rounded-full px-3 text-[var(--rl-text-ink)]"
              style={
                lensMode === 'whole'
                  ? undefined
                  : { backgroundColor: RUST_LETTERBOX_TOKENS.colors.amberTint }
              }
            >
              {lensMode === 'whole' ? (
                <IconExpand className="h-3.5 w-3.5 shrink-0" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }} />
              ) : (
                <IconFit className="h-3.5 w-3.5 shrink-0" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }} />
              )}
              <span className="rl-type-meta text-[12px] font-semibold whitespace-nowrap">
                {lensMode === 'whole' ? dk.lensWhole : dk.lensEye}
              </span>
            </button>
          )}

          {step === 'view' && onToggleArMotion && (
            <button
              type="button"
              data-testid="ar-motion-btn"
              aria-label={dk.arMotionAria}
              aria-pressed={arMotionEnabled}
              onClick={onToggleArMotion}
              className="vp-glass-ornament rl-press inline-flex h-[36px] items-center gap-1 rounded-full px-3"
              style={{
                backgroundColor: arMotionEnabled
                  ? RUST_LETTERBOX_TOKENS.colors.amberTint
                  : undefined,
                color: arMotionEnabled
                  ? RUST_LETTERBOX_TOKENS.colors.amber
                  : RUST_LETTERBOX_TOKENS.colors.ink,
              }}
            >
              <IconRecenter className="h-3.5 w-3.5 shrink-0" />
              <span className="rl-type-meta text-[12px] font-semibold whitespace-nowrap">
                {arMotionEnabled ? dk.arMotionOn : dk.arMotionOff}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={t.langSwitchAria}
            data-testid="lang-switch-btn"
            className="vp-glass-ornament rl-press rl-type-caps inline-flex h-[36px] min-w-[38px] items-center justify-center rounded-full px-2.5 text-[var(--rl-text-ink)]"
          >
            {t.langSwitchLabel}
          </button>

          {step === 'view' && (
            <button
              type="button"
              onClick={onTogglePureMode}
              aria-label={t.immersive.toggleAria}
              aria-pressed={isPureMode}
              data-testid="immersive-toggle-btn"
              className="vp-glass-ornament rl-press inline-flex h-[36px] items-center gap-1 rounded-full px-3 text-[var(--rl-text-ink)]"
            >
              <IconEyeOff className="h-3.5 w-3.5 shrink-0" style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }} />
              <span className="rl-type-meta hidden sm:inline">{t.immersive.enter}</span>
            </button>
          )}
        </div>
      </div>

      {/* Floating Detached Mobile Journey Segmented Pill (Hidden on Step 3 View for full AR space) */}
      {step !== 'view' && (
        <div className="mt-1.5 flex justify-center px-2.5 md:hidden">
          <nav
            aria-label={t.modePill.navAria}
            className="vp-glass-ornament pointer-events-auto flex h-[36px] w-full max-w-[420px] items-center justify-between gap-0.5 rounded-full p-1"
          >
            {steps.map((item, idx) => {
              const active = item.id === step;
              const visited = idx < activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'step' : undefined}
                  onClick={() => onSelectStep(item.id)}
                  className="rl-press flex h-full flex-1 items-center justify-center gap-1 rounded-full px-1.5 transition-colors"
                  style={{
                    backgroundColor: active
                      ? RUST_LETTERBOX_TOKENS.colors.glassPillActive
                      : 'transparent',
                  }}
                >
                  <span
                    className="rl-tabular text-[11px] font-semibold"
                    style={{
                      color: active
                        ? RUST_LETTERBOX_TOKENS.colors.amber
                        : visited
                        ? RUST_LETTERBOX_TOKENS.colors.secondary
                        : RUST_LETTERBOX_TOKENS.colors.meta,
                    }}
                  >
                    {item.num}.
                  </span>
                  <span
                    className="rl-type-meta text-[12px] font-semibold whitespace-nowrap"
                    style={{
                      color: active
                        ? RUST_LETTERBOX_TOKENS.colors.ink
                        : visited
                        ? RUST_LETTERBOX_TOKENS.colors.secondary
                        : RUST_LETTERBOX_TOKENS.colors.meta,
                    }}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
