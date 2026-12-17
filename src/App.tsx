import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { BookingGuidePanel } from './components/booking/BookingGuidePanel';
import { CalibrationScreen } from './components/calibration/CalibrationScreen';
import { JourneyHeader } from './components/chrome/JourneyHeader';
import { CinemaDirectoryPanel } from './components/directory/CinemaDirectoryPanel';
import { IconClose } from './components/icons/CinemaIcons';
import { SeatMapPanel } from './components/seatmap/SeatMapPanel';
import { BodyStudioPanel } from './components/studio/BodyStudioPanel';
import { ViewfinderStage } from './components/viewfinder/ViewfinderStage';
import {
  CINEMAS,
  formatCinemaDisplayTitle,
  getAdjacentSelectableSeat,
  getDefaultSeatForRow,
  getVenueKey,
  matchesFormatFilter,
} from './data/cinemas';
import { HK_MOVIES } from './data/movies';
import { localizeCinemaName, localizeHallName } from './i18n/cinemaNamesEn';
import { useLocale } from './i18n/LocaleContext';
import { RUST_LETTERBOX_TOKENS } from './theme/tokens';
import type {
  AspectRatioOption,
  CinemaHall,
  FeedbackReport,
  FormatFilterId,
  HKMovie,
  JourneyStep,
  PlaybackMode,
  SelectedSeat,
  UserProfile,
} from './types/cinema';
import { loadFeedbackReports, saveFeedbackReports } from './utils/comfort';
import { computeEyeLevelRecommendation } from './utils/optics';

