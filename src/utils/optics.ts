import * as THREE from 'three';
import {
  SEAT_BASE_HEIGHT_M,
  getDefaultSeatForRow,
  isSelectableSeat,
} from '../data/cinemas';
import type { Translations } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  AspectRatioOption,
  CinemaHall,
  EyeLevelRecommendation,
  OpticsMetrics,
  RowElevationPoint,
  ScreenFrame,
  SelectedSeat,
} from '../types/cinema';

export interface WingZone {
  zone: 'left' | 'center' | 'right';
  startCol: number;
  endCol: number;
  pivotCol: number;
  angleDeg: number;
}

export interface WingLayout {
  maxCols: number;
  aisleRuns: { startCol: number; endCol: number }[];
  zones: WingZone[];
}

export function getSittingEyeOffset(heightCm: number): number {
  return SEAT_BASE_HEIGHT_M + (heightCm / 100) * 0.47;
}

export function getHeadTopOffset(heightCm: number): number {
  return SEAT_BASE_HEIGHT_M + (heightCm / 100) * 0.53;
}

export function getLogicalRowIndex(cinema: CinemaHall, rowIndex: number): number {
  const clamped = Math.min(cinema.rows.length - 1, Math.max(0, rowIndex));
  let logical = 0;
  for (let i = 1; i <= clamped; i++) {
    logical += cinema.rows[i]?.walkwayBefore ? 2 : 1;
  }
  return logical;
}

export function getCurvedPoint(
  offsetX: number,
  halfSpan: number,
  curveAngleDeg: number
): { x: number; zOffset: number; thetaRad: number } {
  if (curveAngleDeg <= 0 || halfSpan <= 1e-6) {
    return { x: offsetX, zOffset: 0, thetaRad: 0 };
  }
  const halfAngle = (curveAngleDeg * Math.PI) / 180 / 2;
  const radius = halfSpan / halfAngle;
  const theta = Math.max(-1, Math.min(1, offsetX / halfSpan)) * halfAngle;
  return {
    x: radius * Math.sin(theta),
    zOffset: -radius * (1 - Math.cos(theta)),
    thetaRad: theta,
  };
}

export function computeWingLayout(cinema: CinemaHall): WingLayout {
  const maxCols = Math.max(1, ...cinema.rows.map((r) => r.seats.length));
  const wingAngles = cinema.wingAngles;
  if (
    !wingAngles ||
    ((wingAngles.left ?? 0) === 0 && (wingAngles.center ?? 0) === 0 && (wingAngles.right ?? 0) === 0)
  ) {
    return {
      maxCols,
      aisleRuns: [],
      zones: [{ zone: 'center', startCol: 0, endCol: maxCols - 1, pivotCol: (maxCols - 1) / 2, angleDeg: 0 }],
    };
  }

  const fullRows = cinema.rows.filter((r) => r.seats.length === maxCols);
  const sampleRows = fullRows.length >= 2 ? fullRows : cinema.rows;
  const hasSeatOrReserved = (cell: number) => isSelectableSeat(cell as 0 | 1 | 2 | 3 | 4 | 5 | 6) || cell === 5;

  const isAisleCol = Array.from({ length: maxCols }, (_, colIdx) => {
    let interiorRows = 0;
    let emptyCount = 0;
    let occupiedCount = 0;
    for (const row of sampleRows) {
      const cell = row.seats[colIdx] ?? 0;
      if (hasSeatOrReserved(cell)) occupiedCount++;
      const hasLeft = row.seats.slice(0, colIdx).some(hasSeatOrReserved);
      const hasRight = row.seats.slice(colIdx + 1).some(hasSeatOrReserved);
      if (hasLeft && hasRight) {
        interiorRows++;
        if (cell === 0) emptyCount++;
      }
    }
    return interiorRows >= 1 && emptyCount / interiorRows >= 0.8 && emptyCount > occupiedCount;
  });

  const aisleRuns: { startCol: number; endCol: number }[] = [];
  let c = 0;
  while (c < maxCols) {
    if (isAisleCol[c]) {
      const startCol = c;
      while (c + 1 < maxCols && isAisleCol[c + 1]) c++;
      aisleRuns.push({ startCol, endCol: c });
    }
    c++;
  }

  const zones: WingZone[] = [];
  if (aisleRuns.length === 1) {
    const run = aisleRuns[0];
    if (run.startCol > 0) {
      zones.push({
        zone: 'left',
        startCol: 0,
        endCol: run.startCol - 1,
        pivotCol: run.startCol - 1,
        angleDeg: wingAngles.left ?? 0,
      });
    }
    if (run.endCol < maxCols - 1) {
      zones.push({
        zone: 'right',
        startCol: run.endCol + 1,
        endCol: maxCols - 1,
        pivotCol: run.endCol + 1,
        angleDeg: wingAngles.right ?? 0,
      });
    }
  } else if (aisleRuns.length >= 2) {
    const leftRun = aisleRuns[0];
    const rightRun = aisleRuns[aisleRuns.length - 1];
    if (leftRun.startCol > 0) {
      zones.push({
        zone: 'left',
        startCol: 0,
        endCol: leftRun.startCol - 1,
        pivotCol: leftRun.startCol - 1,
        angleDeg: wingAngles.left ?? 0,
      });
    }
    const centerStart = leftRun.endCol + 1;
    const centerEnd = rightRun.startCol - 1;
    if (centerStart <= centerEnd) {
      zones.push({
        zone: 'center',
        startCol: centerStart,
        endCol: centerEnd,
        pivotCol: (centerStart + centerEnd) / 2,
        angleDeg: wingAngles.center ?? 0,
      });
    }
    if (rightRun.endCol < maxCols - 1) {
      zones.push({
        zone: 'right',
        startCol: rightRun.endCol + 1,
        endCol: maxCols - 1,
        pivotCol: rightRun.endCol + 1,
        angleDeg: wingAngles.right ?? 0,
      });
    }
  } else {
    zones.push({
      zone: 'center',
      startCol: 0,
      endCol: maxCols - 1,
      pivotCol: (maxCols - 1) / 2,
      angleDeg: wingAngles.center ?? 0,
    });
  }

  return { maxCols, aisleRuns, zones };
}

