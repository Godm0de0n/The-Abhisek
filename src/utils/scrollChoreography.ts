export type ChapterId = 'core' | 'datamind' | 'attorney' | 'experience' | 'skills' | 'contact';

export interface ChapterAnchor {
  id: ChapterId;
  index: number;
  label: string;
  scrollTarget: string;
  /** Default fallback normalized center [0..1] when DOM metrics aren't mounted yet */
  center: number;
  /** Preferred side sign for fallback layout (+1 right, -1 left) */
  side: 1 | -1;
  /** Resting euler rotation [x, y, z] in radians */
  rotation: [number, number, number];
  /** Base scale multiplier */
  scale: number;
}

export const CHAPTER_ANCHORS: ChapterAnchor[] = [
  {
    id: 'core',
    index: 0,
    label: 'Abhisek 3D',
    scrollTarget: '#top',
    center: 0.0,
    side: 1,
    rotation: [0.18, -0.2, 0.0],
    scale: 1.02,
  },
  {
    id: 'datamind',
    index: 1,
    label: 'Data Pipeline',
    scrollTarget: '#datamind',
    center: 0.22,
    side: -1,
    rotation: [0.16, 0.2, -0.02],
    scale: 0.94,
  },
  {
    id: 'attorney',
    index: 2,
    label: 'Legal OCR',
    scrollTarget: '#attorney',
    center: 0.42,
    side: 1,
    rotation: [0.16, -0.34, 0.04],
    scale: 0.98,
  },
  {
    id: 'experience',
    index: 3,
    label: 'V4★ Career',
    scrollTarget: '#experience',
    center: 0.62,
    side: -1,
    rotation: [0.18, 0.42, -0.03],
    scale: 0.95,
  },
  {
    id: 'skills',
    index: 4,
    label: 'Data Lifecycle',
    scrollTarget: '#skills',
    center: 0.8,
    side: 1,
    rotation: [0.16, -0.22, 0.0],
    scale: 0.85,
  },
  {
    id: 'contact',
    index: 5,
    label: 'Connect',
    scrollTarget: '#contact',
    center: 1.0,
    side: 1,
    rotation: [0.16, -0.18, 0.0],
    scale: 0.9,
  },
];

export interface ViewportScale {
  worldWidth: number;
  worldHeight: number;
  pxToWorld: number;
}

export interface DomSlotSample {
  id: ChapterId;
  /** Document-space Y center in CSS pixels */
  docCenterY: number;
  /** Viewport X center of the reserved empty slot in CSS pixels */
  slotCenterX: number;
  /** Width of the reserved slot in CSS pixels */
  slotWidth: number;
  /** Height of the reserved slot in CSS pixels */
  slotHeight?: number;
  /** Live DOM reference for exact per-frame bounding measurements */
  el?: HTMLElement;
}

