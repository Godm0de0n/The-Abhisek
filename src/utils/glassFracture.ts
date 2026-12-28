export interface Vec2 {
  x: number;
  y: number;
}

export interface HairlineSpur {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface GlassShard {
  id: number;
  /** Vertices relative to shard centroid (cx, cy) */
  localVerts: Vec2[];
  /** Optional internal partial stress cracks that remain etched inside the falling shard */
  localSpurs: HairlineSpur[];
  /** Initial centroid in CSS px */
  cx: number;
  cy: number;
  /** Dynamic position */
  x: number;
  y: number;
  /** Linear velocities (px/s) — gravity-led downward slip, no outward blast */
  vx: number;
  vy: number;
  /** Subtle Euler tilt angles (rad) & angular velocities (rad/s) */
  rx: number;
  ry: number;
  rz: number;
  wx: number;
  wy: number;
  wz: number;
  area: number;
  distFromImpact: number;
  /** Seconds after crack pause when this shard loses support and falls */
  releaseDelay: number;
  tintShade: number;
}

export interface GlassCrackSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dist: number;
  primary: boolean;
}

export interface GlassSplinter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  alpha: number;
  releaseDelay: number;
}

export interface FractureScene {
  shards: GlassShard[];
  cracks: GlassCrackSegment[];
  splinters: GlassSplinter[];
  maxDist: number;
}

function seededHash(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function polygonAreaAndCentroid(pts: Vec2[]): { area: number; cx: number; cy: number } {
  let doubleArea = 0;
  let cxSum = 0;
  let cySum = 0;
  const n = pts.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % n];
    const cross = p0.x * p1.y - p1.x * p0.y;
    doubleArea += cross;
    cxSum += (p0.x + p1.x) * cross;
    cySum += (p0.y + p1.y) * cross;
  }
  const area = Math.abs(doubleArea) * 0.5;
  if (area < 1e-3 || Math.abs(doubleArea) < 1e-3) {
    return { area: 0, cx: pts[0]?.x ?? 0, cy: pts[0]?.y ?? 0 };
  }
  return {
    area,
    cx: cxSum / (3 * doubleArea),
    cy: cySum / (3 * doubleArea),
  };
}

/** Intersects a ray from (ix, iy) at angle `theta` with rectangle [0, w] x [0, h]. */
function intersectRayWithRect(
  ix: number,
  iy: number,
  theta: number,
  w: number,
  h: number
): Vec2 {
  const dx = Math.cos(theta);
  const dy = Math.sin(theta);
  let tMin = Infinity;

  if (Math.abs(dx) > 1e-7) {
    const tx1 = (0 - ix) / dx;
    const tx2 = (w - ix) / dx;
    if (tx1 > 0) tMin = Math.min(tMin, tx1);
    if (tx2 > 0) tMin = Math.min(tMin, tx2);
  }
  if (Math.abs(dy) > 1e-7) {
    const ty1 = (0 - iy) / dy;
    const ty2 = (h - iy) / dy;
    if (ty1 > 0) tMin = Math.min(tMin, ty1);
    if (ty2 > 0) tMin = Math.min(tMin, ty2);
  }

  return {
    x: Math.max(0, Math.min(w, ix + dx * tMin)),
    y: Math.max(0, Math.min(h, iy + dy * tMin)),
  };
}

function normalizeAngle(a: number): number {
  let ang = a % (Math.PI * 2);
  if (ang < 0) ang += Math.PI * 2;
  return ang;
}

/**
 * Generates an organic single-point impact glass fracture mesh centered on (rawImpactX, rawImpactY).
 * Rays originate from the exact impact point with jagged kinks and staggered cross-fractures,
 * tiling [0, width] x [0, height] completely and releasing pieces downward one-by-one from
 * around and below the impact point without popping outward.
 */
