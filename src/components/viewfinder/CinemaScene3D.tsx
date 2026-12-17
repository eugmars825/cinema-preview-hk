import { PerspectiveCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { isSelectableSeat } from '../../data/cinemas';
import type { Locale } from '../../i18n/cinemaNamesEn';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';
import type {
  AspectRatioOption,
  CinemaHall,
  JourneyStep,
  PlaybackMode,
  ScreenFrame,
  SelectedSeat,
} from '../../types/cinema';
import {
  computeRowWingLayout,
  computeWingLayout,
  getCurvedPoint,
  getEyeWorldPosition,
  getHeadTopOffset,
  getLogicalRowIndex,
  getSeatWorldPosition,
} from '../../utils/optics';
import {
  type LiveScreenSurface,
  type ScreenThemePalette,
  createLiveScreenCanvas,
} from './ScreenCanvasTexture';

const T3D = RUST_LETTERBOX_TOKENS.threeColors;
const DEFAULT_VFOV = 58;

export interface ProjectedScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
  clipPath: string;
  visible: boolean;
}

interface CameraRigProps {
  targetEyePos: THREE.Vector3;
  cinema: CinemaHall;
  screenCenterY: number;
  yawTarget: number;
  pitchTarget: number;
  arParallaxX: number;
  arParallaxY: number;
  viewOffsetX: number;
  viewOffsetY: number;
  journeyStep: JourneyStep;
  lensMode: 'whole' | 'eye';
  zoomDeltaDeg: number;
}

function CinemaCameraRig({
  targetEyePos,
  cinema,
  screenCenterY,
  yawTarget,
  pitchTarget,
  arParallaxX,
  arParallaxY,
  viewOffsetX,
  viewOffsetY,
  journeyStep,
  lensMode,
  zoomDeltaDeg,
}: CameraRigProps) {
  const { camera, size } = useThree();
  const posRef = useRef(new THREE.Vector3(targetEyePos.x, targetEyePos.y, targetEyePos.z));
  const desiredPosRef = useRef(new THREE.Vector3());
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const offsetXRef = useRef(viewOffsetX);
  const offsetYRef = useRef(viewOffsetY);
  const fovRef = useRef(DEFAULT_VFOV);
  const initializedRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const screenCenter = useMemo(() => new THREE.Vector3(0, screenCenterY, 0), [screenCenterY]);
  const forward = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    if (!initializedRef.current) {
      posRef.current.copy(targetEyePos);
      camera.position.copy(targetEyePos);
      camera.lookAt(0, screenCenterY, 0);
      initializedRef.current = true;
    }
  }, [camera, screenCenterY, targetEyePos]);

  useFrame((state, delta) => {
    const posEase = 1 - Math.exp(-5.0 * delta);
    const angleEase = 1 - Math.exp(-9 * delta);
    const t = state.clock.elapsedTime;
    const reduced = reducedMotionRef.current;

    if (journeyStep === 'cinema') {
      const lastLogicalRow = getLogicalRowIndex(cinema, cinema.rows.length - 1);
      const establishZ = Math.max(targetEyePos.z + 2.4, cinema.firstRowDistance + lastLogicalRow * cinema.rowPitch * 0.72);
      const establishY = lastLogicalRow * cinema.rowRiser * 0.75 + 2.1;
      const driftX = reduced ? 0 : Math.sin(t * 0.14) * 1.1;
      desiredPosRef.current.set(driftX, establishY, establishZ);
    } else {
      desiredPosRef.current.copy(targetEyePos);
    }

    const breatheYaw = journeyStep === 'view' && !reduced ? Math.sin(t * 0.55) * 0.008 : 0;
    const breathePitch = journeyStep === 'view' && !reduced ? Math.cos(t * 0.42) * 0.004 : 0;

    posRef.current.lerp(desiredPosRef.current, posEase);
    yawRef.current = THREE.MathUtils.lerp(yawRef.current, yawTarget + arParallaxX + breatheYaw, angleEase);
    pitchRef.current = THREE.MathUtils.lerp(pitchRef.current, pitchTarget + arParallaxY + breathePitch, angleEase);
    offsetXRef.current = THREE.MathUtils.lerp(offsetXRef.current, viewOffsetX, posEase);
    offsetYRef.current = THREE.MathUtils.lerp(offsetYRef.current, viewOffsetY, posEase);

    const persp = camera as THREE.PerspectiveCamera;
    if (size.width > 0 && size.height > 0) {
      const aspect = Math.max(0.35, size.width / size.height);
      let targetVFov = DEFAULT_VFOV;

      if (lensMode === 'whole') {
        const distZ = Math.max(2.5, posRef.current.z);
        const spanHalfWidth = cinema.screenWidth * 0.59;
        const neededHalfHFov = Math.atan2(spanHalfWidth, distZ);
        const neededVFovDeg = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(neededHalfHFov) / aspect));
        targetVFov = THREE.MathUtils.clamp(neededVFovDeg, DEFAULT_VFOV, 106);
      }

      targetVFov = THREE.MathUtils.clamp(targetVFov + zoomDeltaDeg, 46, 108);
      if (Math.abs(fovRef.current - targetVFov) > 0.05) {
        fovRef.current = THREE.MathUtils.lerp(fovRef.current, targetVFov, posEase);
        persp.fov = fovRef.current;
        persp.updateProjectionMatrix();
      }

      if (Math.abs(offsetXRef.current) > 0.001 || Math.abs(offsetYRef.current) > 0.001) {
        persp.setViewOffset(
          size.width,
          size.height,
          Math.round(offsetXRef.current * size.width),
          Math.round(offsetYRef.current * size.height),
          size.width,
          size.height
        );
      } else if (persp.view) {
        persp.clearViewOffset();
      }
    }

    camera.position.copy(posRef.current);
    forward.subVectors(screenCenter, posRef.current).normalize();
    forward.applyAxisAngle(upAxis, -yawRef.current);
    right.crossVectors(forward, upAxis).normalize();
    forward.applyAxisAngle(right, pitchRef.current);
    lookTarget.copy(posRef.current).addScaledVector(forward, 10);
    camera.lookAt(lookTarget);
    camera.updateMatrixWorld();
  });

  return null;
}