export interface ModelTravelState {
  id: ChapterId;
  /** Weight [0..1]: 1 when centered at this chapter, 0 when well offscreen */
  presence: number;
  /** Distance from viewport vertical center in viewport heights (-1 above, 0 centered, +1 below) */
  delta: number;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  /** Continuous scroll-coupled explode factor [0..1] */
  autoExplode: number;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes exact visible world dimensions and CSS-px-to-Three.js-unit factor at z=0.
 */
export function computeViewportScale(
  fovDeg: number,
  cameraZ: number,
  viewportWidth: number,
  viewportHeight: number
): ViewportScale {
  const h = Math.max(1, viewportHeight);
  const w = Math.max(1, viewportWidth);
  const worldHeight = 2 * cameraZ * Math.tan((fovDeg * Math.PI) / 360);
  const worldWidth = worldHeight * (w / h);
  return {
    worldWidth,
    worldHeight,
    pxToWorld: worldHeight / h,
  };
}

/**
 * Converts a live CSS DOM slot coordinate (document-Y center + viewport-X center) into exact Three.js world space.
 */
export function computeWorldSlotPosition(
  docCenterY: number,
  slotCenterX: number,
  scrollY: number,
  viewportWidth: number,
  viewportHeight: number,
  scale: ViewportScale
): [number, number, number] {
  const screenX = slotCenterX - viewportWidth * 0.5;
  const screenY = docCenterY - scrollY - viewportHeight * 0.5;
  return [screenX * scale.pxToWorld, -screenY * scale.pxToWorld, 0];
}

export function getActiveChapter(
  progress: number,
  dynamicCenters?: Partial<Record<ChapterId, number>>
): ChapterAnchor {
  const p = clamp01(progress);
  let best = CHAPTER_ANCHORS[0];
  let bestDist = Infinity;
  for (const anchor of CHAPTER_ANCHORS) {
    const center = dynamicCenters?.[anchor.id] ?? anchor.center;
    const d = Math.abs(p - center);
    if (d < bestDist) {
      bestDist = d;
      best = anchor;
    }
  }
  return best;
}

/**
 * Determines which chapter currently owns the viewport center from live DOM slot samples.
 */
export function getActiveChapterFromScroll(
  scrollY: number,
  viewportHeight: number,
  slots: DomSlotSample[]
): ChapterAnchor {
  if (slots.length === 0) return CHAPTER_ANCHORS[0];
  const viewportMid = scrollY + viewportHeight * 0.5;
  let bestId: ChapterId = slots[0].id;
  let bestDist = Infinity;
  for (const s of slots) {
    const d = Math.abs(s.docCenterY - viewportMid);
    if (d < bestDist) {
      bestDist = d;
      bestId = s.id;
    }
  }
  return CHAPTER_ANCHORS.find((a) => a.id === bestId) ?? CHAPTER_ANCHORS[0];
}

/**
 * Computes scroll-locked world choreography from normalized progress (used by unit tests & fallback).
 */
export function computeStageChoreography(
  progress: number,
  isNarrowViewport: boolean,
  manualExplode: number,
  dynamicCenters?: Partial<Record<ChapterId, number>>
): ModelTravelState[] {
  const p = clamp01(progress);
  const mobileScale = isNarrowViewport ? 0.58 : 1.0;

  return CHAPTER_ANCHORS.map((anchor, idx) => {
    const center = dynamicCenters?.[anchor.id] ?? anchor.center;
    const prevCenter =
      idx > 0
        ? dynamicCenters?.[CHAPTER_ANCHORS[idx - 1].id] ?? CHAPTER_ANCHORS[idx - 1].center
        : center - 0.22;
    const nextCenter =
      idx < CHAPTER_ANCHORS.length - 1
        ? dynamicCenters?.[CHAPTER_ANCHORS[idx + 1].id] ?? CHAPTER_ANCHORS[idx + 1].center
        : center + 0.22;

    const span = p < center ? Math.max(0.08, center - prevCenter) : Math.max(0.08, nextCenter - center);
    const signedDelta = (p - center) / span;
    const absDelta = Math.abs(signedDelta);

    const presence = 1 - smoothstep(0.45, 1.05, absDelta);
    const x = isNarrowViewport ? 0 : anchor.side * 2.55;
    // Scroll 1:1 vertically along the page flow (incoming from below [negative Y], exiting upward [positive Y])
    const y = signedDelta * 5.8 + (isNarrowViewport ? 1.5 : 0);
    const z = -Math.pow(absDelta, 2) * 1.4;

    const rx = anchor.rotation[0] + signedDelta * 0.24;
    const ry = anchor.rotation[1] + signedDelta * anchor.side * 0.42;
    const rz = anchor.rotation[2];

    const scale = Math.max(0.001, anchor.scale * mobileScale);
    const scrollExpand = smoothstep(0.35, 0.85, absDelta) * 0.65;
    const autoExplode = clamp01(Math.max(scrollExpand, manualExplode));

    return {
      id: anchor.id,
      presence,
      delta: signedDelta,
      position: [x, y, z],
      rotation: [rx, ry, rz],
      scale,
      autoExplode,
    };
  });
}

/**
 * Computes chapter index progress [0..1] from real DOM scroll metrics.
 */
export function computeScrollProgress(scrollY: number, scrollHeight: number, innerHeight: number): number {
  const maxScroll = Math.max(1, scrollHeight - innerHeight);
  return clamp01(scrollY / maxScroll);
}

/**
 * Computes a smooth bell-curve focus factor [0..1] and scale/depth multipliers
 * so each independent 3D model enters small, grows big when its section content
 * is in view, and shrinks smoothly back down when scrolling further up or down.
 */
export function computeFocusScale(scrollDelta: number): {
  presence: number;
  scaleFactor: number;
  depthOffsetZ: number;
} {
  const absDelta = Math.abs(Number.isFinite(scrollDelta) ? scrollDelta : 0);
  const presence = 1 - smoothstep(0.28, 1.12, absDelta);
  const scaleFactor = 0.24 + presence * 0.84; // 0.24 (small entering/leaving) -> 1.08 (big when active)
  const depthOffsetZ = -(1 - presence) * 1.45;
  return { presence, scaleFactor, depthOffsetZ };
}

