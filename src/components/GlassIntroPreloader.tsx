import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  buildSinglePointGlassFracture,
  type FractureScene,
} from '../utils/glassFracture';

interface GlassIntroPreloaderProps {
  stageReady: boolean;
  onComplete: () => void;
}

type IntroPhase = 'loading' | 'ready' | 'cracking' | 'shattering' | 'done';

const LINE_LOCATION = 'Rooted in India';
const LINE_HEADING_PREFIX = "Hi, I'm ";
const LINE_HEADING_NAME = 'Abhisek';
const LINE_HEADING_SUFFIX = ' Nag.';
const LINE_HEADING_FULL = `${LINE_HEADING_PREFIX}${LINE_HEADING_NAME}${LINE_HEADING_SUFFIX}`;
const LINE_BIO =
  'Turning curious ideas into thoughtful tools by day — and chasing open highways, street photographs, games, and anime after hours.';
const LINE_ENTER_PROMPT = 'Click anywhere to enter';

const TOTAL_TYPE_CHARS = LINE_LOCATION.length + LINE_HEADING_FULL.length + LINE_BIO.length;

const CRACK_PHASE_SEC = 0.78;
const SHATTER_PHASE_SEC = 3.4;
const GRAVITY_PX_S2 = 240;

// Normalized overhead studio light vector for subtle glass glint on tilted shards
const H_LEN = Math.hypot(-0.2, -0.5, 1.85);
const HX = -0.2 / H_LEN;
const HY = -0.5 / H_LEN;
const HZ = 1.85 / H_LEN;

interface MeasuredLine {
  text: string;
  left: number;
  top: number;
  height: number;
}

/**
 * Captures the exact visual dark smoked-glass intro screen (background + live wrapped DOM typography)
 * onto an offscreen canvas so every breaking shard carries its exact fragment of the page.
 */
function snapshotIntroSurface(
  rootEl: HTMLElement | null,
  width: number,
  height: number,
  dpr: number
): HTMLCanvasElement {
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.floor(width * dpr);
  offscreen.height = Math.floor(height * dpr);
  const ctx = offscreen.getContext('2d');
  if (!ctx) return offscreen;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Match the exact dark obsidian smoked-glass background before creaking
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, width, height);

  const sheen = ctx.createLinearGradient(0, 0, width, height);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.015)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  if (!rootEl) return offscreen;

  const textEls = rootEl.querySelectorAll<HTMLElement>('[data-glass-snap="text"]');
  const range = document.createRange();

  textEls.forEach((el) => {
    const rawText = el.textContent ?? '';
    if (!rawText) return;
    const textNode = el.firstChild;
    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;

    const cs = window.getComputedStyle(el);
    const uppercase = el.dataset.glassUppercase === 'true';

    // Group characters by their exact visual browser line box
    const lines: MeasuredLine[] = [];
    let currentLine: MeasuredLine | null = null;
    let currentBucket = -9999;

    for (let i = 0; i < rawText.length; i += 1) {
      range.setStart(textNode, i);
      range.setEnd(textNode, i + 1);
      const rect = range.getBoundingClientRect();
      const ch = rawText[i];

      if (rect.width === 0 && rect.height === 0) {
        if (currentLine) currentLine.text += ch;
        continue;
      }

      const bucket = Math.round(rect.top / 4);
      if (!currentLine || Math.abs(bucket - currentBucket) > 1) {
        currentLine = {
          text: ch,
          left: rect.left,
          top: rect.top,
          height: rect.height,
        };
        currentBucket = bucket;
        lines.push(currentLine);
      } else {
        currentLine.text += ch;
        currentLine.left = Math.min(currentLine.left, rect.left);
        currentLine.height = Math.max(currentLine.height, rect.height);
      }
    }

    ctx.save();
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const ctxWithSpacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if ('letterSpacing' in ctxWithSpacing && cs.letterSpacing && cs.letterSpacing !== 'normal') {
      ctxWithSpacing.letterSpacing = cs.letterSpacing;
    }

    for (const line of lines) {
      const rendered = uppercase ? line.text.toUpperCase() : line.text;
      ctx.fillText(rendered, line.left, line.top + line.height * 0.52);
    }
    ctx.restore();
  });

  return offscreen;
}

function TypeCaret({ active, soft = false }: { active: boolean; soft?: boolean }) {
  if (!active) return null;
  return (
    <span
      aria-hidden="true"
      className={`animate-caret-blink ml-1 inline-block h-[1em] w-[0.52em] translate-y-[0.12em] align-baseline ${
        soft ? 'bg-amber-300' : 'bg-amber-400'
      }`}
    />
  );
}