function ScreenRectProjector({
  frame,
  active,
  onUpdate,
}: {
  frame: ScreenFrame;
  active: boolean;
  onUpdate?: (rect: ProjectedScreenRect) => void;
}) {
  const { camera, size } = useThree();
  const corners = useMemo(
    () => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    []
  );
  const viewPt = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (!onUpdate) return;
    if (!active || size.width <= 0 || size.height <= 0) {
      onUpdate({ left: 0, top: 0, width: 0, height: 0, clipPath: 'none', visible: false });
      return;
    }

    camera.updateMatrixWorld();
    const hw = frame.activeWidth / 2;
    corners[0].set(-hw, frame.topY, 0.02);
    corners[1].set(hw, frame.topY, 0.02);
    corners[2].set(hw, frame.bottomY, 0.02);
    corners[3].set(-hw, frame.bottomY, 0.02);

    const pts: { x: number; y: number }[] = [];
    let allInFront = true;
    for (let i = 0; i < 4; i++) {
      viewPt.copy(corners[i]).applyMatrix4(camera.matrixWorldInverse);
      if (viewPt.z >= -0.15) {
        allInFront = false;
        break;
      }
      corners[i].project(camera);
      pts.push({
        x: (corners[i].x * 0.5 + 0.5) * size.width,
        y: (-corners[i].y * 0.5 + 0.5) * size.height,
      });
    }

    if (!allInFront) {
      onUpdate({ left: 0, top: 0, width: 0, height: 0, clipPath: 'none', visible: false });
      return;
    }

    const minX = Math.min(pts[0].x, pts[1].x, pts[2].x, pts[3].x);
    const maxX = Math.max(pts[0].x, pts[1].x, pts[2].x, pts[3].x);
    const minY = Math.min(pts[0].y, pts[1].y, pts[2].y, pts[3].y);
    const maxY = Math.max(pts[0].y, pts[1].y, pts[2].y, pts[3].y);
    const width = Math.max(0, maxX - minX);
    const height = Math.max(0, maxY - minY);

    if (width < 20 || height < 20) {
      onUpdate({ left: 0, top: 0, width: 0, height: 0, clipPath: 'none', visible: false });
      return;
    }

    const poly = pts
      .map((p) => `${(p.x - minX).toFixed(1)}px ${(p.y - minY).toFixed(1)}px`)
      .join(', ');

    onUpdate({
      left: minX,
      top: minY,
      width,
      height,
      clipPath: `polygon(${poly})`,
      visible: true,
    });
  });

  return null;
}

function HouseLightingRig({ journeyStep }: { journeyStep: JourneyStep }) {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const targetIntensity =
    journeyStep === 'cinema'
      ? 0.74
      : journeyStep === 'book'
      ? 0.62
      : journeyStep === 'seat'
      ? 0.56
      : 0.34;

  useFrame((_, delta) => {
    if (!ambientRef.current) return;
    ambientRef.current.intensity = THREE.MathUtils.lerp(
      ambientRef.current.intensity,
      targetIntensity,
      1 - Math.exp(-3.6 * delta)
    );
  });

  return <ambientLight ref={ambientRef} intensity={0.72} color={T3D.ambientLight} />;
}

interface CinemaScreenProps {
  cinema: CinemaHall;
  aspectRatio: AspectRatioOption;
  frame: ScreenFrame;
  playbackMode: PlaybackMode;
  locale: Locale;
  showGuides: boolean;
  showSubtitles: boolean;
  moviePalette: ScreenThemePalette;
}

function CinemaScreen({
  cinema,
  aspectRatio,
  frame,
  playbackMode,
  locale,
  showGuides,
  showSubtitles,
  moviePalette,
}: CinemaScreenProps) {
  const [surface, setSurface] = useState<LiveScreenSurface | null>(null);
  const lastFrameTimeRef = useRef(-1);
  const reducedMotionRef = useRef(false);
  const mainLightRef = useRef<THREE.PointLight>(null);
  const bounceLightRef = useRef<THREE.PointLight>(null);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nextSurface = createLiveScreenCanvas(aspectRatio);
    nextSurface.draw(0, { locale, palette: moviePalette, showGuides, showSubtitles });
    setSurface(nextSurface);
    lastFrameTimeRef.current = -1;
    return () => {
      nextSurface.dispose();
    };
  }, [aspectRatio]);

  useEffect(() => {
    if (!surface) return;
    surface.draw(0, { locale, palette: moviePalette, showGuides, showSubtitles });
    lastFrameTimeRef.current = -1;
  }, [surface, locale, moviePalette, showGuides, showSubtitles]);

  const screenCenterY = cinema.screenBottomHeight + cinema.screenHeight / 2;
  const topMask = Math.max(0, cinema.screenBottomHeight + cinema.screenHeight - frame.topY);
  const bottomMask = Math.max(0, frame.bottomY - cinema.screenBottomHeight);
  const sideMask = Math.max(0, (cinema.screenWidth - frame.activeWidth) / 2);

  const paletteLight = RUST_LETTERBOX_TOKENS.colors.movie3DLight[moviePalette];
  const primaryLightColor =
    playbackMode === 'antipiracy' ? T3D.screenLightAntipiracy : paletteLight.primary;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (surface && playbackMode === 'optics' && !reducedMotionRef.current) {
      if (lastFrameTimeRef.current < 0 || t - lastFrameTimeRef.current >= 1 / 24) {
        lastFrameTimeRef.current = t;
        surface.draw(t, { locale, palette: moviePalette, showGuides, showSubtitles });
      }
    }
    const flicker = reducedMotionRef.current ? 1 : 0.94 + 0.06 * Math.sin(t * 2.3) + 0.03 * Math.cos(t * 4.7);
    if (mainLightRef.current) {
      mainLightRef.current.intensity = (playbackMode === 'optics' ? 36 : 26) * flicker;
    }
    if (bounceLightRef.current) {
      bounceLightRef.current.intensity = 18 * flicker;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, screenCenterY, -0.14]}>
        <boxGeometry args={[cinema.screenWidth + 0.9, cinema.screenHeight + 0.9, 0.2]} />
        <meshStandardMaterial color={T3D.screenFrame} roughness={0.95} />
      </mesh>

      {surface && (
        <>
          <mesh position={[0, screenCenterY, -0.02]}>
            <planeGeometry args={[cinema.screenWidth, cinema.screenHeight]} />
            <meshBasicMaterial color={T3D.screenMask} />
          </mesh>
          <mesh position={[0, frame.centerY, 0.01]}>
            <planeGeometry args={[frame.activeWidth, frame.activeHeight]} />
            <meshBasicMaterial map={surface.texture} toneMapped={false} />
          </mesh>
        </>
      )}

      {topMask > 0.01 && (
        <mesh position={[0, frame.topY + topMask / 2, 0.02]}>
          <planeGeometry args={[cinema.screenWidth, topMask]} />
          <meshBasicMaterial color={T3D.screenMask} />
        </mesh>
      )}
      {bottomMask > 0.01 && (
        <mesh position={[0, cinema.screenBottomHeight + bottomMask / 2, 0.02]}>
          <planeGeometry args={[cinema.screenWidth, bottomMask]} />
          <meshBasicMaterial color={T3D.screenMask} />
        </mesh>
      )}
      {sideMask > 0.01 && (
        <>
          <mesh position={[-cinema.screenWidth / 2 + sideMask / 2, screenCenterY, 0.02]}>
            <planeGeometry args={[sideMask, cinema.screenHeight]} />
            <meshBasicMaterial color={T3D.screenMask} />
          </mesh>
          <mesh position={[cinema.screenWidth / 2 - sideMask / 2, screenCenterY, 0.02]}>
            <planeGeometry args={[sideMask, cinema.screenHeight]} />
            <meshBasicMaterial color={T3D.screenMask} />
          </mesh>
        </>
      )}

      <pointLight
        ref={mainLightRef}
        position={[0, frame.centerY, 2.8]}
        intensity={36}
        distance={36}
        decay={1.55}
        color={primaryLightColor}
      />
      <pointLight
        ref={bounceLightRef}
        position={[0, frame.bottomY + 1.2, 2.2]}
        intensity={18}
        distance={26}
        decay={1.65}
        color={paletteLight.bounce}
      />
    </group>
  );
}

