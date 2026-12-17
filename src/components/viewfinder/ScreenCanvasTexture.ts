import * as THREE from 'three';
import type { Locale } from '../../i18n/cinemaNamesEn';
import { TRANSLATIONS } from '../../i18n/translations';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type { AspectRatioOption, MoviePaletteId } from '../../types/cinema';

const SC = RUST_LETTERBOX_TOKENS.screenCanvas;

export type ScreenThemePalette = MoviePaletteId | 'default';

export interface LiveScreenDrawOptions {
  locale: Locale;
  palette: ScreenThemePalette;
  showGuides: boolean;
  showSubtitles: boolean;
}

export interface LiveScreenSurface {
  texture: THREE.CanvasTexture;
  draw: (timeSec: number, opts: LiveScreenDrawOptions) => void;
  dispose: () => void;
}

interface PaletteStops {
  sky: [string, string, string, string];
  sunCore: string;
  sunMid: string;
  sunEdge: string;
  ridgeBack: string;
  ridgeFront: string;
  water: [string, string, string];
  flareColor: string;
  particleColor: string;
}

const PALETTES: Record<ScreenThemePalette, PaletteStops> = {
  default: {
    sky: ['#050814', '#0C1732', '#1B3A6B', '#386FA4'],
    sunCore: 'rgba(236, 246, 255, 0.90)',
    sunMid: 'rgba(90, 200, 250, 0.40)',
    sunEdge: 'rgba(56, 111, 164, 0.16)',
    ridgeBack: 'rgba(14, 28, 56, 0.58)',
    ridgeFront: '#0A1326',
    water: ['#0D1D3B', '#081122', '#05060A'],
    flareColor: 'rgba(175, 224, 255, 0.24)',
    particleColor: 'rgba(180, 225, 255, 0.44)',
  },
  desert: {
    sky: ['#140904', '#3D1908', '#994112', '#DC6E1E'],
    sunCore: 'rgba(255, 246, 204, 0.94)',
    sunMid: 'rgba(255, 192, 72, 0.52)',
    sunEdge: 'rgba(220, 96, 24, 0.20)',
    ridgeBack: 'rgba(84, 34, 12, 0.62)',
    ridgeFront: '#2E1307',
    water: ['#361709', '#1C0D07', '#080605'],
    flareColor: 'rgba(255, 218, 132, 0.28)',
    particleColor: 'rgba(255, 206, 118, 0.48)',
  },
  cosmos: {
    sky: ['#050809', '#0B1D19', '#164438', '#23664E'],
    sunCore: 'rgba(220, 255, 238, 0.88)',
    sunMid: 'rgba(110, 231, 183, 0.42)',
    sunEdge: 'rgba(255, 195, 31, 0.14)',
    ridgeBack: 'rgba(14, 36, 30, 0.60)',
    ridgeFront: '#091713',
    water: ['#0E241E', '#081310', '#050607'],
    flareColor: 'rgba(134, 239, 172, 0.24)',
    particleColor: 'rgba(255, 205, 96, 0.46)',
  },
  ocean: {
    sky: ['#050912', '#0A1E36', '#14446B', '#216A94'],
    sunCore: 'rgba(232, 248, 255, 0.90)',
    sunMid: 'rgba(94, 234, 212, 0.40)',
    sunEdge: 'rgba(56, 189, 248, 0.18)',
    ridgeBack: 'rgba(12, 34, 58, 0.56)',
    ridgeFront: '#081524',
    water: ['#0F2D47', '#091826', '#05070B'],
    flareColor: 'rgba(125, 211, 252, 0.24)',
    particleColor: 'rgba(94, 234, 212, 0.48)',
  },
  rose: {
    sky: ['#12060B', '#331120', '#702241', '#A83B60'],
    sunCore: 'rgba(255, 236, 242, 0.90)',
    sunMid: 'rgba(249, 168, 212, 0.46)',
    sunEdge: 'rgba(251, 113, 133, 0.18)',
    ridgeBack: 'rgba(66, 20, 40, 0.58)',
    ridgeFront: '#210C15',
    water: ['#2A101B', '#14080E', '#070506'],
    flareColor: 'rgba(251, 207, 232, 0.24)',
    particleColor: 'rgba(251, 182, 206, 0.54)',
  },
  jungle: {
    sky: ['#060B06', '#132813', '#2B5723', '#498232'],
    sunCore: 'rgba(242, 255, 214, 0.88)',
    sunMid: 'rgba(163, 230, 53, 0.42)',
    sunEdge: 'rgba(251, 191, 36, 0.16)',
    ridgeBack: 'rgba(22, 48, 19, 0.58)',
    ridgeFront: '#0D1C0B',
    water: ['#162E13', '#0B170A', '#050705'],
    flareColor: 'rgba(217, 249, 157, 0.24)',
    particleColor: 'rgba(190, 242, 100, 0.46)',
  },
  concert: {
    sky: ['#0A0505', '#2A0D09', '#7A1C0E', '#C43814'],
    sunCore: 'rgba(255, 240, 200, 0.92)',
    sunMid: 'rgba(255, 110, 64, 0.48)',
    sunEdge: 'rgba(255, 195, 31, 0.20)',
    ridgeBack: 'rgba(58, 18, 12, 0.58)',
    ridgeFront: '#1D0907',
    water: ['#290E0A', '#130706', '#060505'],
    flareColor: 'rgba(255, 195, 90, 0.28)',
    particleColor: 'rgba(255, 205, 108, 0.52)',
  },
  mecha: {
    sky: ['#040712', '#0D1A3B', '#1C3B78', '#3064AD'],
    sunCore: 'rgba(232, 245, 255, 0.92)',
    sunMid: 'rgba(125, 211, 252, 0.46)',
    sunEdge: 'rgba(245, 158, 11, 0.16)',
    ridgeBack: 'rgba(18, 34, 72, 0.60)',
    ridgeFront: '#091229',
    water: ['#0D1E42', '#071024', '#04060B'],
    flareColor: 'rgba(147, 197, 253, 0.28)',
    particleColor: 'rgba(125, 211, 252, 0.52)',
  },
};

