import { useEffect, useRef } from 'react';

interface SectionBridgeProps {
  title: string;
  subtitle: string;
  targetHref: string;
}

interface NodeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  highlight: number;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

const GRID_SIZE = 28;
const LINK_DIST = 138;
const MOUSE_DIST = 175;

function createParticles(width: number, height: number): NodeParticle[] {
  // Keep density airy and editorial like a clean blueprint constellation
  const count = Math.max(18, Math.min(44, Math.round((width * height) / 5800)));
  const particles: NodeParticle[] = [];

  for (let i = 0; i < count; i += 1) {
    // Slightly bias placement toward center-right so left headline stays crisp and uncluttered
    const rawX = Math.random();
    const x = (rawX < 0.28 ? rawX * 1.15 : 0.24 + ((rawX - 0.28) / 0.72) * 0.76) * width;
    const y = 12 + Math.random() * Math.max(20, height - 24);
    const speed = 0.14 + Math.random() * 0.22;
    const angle = Math.random() * Math.PI * 2;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      baseRadius: Math.random() < 0.24 ? 2.8 : 1.9,
      highlight: 0,
    });
  }
  return particles;
}

export function SectionBridge({
  title,
  subtitle,
  targetHref,
}: SectionBridgeProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = wrapper.clientWidth || 1200;
    let height = wrapper.clientHeight || 156;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: NodeParticle[] = [];
    const ripples: ClickRipple[] = [];
    const pointer = { x: -9999, y: -9999, active: false };
    let isVisible = true;
    let rafId = 0;

    const isDark = () => document.documentElement.classList.contains('dark');

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(120, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const dark = isDark();

      // Colors tuned harmoniously to Studio Light / Obsidian Dark amber aesthetic
      const gridColor = dark ? 'rgba(255, 255, 255, 0.038)' : 'rgba(24, 24, 27, 0.048)';
      const baseLineRgb = dark ? '245, 158, 11' : '180, 110, 12';
      const activeLineRgb = dark ? '251, 191, 36' : '217, 119, 6';
      const nodeRgb = dark ? '251, 191, 36' : '217, 119, 6';
      const mutedNodeRgb = dark ? '161, 161, 170' : '113, 113, 122';

      // 1. Subtle architectural graph-paper grid
      ctx.beginPath();
      for (let gx = 0; gx <= width; gx += GRID_SIZE) {
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, height);
      }
      for (let gy = 0; gy <= height; gy += GRID_SIZE) {
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(width, gy + 0.5);
      }
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.stroke();

      // 2. Update particle positions (gentle drift + soft mouse attraction)
      if (!prefersReduced) {
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 8) {
            p.x = 8;
            p.vx = Math.abs(p.vx);
          } else if (p.x > width - 8) {
            p.x = width - 8;
            p.vx = -Math.abs(p.vx);
          }
          if (p.y < 8) {
            p.y = 8;
            p.vy = Math.abs(p.vy);
          } else if (p.y > height - 8) {
            p.y = height - 8;
            p.vy = -Math.abs(p.vy);
          }

          // Gentle velocity damping back to calm baseline after click bursts
          const speed = Math.hypot(p.vx, p.vy);
          if (speed > 0.42) {
            p.vx *= 0.965;
            p.vy *= 0.965;
          }

          if (pointer.active) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < MOUSE_DIST) {
              // Gentle airy nudge without clumping nodes together
              if (dist > 64) {
                const pull = (1 - dist / MOUSE_DIST) * 0.0045;
                p.x += dx * pull;
                p.y += dy * pull;
              } else if (dist > 0.1 && dist < 38) {
                const push = (1 - dist / 38) * 0.06;
                p.x -= dx * push;
                p.y -= dy * push;
              }
              p.highlight += (1 - dist / MOUSE_DIST - p.highlight) * 0.16;
            } else {
              p.highlight *= 0.9;
            }
          } else {
            p.highlight *= 0.9;
          }
        }
      }

      // 3. Draw click ripple shockwaves
      for (let r = ripples.length - 1; r >= 0; r -= 1) {
        const rip = ripples[r];
        rip.radius += 4.2;
        rip.alpha *= 0.94;
        if (rip.alpha < 0.02 || rip.radius > rip.maxRadius) {
          ripples.splice(r, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${activeLineRgb}, ${rip.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // 4. Draw delicate constellation edges between nearby nodes
      for (let i = 0; i < particles.length; i += 1) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j += 1) {
          const b = particles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist < LINK_DIST) {
            const strength = 1 - dist / LINK_DIST;
            const boost = Math.max(a.highlight, b.highlight);
            const alpha = (dark ? 0.14 : 0.11) * strength + boost * 0.24 * strength;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle =
              boost > 0.2
                ? `rgba(${activeLineRgb}, ${Math.min(0.65, alpha).toFixed(3)})`
                : `rgba(${baseLineRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = boost > 0.2 ? 1.15 : 0.9;
            ctx.stroke();
          }
        }
      }

      // 5. Interactive cursor-to-node constellation threads
      if (pointer.active) {
        for (const p of particles) {
          const dist = Math.hypot(pointer.x - p.x, pointer.y - p.y);
          if (dist < MOUSE_DIST) {
            const strength = 1 - dist / MOUSE_DIST;
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(p.x, p.y);
            ctx.strokeStyle = `rgba(${activeLineRgb}, ${(strength * (dark ? 0.52 : 0.42)).toFixed(3)})`;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
        }

        // Subtle glowing cursor anchor point
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${activeLineRgb}, 0.72)`;
        ctx.fill();
      }

      // 6. Draw nodes (subtle halo on highlighted nodes)
      for (const p of particles) {
        const radius = p.baseRadius + p.highlight * 1.9;
        if (p.highlight > 0.15) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius + 4.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${nodeRgb}, ${(p.highlight * (dark ? 0.18 : 0.14)).toFixed(3)})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle =
          p.highlight > 0.12 || p.baseRadius > 2.2
            ? `rgba(${nodeRgb}, ${(0.45 + p.highlight * 0.55).toFixed(3)})`
            : `rgba(${mutedNodeRgb}, ${dark ? '0.45' : '0.42'})`;
        ctx.fill();
      }
    };

    const tick = () => {
      rafId = 0;
      if (!isVisible) return;
      drawFrame();
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (!rafId && isVisible) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    resize();
    startLoop();

    // Pause animation offscreen for zero wasted CPU across 5 dividers
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
          if (isVisible) startLoop();
        },
        { threshold: 0.01 },
      );
      io.observe(wrapper);
    }

    // Re-render smoothly when theme toggles (dark <-> light)
    const mo = new MutationObserver(() => {
      if (isVisible) drawFrame();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const onPointerMove = (event: PointerEvent) => {
      const rect = wrapper.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
      if (glowRef.current) {
        const rx = Math.max(0, Math.min(100, (pointer.x / width) * 100));
        const ry = Math.max(0, Math.min(100, (pointer.y / height) * 100));
        glowRef.current.style.background = `radial-gradient(460px circle at ${rx.toFixed(1)}% ${ry.toFixed(1)}%, rgba(245, 158, 11, 0.14), transparent 70%)`;
      }
      if (prefersReduced) drawFrame();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      if (glowRef.current) {
        glowRef.current.style.background =
          'radial-gradient(520px circle at 88% 46%, rgba(245, 158, 11, 0.13), transparent 72%)';
      }
      if (prefersReduced) drawFrame();
    };

    const onPointerDown = (event: PointerEvent) => {
      // Skip ripple if user clicked a navigation link/button inside the header text
      if ((event.target as HTMLElement | null)?.closest('a, button')) return;
      const rect = wrapper.getBoundingClientRect();
      const cx = event.clientX - rect.left;
      const cy = event.clientY - rect.top;

      ripples.push({ x: cx, y: cy, radius: 4, maxRadius: 150, alpha: 0.58 });

      // Gentle radial burst outward on nearby nodes
      for (const p of particles) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.1 && dist < 170) {
          const force = (1 - dist / 170) * 2.2;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
          p.highlight = 1;
        }
      }
      startLoop();
    };

    const onResize = () => {
      resize();
      if (isVisible) drawFrame();
    };

    wrapper.addEventListener('pointermove', onPointerMove, { passive: true });
    wrapper.addEventListener('pointerleave', onPointerLeave, { passive: true });
    wrapper.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io?.disconnect();
      mo.disconnect();
      wrapper.removeEventListener('pointermove', onPointerMove);
      wrapper.removeEventListener('pointerleave', onPointerLeave);
      wrapper.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const handleJump = (href: string) => {
    const id = href.replace(/^#/, '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      ref={wrapperRef}
      role="separator"
      aria-label={`Section divider: ${title}`}
      className="group relative z-20 mt-16 mb-8 overflow-hidden border-y border-zinc-900/10 bg-[#eceae4] select-none dark:border-white/10 dark:bg-[#0d0f14] cursor-crosshair md:mt-24 md:mb-12"
    >
      {/* Interactive Blueprint Grid + Constellation Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Soft ambient gradient wash on the right that subtly tracks your pointer */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(520px circle at 88% 46%, rgba(245, 158, 11, 0.13), transparent 72%)',
        }}
      />

      {/* Subtle protective fade behind left typography for razor-sharp readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[56%] max-w-[680px] bg-gradient-to-r from-[#eceae4]/88 via-[#eceae4]/55 to-transparent dark:from-[#0d0f14]/88 dark:via-[#0d0f14]/55"
      />

      {/* Clean Editorial Heading + Subtitle */}
      <div className="relative mx-auto max-w-[1380px] px-6 py-8 md:py-10">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleJump(targetHref)}
            className="w-fit cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500"
          >
            <h3 className="font-display text-2xl font-extrabold tracking-tight text-zinc-950 transition-colors hover:text-amber-600 dark:text-white dark:hover:text-amber-400 md:text-[32px] md:leading-tight">
              {title}
            </h3>
          </button>
          <p className="max-w-xl text-sm text-zinc-600 dark:text-zinc-400 md:text-[15px]">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}
