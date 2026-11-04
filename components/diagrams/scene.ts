"use client";

import { useEffect, useRef } from "react";

/**
 * Small canvas runtime shared by the homepage diagrams.
 *
 * Each diagram is a scene that draws one frame from (time, size, pointer).
 * The loop only runs while the canvas is on screen and the tab is visible;
 * with reduced motion it renders a single settled frame and redraws only on
 * resize or pointer input.
 */

export type ScenePointer = { x: number; y: number; inside: boolean; down: boolean; touch: boolean };

export type SceneFrame = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number;
  dt: number;
  pointer: ScenePointer;
  still: boolean;
  mono: string;
  sans: string;
};

export type Scene = {
  draw: (frame: SceneFrame) => void;
  press?: (x: number, y: number) => void;
  drag?: (dx: number, dy: number) => void;
  release?: () => void;
};

export function useCanvasScene(create: () => Scene) {
  const ref = useRef<HTMLCanvasElement>(null);
  const factory = useRef(create);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scene = factory.current();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer: ScenePointer = { x: 0, y: 0, inside: false, down: false, touch: false };
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0, t = 0, visible = false;
    // Resolve next/font families directly; canvas cannot read CSS variables.
    const fonts = () => {
      const body = getComputedStyle(document.body);
      const geistMono = body.getPropertyValue("--font-geist-mono").trim();
      const geist = body.getPropertyValue("--font-geist-sans").trim();
      return {
        mono: [geistMono, "ui-monospace", '"SF Mono"', "Menlo", "monospace"].filter(Boolean).join(", "),
        sans: [geist, '"PingFang SC"', '"Hiragino Sans GB"', '"Microsoft YaHei"', '"Noto Sans SC"', "system-ui", "sans-serif"].filter(Boolean).join(", "),
      };
    };
    let { mono, sans } = fonts();
    let touchTimer = 0;
    let lastDrag: [number, number] | null = null;

    const render = (dt: number) => {
      if (!w || !h) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      scene.draw({ ctx, w, h, t, dt, pointer, still: reduced.matches, mono, sans });
    };
    const running = () => visible && !document.hidden && !reduced.matches;
    const loop = (now: number) => {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60;
      last = now;
      t += dt;
      render(dt);
      if (running()) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (running()) {
        if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
        if (visible) render(0);
      }
    };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      render(0);
    };
    const locate = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const onMove = (event: PointerEvent) => {
      locate(event);
      pointer.inside = true;
      pointer.touch = event.pointerType !== "mouse";
      if (pointer.down && lastDrag && scene.drag) {
        scene.drag(event.clientX - lastDrag[0], event.clientY - lastDrag[1]);
        lastDrag = [event.clientX, event.clientY];
      }
      if (!running()) render(0);
    };
    const onLeave = () => {
      pointer.inside = false;
      if (pointer.down) { pointer.down = false; scene.release?.(); }
      if (!running()) render(0);
    };
    const onDown = (event: PointerEvent) => {
      locate(event);
      pointer.inside = true;
      pointer.touch = event.pointerType !== "mouse";
      if (event.pointerType === "mouse") {
        pointer.down = true;
        lastDrag = [event.clientX, event.clientY];
      } else {
        // Touch: treat a tap as a short-lived probe so scrolling stays native.
        window.clearTimeout(touchTimer);
        touchTimer = window.setTimeout(() => { pointer.inside = false; if (!running()) render(0); }, 2600);
      }
      scene.press?.(pointer.x, pointer.y);
      if (!running()) render(0);
    };
    const onUp = () => {
      if (pointer.down) { pointer.down = false; lastDrag = null; scene.release?.(); }
    };

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; kick(); }, { rootMargin: "80px" });
    const ro = new ResizeObserver(resize);
    io.observe(canvas);
    ro.observe(canvas);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("visibilitychange", kick);
    reduced.addEventListener("change", kick);
    const onFonts = () => { ({ mono, sans } = fonts()); render(0); };
    document.fonts?.ready.then(onFonts);
    document.fonts?.addEventListener?.("loadingdone", onFonts);
    resize();

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(touchTimer);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("visibilitychange", kick);
      reduced.removeEventListener("change", kick);
      document.fonts?.removeEventListener?.("loadingdone", onFonts);
    };
  }, []);

  return ref;
}