export function computeRowWingLayout(
  cinema: CinemaHall,
  rowIndex: number,
  baseLayout?: WingLayout
): WingLayout {
  const layout = baseLayout ?? computeWingLayout(cinema);
  const clampedRow = Math.min(cinema.rows.length - 1, Math.max(0, rowIndex));
  const row = cinema.rows[clampedRow];
  if (!row) return layout;

  const rowWingAngles = row.wingAngles;
  const colDiff = layout.maxCols - row.seats.length;
  const shiftCenter = colDiff > 0 && layout.aisleRuns.length === 2;
  if (!rowWingAngles && !shiftCenter) return layout;

  const aisleRuns = shiftCenter
    ? [
        layout.aisleRuns[0],
        {
          startCol: layout.aisleRuns[1].startCol - colDiff,
          endCol: layout.aisleRuns[1].endCol - colDiff,
        },
      ]
    : layout.aisleRuns;

  const zones = layout.zones.map((zone) => {
    const angleDeg = rowWingAngles ? (rowWingAngles[zone.zone] ?? 0) : zone.angleDeg;
    if (!shiftCenter) {
      return angleDeg === zone.angleDeg ? zone : { ...zone, angleDeg };
    }
    if (zone.zone === 'center') {
      const endCol = zone.endCol - colDiff;
      return { ...zone, endCol, pivotCol: (zone.startCol + endCol) / 2, angleDeg };
    }
    if (zone.zone === 'right') {
      return {
        ...zone,
        startCol: zone.startCol - colDiff,
        endCol: zone.endCol - colDiff,
        pivotCol: zone.pivotCol - colDiff,
        angleDeg,
      };
    }
    return { ...zone, angleDeg };
  });

  return { maxCols: row.seats.length, aisleRuns, zones };
}

export function getSeatWorldPosition(
  cinema: CinemaHall,
  rowIndex: number,
  colIndex: number,
  baseLayout?: WingLayout
): { x: number; floorY: number; z: number; rotationY: number; angleDeg: number } {
  const clampedRow = Math.min(cinema.rows.length - 1, Math.max(0, rowIndex));
  const colCount = (cinema.rows[clampedRow] ?? cinema.rows[0]).seats.length;
  const clampedCol = Math.min(colCount - 1, Math.max(0, colIndex));

  const logicalRow = getLogicalRowIndex(cinema, clampedRow);
  const rawX = (clampedCol - (colCount - 1) / 2) * cinema.seatWidth;
  const floorY = logicalRow * cinema.rowRiser;
  const baseZ = cinema.firstRowDistance + logicalRow * cinema.rowPitch;
  const curveAngle = cinema.curveAngle ?? 0;
  const halfSpan = ((colCount - 1) / 2) * cinema.seatWidth;

  const curved = getCurvedPoint(rawX, halfSpan, curveAngle);
  const x = curved.x;
  const z = baseZ + curved.zOffset;
  const thetaRad = curved.thetaRad;

  const rowLayout = computeRowWingLayout(cinema, clampedRow, baseLayout);
  const zone = rowLayout.zones.find((zItem) => clampedCol >= zItem.startCol && clampedCol <= zItem.endCol);
  const angleDeg = zone?.angleDeg ?? 0;

  if (angleDeg === 0 || !zone) {
    return { x, floorY, z, rotationY: thetaRad, angleDeg: -(thetaRad * 180) / Math.PI };
  }

  const pivotPoint = getCurvedPoint((zone.pivotCol - (colCount - 1) / 2) * cinema.seatWidth, halfSpan, curveAngle);
  const dx = x - pivotPoint.x;
  const dz = z - (baseZ + pivotPoint.zOffset);
  const rad = (angleDeg * Math.PI) / 180;

  return {
    x: pivotPoint.x + dx * Math.cos(rad) - dz * Math.sin(rad),
    floorY,
    z: baseZ + pivotPoint.zOffset + dx * Math.sin(rad) + dz * Math.cos(rad),
    rotationY: thetaRad - rad,
    angleDeg: angleDeg - (thetaRad * 180) / Math.PI,
  };
}

