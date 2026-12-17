import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode, WheelEvent as ReactWheelEvent } from 'react';
import * as THREE from 'three';
import {
  OCCLUDER_PRESETS,
  PLAYBACK_SOURCES,
  getAdjacentSelectableSeat,
  getDefaultSeatForRow,
  getFormatDescription,
} from '../../data/cinemas';
import { HK_MOVIES, buildTrailerEmbedUrl } from '../../data/movies';
import { useDragScroll } from '../../hooks/useDragScroll';
import { localizeFormatTag } from '../../i18n/cinemaNamesEn';
import { useLocale } from '../../i18n/LocaleContext';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type {
  AspectRatioOption,
  CinemaHall,
  HKMovie,
  JourneyStep,
  PlaybackMode,
  SelectedSeat,
} from '../../types/cinema';
import { computeEyeLevelRecommendation, computeOpticsMetrics, getScreenFrame } from '../../utils/optics';
import { OdometerText } from '../chrome/OdometerText';
import {
  IconBody,
  IconCalibrate,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconExternal,
  IconEyeLevel,
  IconPlay,
  IconRecenter,
  IconSliders,
  IconVolumeOff,
  IconVolumeOn,
  IconWarning,
} from '../icons/CinemaIcons';
import { CinemaScene3D, type ProjectedScreenRect } from './CinemaScene3D';

function applyScreenRect(el: HTMLDivElement, rect: ProjectedScreenRect) {
  if (!rect.visible) {
    el.style.opacity = '0';
    el.style.visibility = 'hidden';
    return;
  }
  el.style.left = `${rect.left.toFixed(1)}px`;
  el.style.top = `${rect.top.toFixed(1)}px`;
  el.style.width = `${rect.width.toFixed(1)}px`;
  el.style.height = `${rect.height.toFixed(1)}px`;
  el.style.clipPath = rect.clipPath;
  el.style.visibility = 'visible';
  el.style.opacity = '1';
}

const MAX_YAW_RAD = THREE.MathUtils.degToRad(38);
const MAX_PITCH_RAD = THREE.MathUtils.degToRad(18);
const ASPECT_OPTIONS: AspectRatioOption[] = ['2.39:1', '1.90:1', '1.85:1'];

interface WebGLErrorBoundaryProps {
  children: ReactNode;
  errorTitle: string;
  errorDesc: string;
  retryLabel: string;
  onRetry?: () => void;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<WebGLErrorBoundaryProps, WebGLErrorBoundaryState> {
  state: WebGLErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center"
          style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.stage }}
        >
          <IconWarning className="h-8 w-8" style={{ color: RUST_LETTERBOX_TOKENS.colors.vermilion }} />
          <p className="rl-type-body text-[var(--rl-text-ink)]">{this.props.errorTitle}</p>
          <p className="rl-type-meta max-w-xs" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
            {this.props.errorDesc}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onRetry?.();
            }}
            className="rl-press rl-type-chip min-h-[44px] rounded-full px-5 py-2 text-[var(--rl-text-ink)]"
            style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.vermilion }}
          >
            {this.props.retryLabel}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface ViewfinderStageProps {
  cinema: CinemaHall;
  selectedMovie: HKMovie | null;
  selectedSeat: SelectedSeat;
  onSelectSeat: (seat: SelectedSeat) => void;
  userHeightCm: number;
  frontOccluderHeightCm: number | null;
  onFrontOccluderChange: (heightCm: number | null) => void;
  aspectRatio: AspectRatioOption;
  onAspectRatioChange: (ratio: AspectRatioOption) => void;
  playbackMode: PlaybackMode;
  onPlaybackModeChange: (mode: PlaybackMode) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  journeyStep: JourneyStep;
  isDesktop: boolean;
  isPureMode: boolean;
  onTogglePureMode: () => void;
  lensMode: 'whole' | 'eye';
  arMotionEnabled: boolean;
  onDraggingChange?: (dragging: boolean) => void;
  onOpenBodyStudio: () => void;
  onOpenCalibration: () => void;
  onProceedToBook: () => void;
  onSelectTrailerMovie?: (movie: HKMovie) => void;
}