const BEAM_VERTEX_SHADER = `
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec2 vUvBeam;
  void main() {
    vUvBeam = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAGMENT_SHADER = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec2 vUvBeam;
  void main() {
    float fresnel = pow(abs(dot(normalize(vNormalWorld), normalize(vViewDir))), 2.6);
    float axial = smoothstep(0.0, 0.28, vUvBeam.y) * smoothstep(1.0, 0.58, vUvBeam.y);
    float alpha = fresnel * axial * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

function SoftProjectorBeam({
  cinema,
  frame,
  moviePalette,
}: {
  cinema: CinemaHall;
  frame: ScreenFrame;
  moviePalette: ScreenThemePalette;
}) {
  const [beamAsset, setBeamAsset] = useState<{
    geo: THREE.ConeGeometry;
    mat: THREE.ShaderMaterial;
  } | null>(null);

  useEffect(() => {
    const geo = new THREE.ConeGeometry(1, 1, 32, 1, true);
    const mat = new THREE.ShaderMaterial({
      vertexShader: BEAM_VERTEX_SHADER,
      fragmentShader: BEAM_FRAGMENT_SHADER,
      uniforms: {
        uColor: { value: new THREE.Color(RUST_LETTERBOX_TOKENS.colors.movie3DLight.default.beam) },
        uOpacity: { value: 0.048 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    setBeamAsset({ geo, mat });
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, []);

  useEffect(() => {
    if (!beamAsset) return;
    beamAsset.mat.uniforms.uColor.value.set(RUST_LETTERBOX_TOKENS.colors.movie3DLight[moviePalette].beam);
  }, [beamAsset, moviePalette]);

  const transform = useMemo(() => {
    const lastLogicalRow = getLogicalRowIndex(cinema, cinema.rows.length - 1);
    const lastRowZ = cinema.firstRowDistance + lastLogicalRow * cinema.rowPitch;
    const topElevation = lastLogicalRow * cinema.rowRiser;
    const hallHeight = Math.max(16, topElevation + 6.5, cinema.screenBottomHeight + cinema.screenHeight + 3.5);
    const origin = new THREE.Vector3(0, Math.min(hallHeight - 1.5, topElevation + 3.8), lastRowZ + 2.4);
    const target = new THREE.Vector3(0, frame.centerY, 0.2);
    const dir = new THREE.Vector3().subVectors(target, origin);
    const length = dir.length();
    const mid = new THREE.Vector3().addVectors(origin, target).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const radius = Math.max(frame.activeWidth, frame.activeHeight) * 0.36;
    return {
      position: [mid.x, mid.y, mid.z] as const,
      quaternion: quat,
      scale: [radius, length, radius * 0.58] as const,
    };
  }, [cinema, frame]);

  if (!beamAsset) return null;

  return (
    <mesh
      position={transform.position}
      quaternion={transform.quaternion}
      scale={transform.scale}
      geometry={beamAsset.geo}
      material={beamAsset.mat}
    />
  );
}

function ProjectorDustMotes({
  cinema,
  frame,
  moviePalette,
}: {
  cinema: CinemaHall;
  frame: ScreenFrame;
  moviePalette: ScreenThemePalette;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const reducedMotionRef = useRef(false);

  const [assets, setAssets] = useState<{
    geo: THREE.BufferGeometry;
    mat: THREE.PointsMaterial;
    tex: THREE.CanvasTexture;
    basePos: Float32Array;
  } | null>(null);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = 120;
    const lastLogicalRow = getLogicalRowIndex(cinema, cinema.rows.length - 1);
    const maxZ = cinema.firstRowDistance + lastLogicalRow * cinema.rowPitch;
    const positions = new Float32Array(count * 3);
    const basePos = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const x = ((((i * 73) % 100) / 100) - 0.5) * frame.activeWidth * 0.72;
      const y = frame.centerY - 1.2 + (((i * 47) % 100) / 100) * (frame.activeHeight * 0.85 + 2.4);
      const z = 1.6 + (((i * 89) % 100) / 100) * Math.max(8, maxZ - 2);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      basePos[i * 3] = x;
      basePos[i * 3 + 1] = y;
      basePos[i * 3 + 2] = z;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const dotCanvas = document.createElement('canvas');
    dotCanvas.width = 32;
    dotCanvas.height = 32;
    const dctx = dotCanvas.getContext('2d');
    if (dctx) {
      const g = dctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.45, 'rgba(255, 232, 180, 0.45)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      dctx.fillStyle = g;
      dctx.fillRect(0, 0, 32, 32);
    }
    const tex = new THREE.CanvasTexture(dotCanvas);

    const mat = new THREE.PointsMaterial({
      size: 0.14,
      map: tex,
      color: RUST_LETTERBOX_TOKENS.colors.movie3DLight.default.beam,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    setAssets({ geo, mat, tex, basePos });
    return () => {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    };
  }, [cinema, frame]);

  useEffect(() => {
    if (!assets) return;
    assets.mat.color.set(RUST_LETTERBOX_TOKENS.colors.movie3DLight[moviePalette].beam);
  }, [assets, moviePalette]);

  useFrame((state) => {
    if (!assets || !pointsRef.current || reducedMotionRef.current) return;
    const attr = assets.geo.getAttribute('position') as THREE.BufferAttribute;
    const t = state.clock.elapsedTime;
    const count = attr.count;
    for (let i = 0; i < count; i++) {
      const bx = assets.basePos[i * 3];
      const by = assets.basePos[i * 3 + 1];
      const bz = assets.basePos[i * 3 + 2];
      attr.setXYZ(
        i,
        bx + Math.sin(t * 0.28 + i) * 0.18,
        by + Math.cos(t * 0.22 + i * 0.7) * 0.14,
        bz + Math.sin(t * 0.18 + i * 1.3) * 0.12
      );
    }
    attr.needsUpdate = true;
  });

  if (!assets) return null;
  return <points ref={pointsRef} geometry={assets.geo} material={assets.mat} />;
}

interface SightlineGuideProps {
  cinema: CinemaHall;
  selectedSeat: SelectedSeat;
  userHeightCm: number;
  frontHeightCm: number;
  frame: ScreenFrame;
}

function SightlineGuide({ cinema, selectedSeat, userHeightCm, frontHeightCm, frame }: SightlineGuideProps) {
  const [lineAsset, setLineAsset] = useState<{
    line: THREE.Line;
    geo: THREE.BufferGeometry;
    mat: THREE.LineBasicMaterial;
  } | null>(null);

  useEffect(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(6);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: T3D.sightlineGuide,
      transparent: true,
      opacity: 0.72,
    });
    const line = new THREE.Line(geo, mat);
    setLineAsset({ line, geo, mat });
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, []);

  useEffect(() => {
    if (!lineAsset || selectedSeat.rowIndex <= 0) return;
    const eye = getEyeWorldPosition(cinema, selectedSeat.rowIndex, selectedSeat.colIndex, userHeightCm);
    const front = getEyeWorldPosition(cinema, selectedSeat.rowIndex - 1, selectedSeat.colIndex, userHeightCm);
    const headY = front.floorY + getHeadTopOffset(frontHeightCm);
    const headZ = front.z + 0.1 * Math.cos(front.rotationY);
    const dz = Math.max(0.3, eye.z - headZ);
    const slope = (headY - eye.eyeY) / dz;
    const projectedY = eye.eyeY + slope * eye.z;

    const attr = lineAsset.geo.getAttribute('position') as THREE.BufferAttribute;
    attr.setXYZ(0, eye.x * 0.92, eye.eyeY - 0.08, eye.z - 0.25);
    attr.setXYZ(1, 0, projectedY, 0.05);
    attr.needsUpdate = true;
    lineAsset.geo.computeBoundingSphere();

    const isBlocked = projectedY > frame.bottomY + 0.04;
    lineAsset.mat.color.set(isBlocked ? T3D.sightlineBlocked : T3D.sightlineGuide);
  }, [lineAsset, cinema, selectedSeat, userHeightCm, frontHeightCm, frame]);

  if (!lineAsset || selectedSeat.rowIndex <= 0) return null;
  return <primitive object={lineAsset.line} />;
}

function buildCurvedSlabGeometry(
  totalWidth: number,
  height: number,
  depth: number,
  halfSpan: number,
  curveAngleDeg: number
): THREE.ExtrudeGeometry {
  const halfW = totalWidth / 2;
  const clampedSpan = Math.max(0.01, halfSpan);
  const points: { x: number; zOffset: number }[] = [];

  for (let i = 0; i <= 24; i++) {
    const pt = getCurvedPoint(-clampedSpan + (2 * clampedSpan * i) / 24, clampedSpan, curveAngleDeg);
    if (Math.abs(pt.x) <= halfW + 1e-4) {
      points.push({ x: pt.x, zOffset: pt.zOffset });
    }
  }

  if (points.length === 0) {
    points.push({ x: -halfW, zOffset: 0 }, { x: halfW, zOffset: 0 });
  } else {
    if (points[0].x > -halfW + 1e-4) points.unshift({ x: -halfW, zOffset: points[0].zOffset });
    const last = points[points.length - 1];
    if (last.x < halfW - 1e-4) points.push({ x: halfW, zOffset: last.zOffset });
  }

  const shape = new THREE.Shape();
  const halfD = depth / 2;
  shape.moveTo(points[0].x, -(points[0].zOffset - halfD));
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i].x, -(points[i].zOffset - halfD));
  }
  for (let i = points.length - 1; i >= 0; i--) {
    shape.lineTo(points[i].x, -(points[i].zOffset + halfD));
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height / 2, 0);
  geo.computeVertexNormals();
  return geo;
}

interface AuditoriumMeshProps {
  cinema: CinemaHall;
  selectedSeat: SelectedSeat;
}

function AuditoriumMesh({ cinema, selectedSeat }: AuditoriumMeshProps) {
  const rowCount = cinema.rows.length;
  const maxCols = Math.max(...cinema.rows.map((r) => r.seats.length));
  const hallWidth = Math.max(cinema.screenWidth + 2.4, maxCols * cinema.seatWidth + 3.2);
  const lastLogicalRow = getLogicalRowIndex(cinema, rowCount - 1);
  const lastRowZ = cinema.firstRowDistance + lastLogicalRow * cinema.rowPitch;
  const hallLength = lastRowZ + 2.8;
  const topElevation = lastLogicalRow * cinema.rowRiser;
  const hallHeight = Math.max(16, topElevation + 6.5, cinema.screenBottomHeight + cinema.screenHeight + 3.5);
  const ceilingY = hallHeight - 0.8;

  const baseWingLayout = useMemo(() => computeWingLayout(cinema), [cinema]);
  const hasWingAngles = baseWingLayout.zones.some((z) => z.angleDeg !== 0);
  const curveAngle = cinema.curveAngle ?? 0;
  const isCurved = curveAngle > 0 && maxCols > 1 && !hasWingAngles;

  const [curvedGeos, setCurvedGeos] = useState<{
    rowSlabUnitGeo: THREE.ExtrudeGeometry;
    nosingGeo: THREE.ExtrudeGeometry;
    walkwayLightGeo: THREE.ExtrudeGeometry;
    rearPlatformUnitGeo: THREE.ExtrudeGeometry;
  } | null>(null);

  useEffect(() => {
    if (!isCurved) {
      setCurvedGeos(null);
      return;
    }
    const halfSpan = ((maxCols - 1) / 2) * cinema.seatWidth;
    const slabDepth = cinema.rowPitch + 0.04;
    const ledWidth = Math.min(hallWidth - 1.2, maxCols * cinema.seatWidth);
    const geos = {
      rowSlabUnitGeo: buildCurvedSlabGeometry(hallWidth - 0.2, 1, slabDepth, halfSpan, curveAngle),
      nosingGeo: buildCurvedSlabGeometry(hallWidth - 0.3, 0.025, 0.05, halfSpan, curveAngle),
      walkwayLightGeo: buildCurvedSlabGeometry(ledWidth, 0.012, 0.035, halfSpan, curveAngle),
      rearPlatformUnitGeo: buildCurvedSlabGeometry(hallWidth - 0.2, 1, 2, halfSpan, curveAngle),
    };
    setCurvedGeos(geos);
    return () => {
      geos.rowSlabUnitGeo.dispose();
      geos.nosingGeo.dispose();
      geos.walkwayLightGeo.dispose();
      geos.rearPlatformUnitGeo.dispose();
    };
  }, [isCurved, maxCols, cinema.seatWidth, cinema.rowPitch, hallWidth, curveAngle]);

  const [seatAssets, setSeatAssets] = useState<{
    cushionGeo: THREE.BoxGeometry;
    backrestGeo: THREE.BoxGeometry;
    headrestGeo: THREE.BoxGeometry;
    coupleBridgeCushionGeo: THREE.BoxGeometry;
    coupleBridgeBackGeo: THREE.BoxGeometry;
    armrestGeo: THREE.BoxGeometry;
    seatMat: THREE.MeshStandardMaterial;
    headrestMat: THREE.MeshStandardMaterial;
    coupleMat: THREE.MeshStandardMaterial;
    coupleHeadMat: THREE.MeshStandardMaterial;
    reservedMat: THREE.MeshStandardMaterial;
    selectedMat: THREE.MeshStandardMaterial;
    armMat: THREE.MeshStandardMaterial;
  } | null>(null);

  useEffect(() => {
    const assets = {
      cushionGeo: new THREE.BoxGeometry(cinema.seatWidth * 0.78, 0.12, 0.46),
      backrestGeo: new THREE.BoxGeometry(cinema.seatWidth * 0.8, 0.66, 0.11),
      headrestGeo: new THREE.BoxGeometry(cinema.seatWidth * 0.72, 0.2, 0.09),
      coupleBridgeCushionGeo: new THREE.BoxGeometry(cinema.seatWidth * 0.26, 0.115, 0.45),
      coupleBridgeBackGeo: new THREE.BoxGeometry(cinema.seatWidth * 0.24, 0.65, 0.105),
      armrestGeo: new THREE.BoxGeometry(0.06, 0.06, 0.42),
      seatMat: new THREE.MeshStandardMaterial({ color: T3D.seatFabric, roughness: 0.78, metalness: 0.08 }),
      headrestMat: new THREE.MeshStandardMaterial({ color: T3D.seatHeadrest, roughness: 0.7, metalness: 0.1 }),
      coupleMat: new THREE.MeshStandardMaterial({ color: T3D.coupleFabric, roughness: 0.74, metalness: 0.09 }),
      coupleHeadMat: new THREE.MeshStandardMaterial({ color: T3D.coupleHeadrest, roughness: 0.68, metalness: 0.1 }),
      reservedMat: new THREE.MeshStandardMaterial({ color: T3D.seatReserved, roughness: 0.92, metalness: 0.04 }),
      selectedMat: new THREE.MeshStandardMaterial({
        color: T3D.seatSelected,
        emissive: T3D.seatSelectedEmissive,
        emissiveIntensity: 0.6,
        roughness: 0.42,
      }),
      armMat: new THREE.MeshStandardMaterial({ color: T3D.armrest, roughness: 0.6, metalness: 0.25 }),
    };
    setSeatAssets(assets);
    return () => {
      assets.cushionGeo.dispose();
      assets.backrestGeo.dispose();
      assets.headrestGeo.dispose();
      assets.coupleBridgeCushionGeo.dispose();
      assets.coupleBridgeBackGeo.dispose();
      assets.armrestGeo.dispose();
      assets.seatMat.dispose();
      assets.headrestMat.dispose();
      assets.coupleMat.dispose();
      assets.coupleHeadMat.dispose();
      assets.reservedMat.dispose();
      assets.selectedMat.dispose();
      assets.armMat.dispose();
    };
  }, [cinema.seatWidth]);

  const isScreenX = cinema.formatTags.includes('ScreenX');

  if (!seatAssets) return null;

  return (
    <group>
      <mesh position={[0, -0.15, (cinema.firstRowDistance - 0.5) / 2]}>
        <boxGeometry args={[hallWidth, 0.3, cinema.firstRowDistance + 0.5]} />
        <meshStandardMaterial color={T3D.floor} roughness={0.96} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side} position={[(side * hallWidth) / 2, 0, 0]}>
          <mesh position={[side * 0.15, hallHeight / 2 - 0.8, hallLength / 2 - 0.5]}>
            <boxGeometry args={[0.3, hallHeight, hallLength + 1]} />
            <meshStandardMaterial color={T3D.wall} roughness={0.94} />
          </mesh>
          {isScreenX && (
            <mesh
              position={[-side * 0.03, cinema.screenBottomHeight + cinema.screenHeight / 2, cinema.firstRowDistance * 1.15]}
              rotation={[0, (-side * Math.PI) / 2, 0]}
            >
              <planeGeometry args={[cinema.firstRowDistance * 2.1, cinema.screenHeight * 0.88]} />
              <meshBasicMaterial color={T3D.screenXWall} transparent opacity={0.38} />
            </mesh>
          )}
          {Array.from({ length: 8 }).map((_, idx) => {
            const zPos = 2.5 + idx * ((hallLength - 3.5) / 7);
            return (
              <group key={idx} position={[-side * 0.05, 6.8, zPos]}>
                <mesh>
                  <boxGeometry args={[0.14, 11.5, 1.1]} />
                  <meshStandardMaterial color={T3D.acousticPanel} roughness={0.9} />
                </mesh>
                <mesh position={[-side * 0.08, -2.1, 0]}>
                  <boxGeometry args={[0.025, 2.8, 0.06]} />
                  <meshBasicMaterial color={T3D.wallSconce} transparent opacity={0.42} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}

      <mesh position={[0, hallHeight / 2 - 0.5, hallLength]}>
        <boxGeometry args={[hallWidth + 0.6, hallHeight, 0.4]} />
        <meshStandardMaterial color={T3D.rearWall} roughness={0.96} />
      </mesh>
      <mesh position={[0, ceilingY, hallLength / 2]}>
        <boxGeometry args={[hallWidth + 0.6, 0.3, hallLength + 1]} />
        <meshStandardMaterial color={T3D.ceiling} roughness={0.98} />
      </mesh>

      {cinema.rows.map((row, rowIndex) => {
        const logicalRow = getLogicalRowIndex(cinema, rowIndex);
        const riserY = logicalRow * cinema.rowRiser;
        const rowZ = cinema.firstRowDistance + logicalRow * cinema.rowPitch;
        const rowLayout = computeRowWingLayout(cinema, rowIndex, baseWingLayout);
        const rowHasWings = rowLayout.zones.some((z) => z.angleDeg !== 0);
        const slabHeight = riserY + 0.3;
        const slabDepth = cinema.rowPitch + 0.04;

        const isSeatOrReserved = (c: number) => isSelectableSeat(c as 0 | 1 | 2 | 3 | 4 | 5 | 6) || c === 5;
        const firstOccupiedCol = row.seats.findIndex(isSeatOrReserved);
        const lastOccupiedCol = row.seats.reduce((acc, c, idx) => (isSeatOrReserved(c) ? idx : acc), -1);

        const walkwayLogical = logicalRow - 1;
        const walkwayY = walkwayLogical * cinema.rowRiser;
        const walkwayZ = cinema.firstRowDistance + walkwayLogical * cinema.rowPitch;
        const walkwayHeight = walkwayY + 0.3;

        return (
          <group key={`${row.rowLabel}-${rowIndex}`}>
            {row.walkwayBefore && (
              <group>
                {curvedGeos ? (
                  <>
                    <mesh
                      position={[0, walkwayY - walkwayHeight / 2, walkwayZ]}
                      scale={[1, walkwayHeight, 1]}
                      geometry={curvedGeos.rowSlabUnitGeo}
                    >
                      <meshStandardMaterial color={T3D.walkwaySlab} roughness={0.9} />
                    </mesh>
                    <mesh
                      position={[0, walkwayY - 0.01, walkwayZ - cinema.rowPitch / 2 + 0.03]}
                      geometry={curvedGeos.nosingGeo}
                    >
                      <meshStandardMaterial color={T3D.riserNosing} roughness={0.72} />
                    </mesh>
                    <mesh position={[0, walkwayY + 0.011, walkwayZ]} geometry={curvedGeos.walkwayLightGeo}>
                      <meshBasicMaterial color={T3D.walkwayLed} transparent opacity={0.48} />
                    </mesh>
                  </>
                ) : (
                  <>
                    <mesh position={[0, walkwayY - walkwayHeight / 2, walkwayZ]}>
                      <boxGeometry args={[hallWidth - 0.2, walkwayHeight, slabDepth]} />
                      <meshStandardMaterial color={T3D.walkwaySlab} roughness={0.9} />
                    </mesh>
                    <mesh position={[0, walkwayY - 0.01, walkwayZ - cinema.rowPitch / 2 + 0.03]}>
                      <boxGeometry args={[hallWidth - 0.3, 0.025, 0.05]} />
                      <meshStandardMaterial color={T3D.riserNosing} roughness={0.72} />
                    </mesh>
                    <mesh position={[0, walkwayY + 0.011, walkwayZ]}>
                      <boxGeometry args={[Math.min(hallWidth - 1.2, maxCols * cinema.seatWidth), 0.012, 0.035]} />
                      <meshBasicMaterial color={T3D.walkwayLed} transparent opacity={0.48} />
                    </mesh>
                  </>
                )}
              </group>
            )}

            {rowHasWings ? (
              <group>
                {(() => {
                  const centerZones = rowLayout.zones.filter((z) => z.angleDeg === 0);
                  const cols = [
                    ...rowLayout.aisleRuns.flatMap((a) => [a.startCol, a.endCol]),
                    ...centerZones.flatMap((z) => [z.startCol, z.endCol]),
                  ];
                  const minCol = cols.length > 0 ? Math.min(...cols) : 0;
                  const maxCol = cols.length > 0 ? Math.max(...cols) : rowLayout.maxCols - 1;
                  const centerX = ((minCol + maxCol) / 2 - (rowLayout.maxCols - 1) / 2) * cinema.seatWidth;
                  const spanW = (maxCol - minCol + 1.8) * cinema.seatWidth;
                  return (
                    <>
                      <mesh position={[centerX, riserY - slabHeight / 2, rowZ]}>
                        <boxGeometry args={[spanW, slabHeight, slabDepth]} />
                        <meshStandardMaterial color={T3D.riserSlab} roughness={0.92} />
                      </mesh>
                      <mesh position={[centerX, riserY - 0.01, rowZ - cinema.rowPitch / 2 + 0.03]}>
                        <boxGeometry args={[spanW - 0.06, 0.025, 0.05]} />
                        <meshStandardMaterial color={T3D.riserNosing} roughness={0.75} />
                      </mesh>
                    </>
                  );
                })()}
                {rowLayout.zones
                  .filter((z) => z.angleDeg !== 0)
                  .map((zone) => {
                    const startPos = getSeatWorldPosition(cinema, rowIndex, zone.startCol, baseWingLayout);
                    const endPos = getSeatWorldPosition(cinema, rowIndex, zone.endCol, baseWingLayout);
                    const midX = (startPos.x + endPos.x) / 2;
                    const midZ = (startPos.z + endPos.z) / 2;
                    const wingW = Math.hypot(endPos.x - startPos.x, endPos.z - startPos.z) + cinema.seatWidth * 1.4;
                    return (
                      <group key={zone.zone} position={[midX, 0, midZ]} rotation={[0, startPos.rotationY, 0]}>
                        <mesh position={[0, riserY - slabHeight / 2, 0]}>
                          <boxGeometry args={[wingW, slabHeight, slabDepth]} />
                          <meshStandardMaterial color={T3D.riserSlab} roughness={0.92} />
                        </mesh>
                        <mesh position={[0, riserY - 0.01, -cinema.rowPitch / 2 + 0.03]}>
                          <boxGeometry args={[wingW - 0.06, 0.025, 0.05]} />
                          <meshStandardMaterial color={T3D.riserNosing} roughness={0.75} />
                        </mesh>
                      </group>
                    );
                  })}
              </group>
            ) : curvedGeos ? (
              <>
                <mesh
                  position={[0, riserY - slabHeight / 2, rowZ]}
                  scale={[1, slabHeight, 1]}
                  geometry={curvedGeos.rowSlabUnitGeo}
                >
                  <meshStandardMaterial color={T3D.riserSlab} roughness={0.92} />
                </mesh>
                <mesh position={[0, riserY - 0.01, rowZ - cinema.rowPitch / 2 + 0.03]} geometry={curvedGeos.nosingGeo}>
                  <meshStandardMaterial color={T3D.riserNosing} roughness={0.75} />
                </mesh>
              </>
            ) : (
              <>
                <mesh position={[0, riserY - slabHeight / 2, rowZ]}>
                  <boxGeometry args={[hallWidth - 0.2, slabHeight, slabDepth]} />
                  <meshStandardMaterial color={T3D.riserSlab} roughness={0.92} />
                </mesh>
                <mesh position={[0, riserY - 0.01, rowZ - cinema.rowPitch / 2 + 0.03]}>
                  <boxGeometry args={[hallWidth - 0.3, 0.025, 0.05]} />
                  <meshStandardMaterial color={T3D.riserNosing} roughness={0.75} />
                </mesh>
              </>
            )}

            {row.seats.map((cell, colIndex) => {
              const seatPos = getSeatWorldPosition(cinema, rowIndex, colIndex, baseWingLayout);
              const isSelected = selectedSeat.rowIndex === rowIndex && selectedSeat.colIndex === colIndex;

              if (cell === 6) return null;

              if (cell === 0) {
                if (firstOccupiedCol !== -1 && colIndex > firstOccupiedCol && colIndex < lastOccupiedCol) {
                  return (
                    <group key={colIndex} position={[seatPos.x, riserY, seatPos.z]} rotation={[0, seatPos.rotationY, 0]}>
                      <mesh position={[0, 0.012, -cinema.rowPitch / 2 + 0.09]}>
                        <boxGeometry args={[0.18, 0.015, 0.04]} />
                        <meshBasicMaterial color={T3D.walkwayLed} />
                      </mesh>
                    </group>
                  );
                }
                return null;
              }

              if (cell === 2) {
                return (
                  <group key={colIndex} position={[seatPos.x, riserY, seatPos.z]} rotation={[0, seatPos.rotationY, 0]}>
                    <mesh position={[0, 0.012, 0]}>
                      <boxGeometry args={[cinema.seatWidth * 0.88, 0.02, 0.72]} />
                      <meshStandardMaterial
                        color={isSelected ? T3D.wheelchairSelectedBase : T3D.wheelchairBase}
                        emissive={T3D.wheelchairSelected}
                        emissiveIntensity={isSelected ? 0.65 : 0.22}
                        roughness={0.6}
                      />
                    </mesh>
                    <mesh position={[0, 0.25, -0.34]}>
                      <boxGeometry args={[cinema.seatWidth * 0.82, 0.04, 0.04]} />
                      <meshStandardMaterial color={T3D.wheelchairSelected} roughness={0.4} />
                    </mesh>
                  </group>
                );
              }

              const isReserved = cell === 5;
              const isCoupleLeft = cell === 3;
              const isCoupleRight = cell === 4;
              const isCouple = isCoupleLeft || isCoupleRight;

              const bodyMat = isSelected
                ? seatAssets.selectedMat
                : isReserved
                ? seatAssets.reservedMat
                : isCouple
                ? seatAssets.coupleMat
                : seatAssets.seatMat;

              const headMat = isSelected
                ? seatAssets.selectedMat
                : isReserved
                ? seatAssets.reservedMat
                : isCouple
                ? seatAssets.coupleHeadMat
                : seatAssets.headrestMat;

              return (
                <group key={colIndex} position={[seatPos.x, riserY, seatPos.z]} rotation={[0, seatPos.rotationY, 0]}>
                  <mesh position={[0, 0.36, -0.02]} geometry={seatAssets.cushionGeo} material={bodyMat} />
                  <mesh
                    position={[0, 0.71, 0.19]}
                    rotation={[0.14, 0, 0]}
                    geometry={seatAssets.backrestGeo}
                    material={bodyMat}
                  />
                  <mesh
                    position={[0, 1.03, 0.235]}
                    rotation={[0.1, 0, 0]}
                    geometry={seatAssets.headrestGeo}
                    material={headMat}
                  />
                  {isCoupleLeft && (
                    <Fragment>
                      <mesh
                        position={[cinema.seatWidth * 0.5, 0.36, -0.02]}
                        geometry={seatAssets.coupleBridgeCushionGeo}
                        material={seatAssets.coupleMat}
                      />
                      <mesh
                        position={[cinema.seatWidth * 0.5, 0.71, 0.19]}
                        rotation={[0.14, 0, 0]}
                        geometry={seatAssets.coupleBridgeBackGeo}
                        material={seatAssets.coupleMat}
                      />
                    </Fragment>
                  )}
                  {!isCoupleRight && (
                    <mesh
                      position={[-cinema.seatWidth * 0.43, 0.56, 0.01]}
                      geometry={seatAssets.armrestGeo}
                      material={seatAssets.armMat}
                    />
                  )}
                  {!isCoupleLeft && (
                    <mesh
                      position={[cinema.seatWidth * 0.43, 0.56, 0.01]}
                      geometry={seatAssets.armrestGeo}
                      material={seatAssets.armMat}
                    />
                  )}
                </group>
              );
            })}
          </group>
        );
      })}

      {curvedGeos ? (
        <mesh
          position={[0, (topElevation + 0.3) / 2 - 0.15, lastRowZ + cinema.rowPitch / 2 + 1]}
          scale={[1, topElevation + 0.3, 1]}
          geometry={curvedGeos.rearPlatformUnitGeo}
        >
          <meshStandardMaterial color={T3D.riserSlab} roughness={0.95} />
        </mesh>
      ) : (
        <mesh position={[0, (topElevation + 0.3) / 2 - 0.15, lastRowZ + cinema.rowPitch / 2 + 1]}>
          <boxGeometry args={[hallWidth - 0.2, topElevation + 0.3, 2]} />
          <meshStandardMaterial color={T3D.riserSlab} roughness={0.95} />
        </mesh>
      )}
    </group>
  );
}

interface FrontViewerSilhouetteProps {
  cinema: CinemaHall;
  selectedSeat: SelectedSeat;
  frontHeightCm: number;
}

function FrontViewerSilhouette({ cinema, selectedSeat, frontHeightCm }: FrontViewerSilhouetteProps) {
  if (selectedSeat.rowIndex <= 0 || selectedSeat.rowIndex >= cinema.rows.length) return null;
  const pos = getEyeWorldPosition(cinema, selectedSeat.rowIndex - 1, selectedSeat.colIndex, frontHeightCm);
  const headTop = getHeadTopOffset(frontHeightCm);
  const scale = frontHeightCm / 173;
  const headR = 0.112 * scale;
  const headY = headTop - headR;
  const chinY = headTop - headR * 2;
  const neckH = 0.09 * scale;
  const neckY = chinY - neckH / 2 + 0.015;
  const shoulderR = 0.085 * scale;
  const shoulderLen = 0.25 * scale;
  const shoulderY = neckY - neckH / 2 - shoulderR * 0.35;
  const torsoBase = 0.42;
  const torsoH = Math.max(0.32, shoulderY - torsoBase);
  const torsoY = torsoBase + torsoH / 2;

  return (
    <group position={[pos.x, pos.floorY, pos.z]} rotation={[0, pos.rotationY, 0]}>
      <mesh position={[0, torsoY, 0.1]} rotation={[0.06, 0, 0]}>
        <cylinderGeometry args={[0.185 * scale, 0.16 * scale, torsoH, 24]} />
        <meshStandardMaterial
          color={T3D.occluderBody}
          emissive={T3D.occluderEmissive}
          emissiveIntensity={0.5}
          transparent
          opacity={0.44}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, shoulderY, 0.1]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.72]}>
        <capsuleGeometry args={[shoulderR, shoulderLen, 12, 24]} />
        <meshStandardMaterial
          color={T3D.occluderBody}
          emissive={T3D.occluderEmissive}
          emissiveIntensity={0.55}
          transparent
          opacity={0.46}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, neckY, 0.1]}>
        <cylinderGeometry args={[0.052 * scale, 0.062 * scale, neckH, 20]} />
        <meshStandardMaterial
          color={T3D.occluderBody}
          emissive={T3D.occluderEmissive}
          emissiveIntensity={0.6}
          transparent
          opacity={0.48}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, headY, 0.1]} scale={[0.86, 1, 0.94]}>
        <sphereGeometry args={[headR, 28, 22]} />
        <meshStandardMaterial
          color={T3D.occluderHead}
          emissive={T3D.occluderBody}
          emissiveIntensity={0.72}
          transparent
          opacity={0.54}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export interface CinemaScene3DProps {
  cinema: CinemaHall;
  selectedSeat: SelectedSeat;
  userHeightCm: number;
  frontOccluderHeightCm: number | null;
  aspectRatio: AspectRatioOption;
  frame: ScreenFrame;
  playbackMode: PlaybackMode;
  yawTarget: number;
  pitchTarget: number;
  arParallaxX?: number;
  arParallaxY?: number;
  locale?: Locale;
  showGuides?: boolean;
  viewOffsetX?: number;
  viewOffsetY?: number;
  journeyStep?: JourneyStep;
  moviePalette?: ScreenThemePalette;
  lensMode?: 'whole' | 'eye';
  zoomDeltaDeg?: number;
  onScreenRectUpdate?: (rect: ProjectedScreenRect) => void;
}

export function CinemaScene3D({
  cinema,
  selectedSeat,
  userHeightCm,
  frontOccluderHeightCm,
  aspectRatio,
  frame,
  playbackMode,
  yawTarget,
  pitchTarget,
  arParallaxX = 0,
  arParallaxY = 0,
  locale = 'zh-HK',
  showGuides = false,
  viewOffsetX = 0,
  viewOffsetY = 0,
  journeyStep = 'view',
  moviePalette = 'default',
  lensMode = 'whole',
  zoomDeltaDeg = 0,
  onScreenRectUpdate,
}: CinemaScene3DProps) {
  const eyePos = useMemo(
    () => getEyeWorldPosition(cinema, selectedSeat.rowIndex, selectedSeat.colIndex, userHeightCm),
    [cinema, selectedSeat.rowIndex, selectedSeat.colIndex, userHeightCm]
  );
  const eyeVec = useMemo(() => new THREE.Vector3(eyePos.x, eyePos.eyeY, eyePos.z), [eyePos.x, eyePos.eyeY, eyePos.z]);

  return (
    <>
      <PerspectiveCamera makeDefault fov={58} near={0.15} far={100} />
      <color attach="background" args={[T3D.voidBg]} />
      <fog attach="fog" args={[T3D.fog, 32, 66]} />
      <HouseLightingRig journeyStep={journeyStep} />
      <directionalLight position={[0, 14, 16]} intensity={0.44} color={T3D.dirLight} />
      <CinemaCameraRig
        targetEyePos={eyeVec}
        cinema={cinema}
        screenCenterY={cinema.screenBottomHeight + cinema.screenHeight / 2}
        yawTarget={yawTarget}
        pitchTarget={pitchTarget}
        arParallaxX={arParallaxX}
        arParallaxY={arParallaxY}
        viewOffsetX={viewOffsetX}
        viewOffsetY={viewOffsetY}
        journeyStep={journeyStep}
        lensMode={lensMode}
        zoomDeltaDeg={zoomDeltaDeg}
      />
      <ScreenRectProjector
        frame={frame}
        active={journeyStep === 'view'}
        onUpdate={onScreenRectUpdate}
      />
      <CinemaScreen
        cinema={cinema}
        aspectRatio={aspectRatio}
        frame={frame}
        playbackMode={playbackMode}
        locale={locale}
        showGuides={showGuides}
        showSubtitles={journeyStep === 'view' || journeyStep === 'seat'}
        moviePalette={moviePalette}
      />
      {(journeyStep === 'view' || journeyStep === 'seat') && (
        <>
          <SoftProjectorBeam cinema={cinema} frame={frame} moviePalette={moviePalette} />
          <ProjectorDustMotes cinema={cinema} frame={frame} moviePalette={moviePalette} />
        </>
      )}
      <AuditoriumMesh cinema={cinema} selectedSeat={selectedSeat} />
      {frontOccluderHeightCm !== null && (
        <>
          <FrontViewerSilhouette cinema={cinema} selectedSeat={selectedSeat} frontHeightCm={frontOccluderHeightCm} />
          <SightlineGuide
            cinema={cinema}
            selectedSeat={selectedSeat}
            userHeightCm={userHeightCm}
            frontHeightCm={frontOccluderHeightCm}
            frame={frame}
          />
        </>
      )}
    </>
  );
}