export function getEyeWorldPosition(
  cinema: CinemaHall,
  rowIndex: number,
  colIndex: number,
  heightCm: number
): { x: number; floorY: number; eyeY: number; eyeOffset: number; z: number; rotationY: number } {
  const pos = getSeatWorldPosition(cinema, rowIndex, colIndex);
  const eyeOffset = getSittingEyeOffset(heightCm);
  return {
    x: pos.x,
    floorY: pos.floorY,
    eyeY: pos.floorY + eyeOffset,
    eyeOffset,
    z: pos.z,
    rotationY: pos.rotationY,
  };
}

export function getElevationDeg(
  cinema: CinemaHall,
  rowIndex: number,
  colIndex: number,
  heightCm: number
): number {
  const eye = getEyeWorldPosition(cinema, rowIndex, colIndex, heightCm);
  const screenCenterY = cinema.screenBottomHeight + cinema.screenHeight / 2;
  const dy = screenCenterY - eye.eyeY;
  const horizDist = Math.hypot(eye.x, eye.z);
  return (Math.atan2(dy, horizDist) * 180) / Math.PI;
}

export function computeEyeLevelRecommendation(
  cinema: CinemaHall,
  heightCm: number
): EyeLevelRecommendation {
  const points = cinema.rows.map((row, rowIndex) => {
    const centerSeat = getDefaultSeatForRow(cinema, rowIndex);
    const elevationDeg = getElevationDeg(cinema, centerSeat.rowIndex, centerSeat.colIndex, heightCm);
    return { rowIndex, rowLabel: row.rowLabel, elevationDeg };
  });

  const sweet = points.filter((p) => p.elevationDeg >= -2 && p.elevationDeg <= 4);
  const pool = sweet.length > 0 ? sweet : points;
  let best = pool[0] ?? {
    rowIndex: 0,
    rowLabel: cinema.rows[0]?.rowLabel ?? 'A',
    elevationDeg: 0,
  };
  for (const item of pool) {
    if (Math.abs(item.elevationDeg) < Math.abs(best.elevationDeg)) {
      best = item;
    }
  }
  const recommendedRows = sweet.length > 0 ? sweet : [best];
  const firstLabel = recommendedRows[0].rowLabel;
  const lastLabel = recommendedRows[recommendedRows.length - 1].rowLabel;
  const rangeText =
    recommendedRows.length === 1 || firstLabel === lastLabel
      ? `${firstLabel}`
      : `${firstLabel}–${lastLabel}`;

  return {
    recommendedRows,
    rangeText,
    bestRowIndex: best.rowIndex,
    bestRowLabel: best.rowLabel,
    bestElevationDeg: best.elevationDeg,
  };
}

export function computeAllRowElevations(cinema: CinemaHall, heightCm: number): RowElevationPoint[] {
  return cinema.rows.map((row, rowIndex) => {
    const centerSeat = getDefaultSeatForRow(cinema, rowIndex);
    const elevationDeg = getElevationDeg(cinema, centerSeat.rowIndex, centerSeat.colIndex, heightCm);
    return {
      rowIndex,
      rowLabel: row.rowLabel,
      elevationDeg,
      isOptimal: elevationDeg >= -2 && elevationDeg <= 4,
      isDanger: elevationDeg > 22,
    };
  });
}

