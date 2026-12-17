import { useId } from 'react';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type { AspectRatioOption, MoviePaletteId } from '../../types/cinema';

interface MoviePosterArtProps {
  palette: MoviePaletteId;
  aspectRatio?: AspectRatioOption;
  className?: string;
}

export function MoviePosterArt({ palette, aspectRatio, className = 'h-[86px] w-full' }: MoviePosterArtProps) {
  const uid = useId().replace(/:/g, '');
  const light = RUST_LETTERBOX_TOKENS.colors.movie3DLight[palette];
  const bg = RUST_LETTERBOX_TOKENS.colors.moviePalettes[palette];

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: bg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 280 110" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <radialGradient id={`glow-${uid}`} cx="50%" cy="62%" r="58%">
            <stop offset="0%" stopColor={light.primary} stopOpacity="0.58" />
            <stop offset="55%" stopColor={light.bounce} stopOpacity="0.18" />
            <stop offset="100%" stopColor={RUST_LETTERBOX_TOKENS.colors.stage} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`flare-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor={light.beam} stopOpacity="0" />
            <stop offset="50%" stopColor={light.beam} stopOpacity="0.45" />
            <stop offset="100%" stopColor={light.beam} stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="280" height="110" fill={`url(#glow-${uid})`} />

        {palette === 'desert' && (
          <>
            <circle cx="96" cy="36" r="10" fill={light.bounce} fillOpacity="0.65" />
            <circle cx="164" cy="54" r="22" fill={light.primary} fillOpacity="0.88" />
            <path d="M0 90 Q 75 60 155 82 T 280 74 L 280 110 L 0 110 Z" fill={RUST_LETTERBOX_TOKENS.colors.stage} fillOpacity="0.55" />
            <path d="M0 100 Q 110 72 215 92 T 280 86 L 280 110 L 0 110 Z" fill={RUST_LETTERBOX_TOKENS.colors.stage} fillOpacity="0.92" />
          </>
        )}

        {palette === 'cosmos' && (
          <>
            <circle cx="140" cy="52" r="27" fill="none" stroke={light.primary} strokeWidth="2.5" strokeOpacity="0.72" />
            <circle cx="140" cy="52" r="23" fill={RUST_LETTERBOX_TOKENS.colors.stage} fillOpacity="0.94" />
            <rect x="30" y="51" width="220" height="2" fill={`url(#flare-${uid})`} />
            <circle cx="64" cy="28" r="1.4" fill={light.beam} fillOpacity="0.75" />
            <circle cx="212" cy="34" r="1.8" fill={light.bounce} fillOpacity="0.65" />
          </>
        )}

        {palette === 'ocean' && (
          <>
            <circle cx="140" cy="48" r="20" fill={light.beam} fillOpacity="0.75" />
            <path d="M0 68 Q 70 58 140 66 T 280 64 L 280 110 L 0 110 Z" fill={RUST_LETTERBOX_TOKENS.colors.stage} fillOpacity="0.48" />
            <path d="M84 78 H 196 M 102 86 H 178 M 116 94 H 164" stroke={light.primary} strokeWidth="1.6" strokeOpacity="0.48" strokeLinecap="round" />
          </>
        )}

        {palette === 'rose' && (
          <>
            <circle cx="140" cy="54" r="24" fill={light.primary} fillOpacity="0.62" />
            <circle cx="72" cy="32" r="3.2" fill={light.beam} fillOpacity="0.55" />
            <circle cx="198" cy="40" r="2.6" fill={light.beam} fillOpacity="0.62" />
            <circle cx="224" cy="64" r="3.5" fill={light.bounce} fillOpacity="0.42" />
            <path d="M0 84 Q 140 66 280 86 L 280 110 L 0 110 Z" fill={RUST_LETTERBOX_TOKENS.colors.stage} fillOpacity="0.86" />
          </>
        )}

        {palette === 'jungle' && (
          <>
            <polygon points="48,0 92,0 132,110 74,110" fill={light.beam} fillOpacity="0.14" />
            <polygon points="154,0 202,0 228,110 174,110" fill={light.primary} fillOpacity="0.18" />
            <path d="M0 86 Q 68 62 140 80 T 280 72 L 280 110 L 0 110 Z" fill={RUST_LETTERBOX_TOKENS.colors.stage} fillOpacity="0.88" />
          </>
        )}

        {palette === 'concert' && (
          <>
            <polygon points="82,110 24,0 64,0 102,110" fill={light.bounce} fillOpacity="0.22" />
            <polygon points="198,110 216,0 256,0 178,110" fill={light.primary} fillOpacity="0.24" />
            <circle cx="140" cy="72" r="24" fill={light.bounce} fillOpacity="0.52" />
            <path d="M0 94 Q 140 78 280 94 L 280 110 L 0 110 Z" fill={RUST_LETTERBOX_TOKENS.colors.stage} fillOpacity="0.90" />
          </>
        )}

        {palette === 'mecha' && (
          <>
            <path d="M 10 118 A 190 190 0 0 1 270 118" fill="none" stroke={light.primary} strokeWidth="2.5" strokeOpacity="0.65" />
            <circle cx="184" cy="38" r="14" fill={light.beam} fillOpacity="0.48" />
            <rect x="44" y="37" width="192" height="1.8" fill={`url(#flare-${uid})`} />
            <path d="M0 94 L 280 94 L 280 110 L 0 110 Z" fill={RUST_LETTERBOX_TOKENS.colors.stage} fillOpacity="0.72" />
          </>
        )}
      </svg>

      {aspectRatio && (
        <span
          className="rl-tabular absolute top-2 right-2 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
          style={{
            backgroundColor: RUST_LETTERBOX_TOKENS.colors.scrimStrong,
            color: RUST_LETTERBOX_TOKENS.colors.ink,
          }}
        >
          {aspectRatio}
        </span>
      )}
    </div>
  );
}
