'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { Festival } from '@/lib/content/schemas';
import { PALETTES } from './palettes';

/**
 * The pieces that float behind the page while a festive look is on — one
 * canvas, fixed behind the content, drawn by a small recipe per festival:
 *
 *   newyear      confetti, and now and then a burst of sparks
 *   republic     tricolour petals drifting down
 *   independence petals, and kites drifting across
 *   holi         clouds of colour powder, and drops of colour
 *   eid          stars that twinkle, and a few that drift
 *   diwali       sparks rising like a diya's, and marigold petals falling
 *   christmas    snow
 *   celebration  confetti in our own colours
 *
 * It stays out of the way: behind the text, no clicks, half as many pieces
 * on a phone, paused while the tab is hidden, and still — one frame, no
 * motion — for anyone who has asked their system for reduced motion.
 */

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  colour: string;
  phase: number;
  kind: number;
  life: number;
};

type Recipe = {
  /** Pieces on a wide screen at "gentle"; "lively" doubles it, a phone halves it. */
  count: number;
  spawn: (w: number, h: number, colours: string[], anywhere: boolean) => Piece;
  draw: (ctx: CanvasRenderingContext2D, p: Piece, t: number) => void;
  /** Bursts of sparks (New Year), a few each minute. */
  bursts?: boolean;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** `#rrggbb` at an opacity, for gradients that fade a colour to nothing (not to grey). */
function rgba(hex: string, alpha: number): string {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]!;

/** Something falling from above the top edge (or anywhere, on the first frame). */
function falling(speed: [number, number], size: [number, number]) {
  return (w: number, h: number, colours: string[], anywhere: boolean): Piece => ({
    x: rand(0, w),
    y: anywhere ? rand(0, h) : rand(-60, -10),
    vx: rand(-0.25, 0.25),
    vy: rand(speed[0], speed[1]),
    size: rand(size[0], size[1]),
    rot: rand(0, Math.PI * 2),
    vr: rand(-0.03, 0.03),
    colour: pick(colours),
    phase: rand(0, Math.PI * 2),
    kind: Math.floor(rand(0, 3)),
    life: 1,
  });
}

/** Something rising from below the bottom edge. */
function rising(speed: [number, number], size: [number, number]) {
  return (w: number, h: number, colours: string[], anywhere: boolean): Piece => ({
    ...falling(speed, size)(w, h, colours, anywhere),
    y: anywhere ? rand(0, h) : h + rand(10, 60),
    vy: -rand(speed[0], speed[1]),
  });
}

const confetti: Recipe['draw'] = (ctx, p, t) => {
  ctx.save();
  ctx.translate(p.x + Math.sin(t / 900 + p.phase) * 12, p.y);
  ctx.rotate(p.rot);
  // A strip turning in the air: its width breathes as it flips.
  ctx.scale(Math.cos(t / 400 + p.phase), 1);
  ctx.fillStyle = p.colour;
  if (p.kind === 0) ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
  else if (p.kind === 1) {
    ctx.beginPath();
    ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2);
    ctx.fill();
  } else ctx.fillRect(-p.size / 6, -p.size / 2, p.size / 3, p.size);
  ctx.restore();
};

const petal: Recipe['draw'] = (ctx, p, t) => {
  ctx.save();
  ctx.translate(p.x + Math.sin(t / 1200 + p.phase) * 18, p.y);
  ctx.rotate(p.rot + Math.sin(t / 700 + p.phase) * 0.6);
  ctx.fillStyle = p.colour;
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, p.size / 2, p.size / 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.colour === '#ffffff') ctx.stroke();
  ctx.restore();
};

const star = (ctx: CanvasRenderingContext2D, r: number) => {
  // A four-pointed sparkle.
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? r : r * 0.28;
    const angle = (i * Math.PI) / 4;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
};

