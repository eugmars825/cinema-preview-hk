import { useMemo, useState } from 'react';
import {
  CINEMAS,
  FORMAT_FILTERS,
  LAST_UPDATED,
  TOTAL_HK_CINEMAS,
  buildCoverageDirectory,
  countTotalSeats,
  getFormatDescription,
  getVenueKey,
  matchesFormatFilter,
} from '../../data/cinemas';
import { HK_MOVIES } from '../../data/movies';
import { useDragScroll } from '../../hooks/useDragScroll';
import {
  localizeChain,
  localizeCinemaName,
  localizeDistrict,
  localizeFormatTag,
  localizeHallName,
  localizeRegion,
} from '../../i18n/cinemaNamesEn';
import { useLocale } from '../../i18n/LocaleContext';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type { CinemaHall, FormatFilterId, HKMovie, MovieReleaseStatus } from '../../types/cinema';
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconSearch,
} from '../icons/CinemaIcons';
import { MoviePosterArt } from './MoviePosterArt';

interface CinemaDirectoryPanelProps {
  activeCinema: CinemaHall;
  selectedMovie: HKMovie | null;
  onSelectMovie: (movie: HKMovie | null) => void;
  formatFilter: FormatFilterId;
  onFormatFilterChange: (filterId: FormatFilterId) => void;
  onSelectHallId: (hallId: string) => void;
  onProceedToSeat: () => void;
}