export function GlassIntroPreloader({ stageReady, onComplete }: GlassIntroPreloaderProps) {
  const [phase, setPhase] = useState<IntroPhase>('loading');
  const [waitTimedOut, setWaitTimedOut] = useState(false);
  const [typedCount, setTypedCount] = useState(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return TOTAL_TYPE_CHARS;
    }
    return 0;
  });
  const [promptTypedCount, setPromptTypedCount] = useState(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return LINE_ENTER_PROMPT.length;
    }
    return 0;
  });
  const [fontsLoaded, setFontsLoaded] = useState(() =>
    typeof document === 'undefined' ? true : !document.fonts?.ready
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fractureRef = useRef<FractureScene | null>(null);
  const snapshotRef = useRef<HTMLCanvasElement | null>(null);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Track document fonts readiness
  useEffect(() => {
    if (fontsLoaded) return;
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) setFontsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [fontsLoaded]);

  // Safety ceiling so preloader never stalls if WebGL takes extra time
  useEffect(() => {
    if (phase !== 'loading') return;
    const t = window.setTimeout(() => setWaitTimedOut(true), 10500);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Lock page scrolling during loading, click prompt, and fracture crack; release once shards begin dropping
  const isScrollLocked = phase === 'loading' || phase === 'ready' || phase === 'cracking';
  useEffect(() => {
    if (!isScrollLocked) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isScrollLocked]);

  // Slow, easily readable sequential typewriter cadence (~7.4s across all main text)
  useEffect(() => {
    if (phase !== 'loading') return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) return;

    let timer = 0;
    let current = 0;

    const line1End = LINE_LOCATION.length;
    const line2End = line1End + LINE_HEADING_FULL.length;

    const step = () => {
      current += 1;
      setTypedCount(current);
      if (current >= TOTAL_TYPE_CHARS) return;

      let delay = 36;
      if (current === line1End) {
        delay = 280;
      } else if (current === line2End) {
        delay = 360;
      } else if (current < line1End) {
        delay = 54;
      } else if (current > line1End && current < line2End) {
        delay = 64;
      } else {
        const bioChar = LINE_BIO[current - line2End - 1];
        if (bioChar === '—') delay = 140;
        else if (bioChar === ',') delay = 110;
      }

      timer = window.setTimeout(step, delay);
    };

    timer = window.setTimeout(step, 280);
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [phase]);

  const typingComplete = typedCount >= TOTAL_TYPE_CHARS;
  const sceneReady = (stageReady && fontsLoaded) || waitTimedOut;

  // Loading bar tracks typewriter characters 1-to-1 (0% -> 98% as characters type, 100% when typing + scene finish)
  const progress =
    typingComplete && sceneReady
      ? 100
      : typingComplete
      ? 99
      : Math.min(98, Math.round((typedCount / TOTAL_TYPE_CHARS) * 98));

  // Transition to 'ready' once typewriter AND loading bar hit 100%
  useEffect(() => {
    if (phase !== 'loading') return;
    if (!typingComplete || !sceneReady) return;

    const t = window.setTimeout(() => {
      setPhase('ready');
    }, 320);
    return () => window.clearTimeout(t);
  }, [phase, typingComplete, sceneReady]);

  // Typewriter reveal for the "Click anywhere to enter" prompt once loaded
  useEffect(() => {
    if (phase !== 'ready') return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let timer = 0;
    let current = 0;

    const step = () => {
      current += 1;
      setPromptTypedCount(current);
      if (current >= LINE_ENTER_PROMPT.length) return;
      timer = window.setTimeout(step, 42);
    };

    timer = window.setTimeout(step, 120);
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [phase]);

  const triggerShatterAt = useCallback((clientX: number, clientY: number) => {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('shattering');
      return;
    }

    // Snapshot the exact live page & text before switching to the fracturing canvas
    snapshotRef.current = snapshotIntroSurface(rootRef.current, w, h, dpr);
    fractureRef.current = buildSinglePointGlassFracture(w, h, clientX, clientY);
    setPhase('cracking');
  }, []);

  const handleScreenClick = (e: MouseEvent<HTMLDivElement>) => {
    if (phase !== 'ready') return;
    triggerShatterAt(e.clientX, e.clientY);
  };

  const handleScreenKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (phase !== 'ready') return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerShatterAt((window.innerWidth || 1280) * 0.5, (window.innerHeight || 720) * 0.5);
    }
  };

  // High-DPI single-point glass crack + one-by-one gravity drop carrying exact page fragments
  const isBreaking = phase === 'cracking' || phase === 'shattering';
  useEffect(() => {
    if (!isBreaking) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const t = window.setTimeout(() => {
        setPhase('done');
        onCompleteRef.current();
      }, 360);
      return () => window.clearTimeout(t);
    }

    const canvas = canvasRef.current;
    const scene = fractureRef.current;
    const pageSnapshot = snapshotRef.current;
    if (!canvas || !scene || !pageSnapshot) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    let rafId = 0;
    let switchedToShatter = phase === 'shattering';
    let lastTime = performance.now();
    const simStart = lastTime;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsedSec = (now - simStart) / 1000;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (elapsedSec < CRACK_PHASE_SEC) {
        // Stage 1: Exact pre-creak page remains intact while single-point glass fractures spread across it
        ctx.drawImage(pageSnapshot, 0, 0, w, h);

        const crackProgress = Math.min(1.06, elapsedSec / (CRACK_PHASE_SEC * 0.42));
        const reachDist = crackProgress * scene.maxDist;

        ctx.lineCap = 'round';
        for (let i = 0; i < scene.cracks.length; i += 1) {
          const c = scene.cracks[i];
          if (c.dist > reachDist) break;

          const segSpan = Math.max(8, Math.hypot(c.x2 - c.x1, c.y2 - c.y1));
          const segFill = Math.min(1, (reachDist - c.dist) / segSpan);
          const ex = c.x1 + (c.x2 - c.x1) * segFill;
          const ey = c.y1 + (c.y2 - c.y1) * segFill;

          const alpha = c.primary ? 0.64 : 0.28;
          ctx.strokeStyle = `rgba(222, 236, 250, ${alpha})`;
          ctx.lineWidth = c.primary ? 1.0 : 0.65;

          ctx.beginPath();
          ctx.moveTo(c.x1, c.y1);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      } else {
        if (!switchedToShatter) {
          switchedToShatter = true;
          setPhase('shattering');
        }

        const shatterSec = elapsedSec - CRACK_PHASE_SEC;
        const shatterRatio = Math.min(1, shatterSec / SHATTER_PHASE_SEC);
        const globalFade =
          shatterRatio < 0.7 ? 1 : Math.max(0, 1 - (shatterRatio - 0.7) / 0.28);

        // Step vertical gravity physics per shard (held cleanly in place until its individual releaseDelay)
        const activeShards = scene.shards;
        for (let i = 0; i < activeShards.length; i += 1) {
          const s = activeShards[i];
          if (shatterSec >= s.releaseDelay) {
            s.vy += GRAVITY_PX_S2 * dt;
            s.vx *= Math.max(0, 1 - 0.6 * dt);
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.rx += s.wx * dt;
            s.ry += s.wy * dt;
            s.rz += s.wz * dt;
          }
        }

        // Draw still-attached shards first, then falling shards so detached pieces cleanly slide down in front
        const drawShards = [
          ...activeShards.filter((s) => shatterSec < s.releaseDelay),
          ...activeShards.filter((s) => shatterSec >= s.releaseDelay),
        ];

        for (let i = 0; i < drawShards.length; i += 1) {
          const s = drawShards[i];
          if (s.y - 420 > h) continue;

          const hasStartedFalling = shatterSec >= s.releaseDelay;
          const shardAlpha = Math.max(
            0,
            Math.min(1, hasStartedFalling ? globalFade * 0.97 : 1)
          );
          if (shardAlpha <= 0.01) continue;

          const cx = Math.cos(s.rx);
          const sx = Math.sin(s.rx);
          const cy = Math.cos(s.ry);
          const sy = Math.sin(s.ry);
          const cz = Math.cos(s.rz);
          const sz = Math.sin(s.rz);

          const nx = cx * sy * cz + sx * sz;
          const ny = cx * sy * sz - sx * cz;
          const nz = cx * cy;

          const dotH = Math.abs(nx * HX + ny * HY + nz * HZ);
          const specular = hasStartedFalling ? Math.pow(dotH, 20) * 0.32 : 0;
          const fresnel = hasStartedFalling ? (1 - Math.abs(nz)) * 0.1 : 0;
          const reflection = Math.min(0.45, specular + fresnel);

          const transformVert = (lx: number, ly: number) => {
            const y1 = ly * cx;
            const z1 = ly * sx;
            const x2 = lx * cy + z1 * sy;
            const x3 = x2 * cz - y1 * sz;
            const y3 = x2 * sz + y1 * cz;
            return { x: s.x + x3, y: s.y + y3 };
          };

          // Build exact shard clip path in screen space
          ctx.save();
          ctx.globalAlpha = shardAlpha;
          ctx.beginPath();
          for (let v = 0; v < s.localVerts.length; v += 1) {
            const lv = s.localVerts[v];
            const pt = transformVert(lv.x, lv.y);
            if (v === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.closePath();

          // Clip and stamp the exact slice of the pre-creak page (text + dark glass) onto this shard
          ctx.save();
          ctx.clip();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rz);
          ctx.scale(Math.max(0.45, Math.abs(cy)), Math.max(0.45, Math.abs(cx)));
          ctx.drawImage(pageSnapshot, -s.cx, -s.cy, w, h);

          if (reflection > 0.015) {
            ctx.fillStyle = `rgba(218, 232, 248, ${reflection.toFixed(3)})`;
            ctx.fillRect(-w, -h, w * 2, h * 2);
          }
          ctx.restore();

          // Crisp sheared glass edge refraction along each shard seam
          const edgeAlpha =
            (hasStartedFalling
              ? 0.24 + Math.min(0.36, (1 - Math.abs(nz)) * 0.45 + specular * 0.35)
              : 0.34) * shardAlpha;
          ctx.strokeStyle = `rgba(218, 232, 248, ${edgeAlpha.toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();

          // Internal hairline stress cracks carried inside falling shards
          if (s.localSpurs.length > 0) {
            ctx.strokeStyle = `rgba(218, 232, 248, ${(0.24 * shardAlpha).toFixed(3)})`;
            ctx.lineWidth = 0.6;
            for (let spIdx = 0; spIdx < s.localSpurs.length; spIdx += 1) {
              const spur = s.localSpurs[spIdx];
              const pA = transformVert(spur.x1, spur.y1);
              const pB = transformVert(spur.x2, spur.y2);
              ctx.beginPath();
              ctx.moveTo(pA.x, pA.y);
              ctx.lineTo(pB.x, pB.y);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // Tiny broken glass crumbs drifting downward from the impact point
        for (let k = 0; k < scene.splinters.length; k += 1) {
          const sp = scene.splinters[k];
          if (shatterSec < sp.releaseDelay) continue;
          sp.vy += GRAVITY_PX_S2 * 0.95 * dt;
          sp.vx *= Math.max(0, 1 - 0.85 * dt);
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.angle += sp.spin * dt;

          const spAlpha = sp.alpha * globalFade;
          if (spAlpha <= 0.01 || sp.y > h + 30) continue;

          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.angle);
          ctx.fillStyle = `rgba(212, 228, 246, ${spAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, -sp.size);
          ctx.lineTo(sp.size * 0.55, sp.size * 0.65);
          ctx.lineTo(-sp.size * 0.5, sp.size * 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        if (shatterSec >= SHATTER_PHASE_SEC) {
          setPhase('done');
          onCompleteRef.current();
          return;
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isBreaking]);

  if (phase === 'done') return null;

  const isReadyToClick = phase === 'ready';
  const isShattering = phase === 'shattering';

  // Slice typed characters across the 3 intro segments
  const locCount = Math.min(LINE_LOCATION.length, typedCount);
  const headCount = Math.max(
    0,
    Math.min(LINE_HEADING_FULL.length, typedCount - LINE_LOCATION.length)
  );
  const bioCount = Math.max(
    0,
    Math.min(
      LINE_BIO.length,
      typedCount - LINE_LOCATION.length - LINE_HEADING_FULL.length
    )
  );

  const typedLocation = LINE_LOCATION.slice(0, locCount);
  const typedHeadingPrefix = LINE_HEADING_PREFIX.slice(
    0,
    Math.min(LINE_HEADING_PREFIX.length, headCount)
  );
  const typedHeadingName = LINE_HEADING_NAME.slice(
    0,
    Math.max(
      0,
      Math.min(LINE_HEADING_NAME.length, headCount - LINE_HEADING_PREFIX.length)
    )
  );
  const typedHeadingSuffix = LINE_HEADING_SUFFIX.slice(
    0,
    Math.max(
      0,
      headCount - LINE_HEADING_PREFIX.length - LINE_HEADING_NAME.length
    )
  );
  const typedBio = LINE_BIO.slice(0, bioCount);
  const typedPrompt = LINE_ENTER_PROMPT.slice(0, promptTypedCount);

  const activeLine: 1 | 2 | 3 | 4 =
    phase === 'ready'
      ? 4
      : typedCount < LINE_LOCATION.length
      ? 1
      : typedCount < LINE_LOCATION.length + LINE_HEADING_FULL.length
      ? 2
      : 3;

  const statusDisplay =
    progress < 30
      ? '> typing intro...'
      : progress < 70
      ? '> warming 3d stage...'
      : progress < 100
      ? '> finalizing scene...'
      : '> ready_';

  return (
    <div
      ref={rootRef}
      data-testid="glass-intro-preloader"
      role={isReadyToClick ? 'button' : undefined}
      tabIndex={isReadyToClick ? 0 : undefined}
      aria-label={
        isReadyToClick
          ? 'Click anywhere to break the glass and enter portfolio'
          : 'Loading Abhisek Nag portfolio'
      }
      onClick={handleScreenClick}
      onKeyDown={handleScreenKeyDown}
      className={`fixed inset-0 z-[100] overflow-hidden select-none focus:outline-none ${
        isShattering
          ? 'pointer-events-none'
          : isReadyToClick
          ? 'pointer-events-auto cursor-pointer'
          : 'pointer-events-auto cursor-wait'
      }`}
    >
      {/* Optical reveal veil behind falling glass: maintains blur until pieces finish dropping down */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          isShattering
            ? 'animate-veil-blur-hold'
            : 'bg-[#050608]/50 backdrop-blur-lg opacity-100'
        }`}
      />

      {/* Base smoked-glass screen visible during typewriter loading & ready prompt */}
      {!isBreaking && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#050608]"
          style={{
            backgroundImage:
              'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, transparent 45%, rgba(255,255,255,0.015) 100%)',
          }}
        />
      )}

      {/* High-DPI single-point glass crack & one-by-one gravity drop canvas carrying page fragments */}
      {isBreaking && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        />
      )}

      {/* Centered typewriter intro + synchronized loading bar / typewriter enter prompt */}
      {!isBreaking && (
        <div className="relative z-20 flex h-full w-full flex-col items-center justify-center px-6 text-center">
          {/* Line 1: Heritage label */}
          <div className="grid justify-items-center font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.26em] text-amber-400/90">
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {LINE_LOCATION}
            </span>
            <span className="col-start-1 row-start-1">
              <span data-glass-snap="text" data-glass-uppercase="true">
                {typedLocation}
              </span>
              <TypeCaret active={activeLine === 1} />
            </span>
          </div>

          {/* Line 2: Main greeting headline */}
          <h1
            aria-label="Hi, I'm Abhisek Nag."
            className="mt-4 grid justify-items-center font-mono-tabular text-3xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl"
          >
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {LINE_HEADING_PREFIX}
              <span>{LINE_HEADING_NAME}</span>
              {LINE_HEADING_SUFFIX}
            </span>
            <span className="col-start-1 row-start-1">
              <span data-glass-snap="text">{typedHeadingPrefix}</span>
              <span data-glass-snap="text" className="text-amber-400">
                {typedHeadingName}
              </span>
              <span data-glass-snap="text">{typedHeadingSuffix}</span>
              <TypeCaret active={activeLine === 2} />
            </span>
          </h1>

          {/* Line 3: Casual personal bio */}
          <p
            aria-label={LINE_BIO}
            className="mt-5 grid max-w-lg justify-items-center font-mono-tabular text-xs leading-relaxed text-zinc-400 sm:text-sm"
          >
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {LINE_BIO}
            </span>
            <span className="col-start-1 row-start-1">
              <span data-glass-snap="text">{typedBio}</span>
              <TypeCaret active={activeLine === 3} />
            </span>
          </p>

          {/* Progress bar locked to typewriter progress -> typewriter & blinking "Click anywhere to enter" */}
          <div className="mt-10 flex min-h-[56px] w-full max-w-xs flex-col items-center justify-center sm:max-w-sm">
            {!isReadyToClick ? (
              <div className="w-full">
                <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-200 transition-[width] duration-150 ease-out shadow-[0_0_12px_rgba(245,158,11,0.75)]"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between font-mono-tabular text-[11px] text-zinc-500">
                  <span>{statusDisplay}</span>
                  <span className="text-zinc-300">{progress}%</span>
                </div>
              </div>
            ) : (
              <div
                data-testid="glass-click-prompt"
                className="grid justify-items-center font-mono-tabular text-xs tracking-[0.18em] text-amber-300/95 sm:text-sm"
              >
                <span aria-hidden="true" className="invisible col-start-1 row-start-1">
                  {LINE_ENTER_PROMPT}
                </span>
                <span className="col-start-1 row-start-1 animate-pulse">
                  <span data-glass-snap="text">{typedPrompt}</span>
                  <TypeCaret active={activeLine === 4} soft />
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