const RECIPES: Record<Festival, Recipe> = {
  newyear: { count: 34, spawn: falling([0.5, 1.3], [6, 11]), draw: confetti, bursts: true },
  celebration: { count: 34, spawn: falling([0.5, 1.3], [6, 11]), draw: confetti },
  republic: { count: 30, spawn: falling([0.35, 0.9], [8, 13]), draw: petal },
  independence: {
    count: 28,
    spawn: (w, h, colours, anywhere) => {
      const piece = falling([0.35, 0.9], [8, 13])(w, h, colours, anywhere);
      // One in six is a kite, drifting up and across instead of falling.
      if (Math.random() < 0.17) return { ...piece, kind: 9, y: anywhere ? rand(0, h) : h + 40, vy: -rand(0.2, 0.45), vx: rand(0.15, 0.5), size: rand(18, 28) };
      return piece;
    },
    draw: (ctx, p, t) => {
      if (p.kind !== 9) return petal(ctx, p, t);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(t / 900 + p.phase) * 0.25);
      const s = p.size;
      ctx.fillStyle = p.colour === '#ffffff' ? '#ff9933' : p.colour;
      ctx.beginPath();
      ctx.moveTo(0, -s / 2);
      ctx.lineTo(s / 2.4, 0);
      ctx.lineTo(0, s / 2);
      ctx.lineTo(-s / 2.4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -s / 2);
      ctx.lineTo(0, s / 2);
      ctx.moveTo(-s / 2.4, 0);
      ctx.lineTo(s / 2.4, 0);
      ctx.stroke();
      // The tail, waving.
      ctx.beginPath();
      ctx.moveTo(0, s / 2);
      for (let i = 1; i <= 6; i++) ctx.lineTo(Math.sin(t / 300 + i + p.phase) * 3, s / 2 + i * 4);
      ctx.stroke();
      ctx.restore();
    },
  },
  holi: {
    count: 22,
    spawn: (w, h, colours, anywhere) => {
      const piece = falling([0.15, 0.5], [4, 7])(w, h, colours, anywhere);
      // Some are puffs of gulal that drift, bloom and fade; the rest are drops of colour.
      if (Math.random() < 0.4) {
        return { ...piece, kind: 9, y: rand(0, h), vy: rand(-0.1, 0.1), vx: rand(-0.15, 0.15), size: rand(36, 80), life: anywhere ? rand(0, 0.9) : 0 };
      }
      return piece;
    },
    draw: (ctx, p, t) => {
      if (p.kind === 9) {
        const strength = 0.4 * Math.sin(Math.min(1, p.life) * Math.PI);
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        glow.addColorStop(0, rgba(p.colour, strength));
        glow.addColorStop(0.55, rgba(p.colour, strength * 0.45));
        glow.addColorStop(1, rgba(p.colour, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        // A few grains thrown out of the puff.
        ctx.fillStyle = rgba(p.colour, Math.min(1, strength * 2));
        for (let i = 0; i < 6; i++) {
          const angle = p.phase + i * 1.05;
          const reach = p.size * (0.55 + 0.35 * ((i * 37) % 10) / 10);
          ctx.beginPath();
          ctx.arc(p.x + Math.cos(angle) * reach, p.y + Math.sin(angle) * reach, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      ctx.save();
      ctx.translate(p.x + Math.sin(t / 1000 + p.phase) * 8, p.y);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  eid: {
    count: 30,
    spawn: (w, h, colours, anywhere) => {
      const piece = falling([0.08, 0.25], [5, 10])(w, h, colours, anywhere);
      // Most stars stay where they are and twinkle; a few drift down slowly.
      return Math.random() < 0.7 ? { ...piece, y: rand(0, h * 0.85), vy: 0, vx: 0 } : piece;
    },
    draw: (ctx, p, t) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha *= 0.35 + 0.65 * Math.abs(Math.sin(t / 1100 + p.phase));
      ctx.fillStyle = p.colour === '#e9d8a6' ? '#c99a2e' : p.colour;
      star(ctx, p.size);
      ctx.restore();
    },
  },
  diwali: {
    count: 30,
    spawn: (w, h, colours, anywhere) => {
      // Three in five are sparks rising; the rest marigold petals falling.
      if (Math.random() < 0.6) return { ...rising([0.35, 0.9], [1.6, 3.2])(w, h, ['#fbbf24', '#f59e0b', '#fde68a'], anywhere), kind: 9 };
      return falling([0.35, 0.8], [7, 11])(w, h, ['#f59e0b', '#ea580c', '#fbbf24'], anywhere);
    },
    draw: (ctx, p, t) => {
      if (p.kind !== 9) return petal(ctx, p, t);
      const flicker = 0.5 + 0.5 * Math.abs(Math.sin(t / 180 + p.phase));
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 4);
      glow.addColorStop(0, p.colour);
      glow.addColorStop(1, rgba(p.colour, 0));
      ctx.save();
      ctx.globalAlpha *= flicker;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(t / 500 + p.phase) * 6, p.y, p.size * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  christmas: {
    count: 46,
    spawn: (w, h, _colours, anywhere) => falling([0.4, 1.1], [2, 5])(w, h, ['#ffffff', '#dfe8f1', '#cfdbe8'], anywhere),
    draw: (ctx, p, t) => {
      ctx.save();
      ctx.fillStyle = p.colour;
      ctx.shadowColor = 'rgba(80,100,130,0.35)';
      ctx.shadowBlur = 2;
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(t / 1300 + p.phase) * 14, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
};

const noSubscription = () => () => {};

type Spark = { x: number; y: number; vx: number; vy: number; colour: string; life: number };

export function FestiveSky({ festival, strength }: { festival: Festival; strength: 'gentle' | 'lively' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Drawn into <body> itself, wherever it is rendered from, so it always sits behind the page's own layers.
  const mounted = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const recipe = RECIPES[festival];
    const colours = PALETTES[festival].colours;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let pieces: Piece[] = [];
    let sparks: Spark[] = [];
    let frame = 0;
    let last = performance.now();
    let nextBurst = last + rand(2500, 6000);
    let drawn = false;

    const target = () => {
      const phone = window.innerWidth < 640;
      return Math.round(recipe.count * (strength === 'lively' ? 2 : 1) * (phone ? 0.5 : 1));
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (width === window.innerWidth && height === window.innerHeight && canvas.width === Math.round(width * ratio)) return;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const want = target();
      if (pieces.length > want) pieces = pieces.slice(0, want);
      while (pieces.length < want) pieces.push(recipe.spawn(width, height, colours, true));
      // A new size clears the canvas; the still picture has no next frame to put it back.
      if (still && drawn) draw(performance.now());
    };

    const dark = () =>
      document.documentElement.dataset.theme === 'dark' ||
      (document.documentElement.dataset.theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    const burst = () => {
      const x = rand(width * 0.15, width * 0.85);
      const y = rand(height * 0.12, height * 0.45);
      const colour = pick(colours.filter(c => c !== '#1f1b16'));
      for (let i = 0; i < 26; i++) {
        const angle = (i / 26) * Math.PI * 2;
        const speed = rand(1.2, 2.6);
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, colour, life: 1 });
      }
    };

    const draw = (now: number) => {
      drawn = true;
      const step = Math.min(3, (now - last) / 16.7);
      last = now;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = dark() ? 0.75 : 0.6;

      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i]!;
        if (!still) {
          p.x += p.vx * step;
          p.y += p.vy * step;
          p.rot += p.vr * step;
          if (p.kind === 9 && festival === 'holi') p.life += 0.003 * step;
        }
        const gone =
          p.y > height + 70 || p.y < -90 || p.x < -160 || p.x > width + 160 || (festival === 'holi' && p.kind === 9 && p.life >= 1);
        if (gone) pieces[i] = recipe.spawn(width, height, colours, false);
        recipe.draw(ctx, p, now);
      }

      if (recipe.bursts && !still) {
        if (now > nextBurst) {
          burst();
          nextBurst = now + rand(strength === 'lively' ? 1800 : 4000, strength === 'lively' ? 4000 : 9000);
        }
        sparks = sparks.filter(s => s.life > 0);
        for (const s of sparks) {
          s.x += s.vx * step;
          s.y += s.vy * step;
          s.vy += 0.03 * step;
          s.vx *= 0.985;
          s.life -= 0.012 * step;
          ctx.save();
          ctx.globalAlpha = Math.max(0, s.life) * (dark() ? 0.9 : 0.75);
          ctx.fillStyle = s.colour;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (!still && !document.hidden) frame = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      if (!document.hidden && !still) {
        cancelAnimationFrame(frame);
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };

    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [festival, strength, mounted]);

  return mounted ? createPortal(<canvas ref={canvasRef} className="festive-sky" aria-hidden="true" />, document.body) : null;
}