/**
 * Reusable 1024px-wide 24fps live cinema projector canvas with 8 animated palettes,
 * dynamic haze/petals/spotlights, film-gate vignette, and optional calibration guides.
 */
export function createLiveScreenCanvas(aspectRatio: AspectRatioOption): LiveScreenSurface {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = aspectRatio === '2.39:1' ? 428 : aspectRatio === '1.85:1' ? 554 : 560;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const draw = (timeSec: number, opts: LiveScreenDrawOptions) => {
    if (!ctx) return;
    const pal = PALETTES[opts.palette] ?? PALETTES.default;
    const vf = TRANSLATIONS[opts.locale].viewfinder;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const horizonY = h * 0.67;

    // 1. Living twilight sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + h * 0.08);
    skyGrad.addColorStop(0, pal.sky[0]);
    skyGrad.addColorStop(0.36, pal.sky[1]);
    skyGrad.addColorStop(0.7, pal.sky[2]);
    skyGrad.addColorStop(1, pal.sky[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Solar / eclipse bloom with subtle breathing pulse
    const sunDriftX = cx + Math.sin(timeSec * 0.25) * (w * 0.014);
    const sunY = h * 0.52 + Math.cos(timeSec * 0.18) * (h * 0.008);
    const pulse = 1 + Math.sin(timeSec * 0.9) * 0.035;

    const sunBloom = ctx.createRadialGradient(sunDriftX, sunY, 6, sunDriftX, sunY, w * 0.46 * pulse);
    sunBloom.addColorStop(0, pal.sunCore);
    sunBloom.addColorStop(0.24, pal.sunMid);
    sunBloom.addColorStop(0.56, pal.sunEdge);
    sunBloom.addColorStop(1, 'rgba(6, 6, 6, 0)');
    ctx.fillStyle = sunBloom;
    ctx.fillRect(0, 0, w, h);

    // Palette-specific atmospheric motion behind ridges
    if (opts.palette === 'concert') {
      for (let s = -1; s <= 1; s += 2) {
        const sweep = Math.sin(timeSec * 0.8 + s * 1.1) * 0.22;
        ctx.save();
        ctx.translate(cx + s * w * 0.28, horizonY);
        ctx.rotate(sweep);
        const coneGrad = ctx.createLinearGradient(0, 0, 0, -h * 0.75);
        coneGrad.addColorStop(0, 'rgba(255, 210, 128, 0.22)');
        coneGrad.addColorStop(1, 'rgba(255, 210, 128, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(-w * 0.18, -h * 0.75);
        ctx.lineTo(w * 0.18, -h * 0.75);
        ctx.lineTo(18, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (opts.palette === 'desert') {
      // Secondary Arrakis sun
      const twinX = cx - w * 0.15;
      const twinY = h * 0.34;
      const twinGrad = ctx.createRadialGradient(twinX, twinY, 0, twinX, twinY, h * 0.08);
      twinGrad.addColorStop(0, 'rgba(255, 224, 150, 0.75)');
      twinGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = twinGrad;
      ctx.beginPath();
      ctx.arc(twinX, twinY, h * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (opts.palette === 'cosmos') {
      // Eclipse dark core ring
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sunDriftX, sunY, Math.min(w, h) * 0.125, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(5, 10, 9, 0.85)';
      ctx.beginPath();
      ctx.arc(sunDriftX, sunY, Math.min(w, h) * 0.118, 0, Math.PI * 2);
      ctx.fill();
    } else if (opts.palette === 'mecha') {
      // Subtle glowing orbital arc
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, h * 1.45, h * 1.18, Math.PI * 1.24, Math.PI * 1.76);
      ctx.stroke();
    }

    // Subtle twinkling stars / sky particles
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 179 + 31) % (w - 60)) + 30;
      const sy = ((i * 97 + 14) % Math.floor(h * 0.34)) + 12;
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 1.6 + i * 1.7);
      const radius = (i % 2) * 0.4 + 0.65;
      ctx.fillStyle = `rgba(255, 242, 224, ${(0.24 * twinkle).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main luminous disc
    if (opts.palette !== 'cosmos') {
      const discGrad = ctx.createRadialGradient(sunDriftX, sunY, 0, sunDriftX, sunY, Math.min(w, h) * 0.12);
      discGrad.addColorStop(0, pal.sunCore);
      discGrad.addColorStop(0.65, pal.sunMid);
      discGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(sunDriftX, sunY, Math.min(w, h) * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Layered misty mountain / dune ridges
    ctx.fillStyle = pal.ridgeBack;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.bezierCurveTo(w * 0.15, h * 0.45, w * 0.30, h * 0.56, w * 0.44, h * 0.50);
    ctx.bezierCurveTo(w * 0.59, h * 0.44, w * 0.74, h * 0.58, w, h * 0.51);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.ridgeFront;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.65);
    ctx.bezierCurveTo(w * 0.19, h * 0.53, w * 0.35, h * 0.63, w * 0.52, h * 0.56);
    ctx.bezierCurveTo(w * 0.71, h * 0.48, w * 0.86, h * 0.61, w, h * 0.62);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Soft waterfront skyline silhouette + bokeh lights
    ctx.fillStyle = 'rgba(10, 8, 8, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const segments = 32;
    for (let i = 0; i <= segments; i++) {
      const x = (i / segments) * w;
      const distFromCenter = Math.abs(i / segments - 0.5);
      const lift =
        distFromCenter < 0.09
          ? 0.012
          : ((Math.sin(i * 1.9) * 0.5 + 0.5) * 0.042 + (i % 5 === 0 ? 0.028 : 0.008));
      ctx.lineTo(x, horizonY - lift * h);
    }
    ctx.lineTo(w, horizonY + 3);
    ctx.lineTo(0, horizonY + 3);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 48; i++) {
      const lx = (i / 47) * (w * 0.92) + w * 0.04;
      if (Math.abs(lx / w - 0.5) < 0.09) continue;
      const ly = horizonY - 2 - ((i * 23) % Math.max(6, Math.round(h * 0.036)));
      const rad = 1.2 + (i % 3) * 0.65;
      ctx.fillStyle = pal.particleColor;
      ctx.beginPath();
      ctx.arc(lx, ly, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Shimmering water / ground reflection
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    waterGrad.addColorStop(0, pal.water[0]);
    waterGrad.addColorStop(0.42, pal.water[1]);
    waterGrad.addColorStop(1, pal.water[2]);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const shoreGlow = ctx.createRadialGradient(sunDriftX, horizonY + 4, 6, sunDriftX, horizonY + 4, w * 0.36);
    shoreGlow.addColorStop(0, pal.sunMid);
    shoreGlow.addColorStop(0.5, pal.sunEdge);
    shoreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shoreGlow;
    ctx.fillRect(0, horizonY - 10, w, h - horizonY + 10);

    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      const ry = horizonY + 6 + t * (h - horizonY - 14);
      const wave = Math.sin(timeSec * 1.4 + i * 0.9) * 18;
      const rw = 36 + Math.sin(i * 1.5 + 0.5) * 44 + t * 90;
      const rx = sunDriftX - rw / 2 + wave;
      ctx.strokeStyle = pal.flareColor;
      ctx.lineWidth = 1.0 + t * 0.6;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + rw, ry);
      ctx.stroke();
    }

    // 5. Drifting atmospheric particles (petals / spice / embers)
    for (let p = 0; p < 18; p++) {
      const px = ((p * 113 + timeSec * (14 + (p % 4) * 5)) % (w + 40)) - 20;
      const py = ((p * 71 + Math.sin(timeSec * 0.7 + p) * 28) % (h * 0.78)) + h * 0.08;
      ctx.fillStyle = pal.particleColor;
      ctx.beginPath();
      ctx.arc(px, py, 1.4 + (p % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Subtle horizontal anamorphic lens flare
    const flareGrad = ctx.createLinearGradient(w * 0.16, sunY, w * 0.84, sunY);
    flareGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    flareGrad.addColorStop(0.5, pal.flareColor);
    flareGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = flareGrad;
    ctx.fillRect(w * 0.16, sunY - 1.5, w * 0.68, 3);

    // 7. Radial film-gate edge vignette
    const gateVignette = ctx.createRadialGradient(cx, h * 0.5, w * 0.25, cx, h * 0.5, w * 0.62);
    gateVignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gateVignette.addColorStop(1, 'rgba(0, 0, 0, 0.54)');
    ctx.fillStyle = gateVignette;
    ctx.fillRect(0, 0, w, h);

    // 8. Opt-in reticle & 15% subtitle safe-zone guides
    const subY = h * 0.85;
    if (opts.showGuides) {
      const cy = h / 2;
      ctx.strokeStyle = SC.reticleStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy);
      ctx.lineTo(cx + 24, cy);
      ctx.moveTo(cx, cy - 24);
      ctx.lineTo(cx, cy + 24);
      ctx.stroke();

      ctx.fillStyle = SC.headerText;
      ctx.font = '700 13px "PingFang HK", "Noto Sans TC", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(vf.canvasHeader(aspectRatio), 24, 28);

      ctx.fillStyle = SC.subtitleFill;
      ctx.fillRect(0, subY, w, h - subY);

      ctx.save();
      ctx.strokeStyle = SC.subtitleStroke;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(18, subY);
      ctx.lineTo(w - 18, subY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = SC.subtitleStroke;
      ctx.font = '700 12px "PingFang HK", "Noto Sans TC", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(vf.canvasSafeZone, 24, subY - 8);
    }

    // 9. Clean movie subtitles (hidden during Step 1 lobby so cards stay crisp)
    if (opts.showSubtitles) {
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.88)';

      const line1Y = subY + (h - subY) * 0.48;
      const line2Y = subY + (h - subY) * 0.82;

      ctx.font = '700 20px "PingFang HK", "Noto Sans TC", system-ui, sans-serif';
      ctx.strokeText(vf.canvasHeadline, cx, line1Y);
      ctx.fillStyle = SC.subtitlePrimary;
      ctx.fillText(vf.canvasHeadline, cx, line1Y);

      ctx.font = '600 13px "PingFang HK", "Noto Sans TC", system-ui, sans-serif';
      ctx.strokeText(vf.canvasSubline, cx, line2Y);
      ctx.fillStyle = SC.subtitleSecondary;
      ctx.fillText(vf.canvasSubline, cx, line2Y);
    }

    texture.needsUpdate = true;
  };

  return {
    texture,
    draw,
    dispose: () => {
      texture.dispose();
    },
  };
}