export function CinemaDirectoryPanel({
  activeCinema,
  selectedMovie,
  onSelectMovie,
  formatFilter,
  onFormatFilterChange,
  onSelectHallId,
  onProceedToSeat,
}: CinemaDirectoryPanelProps) {
  const { locale, t } = useLocale();
  const dir = t.directory;
  const j = t.journey;

  const [movieTab, setMovieTab] = useState<MovieReleaseStatus>(selectedMovie?.status ?? 'now_showing');
  const [searchQuery, setSearchQuery] = useState('');
  const [coverageFilter, setCoverageFilter] = useState<'all' | 'covered' | 'upcoming'>('covered');
  const [activeSpecTag, setActiveSpecTag] = useState<string | null>(null);

  const movieRailDrag = useDragScroll<HTMLDivElement>();
  const formatRailDrag = useDragScroll<HTMLDivElement>();
  const houseRailDrag = useDragScroll<HTMLDivElement>();

  const visibleMovies = useMemo(
    () => HK_MOVIES.filter((m) => m.status === movieTab),
    [movieTab]
  );

  const directoryByRegion = useMemo(() => buildCoverageDirectory(CINEMAS), []);
  const coveredVenueCount = useMemo(() => new Set(CINEMAS.map((c) => getVenueKey(c))).size, []);
  const activeVenueKey = getVenueKey(activeCinema);

  const formatCounts = useMemo(() => {
    const map: Record<FormatFilterId, number> = {
      all: TOTAL_HK_CINEMAS,
      imax: 0,
      'infinity-vision': 0,
      'luxe-thx': 0,
      '4dx-mx4d': 0,
    };
    for (const f of FORMAT_FILTERS) {
      if (f.id === 'all') continue;
      map[f.id] = new Set(CINEMAS.filter((h) => matchesFormatFilter(h, f.id)).map((h) => getVenueKey(h))).size;
    }
    return map;
  }, []);

  const activeVenueHalls = useMemo(() => {
    const venueHalls = CINEMAS.filter((h) => getVenueKey(h) === activeVenueKey);
    const matching = venueHalls.filter((h) => matchesFormatFilter(h, formatFilter));
    return matching.length > 0 ? matching : venueHalls;
  }, [activeVenueKey, formatFilter]);

  const matchingVenueKeysForFormat = useMemo(() => {
    if (formatFilter === 'all') return null;
    return new Set(CINEMAS.filter((h) => matchesFormatFilter(h, formatFilter)).map((h) => getVenueKey(h)));
  }, [formatFilter]);

  const filteredRegions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directoryByRegion
      .map((group) => {
        const items = group.items.filter((item) => {
          if (coverageFilter === 'covered' && !item.isCovered) return false;
          if (coverageFilter === 'upcoming' && item.isCovered) return false;
          if (matchingVenueKeysForFormat && (!item.isCovered || !matchingVenueKeysForFormat.has(item.venueKey))) {
            return false;
          }
          if (q) {
            const hay = [
              item.cinemaName,
              item.district,
              item.chain,
              item.region,
              localizeCinemaName(item.cinemaName, 'en'),
              localizeDistrict(item.district, 'en'),
              localizeChain(item.chain, 'en'),
              localizeRegion(item.region, 'en'),
            ]
              .join(' ')
              .toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { ...group, items };
      })
      .filter((g) => g.items.length > 0);
  }, [directoryByRegion, coverageFilter, matchingVenueKeysForFormat, searchQuery]);

  const activeSeatCount = useMemo(() => countTotalSeats(activeCinema), [activeCinema]);

  const formatLabels: Record<FormatFilterId, string> = {
    all: dir.formatAllLabel,
    imax: 'IMAX',
    'infinity-vision': dir.formatInfinityLabel,
    'luxe-thx': dir.formatLuxeLabel,
    '4dx-mx4d': dir.formatMotionLabel,
  };

  const localizedCinema = localizeCinemaName(activeCinema.cinemaName, locale);
  const localizedDistrict = localizeDistrict(activeCinema.district, locale);

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-between overflow-hidden px-2.5 pt-[102px] sm:px-5 md:pt-[68px]"
      style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
    >
      {/* Floating Borderless visionOS Spatial Lobby Window */}
      <div className="vp-glass-window mx-auto flex min-h-0 w-full max-w-[920px] flex-1 flex-col overflow-hidden rounded-[28px] sm:rounded-[32px]">
        {/* Scrollable Inner Vibrancy Lobby */}
        <div className="rl-scroll min-h-0 flex-1 overflow-y-auto px-4 pt-5 pb-5 sm:px-6">
          <div className="space-y-6">
            {/* Calm Editorial Spatial Header */}
            <div>
              <h2 className="rl-type-display text-[var(--rl-text-ink)]">{j.promptTitle}</h2>
              <p className="mt-1 rl-type-body" style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}>
                {j.promptSub}
              </p>
            </div>

            {/* Key-Art Movie Poster Rail */}
            <section aria-label={j.moviesHeading}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-1 rounded-full p-1"
                  style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTrack }}
                >
                  {(
                    [
                      { id: 'now_showing', label: j.moviesTabNow },
                      { id: 'upcoming', label: j.moviesTabUpcoming },
                    ] as const
                  ).map((tab) => {
                    const active = movieTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMovieTab(tab.id)}
                        className="rl-press rounded-full px-3.5 py-1.5 rl-type-meta font-semibold transition-colors"
                        style={{
                          backgroundColor: active
                            ? RUST_LETTERBOX_TOKENS.colors.glassPillActive
                            : 'transparent',
                          color: active ? RUST_LETTERBOX_TOKENS.colors.ink : RUST_LETTERBOX_TOKENS.colors.meta,
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="hidden items-center gap-1 sm:flex">
                    <button
                      type="button"
                      data-testid="movie-rail-prev"
                      aria-label={dir.movieScrollPrevAria}
                      disabled={!movieRailDrag.canScrollLeft}
                      onClick={() => movieRailDrag.scrollByAmount(-260)}
                      className="rl-press vp-gaze flex h-[30px] w-[30px] items-center justify-center rounded-full text-[var(--rl-text-secondary)] hover:text-[var(--rl-text-ink)] disabled:opacity-30"
                      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                    >
                      <IconChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      data-testid="movie-rail-next"
                      aria-label={dir.movieScrollNextAria}
                      disabled={!movieRailDrag.canScrollRight}
                      onClick={() => movieRailDrag.scrollByAmount(260)}
                      className="rl-press vp-gaze flex h-[30px] w-[30px] items-center justify-center rounded-full text-[var(--rl-text-secondary)] hover:text-[var(--rl-text-ink)] disabled:opacity-30"
                      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                    >
                      <IconChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {selectedMovie && (
                    <button
                      type="button"
                      onClick={() => onSelectMovie(null)}
                      className="rl-press vp-gaze rl-type-meta inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[var(--rl-text-secondary)] hover:text-[var(--rl-text-ink)]"
                      style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
                    >
                      <IconClose className="h-3 w-3" />
                      <span>{j.moviesClearSelection}</span>
                    </button>
                  )}
                </div>
              </div>

              <div
                ref={movieRailDrag.ref}
                data-testid="movie-carousel-rail"
                {...movieRailDrag.handlers}
                className={`rl-no-scrollbar flex items-stretch gap-3 overflow-x-auto pb-1 select-none ${
                  movieRailDrag.isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                {visibleMovies.map((movie) => {
                  const isSelected = selectedMovie?.id === movie.id;
                  const title = locale === 'zh-HK' ? movie.titleZh : movie.titleEn;
                  const sub = locale === 'zh-HK' ? movie.subtitleZh : movie.subtitleEn;

                  return (
                    <button
                      key={movie.id}
                      type="button"
                      draggable={false}
                      data-testid={`movie-card-${movie.id}`}
                      aria-pressed={isSelected}
                      onClick={() => onSelectMovie(isSelected ? null : movie)}
                      className="rl-press vp-gaze flex w-[226px] shrink-0 flex-col overflow-hidden rounded-[20px] text-left sm:w-[244px]"
                      style={{
                        backgroundColor: isSelected
                          ? RUST_LETTERBOX_TOKENS.colors.glassTileActive
                          : RUST_LETTERBOX_TOKENS.colors.glassTile,
                        boxShadow: isSelected
                          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 12px 28px rgba(0, 0, 0, 0.28)'
                          : 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
                      }}
                    >
                      <div className="relative">
                        <MoviePosterArt palette={movie.palette} aspectRatio={movie.aspectRatio} className="h-[82px] w-full" />
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute top-2 left-2 flex h-5 w-5 items-center justify-center rounded-full shadow-md"
                            style={{
                              backgroundColor: RUST_LETTERBOX_TOKENS.colors.amber,
                              color: RUST_LETTERBOX_TOKENS.colors.inkInverse,
                            }}
                          >
                            <IconCheck className="h-3 w-3" />
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="rl-type-caps rl-tabular"
                              style={{
                                color: isSelected
                                  ? RUST_LETTERBOX_TOKENS.colors.amber
                                  : RUST_LETTERBOX_TOKENS.colors.meta,
                              }}
                            >
                              {movie.releaseDate}
                            </span>
                          </div>
                          <h3 className="mt-1 line-clamp-1 rl-type-row-title text-[var(--rl-text-ink)]">
                            {title}
                          </h3>
                          <p className="mt-0.5 line-clamp-1 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}>
                            {sub}
                          </p>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1">
                          {movie.formats.slice(0, 3).map((fmt) => (
                            <span
                              key={fmt}
                              className="rl-type-meta rounded-full px-2 py-0.5 text-[11px]"
                              style={{
                                backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTrack,
                                color: RUST_LETTERBOX_TOKENS.colors.secondary,
                              }}
                            >
                              {localizeFormatTag(fmt, locale)}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedMovie && (
                <div
                  className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[16px] px-3.5 py-2.5 rl-type-meta"
                  style={{
                    backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTileActive,
                    color: RUST_LETTERBOX_TOKENS.colors.secondary,
                  }}
                >
                  <span>
                    <strong style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                      {j.moviesSelectedTipPrefix}
                    </strong>
                    {locale === 'zh-HK' ? selectedMovie.seatingTipZh : selectedMovie.seatingTipEn}
                  </span>
                  {selectedMovie.recommendedFilter !== 'all' && formatFilter === selectedMovie.recommendedFilter && (
                    <span className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                      {j.moviesFilterApplied(formatLabels[selectedMovie.recommendedFilter])}
                    </span>
                  )}
                </div>
              )}
            </section>

            {/* Borderless Search & Frosted Format Pill Filters */}
            <section className="space-y-3">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-[400px]">
                  <label htmlFor="dir-search-input" className="sr-only">
                    {dir.searchLabel}
                  </label>
                  <IconSearch
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                    style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}
                  />
                  <input
                    id="dir-search-input"
                    type="search"
                    placeholder={dir.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="rl-type-meta h-[42px] w-full rounded-full pr-10 pl-10 text-[var(--rl-text-ink)] placeholder:text-[var(--rl-text-meta)]"
                    style={{
                      backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassInput,
                      border: 'none',
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label={dir.searchClearAria}
                      onClick={() => setSearchQuery('')}
                      className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--rl-text-meta)] hover:text-[var(--rl-text-ink)]"
                    >
                      <IconClose className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div
                  className="inline-flex items-center gap-1 self-start rounded-full p-1 sm:self-auto"
                  style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTrack }}
                >
                  {(
                    [
                      { id: 'covered', label: dir.filterCovered(coveredVenueCount) },
                      { id: 'all', label: dir.filterAll(TOTAL_HK_CINEMAS) },
                      { id: 'upcoming', label: dir.filterUpcoming(TOTAL_HK_CINEMAS - coveredVenueCount) },
                    ] as const
                  ).map((tab) => {
                    const active = coverageFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCoverageFilter(tab.id)}
                        className="rl-press rl-type-meta min-h-[30px] rounded-full px-3 py-1 font-semibold"
                        style={{
                          backgroundColor: active
                            ? RUST_LETTERBOX_TOKENS.colors.glassPillActive
                            : 'transparent',
                          color: active ? RUST_LETTERBOX_TOKENS.colors.ink : RUST_LETTERBOX_TOKENS.colors.meta,
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                ref={formatRailDrag.ref}
                {...formatRailDrag.handlers}
                role="group"
                aria-label={dir.formatGroupAria}
                className={`rl-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 select-none ${
                  formatRailDrag.isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                {FORMAT_FILTERS.map((f) => {
                  const active = formatFilter === f.id;
                  const count = formatCounts[f.id];
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onFormatFilterChange(f.id)}
                      className="rl-press vp-gaze inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 rl-type-meta font-semibold whitespace-nowrap"
                      style={{
                        backgroundColor: active
                          ? RUST_LETTERBOX_TOKENS.colors.glassPillActive
                          : RUST_LETTERBOX_TOKENS.colors.glassTile,
                        color: active ? RUST_LETTERBOX_TOKENS.colors.ink : RUST_LETTERBOX_TOKENS.colors.secondary,
                      }}
                    >
                      <span>{formatLabels[f.id]}</span>
                      <span
                        className="rl-tabular text-[11px]"
                        style={{
                          color: active
                            ? RUST_LETTERBOX_TOKENS.colors.amber
                            : RUST_LETTERBOX_TOKENS.colors.meta,
                        }}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Borderless Tonal Vibrancy Venue Grid */}
            {filteredRegions.length === 0 ? (
              <div
                className="flex flex-col items-center justify-center gap-3 rounded-[22px] p-8 text-center"
                style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile }}
              >
                <p className="rl-type-body text-[var(--rl-text-ink)]">{dir.emptyTitle}</p>
                <p className="rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                  {dir.emptyHint}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCoverageFilter('all');
                    onFormatFilterChange('all');
                    onSelectMovie(null);
                  }}
                  className="rl-press rl-type-chip min-h-[40px] rounded-full px-5 py-2"
                  style={{
                    background: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryGradient,
                    color: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryInk,
                    boxShadow: RUST_LETTERBOX_TOKENS.shadows.ctaLuminous,
                  }}
                >
                  {dir.resetFilters}
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {filteredRegions.map((group) => (
                  <section key={group.region} aria-label={localizeRegion(group.region, locale)}>
                    <div className="mb-2 flex items-center justify-between px-1">
                      <h3 className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                        {localizeRegion(group.region, locale)}
                      </h3>
                      <span className="rl-type-meta rl-tabular" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                        {dir.regionCovered(group.coveredCount, group.items.length)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                      {group.items.map((item) => {
                        const isCurrent = item.isCovered && item.venueKey === activeVenueKey;
                        const itemName = localizeCinemaName(item.cinemaName, locale);
                        const itemDistrict = localizeDistrict(item.district, locale);
                        const itemChain = localizeChain(item.chain, locale);

                        if (item.isCovered && item.firstHallId) {
                          const hallTargetId =
                            matchingVenueKeysForFormat && formatFilter !== 'all'
                              ? CINEMAS.find(
                                  (h) => getVenueKey(h) === item.venueKey && matchesFormatFilter(h, formatFilter)
                                )?.id ?? item.firstHallId
                              : item.firstHallId;

                          return (
                            <button
                              key={item.venueKey}
                              type="button"
                              onClick={() => onSelectHallId(hallTargetId)}
                              className="rl-press vp-gaze flex min-h-[60px] w-full items-center justify-between gap-3 overflow-hidden rounded-[18px] px-4 py-3 text-left"
                              style={{
                                backgroundColor: isCurrent
                                  ? RUST_LETTERBOX_TOKENS.colors.glassTileActive
                                  : RUST_LETTERBOX_TOKENS.colors.glassTile,
                                boxShadow: isCurrent
                                  ? 'inset 0 1px 0 rgba(255, 255, 255, 0.18)'
                                  : 'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
                              }}
                            >
                              <div className="min-w-0">
                                <div className="rl-type-body truncate font-semibold text-[var(--rl-text-ink)]">
                                  <span
                                    style={{
                                      color: isCurrent
                                        ? RUST_LETTERBOX_TOKENS.colors.amber
                                        : RUST_LETTERBOX_TOKENS.colors.meta,
                                    }}
                                  >
                                    {itemDistrict}
                                  </span>{' '}
                                  <span style={{ color: RUST_LETTERBOX_TOKENS.colors.tertiaryDecor }}>·</span> {itemName}
                                </div>
                                <div className="mt-0.5 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                                  {itemChain}
                                </div>
                              </div>

                              {isCurrent ? (
                                <span
                                  className="rl-type-caps rl-tabular inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 whitespace-nowrap"
                                  style={{
                                    backgroundColor: RUST_LETTERBOX_TOKENS.colors.amber,
                                    color: RUST_LETTERBOX_TOKENS.colors.inkInverse,
                                  }}
                                >
                                  <IconCheck className="h-2.5 w-2.5" />
                                  <span>{dir.statusSimulating}</span>
                                </span>
                              ) : (
                                <span
                                  className="rl-type-meta rl-tabular shrink-0 whitespace-nowrap"
                                  style={{ color: RUST_LETTERBOX_TOKENS.colors.secondary }}
                                >
                                  {dir.hallCountBadge(item.hallCount)}
                                </span>
                              )}
                            </button>
                          );
                        }

                        return (
                          <div
                            key={item.venueKey}
                            aria-disabled="true"
                            className="flex min-h-[60px] items-center justify-between gap-3 rounded-[18px] px-4 py-3 opacity-45"
                            style={{
                              backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassTile,
                            }}
                          >
                            <div className="min-w-0">
                              <div className="rl-type-body truncate font-semibold text-[var(--rl-text-secondary)]">
                                <span>{itemDistrict} ·</span> {itemName}
                              </div>
                              <div className="mt-0.5 rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                                {itemChain}
                              </div>
                            </div>
                            <span className="rl-type-caps shrink-0" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                              {dir.statusUpcoming}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}

            <p className="pb-2 text-center rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
              {dir.coverageSummary(coveredVenueCount, TOTAL_HK_CINEMAS, CINEMAS.length, LAST_UPDATED)} · {dir.footerNote(TOTAL_HK_CINEMAS)}
            </p>
          </div>
        </div>

        {/* Integrated Frosted Window Action Bar + Luminous White Primary CTA */}
        <div
          className="flex shrink-0 flex-col gap-2 px-4 py-3.5 sm:px-6"
          style={{ backgroundColor: RUST_LETTERBOX_TOKENS.colors.glassFooter }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rl-type-caps" style={{ color: RUST_LETTERBOX_TOKENS.colors.amber }}>
                  {j.selectedVenueBarLabel}
                </span>
                <span className="rl-type-row-title truncate text-[var(--rl-text-ink)]">
                  {localizedCinema} ({localizedDistrict})
                </span>
                <span className="rl-type-meta rl-tabular" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                  {dir.rowsSeatsCount(activeCinema.rows.length, activeSeatCount)}
                </span>
              </div>

              <div
                ref={houseRailDrag.ref}
                {...houseRailDrag.handlers}
                className={`rl-no-scrollbar mt-1.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 select-none ${
                  houseRailDrag.isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                {activeVenueHalls.map((hall) => {
                  const isCurrentHall = hall.id === activeCinema.id;
                  return (
                    <button
                      key={hall.id}
                      type="button"
                      draggable={false}
                      aria-pressed={isCurrentHall}
                      onClick={() => onSelectHallId(hall.id)}
                      className="rl-press vp-gaze rl-type-meta rl-tabular inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full px-3 py-1 font-semibold whitespace-nowrap"
                      style={{
                        backgroundColor: isCurrentHall
                          ? RUST_LETTERBOX_TOKENS.colors.amber
                          : RUST_LETTERBOX_TOKENS.colors.glassTile,
                        color: isCurrentHall
                          ? RUST_LETTERBOX_TOKENS.colors.inkInverse
                          : RUST_LETTERBOX_TOKENS.colors.ink,
                      }}
                    >
                      <span>{localizeHallName(hall.hallName, locale)}</span>
                      <span
                        className="text-[11px]"
                        style={{
                          color: isCurrentHall
                            ? RUST_LETTERBOX_TOKENS.colors.inkInverse
                            : RUST_LETTERBOX_TOKENS.colors.meta,
                        }}
                      >
                        {hall.screenWidth}×{hall.screenHeight}m
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              data-testid="step-to-seat-btn"
              onClick={onProceedToSeat}
              className="rl-press rl-type-chip inline-flex h-[42px] w-full shrink-0 items-center justify-center gap-1.5 rounded-full px-6 font-semibold hover:brightness-105 sm:w-auto"
              style={{
                background: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryGradient,
                color: RUST_LETTERBOX_TOKENS.colors.ctaPrimaryInk,
                boxShadow: RUST_LETTERBOX_TOKENS.shadows.ctaLuminous,
              }}
            >
              <span>{j.ctaToSeat}</span>
              <IconChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeCinema.formatTags.map((tag) => {
              const isSelected = activeSpecTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-expanded={isSelected}
                  onClick={() => setActiveSpecTag((prev) => (prev === tag ? null : tag))}
                  className="rl-press vp-gaze rl-type-meta rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold"
                  style={{
                    backgroundColor: isSelected
                      ? RUST_LETTERBOX_TOKENS.colors.amberTint
                      : RUST_LETTERBOX_TOKENS.colors.glassTile,
                    color: isSelected
                      ? RUST_LETTERBOX_TOKENS.colors.amber
                      : RUST_LETTERBOX_TOKENS.colors.secondary,
                  }}
                >
                  {localizeFormatTag(tag, locale)}
                </button>
              );
            })}
            {activeSpecTag && getFormatDescription(activeSpecTag, locale) && (
              <span className="rl-type-meta" style={{ color: RUST_LETTERBOX_TOKENS.colors.meta }}>
                {getFormatDescription(activeSpecTag, locale)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Iconic visionOS Floating Window Grabber Bar */}
      <div aria-hidden="true" className="vp-window-bar mt-2.5 hidden shrink-0 md:block" />
    </div>
  );
}