/* ---------- drawing helpers ---------- */

export const ink = (a: number) => `rgba(255,255,255,${Math.max(0, Math.min(1, a)).toFixed(3)})`;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
export const easeOut = (v: number) => 1 - Math.pow(1 - clamp(v), 3);
export const easeInOut = (v: number) => { const k = clamp(v); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
/** Progress of a window [start, start + duration] at time t. */
export const span = (t: number, start: number, duration: number) => clamp((t - start) / duration);

export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, alpha: number, width = 1) {
  ctx.strokeStyle = ink(alpha);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function polyline(ctx: CanvasRenderingContext2D, pts: ArrayLike<number>, alpha: number, width = 1, count = pts.length / 2) {
  if (count < 2) return;
  ctx.strokeStyle = ink(alpha);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 1; i < count; i++) ctx.lineTo(pts[i * 2], pts[i * 2 + 1]);
  ctx.stroke();
}

export function box(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: number, stroke = 0, width = 1) {
  const half = size / 2;
  if (fill > 0) { ctx.fillStyle = ink(fill); ctx.fillRect(x - half, y - half, size, size); }
  if (stroke > 0) { ctx.strokeStyle = ink(stroke); ctx.lineWidth = width; ctx.strokeRect(x - half + .5 * width, y - half + .5 * width, size - width, size - width); }
}

export function cross(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number, width = 1) {
  const r = size / 2;
  ctx.strokeStyle = ink(alpha);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
  ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
  ctx.stroke();
}

export function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, opts: {
  font: string; size?: number; alpha?: number; align?: CanvasTextAlign; baseline?: CanvasTextBaseline; tracking?: number;
}) {
  const { font, size = 10, alpha = .5, align = "left", baseline = "alphabetic", tracking = 0 } = opts;
  ctx.font = `400 ${size}px ${font}`;
  ctx.fillStyle = ink(alpha);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ("letterSpacing" in c) c.letterSpacing = `${tracking}px`;
  ctx.fillText(value, x, y);
  if ("letterSpacing" in c) c.letterSpacing = "0px";
}

export function dashed(ctx: CanvasRenderingContext2D, pattern: number[], draw: () => void) {
  ctx.save();
  ctx.setLineDash(pattern);
  draw();
  ctx.restore();
}

/** Marching squares over an n×n grid of values sampled on [0,1]². Returns segments in data space. */
export function contour(values: Float32Array, n: number, level: number) {
  const out: number[] = [];
  const s = 1 / (n - 1);
  const at = (i: number, j: number) => values[j * n + i];
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      let idx = 0;
      if (a > level) idx |= 1;
      if (b > level) idx |= 2;
      if (c > level) idx |= 4;
      if (d > level) idx |= 8;
      if (idx === 0 || idx === 15) continue;
      const x = i * s, y = j * s;
      const e = [
        [x + s * (level - a) / (b - a), y],
        [x + s, y + s * (level - b) / (c - b)],
        [x + s * (level - d) / (c - d), y + s],
        [x, y + s * (level - a) / (d - a)],
      ];
      const seg = (p: number, q: number) => out.push(e[p][0], e[p][1], e[q][0], e[q][1]);
      switch (idx) {
        case 1: case 14: seg(3, 0); break;
        case 2: case 13: seg(0, 1); break;
        case 3: case 12: seg(3, 1); break;
        case 4: case 11: seg(1, 2); break;
        case 6: case 9: seg(0, 2); break;
        case 7: case 8: seg(3, 2); break;
        case 5: seg(3, 0); seg(1, 2); break;
        case 10: seg(0, 1); seg(2, 3); break;
      }
    }
  }
  return out;
}