export function getScreenFrame(cinema: CinemaHall, aspectRatio: AspectRatioOption): ScreenFrame {
  const centerY = cinema.screenBottomHeight + cinema.screenHeight / 2;
  const ratioValue = aspectRatio === '2.39:1' ? 2.39 : aspectRatio === '1.90:1' ? 1.9 : 1.85;
  const hallRatio = cinema.screenWidth / cinema.screenHeight;

  let activeWidth: number;
  let activeHeight: number;
  if (hallRatio >= ratioValue) {
    activeHeight = cinema.screenHeight;
    activeWidth = cinema.screenHeight * ratioValue;
  } else {
    activeWidth = cinema.screenWidth;
    activeHeight = cinema.screenWidth / ratioValue;
  }

  const bottomY = centerY - activeHeight / 2;
  const topY = centerY + activeHeight / 2;
  const subtitleLineY = bottomY + activeHeight * 0.15;

  return {
    activeWidth,
    activeHeight,
    centerY,
    bottomY,
    topY,
    subtitleLineY,
  };
}

export function computeOpticsMetrics(
  cinema: CinemaHall,
  selectedSeat: SelectedSeat,
  heightCm: number,
  frontOccluderHeightCm: number | null,
  aspectRatio: AspectRatioOption = '2.39:1',
  vfText: Translations['viewfinder'] = TRANSLATIONS['zh-HK'].viewfinder
): OpticsMetrics {
  const frame = getScreenFrame(cinema, aspectRatio);
  const eye = getEyeWorldPosition(cinema, selectedSeat.rowIndex, selectedSeat.colIndex, heightCm);

  const screenCenterY = cinema.screenBottomHeight + cinema.screenHeight / 2;
  const dx = -eye.x;
  const dy = screenCenterY - eye.eyeY;
  const dz = -eye.z;

  const directDistance = Math.hypot(dx, dy, dz);
  const horizDistance = Math.hypot(eye.x, eye.z);
  const elevationDeg = THREE.MathUtils.radToDeg(Math.atan2(dy, horizDistance));

  const halfWidth = frame.activeWidth / 2;
  const leftAngle = Math.atan2(-halfWidth - eye.x, eye.z);
  const rightAngle = Math.atan2(halfWidth - eye.x, eye.z);
  const horizontalFovDeg = THREE.MathUtils.radToDeg(rightAngle - leftAngle);

  let projectedHeadOnScreenY: number | null = null;
  if (selectedSeat.rowIndex > 0 && frontOccluderHeightCm !== null) {
    const frontViewer = getEyeWorldPosition(cinema, selectedSeat.rowIndex - 1, selectedSeat.colIndex, heightCm);
    const frontHeadY = frontViewer.floorY + getHeadTopOffset(frontOccluderHeightCm);
    const frontHeadZ = frontViewer.z + 0.1 * Math.cos(frontViewer.rotationY);
    const deltaZ = Math.max(0.3, eye.z - frontHeadZ);
    const slope = (frontHeadY - eye.eyeY) / deltaZ;
    projectedHeadOnScreenY = eye.eyeY + slope * eye.z;
  }

  const elevationTier = elevationDeg > 22 ? 'danger' : elevationDeg >= 15 ? 'mild' : 'optimal';
  const elevationLabel =
    elevationTier === 'danger'
      ? vfText.tierDanger
      : elevationTier === 'mild'
      ? vfText.tierMild
      : vfText.tierOptimal;

  const fovLabel =
    horizontalFovDeg >= 65
      ? vfText.fovImmersive
      : horizontalFovDeg >= 50
      ? vfText.fovBalanced
      : vfText.fovPanoramic;

  let obstructionStatus: OpticsMetrics['obstructionStatus'];
  if (frontOccluderHeightCm === null) {
    obstructionStatus = {
      text: vfText.obstructionClear,
      severity: 'neutral',
    };
  } else if (selectedSeat.rowIndex === 0 || projectedHeadOnScreenY === null) {
    obstructionStatus = {
      text: vfText.obstructionFrontRow(cinema.rows[0]?.rowLabel ?? 'A'),
      severity: 'safe',
    };
  } else if (projectedHeadOnScreenY <= frame.bottomY + 0.04) {
    obstructionStatus = {
      text: vfText.obstructionUnblocked(frontOccluderHeightCm),
      severity: 'safe',
    };
  } else if (projectedHeadOnScreenY < frame.subtitleLineY) {
    const pct = Math.min(
      100,
      Math.max(
        1,
        Math.round(((projectedHeadOnScreenY - frame.bottomY) / (frame.subtitleLineY - frame.bottomY)) * 100)
      )
    );
    obstructionStatus = {
      text: vfText.obstructionPartial(frontOccluderHeightCm, pct),
      severity: 'warn',
    };
  } else {
    obstructionStatus = {
      text: vfText.obstructionBlocked(frontOccluderHeightCm),
      severity: 'danger',
    };
  }

  return {
    eyeY: eye.eyeY,
    directDistance,
    elevationDeg,
    horizontalFovDeg,
    projectedHeadOnScreenY,
    elevationTier,
    elevationLabel,
    fovLabel,
    obstructionStatus,
  };
}