export function ViewfinderStage({
  cinema,
  selectedMovie,
  selectedSeat,
  onSelectSeat,
  userHeightCm,
  frontOccluderHeightCm,
  onFrontOccluderChange,
  aspectRatio,
  onAspectRatioChange,
  playbackMode,
  onPlaybackModeChange,
  showGrid,
  onToggleGrid,
  journeyStep,
  isDesktop,
  isPureMode,
  onTogglePureMode,
  lensMode,
  arMotionEnabled,
  onDraggingChange,
  onOpenBodyStudio,
  onOpenCalibration,
  onProceedToBook,
  onSelectTrailerMovie,
}: ViewfinderStageProps) {
  const reducedMotion = useReducedMotion();
  const { locale, t } = useLocale();
  const vf = t.viewfinder;
  const dk = t.dock;
  const j = t.journey;

  const [isDragging, setIsDragging] = useState(false);
  const [showToolsPopover, setShowToolsPopover] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const [zoomDeltaDeg, setZoomDeltaDeg] = useState(0);
  const [arParallax, setArParallax] = useState({ x: 0, y: 0 });
  const [isTrailerMuted, setIsTrailerMuted] = useState(false);

  const seatKey = `${cinema.id}-${selectedSeat.rowIndex}-${selectedSeat.colIndex}`;
  const [panState, setPanState] = useState({ seatKey, yaw: 0, pitch: 0 });
  const currentPan =
    panState.seatKey === seatKey ? { yaw: panState.yaw, pitch: panState.pitch } : { yaw: 0, pitch: 0 };

  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistRef = useRef<number | null>(null);
  const gyroZeroRef = useRef<{ beta: number; gamma: number } | null>(null);
  const trailerBoxRef = useRef<HTMLDivElement>(null);
  const trailerIframeRef = useRef<HTMLIFrameElement>(null);
  const lastScreenRectRef = useRef<ProjectedScreenRect | null>(null);
  const trailerRailDrag = useDragScroll<HTMLDivElement>();

  const sendYouTubeCommand = useCallback((func: string, args: unknown[] = []) => {
    const win = trailerIframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    } catch {
      // Ignore cross-origin postMessage restrictions
    }
  }, []);

  const handleScreenRectUpdate = useCallback((rect: ProjectedScreenRect) => {
    lastScreenRectRef.current = rect;
    if (trailerBoxRef.current) {
      applyScreenRect(trailerBoxRef.current, rect);
    }
  }, []);

  useEffect(() => {
    setZoomDeltaDeg(0);
  }, [lensMode, cinema.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showToolsPopover) {
        setShowToolsPopover(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showToolsPopover]);

  useEffect(() => {
    if (isPureMode || journeyStep !== 'view') {
      setShowToolsPopover(false);
    }
  }, [isPureMode, journeyStep]);

  // Spatial AR look-around: gyroscope when AR enabled on mobile + mouse parallax on desktop
  useEffect(() => {
    if (reducedMotion || journeyStep !== 'view') {
      setArParallax({ x: 0, y: 0 });
      return;
    }

    gyroZeroRef.current = null;

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (!arMotionEnabled) return;
      if (e.beta === null || e.gamma === null) return;
      if (!gyroZeroRef.current) {
        gyroZeroRef.current = { beta: e.beta, gamma: e.gamma };
        return;
      }
      const dGamma = THREE.MathUtils.clamp(e.gamma - gyroZeroRef.current.gamma, -32, 32);
      const dBeta = THREE.MathUtils.clamp(e.beta - gyroZeroRef.current.beta, -20, 20);
      setArParallax({
        x: THREE.MathUtils.degToRad(dGamma * 0.72),
        y: THREE.MathUtils.degToRad(-dBeta * 0.45),
      });
    };

    const onMouseMove = (e: MouseEvent) => {
      if (dragRef.current.active || window.innerWidth <= 0 || window.innerHeight <= 0) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      const maxYaw = arMotionEnabled ? 0.24 : 0.055;
      const maxPitch = arMotionEnabled ? 0.11 : 0.025;
      setArParallax({ x: nx * maxYaw, y: -ny * maxPitch });
    };

    if (arMotionEnabled && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', onOrientation);
    }
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    return () => {
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [arMotionEnabled, journeyStep, reducedMotion]);

  const frame = useMemo(() => getScreenFrame(cinema, aspectRatio), [cinema, aspectRatio]);
  const eyeLevelRec = useMemo(() => computeEyeLevelRecommendation(cinema, userHeightCm), [cinema, userHeightCm]);
  const metrics = useMemo(
    () => computeOpticsMetrics(cinema, selectedSeat, userHeightCm, frontOccluderHeightCm, aspectRatio, vf),
    [cinema, selectedSeat, userHeightCm, frontOccluderHeightCm, aspectRatio, vf]
  );

  const isPanned = Math.abs(currentPan.yaw) > 0.02 || Math.abs(currentPan.pitch) > 0.02;
  const totalYawDeg = Math.round(THREE.MathUtils.radToDeg(currentPan.yaw + arParallax.x));
  const yawDeg = Math.round(THREE.MathUtils.radToDeg(currentPan.yaw));
  const isOnEyeLevelRow = eyeLevelRec.recommendedRows.some((r) => r.rowIndex === selectedSeat.rowIndex);
  const showGuides = journeyStep === 'view' && (showGrid || frontOccluderHeightCm !== null) && !isPureMode;

  const viewOffsetX = isDesktop && journeyStep === 'seat' ? 0.22 : 0;
  const viewOffsetY = !isDesktop && journeyStep === 'seat' ? 0.27 : 0;

  const setDraggingState = (next: boolean) => {
    setIsDragging(next);
    onDraggingChange?.(next);
  };

  const getPinchDistance = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length < 2) return null;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (showToolsPopover) setShowToolsPopover(false);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);

    if (pointersRef.current.size >= 2) {
      pinchDistRef.current = getPinchDistance();
      dragRef.current.active = false;
      setDraggingState(false);
    } else {
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      setDraggingState(true);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pointersRef.current.size >= 2) {
      const nextDist = getPinchDistance();
      if (nextDist !== null && pinchDistRef.current !== null) {
        const delta = nextDist - pinchDistRef.current;
        pinchDistRef.current = nextDist;
        setZoomDeltaDeg((prev) => THREE.MathUtils.clamp(prev - delta * 0.14, -26, 26));
      }
      return;
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    setPanState((prev) => {
      const yaw = prev.seatKey === seatKey ? prev.yaw : 0;
      const pitch = prev.seatKey === seatKey ? prev.pitch : 0;
      return {
        seatKey,
        yaw: THREE.MathUtils.clamp(yaw + dx * 0.0042, -MAX_YAW_RAD, MAX_YAW_RAD),
        pitch: THREE.MathUtils.clamp(pitch - dy * 0.0032, -MAX_PITCH_RAD, MAX_PITCH_RAD),
      };
    });
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchDistRef.current = null;
    }
    if (dragRef.current.active) {
      dragRef.current.active = false;
      setDraggingState(false);
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1) {
      setPanState((prev) => {
        const yaw = prev.seatKey === seatKey ? prev.yaw : 0;
        const pitch = prev.seatKey === seatKey ? prev.pitch : 0;
        return {
          seatKey,
          pitch,
          yaw: THREE.MathUtils.clamp(yaw + e.deltaX * 0.0025, -MAX_YAW_RAD, MAX_YAW_RAD),
        };
      });
    } else if (journeyStep === 'view' && Math.abs(e.deltaY) > 1) {
      setZoomDeltaDeg((prev) => THREE.MathUtils.clamp(prev + e.deltaY * 0.035, -24, 24));
    }
  };

  const stepRow = (delta: number) => {
    const nextRow = Math.min(cinema.rows.length - 1, Math.max(0, selectedSeat.rowIndex + delta));
    if (nextRow !== selectedSeat.rowIndex) {
      onSelectSeat(getDefaultSeatForRow(cinema, nextRow));
    }
  };

  const leftNeighbor = useMemo(
    () => getAdjacentSelectableSeat(cinema, selectedSeat, -1),
    [cinema, selectedSeat]
  );
  const rightNeighbor = useMemo(
    () => getAdjacentSelectableSeat(cinema, selectedSeat, 1),
    [cinema, selectedSeat]
  );

  const angleColor =
    metrics.elevationTier === 'danger'
      ? RUST_LETTERBOX_TOKENS.colors.vermilion
      : metrics.elevationTier === 'mild'
      ? RUST_LETTERBOX_TOKENS.colors.amber
      : RUST_LETTERBOX_TOKENS.colors.lime;

  const obstructionColor =
    metrics.obstructionStatus.severity === 'danger'
      ? RUST_LETTERBOX_TOKENS.colors.vermilion
      : metrics.obstructionStatus.severity === 'warn'
      ? RUST_LETTERBOX_TOKENS.colors.amber
      : metrics.obstructionStatus.severity === 'safe'
      ? RUST_LETTERBOX_TOKENS.colors.lime
      : RUST_LETTERBOX_TOKENS.colors.secondary;

  const totalRows = Math.max(1, cinema.rows.length - 1);
  const minSweetIdx = Math.min(...eyeLevelRec.recommendedRows.map((r) => r.rowIndex));
  const maxSweetIdx = Math.max(...eyeLevelRec.recommendedRows.map((r) => r.rowIndex));
  const sweetLeftPct = (minSweetIdx / totalRows) * 100;
  const sweetWidthPct = Math.max(6, ((maxSweetIdx - minSweetIdx) / totalRows) * 100);

  const occluderChoices = [
    { value: OCCLUDER_PRESETS[0].value, label: vf.occluderNone },
    { value: 160, label: '160cm' },
    { value: 173, label: '173cm' },
    { value: 182, label: '182cm' },
  ];

  const activeTrailerMovie = selectedMovie ?? HK_MOVIES[0];
  const activeTrailerMovieTitle = locale === 'zh-HK' ? activeTrailerMovie.titleZh : activeTrailerMovie.titleEn;

  const activeEmbed = useMemo(() => {
    if (journeyStep !== 'view' || playbackMode === 'optics' || showToolsPopover) return null;
    if (playbackMode === 'antipiracy') {
      return {
        url: PLAYBACK_SOURCES.antipiracy.url,
        title: vf.playbackAntipiracyTitle,
      };
    }
    return {
      url: buildTrailerEmbedUrl(activeTrailerMovie.trailerYoutubeId),
      title:
        locale === 'zh-HK'
          ? activeTrailerMovie.trailerTitleZh
          : activeTrailerMovie.trailerTitleEn,
    };
  }, [activeTrailerMovie, journeyStep, locale, playbackMode, showToolsPopover, vf.playbackAntipiracyTitle]);

  useLayoutEffect(() => {
    if (trailerBoxRef.current && lastScreenRectRef.current) {
      applyScreenRect(trailerBoxRef.current, lastScreenRectRef.current);
    }
  }, [activeEmbed]);

  useEffect(() => {
    if (!activeEmbed) return;
    setIsTrailerMuted(false);

    const onYouTubeMessage = (e: MessageEvent) => {
      if (typeof e.origin !== 'string' || !e.origin.includes('youtube.com')) return;
      if (typeof e.data !== 'string') return;
      try {
        const payload = JSON.parse(e.data) as {
          event?: string;
          info?: { muted?: boolean; volume?: number };
        };
        if (payload.event === 'onReady') {
          sendYouTubeCommand('unMute');
          sendYouTubeCommand('setVolume', [100]);
          sendYouTubeCommand('playVideo');
        } else if (
          (payload.event === 'infoDelivery' || payload.event === 'initialDelivery') &&
          payload.info
        ) {
          if (typeof payload.info.muted === 'boolean') {
            setIsTrailerMuted(payload.info.muted || payload.info.volume === 0);
          }
        }
      } catch {
        // Ignore non-JSON messages from unrelated widgets
      }
    };

    const t1 = window.setTimeout(() => {
      sendYouTubeCommand('unMute');
      sendYouTubeCommand('setVolume', [100]);
      sendYouTubeCommand('playVideo');
    }, 300);
    const t2 = window.setTimeout(() => {
      sendYouTubeCommand('unMute');
      sendYouTubeCommand('setVolume', [100]);
    }, 850);

    window.addEventListener('message', onYouTubeMessage);
    return () => {
      window.removeEventListener('message', onYouTubeMessage);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [activeEmbed, sendYouTubeCommand]);

  const playbackChoices = [
    { value: 'optics' as const, label: vf.playbackOptics },
    { value: 'antipiracy' as const, label: vf.playbackAntipiracy },
    { value: 'trailer' as const, label: vf.playbackTrailer },
  ];

  const hasActiveToolMods = showGrid || frontOccluderHeightCm !== null || playbackMode !== 'optics';
  const hudFadeClass = isDragging ? 'opacity-5 pointer-events-none' : 'opacity-100';

  const backdropGradient =
    journeyStep === 'cinema'
      ? RUST_LETTERBOX_TOKENS.colors.lobbyBackdrop
      : journeyStep === 'book'
      ? RUST_LETTERBOX_TOKENS.colors.bookBackdrop
      : journeyStep === 'view' && !isPureMode
      ? RUST_LETTERBOX_TOKENS.colors.cinemaVignette
      : 'none';

  return (
    <div
      className="relative h-full w-full select-none overflow-hidden"
      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.stage }}
    >
      {/* 1. Persistent Edge-to-Edge 3D WebGL Cinema Stage */}
      <div
        className="absolute inset-0 z-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onDoubleClick={() => {
          if (isPanned || zoomDeltaDeg !== 0) {
            setPanState({ seatKey, yaw: 0, pitch: 0 });
            setZoomDeltaDeg(0);
          }
        }}
      >
        <WebGLErrorBoundary
          errorTitle={vf.webglErrorTitle}
          errorDesc={vf.webglErrorDesc}
          retryLabel={vf.webglRetry}
          onRetry={() => setCanvasKey((k) => k + 1)}
        >
          <Suspense
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-[var(--rl-color-stage)]">
                <span className="rl-type-caps text-[var(--rl-text-secondary)]">{vf.loading3d}</span>
              </div>
            }
          >
            <Canvas
              key={canvasKey}
              dpr={[1, 2]}
              gl={{ alpha: false, antialias: true, powerPreference: 'high-performance' }}
            >
              <CinemaScene3D
                cinema={cinema}
                selectedSeat={selectedSeat}
                userHeightCm={userHeightCm}
                frontOccluderHeightCm={frontOccluderHeightCm}
                aspectRatio={aspectRatio}
                frame={frame}
                playbackMode={playbackMode}
                yawTarget={currentPan.yaw}
                pitchTarget={currentPan.pitch}
                arParallaxX={arParallax.x}
                arParallaxY={arParallax.y}
                locale={locale}
                showGuides={showGuides}
                viewOffsetX={viewOffsetX}
                viewOffsetY={viewOffsetY}
                journeyStep={journeyStep}
                moviePalette={selectedMovie?.palette ?? 'default'}
                lensMode={lensMode}
                zoomDeltaDeg={zoomDeltaDeg}
                onScreenRectUpdate={handleScreenRectUpdate}
              />
            </Canvas>
          </Suspense>
        </WebGLErrorBoundary>
      </div>

      {/* Native Flat 1:1 Projected Screen Overlay (strictly inside 3D screen frame & behind z-20 HUD) */}
      {activeEmbed && (
        <div className="pointer-events-none fixed inset-0 z-[6] overflow-hidden">
          <div
            ref={trailerBoxRef}
            data-testid="screen-trailer-overlay"
            className="absolute overflow-hidden rounded-[2px]"
            style={{
              backgroundColor: RUST_LETTERBOX_TOKENS.colors.stage,
              pointerEvents: isDragging ? 'none' : 'auto',
              opacity: 0,
            }}
          >
            <iframe
              ref={trailerIframeRef}
              key={activeEmbed.url}
              src={activeEmbed.url}
              title={activeEmbed.title}
              className="h-full w-full border-0"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              onLoad={() => {
                try {
                  trailerIframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
                    '*'
                  );
                } catch {
                  // Ignore cross-origin postMessage restrictions
                }
                sendYouTubeCommand('unMute');
                sendYouTubeCommand('setVolume', [100]);
                sendYouTubeCommand('playVideo');
              }}
            />
          </div>
        </div>
      )}

      {/* Directional Atmospheric Backdrop & Showtime Peripheral Vignette */}
      {backdropGradient !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] transition-opacity duration-300"
          style={{ background: backdropGradient }}
        />
      )}

      {/* Subtle Bottom Vignette during Step 3 View */}
      {journeyStep === 'view' && !isPureMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-0 z-[4] h-32"
          style={{ background: RUST_LETTERBOX_TOKENS.colors.vignetteBottom }}
        />
      )}

      {/* Opt-In Thirds Grid & Spatial Sky Blue Corner Focus Brackets */}
      {journeyStep === 'view' && showGrid && playbackMode === 'optics' && !isPureMode && (
        <div className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center pb-[80px]">
          <div className="absolute inset-0">
            <div
              className="absolute top-0 bottom-0 left-1/3 w-[0.75px]"
              style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.hairlineStrong }}
            />
            <div
              className="absolute top-0 bottom-0 left-2/3 w-[0.75px]"
              style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.hairlineStrong }}
            />
            <div
              className="absolute right-0 left-0 top-1/3 h-[0.75px]"
              style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.hairlineStrong }}
            />
            <div
              className="absolute right-0 left-0 top-2/3 h-[0.75px]"
              style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.hairlineStrong }}
            />
          </div>

          <svg
            aria-hidden="true"
            viewBox="0 0 220 140"
            className="h-[34%] max-h-[168px] w-[52%] max-w-[260px]"
          >
            <g
              fill="none"
              stroke={RUST_LETTERBOX_TOKENS.colors.amber}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M 8 28 L 8 8 L 28 8" />
              <path d="M 192 8 L 212 8 L 212 28" />
              <path d="M 8 112 L 8 132 L 28 132" />
              <path d="M 192 132 L 212 132 L 212 112" />
            </g>
          </svg>
        </div>
      )}

      {/* Desktop Step 2 Bottom-Left Live Optical Readout */}
      {isDesktop && journeyStep === 'seat' && (
        <div
          className={`pointer-events-none fixed bottom-4 left-4 z-10 w-[calc(44%-16px)] max-w-[400px] transition-opacity duration-150 ${hudFadeClass}`}
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="vp-glass-ornament pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-full px-4 py-2"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 rl-type-meta rl-tabular">
              <span style={{ color: angleColor }}>
                <OdometerText value={`${metrics.elevationDeg.toFixed(1)}°`} /> {metrics.elevationLabel}
              </span>
              <span style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}>
                {vf.fov} {metrics.horizontalFovDeg.toFixed(0)}°
              </span>
              <span style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}>
                {metrics.directDistance.toFixed(1)}m
              </span>
            </div>
            <span className="rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
              {j.seatStepLive3dHint}
            </span>
          </div>
        </div>
      )}

      {/* Floating Spatial AR Horizon Compass + One-Tap Pan Reset on Step 3 */}
      {journeyStep === 'view' && !isPureMode && (isPanned || arMotionEnabled) && (
        <div className="pointer-events-none fixed top-[56px] right-0 left-0 z-20 flex flex-col items-center gap-1">
          <div
            aria-hidden="true"
            className="vp-glass-ornament flex h-[22px] items-center gap-2 rounded-full px-3"
          >
            <span className="rl-tabular text-[10px] font-bold" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
              {totalYawDeg > 0 ? `+${totalYawDeg}°` : `${totalYawDeg}°`}
            </span>
            <div className="relative h-[6px] w-[72px] overflow-hidden">
              <div
                className="flex items-center justify-between transition-transform duration-75"
                style={{ transform: `translateX(${THREE.MathUtils.clamp(-totalYawDeg * 0.7, -24, 24)}px)` }}
              >
                {Array.from({ length: 9 }).map((_, idx) => (
                  <span
                    key={idx}
                    className="block w-[1px]"
                    style={{
                      height: idx === 4 ? '6px' : '3px',
                      backgroundColor: idx === 4 ? RUST_LETTERBOX_TOKENS.colors.amber : RUST_LETTERBOX_TOKENS.colors.arTick,
                    }}
                  />
                ))}
              </div>
              <span
                className="absolute top-0 left-1/2 h-[6px] w-[1.5px] -translate-x-1/2"
                style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.amber }}
              />
            </div>
            <span className="rl-tabular text-[10px] font-bold" style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}>
              {metrics.directDistance.toFixed(1)}m
            </span>
          </div>

          {isPanned && (
            <button
              type="button"
              data-testid="pan-reset-btn"
              onClick={() => {
                setPanState({ seatKey, yaw: 0, pitch: 0 });
                setZoomDeltaDeg(0);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="vp-glass-ornament pointer-events-auto rl-press rl-type-caps inline-flex min-h-[30px] items-center gap-1 rounded-full px-3 py-0.5"
              style={{
                color: RUST_LETTERBOX_TOKENS.colors.amber,
              }}
            >
              <IconRecenter className="h-3 w-3" />
              <span>{vf.panCompassReset(yawDeg)}</span>
            </button>
          )}
        </div>
      )}

      {/* Step 3 Zero-Clip Floating Cinema Bar + Tools Popover */}
      {journeyStep === 'view' && !isPureMode && (
        <div
          className={`pointer-events-none fixed right-2.5 bottom-2.5 left-2.5 z-20 transition-opacity duration-150 sm:right-4 sm:bottom-4 sm:left-4 ${hudFadeClass}`}
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="relative mx-auto w-full max-w-[640px]">
            {/* Compact Tools Popover */}
            <AnimatePresence>
              {showToolsPopover && (
                <motion.div
                  role="dialog"
                  aria-label={dk.toolsTitle}
                  onPointerDown={(e) => e.stopPropagation()}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.14 } }}
                  transition={RUST_LETTERBOX_TOKENS.motion.blurFade}
                  className="vp-glass-window pointer-events-auto rl-scroll mb-2.5 max-h-[60dvh] overflow-y-auto rounded-[28px] p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                      {dk.toolsTitle}
                    </span>
                    <button
                      type="button"
                      aria-label={dk.sheetCloseAria}
                      onClick={() => setShowToolsPopover(false)}
                      className="rl-press vp-gaze flex h-[32px] w-[32px] items-center justify-center rounded-full text-[var(--rl-text-secondary)] hover:text-[var(--rl-text-ink)]"
                      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                    >
                      <IconClose className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Playback Mode */}
                  <div className="mb-3">
                    <div className="mb-1.5 rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                      {vf.playbackGroupAria}
                    </div>
                    <div
                      role="group"
                      aria-label={vf.playbackGroupAria}
                      className="grid grid-cols-3 gap-1 rounded-[16px] p-1"
                      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTrack }}
                    >
                      {playbackChoices.map((mode) => {
                        const active = playbackMode === mode.value;
                        const isLive = mode.value !== 'optics';
                        return (
                          <button
                            key={mode.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onPlaybackModeChange(mode.value)}
                            className="rl-press rl-type-meta flex min-h-[36px] items-center justify-center gap-1.5 rounded-[12px] px-2 font-semibold"
                            style={{
                              background: active ? RUST_LETTERBOX_TOKENS.colors.ctaPrimaryGradient : 'transparent',
                              color: active
                                ? RUST_LETTERBOX_TOKENS.colors.ctaPrimaryInk
                                : RUST_LETTERBOX_TOKENS.colors.ink,
                            }}
                          >
                            {active && isLive && (
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.vermilion }}
                              />
                            )}
                            <span className="truncate">{mode.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Dynamic Movie Trailer Switcher inside Tools */}
                    <div className="mt-2.5">
                      <div className="mb-1 rl-type-meta text-[11px]" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                        {j.trailerMoviePickLabel}
                      </div>
                      <div
                        ref={trailerRailDrag.ref}
                        {...trailerRailDrag.handlers}
                        className={`rl-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 select-none ${
                          trailerRailDrag.isDragging ? 'cursor-grabbing' : 'cursor-grab'
                        }`}
                      >
                        {HK_MOVIES.map((movie) => {
                          const isCurrent = playbackMode === 'trailer' && activeTrailerMovie.id === movie.id;
                          const label = locale === 'zh-HK' ? movie.titleZh : movie.titleEn;
                          return (
                            <button
                              key={movie.id}
                              type="button"
                              draggable={false}
                              data-testid={`tools-trailer-${movie.id}`}
                              aria-pressed={isCurrent}
                              onClick={() =>
                                onSelectTrailerMovie
                                  ? onSelectTrailerMovie(movie)
                                  : onPlaybackModeChange('trailer')
                              }
                              className="rl-press vp-gaze rl-type-meta inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-semibold whitespace-nowrap"
                              style={{
                                backgroundColor: isCurrent
                                  ? RUST_LETTERBOX_TOKENS.colors.amberTint
                                  : RUST_LETTERBOX_TOKENS.colors.glassTile,
                                color: isCurrent
                                  ? RUST_LETTERBOX_TOKENS.colors.amber
                                  : RUST_LETTERBOX_TOKENS.colors.secondary,
                              }}
                            >
                              {isCurrent && (
                                <span
                                  aria-hidden="true"
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.vermilion }}
                                />
                              )}
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Aspect Ratio Switch */}
                  <div className="mb-3">
                    <div className="mb-1.5 rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                      {dk.aspectLabel}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {ASPECT_OPTIONS.map((ratio) => {
                        const active = aspectRatio === ratio;
                        return (
                          <button
                            key={ratio}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onAspectRatioChange(ratio)}
                            className="rl-press vp-gaze rl-type-meta rl-tabular min-h-[36px] rounded-[14px] px-2 font-semibold"
                            style={{
                              backgroundColor: active
                                ? RUST_LETTERBOX_TOKENS.colors.amber
                                : RUST_LETTERBOX_TOKENS.colors.glassTile,
                              color: active
                                ? RUST_LETTERBOX_TOKENS.colors.inkInverse
                                : RUST_LETTERBOX_TOKENS.colors.ink,
                            }}
                          >
                            {ratio}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Front Viewer Height Obstruction */}
                  <div className="mb-3">
                    <div className="mb-1.5 rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                      {vf.headDrawerTitle}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {occluderChoices.map((preset) => {
                        const active = frontOccluderHeightCm === preset.value;
                        return (
                          <button
                            key={String(preset.value)}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onFrontOccluderChange(preset.value)}
                            className="rl-press vp-gaze rl-type-meta rl-tabular min-h-[38px] rounded-[14px] px-2 font-semibold"
                            style={{
                              backgroundColor: active
                                ? RUST_LETTERBOX_TOKENS.colors.amber
                                : RUST_LETTERBOX_TOKENS.colors.glassTile,
                              color: active
                                ? RUST_LETTERBOX_TOKENS.colors.inkInverse
                                : RUST_LETTERBOX_TOKENS.colors.ink,
                            }}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Guides Toggle + Camera Recenter + Calibrate */}
                  <div className="mb-3 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={showGrid}
                      onClick={onToggleGrid}
                      className="rl-press vp-gaze rl-type-meta inline-flex min-h-[38px] flex-1 items-center justify-between gap-2 rounded-[14px] px-3 font-semibold"
                      style={{
                        backgroundColor: showGrid
                          ? RUST_LETTERBOX_TOKENS.colors.amberTint
                          : RUST_LETTERBOX_TOKENS.colors.glassTile,
                        color: showGrid ? RUST_LETTERBOX_TOKENS.colors.amber : RUST_LETTERBOX_TOKENS.colors.ink,
                      }}
                    >
                      <span className="truncate">{dk.guidesToggle}</span>
                      <span className="rl-type-caps shrink-0">{showGrid ? dk.guidesOn : dk.guidesOff}</span>
                    </button>

                    {(isPanned || zoomDeltaDeg !== 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          setPanState({ seatKey, yaw: 0, pitch: 0 });
                          setZoomDeltaDeg(0);
                        }}
                        className="rl-press vp-gaze rl-type-meta inline-flex min-h-[38px] items-center gap-1.5 rounded-[14px] px-3 font-semibold"
                        style={{
                          backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile,
                          color: RUST_LETTERBOX_TOKENS.colors.amber,
                        }}
                      >
                        <IconRecenter className="h-3.5 w-3.5" />
                        <span>{vf.railReset}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label={t.straddle.calibrateAria}
                      onClick={() => {
                        setShowToolsPopover(false);
                        onOpenCalibration();
                      }}
                      className="rl-press vp-gaze rl-type-meta inline-flex min-h-[38px] items-center gap-1.5 rounded-[14px] px-3 font-semibold"
                      style={{
                        backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile,
                        color: RUST_LETTERBOX_TOKENS.colors.ink,
                      }}
                    >
                      <IconCalibrate className="h-3.5 w-3.5" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }} />
                      <span>{dk.calibrateShort}</span>
                    </button>
                  </div>

                  {/* Hall Projection Technical Specs */}
                  <div className="pt-2">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                        {vf.specsDrawerTitle}
                      </span>
                      <span className="rl-type-meta rl-tabular" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                        {vf.specsDims(cinema.screenWidth, cinema.screenHeight, cinema.rowPitch, cinema.rowRiser)}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {cinema.formatTags.map((tag) => (
                        <div
                          key={tag}
                          className="rounded-[14px] px-3 py-2"
                          style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                        >
                          <span className="rl-type-meta font-semibold" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                            {localizeFormatTag(tag, locale)}
                          </span>
                          <p className="mt-0.5 rl-type-meta leading-snug text-[var(--rl-text-secondary)]">
                            {getFormatDescription(tag, locale) ?? vf.specsDefaultDesc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Dynamic Movie-Based Trailer Pill above Cinema Dock */}
            {!showToolsPopover && (selectedMovie !== null || playbackMode === 'trailer') && (
              <div className="mb-2 flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  data-testid="quick-trailer-btn"
                  onClick={() =>
                    onPlaybackModeChange(playbackMode === 'trailer' ? 'optics' : 'trailer')
                  }
                  onPointerDown={(e) => e.stopPropagation()}
                  className="vp-glass-ornament pointer-events-auto rl-press rl-type-meta inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold"
                  style={{
                    color:
                      playbackMode === 'trailer'
                        ? RUST_LETTERBOX_TOKENS.colors.ink
                        : RUST_LETTERBOX_TOKENS.colors.amber,
                  }}
                >
                  {playbackMode === 'trailer' ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.vermilion }}
                      />
                      <span className="truncate">
                        {activeTrailerMovieTitle} · {j.stopTrailer}
                      </span>
                    </>
                  ) : (
                    <>
                      <IconPlay className="h-3 w-3 shrink-0" />
                      <span className="truncate">{j.watchTrailerFor(activeTrailerMovieTitle)}</span>
                    </>
                  )}
                </button>

                {(playbackMode === 'trailer' || playbackMode === 'antipiracy') && (
                  <>
                    <button
                      type="button"
                      data-testid="trailer-sound-btn"
                      aria-label={j.trailerSoundAria}
                      aria-pressed={!isTrailerMuted}
                      onClick={() => {
                        if (isTrailerMuted) {
                          sendYouTubeCommand('unMute');
                          sendYouTubeCommand('setVolume', [100]);
                          sendYouTubeCommand('playVideo');
                          setIsTrailerMuted(false);
                        } else {
                          sendYouTubeCommand('mute');
                          setIsTrailerMuted(true);
                        }
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="vp-glass-ornament pointer-events-auto rl-press rl-type-meta inline-flex h-[32px] shrink-0 items-center gap-1 rounded-full px-3 font-semibold"
                      style={
                        isTrailerMuted
                          ? {
                              background: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryGradient,
                              color: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryInk,
                              boxShadow: RUST_LETTERBOX_TOKENS.shadows.ctaLuminous,
                            }
                          : { color: RUST_LETTERBOX_TOKENS.colors.amber }
                      }
                    >
                      {isTrailerMuted ? (
                        <IconVolumeOff className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <IconVolumeOn className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="whitespace-nowrap">
                        {isTrailerMuted ? j.trailerSoundMuted : j.trailerSoundOn}
                      </span>
                    </button>

                    {playbackMode === 'trailer' && (
                      <a
                        href={`https://www.youtube.com/watch?v=${activeTrailerMovie.trailerYoutubeId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={j.watchTrailerExternalAria}
                        title={j.watchTrailerExternalAria}
                        onPointerDown={(e) => e.stopPropagation()}
                        className="vp-glass-ornament pointer-events-auto rl-press flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full text-[var(--rl-text-secondary)] hover:text-[var(--rl-text-ink)]"
                      >
                        <IconExternal className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Floating Borderless visionOS Cinema Dock */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="vp-glass-ornament pointer-events-auto rounded-[28px] px-3 py-2.5 sm:px-4"
            >
              {/* Conditional Front Viewer Obstruction Alert */}
              {frontOccluderHeightCm !== null && (
                <div
                  className="mb-1.5 flex items-center justify-between gap-2 rounded-[12px] px-2.5 py-1"
                  style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    {(metrics.obstructionStatus.severity === 'danger' ||
                      metrics.obstructionStatus.severity === 'warn') && (
                      <IconWarning className="h-3.5 w-3.5 shrink-0" style={{ color: obstructionColor }} />
                    )}
                    <span className="rl-type-meta truncate" style={{ color: obstructionColor }}>
                      {metrics.obstructionStatus.text}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={vf.occluderNone}
                    onClick={() => onFrontOccluderChange(null)}
                    className="rl-press flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--rl-text-meta)] hover:text-[var(--rl-text-ink)]"
                  >
                    <IconClose className="h-3 w-3" />
                  </button>
                </div>
              )}

              {/* Track 1: Compact Row Scrubber + EYE Snap */}
              <div className="flex items-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onClick={() => stepRow(-1)}
                  disabled={selectedSeat.rowIndex <= 0}
                  aria-label={vf.prevRowAria}
                  className="rl-press vp-gaze rl-type-chip flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full disabled:opacity-30 sm:h-[28px] sm:w-[28px]"
                  style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                >
                  -
                </button>

                <div className="relative flex min-w-0 flex-1 items-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 h-[5px] -translate-y-1/2 rounded-full opacity-60"
                    style={{
                      left: `${sweetLeftPct}%`,
                      width: `${sweetWidthPct}%`,
                      backgroundColor: RUST_LETTERBOX_TOKENS.colors.amber,
                    }}
                  />
                  <label htmlFor="vf-row-scrubber" className="sr-only">
                    {vf.rowScrubberLabel}
                  </label>
                  <input
                    id="vf-row-scrubber"
                    type="range"
                    min={0}
                    max={Math.max(0, cinema.rows.length - 1)}
                    step={1}
                    value={selectedSeat.rowIndex}
                    onPointerDown={(e) => e.stopPropagation()}
                    onInput={(e) =>
                      onSelectSeat(getDefaultSeatForRow(cinema, Number((e.target as HTMLInputElement).value)))
                    }
                    onChange={(e) => onSelectSeat(getDefaultSeatForRow(cinema, Number(e.target.value)))}
                    className="rl-slider relative z-10 w-full touch-none"
                    style={{ height: '28px' }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => stepRow(1)}
                  disabled={selectedSeat.rowIndex >= cinema.rows.length - 1}
                  aria-label={vf.nextRowAria}
                  className="rl-press vp-gaze rl-type-chip flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full disabled:opacity-30 sm:h-[28px] sm:w-[28px]"
                  style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                >
                  +
                </button>

                <button
                  type="button"
                  onClick={() => onSelectSeat(getDefaultSeatForRow(cinema, eyeLevelRec.bestRowIndex))}
                  aria-label={t.straddle.eyeLevelAria(eyeLevelRec.bestRowLabel)}
                  aria-pressed={isOnEyeLevelRow}
                  title={t.straddle.eyeLevelTitle(eyeLevelRec.rangeText)}
                  className="rl-press vp-gaze rl-type-meta inline-flex h-[26px] shrink-0 items-center gap-1 rounded-full px-2 font-semibold sm:h-[28px] sm:px-2.5"
                  style={{
                    backgroundColor: isOnEyeLevelRow
                      ? RUST_LETTERBOX_TOKENS.colors.amberTint
                      : RUST_LETTERBOX_TOKENS.colors.glassTile,
                    color: isOnEyeLevelRow
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : RUST_LETTERBOX_TOKENS.colors.secondary,
                  }}
                >
                  <IconEyeLevel className="h-3.5 w-3.5" />
                  <span>{vf.railEye}</span>
                </button>
              </div>

              {/* Row 2: Seat + Column Steppers + Tilt + Fit + Tools + Luminous White CTA */}
              <div className="mt-1.5 flex items-center justify-between gap-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="rl-type-meta rl-tabular shrink-0 rounded-full px-2.5 py-1 font-semibold"
                    style={{
                      backgroundColor: RUST_LETTERBOX_TOKENS.colors.amber,
                      color: RUST_LETTERBOX_TOKENS.colors.inkInverse,
                    }}
                  >
                    {t.topTitles.seat(selectedSeat.rowLabel, selectedSeat.seatNumber)}
                  </span>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={!leftNeighbor}
                      aria-label={dk.prevSeatAria}
                      onClick={() => leftNeighbor && onSelectSeat(leftNeighbor)}
                      className="rl-press vp-gaze flex h-[28px] w-[28px] items-center justify-center rounded-full text-[var(--rl-text-ink)] disabled:opacity-30"
                      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                    >
                      <IconChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!rightNeighbor}
                      aria-label={dk.nextSeatAria}
                      onClick={() => rightNeighbor && onSelectSeat(rightNeighbor)}
                      className="rl-press vp-gaze flex h-[28px] w-[28px] items-center justify-center rounded-full text-[var(--rl-text-ink)] disabled:opacity-30"
                      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                    >
                      <IconChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <span
                    aria-label={vf.telemetryAria}
                    className="rl-type-meta rl-tabular truncate"
                    style={{ color: angleColor }}
                  >
                    <OdometerText value={`${metrics.elevationDeg.toFixed(1)}°`} />{' '}
                    <span className="hidden sm:inline">{metrics.elevationLabel}</span>
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    data-testid="open-body-fit-btn"
                    onClick={onOpenBodyStudio}
                    aria-label={t.modePill.studio}
                    className="rl-press vp-gaze rl-type-meta inline-flex h-[32px] items-center gap-1 rounded-full px-2.5 font-semibold sm:h-[34px]"
                    style={{
                      backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile,
                      color: RUST_LETTERBOX_TOKENS.colors.secondary,
                    }}
                  >
                    <IconBody className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.modePill.studio}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="tools-toggle-btn"
                    aria-label={dk.toolsAria}
                    aria-expanded={showToolsPopover}
                    title={dk.toolsTitle}
                    onClick={() => setShowToolsPopover((v) => !v)}
                    className="rl-press vp-gaze rl-type-meta inline-flex h-[32px] items-center gap-1 rounded-full px-2.5 font-semibold sm:h-[34px]"
                    style={{
                      backgroundColor:
                        showToolsPopover || hasActiveToolMods
                          ? RUST_LETTERBOX_TOKENS.colors.amberTint
                          : RUST_LETTERBOX_TOKENS.colors.glassTile,
                      color:
                        showToolsPopover || hasActiveToolMods
                          ? RUST_LETTERBOX_TOKENS.colors.amber
                          : RUST_LETTERBOX_TOKENS.colors.ink,
                    }}
                  >
                    <IconSliders className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{dk.tools}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="step-to-book-btn"
                    onClick={onProceedToBook}
                    className="rl-press rl-type-chip inline-flex h-[34px] shrink-0 items-center gap-1 rounded-full px-3.5 font-semibold hover:brightness-105 sm:h-[36px] sm:px-4"
                    style={{
                      background: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryGradient,
                      color: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryInk,
                      boxShadow: RUST_LETTERBOX_TOKENS.shadows.ctaLuminous,
                    }}
                  >
                    <span className="whitespace-nowrap sm:hidden">{dk.bookCompact}</span>
                    <span className="hidden whitespace-nowrap sm:inline">{j.ctaToBook}</span>
                    <IconChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pure Cinema Mode Restore Pill */}
      {isPureMode && (
        <button
          type="button"
          data-testid="immersive-exit-btn"
          onClick={onTogglePureMode}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label={t.immersive.toggleAria}
          className="vp-glass-ornament rl-press rl-type-meta fixed right-4 bottom-4 z-30 inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-[var(--rl-text-ink)]"
          style={{
            marginBottom: 'env(safe-area-inset-bottom)',
          }}
        >
          <IconEyeLevel className="h-4 w-4" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }} />
          <span>{t.immersive.exit}</span>
        </button>
      )}
    </div>
  );
}