export function buildSinglePointGlassFracture(
  width: number,
  height: number,
  rawImpactX: number,
  rawImpactY: number
): FractureScene {
  const w = Math.max(120, width);
  const h = Math.max(120, height);
  const ix = Math.max(20, Math.min(w - 20, rawImpactX));
  const iy = Math.max(20, Math.min(h - 20, rawImpactY));
  const maxDist = Math.hypot(Math.max(ix, w - ix), Math.max(iy, h - iy));

  let seedIdx = Math.round(ix * 1.7 + iy * 2.9) + 17;
  const nextRand = () => {
    seedIdx += 1;
    return seededHash(seedIdx);
  };

  // Always include the 4 exact screen-corner rays so outer shards tile cleanly into every corner
  const cornerAngles = [
    normalizeAngle(Math.atan2(0 - iy, 0 - ix)),
    normalizeAngle(Math.atan2(0 - iy, w - ix)),
    normalizeAngle(Math.atan2(h - iy, w - ix)),
    normalizeAngle(Math.atan2(h - iy, 0 - ix)),
  ].sort((a, b) => a - b);

  // Insert 3 unevenly spaced rays between each corner pair -> ~16 organic wedges
  const raySpecs: { angle: number; edgePt: Vec2 }[] = [];
  for (let c = 0; c < 4; c += 1) {
    const aStart = cornerAngles[c];
    const aEnd = c < 3 ? cornerAngles[c + 1] : cornerAngles[0] + Math.PI * 2;
    const span = aEnd - aStart;

    raySpecs.push({
      angle: aStart,
      edgePt: intersectRayWithRect(ix, iy, aStart, w, h),
    });

    const subRays = span > 1.3 ? 3 : 2;
    for (let s = 1; s <= subRays; s += 1) {
      const baseFrac = s / (subRays + 1);
      const jitter = (nextRand() - 0.5) * (0.34 / (subRays + 1));
      const ang = aStart + span * Math.max(0.12, Math.min(0.88, baseFrac + jitter));
      raySpecs.push({
        angle: ang,
        edgePt: intersectRayWithRect(ix, iy, ang, w, h),
      });
    }
  }

  const rayCount = raySpecs.length;
  // Precompute safe minimum angular gap per ray so jagged kinks never cross neighboring rays
  const maxKinkPerRay: number[] = raySpecs.map((_, i) => {
    const prevA =
      i === 0 ? raySpecs[rayCount - 1].angle - Math.PI * 2 : raySpecs[i - 1].angle;
    const nextA =
      i === rayCount - 1 ? raySpecs[0].angle + Math.PI * 2 : raySpecs[i + 1].angle;
    const gap = Math.min(raySpecs[i].angle - prevA, nextA - raySpecs[i].angle);
    return Math.min(0.13, gap * 0.28);
  });

  // 6 radial depth stations per ray (0 = impact point, 6 = outer viewport edge)
  const RING_COUNT = 6;
  const baseBands = [0, 0.065, 0.16, 0.3, 0.48, 0.72, 1.0];
  const rayNodes: Vec2[][] = [];

  for (let i = 0; i < rayCount; i += 1) {
    const { angle, edgePt } = raySpecs[i];
    const rayLen = Math.hypot(edgePt.x - ix, edgePt.y - iy);
    const nodes: Vec2[] = [{ x: ix, y: iy }];
    let prevT = 0;

    for (let k = 1; k < RING_COUNT; k += 1) {
      const bandSpread = (baseBands[k + 1] - baseBands[k - 1]) * 0.22;
      const t = Math.max(
        prevT + 0.028,
        Math.min(0.94, baseBands[k] + (nextRand() - 0.5) * bandSpread)
      );
      prevT = t;

      // Jagged angular kink along each fracture ray (zero ruler-straight spokes)
      const kink = (nextRand() - 0.5) * 2 * maxKinkPerRay[i];
      const kinkedAngle = angle + kink;
      const kinkEdge = intersectRayWithRect(ix, iy, kinkedAngle, w, h);
      const kinkRayLen = Math.hypot(kinkEdge.x - ix, kinkEdge.y - iy);
      const r = Math.min(rayLen, kinkRayLen) * t;
      nodes.push({
        x: ix + Math.cos(kinkedAngle) * r,
        y: iy + Math.sin(kinkedAngle) * r,
      });
    }
    nodes.push(edgePt);
    rayNodes.push(nodes);
  }

  const cracks: GlassCrackSegment[] = [];
  const crackKeys = new Set<string>();
  const shards: GlassShard[] = [];

  const addCrackSegment = (p1: Vec2, p2: Vec2, primary: boolean) => {
    const onLeft = Math.abs(p1.x) < 0.5 && Math.abs(p2.x) < 0.5;
    const onRight = Math.abs(p1.x - w) < 0.5 && Math.abs(p2.x - w) < 0.5;
    const onTop = Math.abs(p1.y) < 0.5 && Math.abs(p2.y) < 0.5;
    const onBottom = Math.abs(p1.y - h) < 0.5 && Math.abs(p2.y - h) < 0.5;
    if (onLeft || onRight || onTop || onBottom) return;

    const kA = `${Math.round(p1.x * 2)},${Math.round(p1.y * 2)}`;
    const kB = `${Math.round(p2.x * 2)},${Math.round(p2.y * 2)}`;
    if (kA === kB) return;
    const key = kA < kB ? `${kA}|${kB}` : `${kB}|${kA}`;
    if (crackKeys.has(key)) return;
    crackKeys.add(key);

    const d1 = Math.hypot(p1.x - ix, p1.y - iy);
    const d2 = Math.hypot(p2.x - ix, p2.y - iy);
    const [start, end] = d1 <= d2 ? [p1, p2] : [p2, p1];
    cracks.push({
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
      dist: Math.min(d1, d2),
      primary,
    });
  };

  const pushShard = (verts: Vec2[]) => {
    const { area, cx, cy } = polygonAreaAndCentroid(verts);
    if (area < 4) return;

    // Record exact boundary cracks matching this shard
    for (let v = 0; v < verts.length; v += 1) {
      const p1 = verts[v];
      const p2 = verts[(v + 1) % verts.length];
      const isRadial =
        Math.abs(
          (p1.x - ix) * (p2.y - iy) - (p1.y - iy) * (p2.x - ix)
        ) < area * 0.45;
      addCrackSegment(p1, p2, isRadial || Math.hypot(cx - ix, cy - iy) < 160);
    }

    const dx = cx - ix;
    const dy = cy - iy;
    const distFromImpact = Math.hypot(dx, dy);
    const normDist = distFromImpact / Math.max(1, maxDist);

    // One-by-one gravity release: pieces at & below the impact break loose first; pieces above drop progressively later
    const abovePenalty =
      dy >= -18 ? 0 : Math.min(0.62, (Math.abs(dy) / Math.max(220, h)) * 0.72);
    const releaseDelay = abovePenalty + normDist * 0.56 + nextRand() * 0.14;

    // Tiny natural hairline spurs etched into ~35% of medium/large shards
    const localSpurs: HairlineSpur[] = [];
    if (area > 1600 && nextRand() < 0.42 && verts.length >= 3) {
      const edgeA = verts[0];
      const edgeB = verts[1];
      const sx = (edgeA.x + edgeB.x) * 0.5 - cx;
      const sy = (edgeA.y + edgeB.y) * 0.5 - cy;
      localSpurs.push({
        x1: sx * 0.85,
        y1: sy * 0.85,
        x2: sx * (0.2 + nextRand() * 0.3),
        y2: sy * (0.2 + nextRand() * 0.3),
      });
    }

    shards.push({
      id: shards.length,
      localVerts: verts.map((p) => ({ x: p.x - cx, y: p.y - cy })),
      localSpurs,
      cx,
      cy,
      x: cx,
      y: cy,
      // No pop-out: tiny horizontal slip only, gravity pulls straight downward
      vx: (nextRand() - 0.5) * 14,
      vy: 14 + nextRand() * 22,
      rx: 0,
      ry: 0,
      rz: 0,
      wx: (nextRand() - 0.5) * 0.2,
      wy: (nextRand() - 0.5) * 0.2,
      wz: (nextRand() - 0.5) * 0.32,
      area,
      distFromImpact,
      releaseDelay,
      tintShade: nextRand(),
    });
  };

  // Build irregular polygons along every sector between ray i and ray i+1
  for (let i = 0; i < rayCount; i += 1) {
    const next = (i + 1) % rayCount;
    const rA = rayNodes[i];
    const rB = rayNodes[next];

    // Band 0 -> 1: sharp inner crush wedge right at the single impact point
    pushShard([rA[0], rA[1], rB[1]]);

    // Bands 1..5: staggered quads, diagonal fork splits, or long merged outer glass daggers
    let k = 1;
    while (k < RING_COUNT) {
      const canMergeTwoBands = k >= 3 && k + 2 <= RING_COUNT && nextRand() < 0.34;
      const kNext = canMergeTwoBands ? k + 2 : k + 1;

      const a0 = rA[k];
      const a1 = rA[kNext];
      const b0 = rB[k];
      const b1 = rB[kNext];

      if (canMergeTwoBands) {
        // Keep exact jagged sector rays along both sides while omitting the cross-crack between bands
        pushShard([a0, rA[k + 1], a1, b1, rB[k + 1], b0]);
      } else {
        const splitStyle = nextRand();
        if (splitStyle < 0.36) {
          // Keep a solid 4-sided broken glass plate
          pushShard([a0, a1, b1, b0]);
        } else {
          // Split along a strictly non-overlapping interior diagonal
          const quadArea = polygonAreaAndCentroid([a0, a1, b1, b0]).area;
          const diag1Sum =
            polygonAreaAndCentroid([a0, a1, b1]).area +
            polygonAreaAndCentroid([a0, b1, b0]).area;
          const diag1Valid = Math.abs(diag1Sum - quadArea) < 1;

          const diag2Sum =
            polygonAreaAndCentroid([a0, a1, b0]).area +
            polygonAreaAndCentroid([b0, a1, b1]).area;
          const diag2Valid = Math.abs(diag2Sum - quadArea) < 1;

          if (diag1Valid && (!diag2Valid || splitStyle < 0.68)) {
            pushShard([a0, a1, b1]);
            pushShard([a0, b1, b0]);
          } else if (diag2Valid) {
            pushShard([a0, a1, b0]);
            pushShard([b0, a1, b1]);
          } else {
            pushShard([a0, a1, b1, b0]);
          }
        }
      }

      k = kNext;
    }
  }

  // Tiny fractured glass crumbs/splinters that slip downward from the impact point
  const splinters: GlassSplinter[] = [];
  for (let s = 0; s < 26; s += 1) {
    const ang = nextRand() * Math.PI * 2;
    const dist = 3 + nextRand() * 24;
    splinters.push({
      x: ix + Math.cos(ang) * dist,
      y: iy + Math.sin(ang) * dist,
      vx: (nextRand() - 0.5) * 28,
      vy: 20 + nextRand() * 45,
      size: 1.8 + nextRand() * 3.4,
      angle: nextRand() * Math.PI * 2,
      spin: (nextRand() - 0.5) * 2.5,
      alpha: 0.42 + nextRand() * 0.36,
      releaseDelay: nextRand() * 0.16,
    });
  }

  cracks.sort((a, b) => a.dist - b.dist);
  return {
    shards,
    cracks,
    splinters,
    maxDist,
  };
}