function useIsDesktop(breakpointPx = 860): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(`(min-width: ${breakpointPx}px)`).matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${breakpointPx}px)`);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [breakpointPx]);

  return isDesktop;
}

export function App() {
  const isDesktop = useIsDesktop(860);
  const reducedMotion = useReducedMotion();
  const { locale, t } = useLocale();

  const [journeyStep, setJourneyStep] = useState<JourneyStep>('cinema');
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);
  const [selectedHallId, setSelectedHallId] = useState(CINEMAS[0].id);
  const [formatFilter, setFormatFilter] = useState<FormatFilterId>('all');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>(CINEMAS[0].defaultAspectRatio);
  const [selectedSeat, setSelectedSeat] = useState<SelectedSeat>(() =>
    getDefaultSeatForRow(CINEMAS[0], Math.floor(CINEMAS[0].rows.length / 2))
  );

  const [userHeightCm, setUserHeightCm] = useState(173);
  const [userWeightKg, setUserWeightKg] = useState<number | null>(null);
  const [frontOccluderHeightCm, setFrontOccluderHeightCm] = useState<number | null>(null);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('optics');
  const [showViewfinderGrid, setShowViewfinderGrid] = useState(false);

  const [isPureMode, setIsPureMode] = useState(false);
  const [lensMode, setLensMode] = useState<'whole' | 'eye'>('whole');
  const [arMotionEnabled, setArMotionEnabled] = useState(false);
  const [isDraggingStage, setIsDraggingStage] = useState(false);
  const [isBodyStudioOpen, setIsBodyStudioOpen] = useState(false);
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);
  const [reportsByHall, setReportsByHall] = useState<Record<string, FeedbackReport[]>>(() =>
    loadFeedbackReports(CINEMAS)
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeCinema: CinemaHall = useMemo(
    () => CINEMAS.find((h) => h.id === selectedHallId) ?? CINEMAS[0],
    [selectedHallId]
  );

  const selectedMovie: HKMovie | null = useMemo(
    () => HK_MOVIES.find((m) => m.id === selectedMovieId) ?? null,
    [selectedMovieId]
  );

  const coveredVenueCount = useMemo(() => new Set(CINEMAS.map((c) => getVenueKey(c))).size, []);
  const totalHallCount = CINEMAS.length;

  useEffect(() => {
    document.title = t.docTitle(coveredVenueCount, totalHallCount);
  }, [coveredVenueCount, totalHallCount, t]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (isTyping || isCalibrationOpen) return;

      if (e.key === 'Escape') {
        if (isBodyStudioOpen) {
          setIsBodyStudioOpen(false);
        } else if (isPureMode) {
          setIsPureMode(false);
        }
        return;
      }

      if (journeyStep === 'view' && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        setIsPureMode((v) => !v);
      } else if (journeyStep === 'view' && (e.key === 'g' || e.key === 'G')) {
        e.preventDefault();
        setShowViewfinderGrid((v) => !v);
      } else if ((journeyStep === 'view' || journeyStep === 'seat') && e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedSeat((prev) => {
          const nextRow = Math.max(0, prev.rowIndex - 1);
          return nextRow !== prev.rowIndex ? getDefaultSeatForRow(activeCinema, nextRow) : prev;
        });
      } else if ((journeyStep === 'view' || journeyStep === 'seat') && e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedSeat((prev) => {
          const nextRow = Math.min(activeCinema.rows.length - 1, prev.rowIndex + 1);
          return nextRow !== prev.rowIndex ? getDefaultSeatForRow(activeCinema, nextRow) : prev;
        });
      } else if ((journeyStep === 'view' || journeyStep === 'seat') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        const neighbor = getAdjacentSelectableSeat(activeCinema, selectedSeat, e.key === 'ArrowLeft' ? -1 : 1);
        if (neighbor) setSelectedSeat(neighbor);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCinema, isBodyStudioOpen, isCalibrationOpen, isPureMode, journeyStep, selectedSeat]);

  const userProfile: UserProfile = useMemo(
    () => ({ heightCm: userHeightCm, weightKg: userWeightKg }),
    [userHeightCm, userWeightKg]
  );

  const activeReports = reportsByHall[activeCinema.id] ?? [];

  const switchToHall = (hallId: string, overrideAspect?: AspectRatioOption) => {
    const nextHall = CINEMAS.find((h) => h.id === hallId) ?? CINEMAS[0];
    const rec = computeEyeLevelRecommendation(nextHall, userHeightCm);
    const defaultSeat = getDefaultSeatForRow(nextHall, rec.bestRowIndex);
    setSelectedHallId(nextHall.id);
    setSelectedSeat(defaultSeat);
    setAspectRatio(overrideAspect ?? selectedMovie?.aspectRatio ?? nextHall.defaultAspectRatio);
    if (!matchesFormatFilter(nextHall, formatFilter)) {
      setFormatFilter('all');
    }
  };

  const handleFormatFilterChange = (nextFilter: FormatFilterId, overrideAspect?: AspectRatioOption) => {
    setFormatFilter(nextFilter);
    if (nextFilter !== 'all' && !matchesFormatFilter(activeCinema, nextFilter)) {
      const firstMatch = CINEMAS.find((h) => matchesFormatFilter(h, nextFilter));
      if (firstMatch) switchToHall(firstMatch.id, overrideAspect);
    }
  };

  const handleSelectMovie = (movie: HKMovie | null) => {
    setSelectedMovieId(movie ? movie.id : null);
    setPlaybackMode('optics');
    if (movie) {
      setAspectRatio(movie.aspectRatio);
      handleFormatFilterChange(movie.recommendedFilter, movie.aspectRatio);
    } else {
      setFormatFilter('all');
      setAspectRatio(activeCinema.defaultAspectRatio);
    }
  };

  const handleSelectStep = (step: JourneyStep) => {
    if (step !== 'view') {
      setPlaybackMode('optics');
    }
    setJourneyStep(step);
    setIsPureMode(false);
    setIsBodyStudioOpen(false);
  };

  const handleSelectTrailerMovie = (movie: HKMovie) => {
    setSelectedMovieId(movie.id);
    setAspectRatio(movie.aspectRatio);
    setPlaybackMode('trailer');
  };

  const handleToggleArMotion = async () => {
    if (!arMotionEnabled && typeof DeviceOrientationEvent !== 'undefined') {
      const req = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
      if (typeof req === 'function') {
        try {
          await req();
        } catch {
          // Desktop / denied permission still falls back cleanly to spatial cursor parallax
        }
      }
    }
    setArMotionEnabled((v) => !v);
  };

  const handleSubmitReport = async (report: FeedbackReport) => {
    setReportsByHall((prev) => {
      const existing = prev[activeCinema.id] ?? [];
      const updated = { ...prev, [activeCinema.id]: [report, ...existing] };
      saveFeedbackReports(updated);
      return updated;
    });
    setIsCalibrationOpen(false);
    const seatStr = t.topTitles.seat(report.rowLabel, report.seatNumber);
    const summaryLabel = `${formatCinemaDisplayTitle(activeCinema, locale)} · ${seatStr}`;
    setToastMessage(t.calibration.toastSaved(summaryLabel));
    window.setTimeout(() => {
      setToastMessage(null);
    }, 3800);
  };

  const localizedCinema = localizeCinemaName(activeCinema.cinemaName, locale);
  const localizedHall = localizeHallName(activeCinema.hallName, locale);

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden"
      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.stage }}
    >
      <h1 className="sr-only">{t.docTitle(coveredVenueCount, totalHallCount)}</h1>

      {/* Permanent Top Journey Bar */}
      <JourneyHeader
        step={journeyStep}
        onSelectStep={handleSelectStep}
        cinemaLabel={`${localizedCinema} · ${localizedHall}`}
        hallShortLabel={localizedHall}
        isPureMode={isPureMode}
        onTogglePureMode={() => setIsPureMode((v) => !v)}
        dimmed={journeyStep === 'view' && isDraggingStage}
        lensMode={lensMode}
        onToggleLens={() => setLensMode((m) => (m === 'whole' ? 'eye' : 'whole'))}
        arMotionEnabled={arMotionEnabled}
        onToggleArMotion={handleToggleArMotion}
      />

      {/* Persistent Full-Bleed 3D WebGL Cinema Stage */}
      <main aria-label={t.desktopTabs.viewfinderSectionAria} className="h-full w-full">
        <ViewfinderStage
          cinema={activeCinema}
          selectedMovie={selectedMovie}
          selectedSeat={selectedSeat}
          onSelectSeat={setSelectedSeat}
          userHeightCm={userHeightCm}
          frontOccluderHeightCm={frontOccluderHeightCm}
          onFrontOccluderChange={setFrontOccluderHeightCm}
          aspectRatio={aspectRatio}
          onAspectRatioChange={setAspectRatio}
          playbackMode={playbackMode}
          onPlaybackModeChange={setPlaybackMode}
          showGrid={showViewfinderGrid}
          onToggleGrid={() => setShowViewfinderGrid((v) => !v)}
          journeyStep={journeyStep}
          isDesktop={isDesktop}
          isPureMode={isPureMode}
          onTogglePureMode={() => setIsPureMode((v) => !v)}
          lensMode={lensMode}
          arMotionEnabled={arMotionEnabled}
          onDraggingChange={setIsDraggingStage}
          onOpenBodyStudio={() => setIsBodyStudioOpen(true)}
          onOpenCalibration={() => setIsCalibrationOpen(true)}
          onProceedToBook={() => handleSelectStep('book')}
          onSelectTrailerMovie={handleSelectTrailerMovie}
        />
      </main>

      {/* Blur-fade Saved Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key="saved-toast"
            role="status"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={RUST_LETTERBOX_TOKENS.motion.blurFade}
            className="pointer-events-none fixed top-16 right-4 left-4 z-50 mx-auto max-w-md rounded-full px-4 py-2 text-center rl-type-meta"
            style={{
              backgroundColor: RUST_LETTERBOX_TOKENS.colors.lime,
              color: RUST_LETTERBOX_TOKENS.colors.inkInverse,
            }}
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Step 1: Select Movie & Cinema */}
      {journeyStep === 'cinema' && (
        <section
          aria-label={t.journey.stepCinema}
          className="fixed inset-0 z-20 overflow-hidden"
        >
          <CinemaDirectoryPanel
            activeCinema={activeCinema}
            selectedMovie={selectedMovie}
            onSelectMovie={handleSelectMovie}
            formatFilter={formatFilter}
            onFormatFilterChange={(f) => handleFormatFilterChange(f)}
            onSelectHallId={(id) => switchToHall(id)}
            onProceedToSeat={() => handleSelectStep('seat')}
          />
        </section>
      )}

      {/* Step 2: Pick Seat (Desktop Split Right Spatial Window / Mobile Live-3D Floating Sheet) */}
      {journeyStep === 'seat' && (
        <section
          aria-label={t.journey.stepSeat}
          className={
            isDesktop
              ? 'fixed top-[68px] right-4 bottom-4 z-20 flex w-[50%] max-w-[520px] flex-col items-center overflow-hidden'
              : 'fixed right-2.5 bottom-2.5 left-2.5 z-20 flex h-[62dvh] flex-col overflow-hidden'
          }
          style={!isDesktop ? { paddingBottom: 'env(safe-area-inset-bottom)' } : undefined}
        >
          <div className="vp-glass-window flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[28px] sm:rounded-[32px]">
            <SeatMapPanel
              cinema={activeCinema}
              selectedSeat={selectedSeat}
              onSelectSeat={setSelectedSeat}
              userHeightCm={userHeightCm}
              frontOccluderHeightCm={frontOccluderHeightCm}
              aspectRatio={aspectRatio}
              onOpenBodyStudio={() => setIsBodyStudioOpen(true)}
              onProceedToView={() => handleSelectStep('view')}
            />
          </div>
          {isDesktop && <div aria-hidden="true" className="vp-window-bar mt-2.5 shrink-0" />}
        </section>
      )}

      {/* Step 4: Guided Booking Handoff */}
      {journeyStep === 'book' && (
        <section
          aria-label={t.journey.stepBook}
          className="fixed inset-0 z-20 overflow-hidden"
        >
          <BookingGuidePanel
            cinema={activeCinema}
            selectedMovie={selectedMovie}
            selectedSeat={selectedSeat}
            onSelectSeat={setSelectedSeat}
            userHeightCm={userHeightCm}
            frontOccluderHeightCm={frontOccluderHeightCm}
            aspectRatio={aspectRatio}
            onBackToView={() => handleSelectStep('view')}
            onChangeSeat={() => handleSelectStep('seat')}
            onOpenCalibration={() => setIsCalibrationOpen(true)}
          />
        </section>
      )}

      {/* Floating Borderless Body Fit Studio Spatial Drawer */}
      <AnimatePresence>
        {isBodyStudioOpen && (
          <div
            key="body-fit-backdrop"
            className="fixed inset-0 z-40 flex justify-end"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.scrimStrong }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsBodyStudioOpen(false);
            }}
          >
            <motion.aside
              key="body-fit-drawer"
              aria-label={t.desktopTabs.studio}
              initial={reducedMotion ? { opacity: 1 } : { x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { x: 40, opacity: 0, transition: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }
              }
              transition={RUST_LETTERBOX_TOKENS.motion.springSnappy}
              className="vp-glass-window m-2.5 flex h-[calc(100%-20px)] w-[calc(100%-20px)] max-w-[440px] flex-col overflow-hidden rounded-[28px] sm:m-4 sm:h-[calc(100%-32px)] sm:rounded-[32px]"
            >
              <div className="flex shrink-0 items-center justify-between gap-2 px-5 pt-4 pb-2">
                <div className="min-w-0">
                  <div className="rl-type-caps truncate" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                    {localizedCinema} · {localizedHall}
                  </div>
                  <div className="mt-0.5 rl-type-row-title truncate text-[var(--rl-text-ink)]">
                    {t.desktopTabs.studio}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={t.dock.sheetCloseAria}
                  onClick={() => setIsBodyStudioOpen(false)}
                  className="rl-press vp-gaze flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-[var(--rl-text-secondary)] hover:text-[var(--rl-text-ink)]"
                  style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                >
                  <IconClose className="h-4 w-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-hidden">
                <BodyStudioPanel
                  cinema={activeCinema}
                  selectedSeat={selectedSeat}
                  onSelectSeat={setSelectedSeat}
                  userProfile={userProfile}
                  onHeightChange={setUserHeightCm}
                  onWeightChange={setUserWeightKg}
                  reports={activeReports}
                  onOpenCalibration={() => setIsCalibrationOpen(true)}
                />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Focused Calibration Modal (WebGL Stage stays mounted underneath) */}
      {isCalibrationOpen && (
        <CalibrationScreen
          cinema={activeCinema}
          selectedSeat={selectedSeat}
          userProfile={userProfile}
          onCancel={() => setIsCalibrationOpen(false)}
          onSubmitReport={handleSubmitReport}
        />
      )}
    </div>
  );
}

export default App;
