"use client";

import { box, clamp, contour, cross, dashed, easeOut, ink, line, random, span, text, useCanvasScene, type SceneFrame } from "./scene";
import styles from "./diagrams.module.css";

/*
 * Constrained optimisation in a two-parameter design space. Isolines show the
 * objective; hatched areas violate a constraint. An evolution strategy samples
 * candidates, ranks feasible ones by objective and infeasible ones by
 * violation, and contracts onto the constrained optimum. The pointer is a
 * probe; clicking restarts the search from the probe.
 */

const objective = (x: number, y: number) => {
  const cx = .82, cy = .86, th = -.55;
  const u = (x - cx) * Math.cos(th) + (y - cy) * Math.sin(th);
  const v = -(x - cx) * Math.sin(th) + (y - cy) * Math.cos(th);
  return (u / .6) ** 2 + (v / .34) ** 2 + .05 * Math.sin(6.4 * x + 1.2) * Math.cos(5.3 * y - .3);
};
const curve = (x: number) => .9 - .82 * x * x;
const HOLE = { x: .43, y: .38, r: .095 };
const violation = (x: number, y: number) =>
  Math.max(0, y - curve(x)) + Math.max(0, .3 - x - .52 * y) + Math.max(0, HOLE.r - Math.hypot(x - HOLE.x, y - HOLE.y)) +
  Math.max(0, -x) + Math.max(0, x - 1) + Math.max(0, -y) + Math.max(0, y - 1);

const N = 72;
const LEVELS = [.03, .1, .2, .34, .52, .74, 1, 1.3, 1.65, 2.05, 2.5];
const STARTS: [number, number][] = [[.14, .2], [.08, .82], [.92, .08], [.62, .2], [.3, .62]];
const LAMBDA = 12, MU = 4, GEN = .3, HOLD = 2.6;

type Sample = { x: number; y: number; ok: boolean; gen: number };

export default function OptimizeDiagram({ alt, feasibleLabel, optimumLabel }: { alt: string; feasibleLabel: string; optimumLabel: string }) {
  const ref = useCanvasScene(() => {
    const field = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) field[j * N + i] = objective(i / (N - 1), j / (N - 1));
    const isolines = LEVELS.map((level) => contour(field, N, level));
    const rand = random(7);
    const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());

    let run = 0;
    let mean: [number, number] = [...STARTS[0]];
    let sigma = .2;
    let gen = 0;
    let clock = 0;
    let samples: Sample[] = [];
    let path: [number, number][] = [[...mean]];
    let best: { x: number; y: number; f: number } | null = null;
    let doneAt = -1;
    let bestLine: number[] = [];
    let frame = { left: 0, right: 0, top: 0, bottom: 0 };

    const restart = (x: number, y: number) => {
      mean = [clamp(x, .02, .98), clamp(y, .02, .98)];
      sigma = .2; gen = 0; samples = []; path = [[...mean]]; best = null; doneAt = -1; bestLine = []; clock = 0;
    };
    const step = () => {
      const pop: (Sample & { f: number; v: number })[] = [];
      for (let k = 0; k < LAMBDA; k++) {
        const x = clamp(mean[0] + sigma * gauss(), 0, 1), y = clamp(mean[1] + sigma * gauss(), 0, 1);
        const v = violation(x, y);
        pop.push({ x, y, ok: v === 0, gen, f: objective(x, y), v });
      }
      // Feasibility first; then objective among feasible, violation among infeasible.
      pop.sort((a, b) => (a.ok !== b.ok ? (a.ok ? -1 : 1) : a.ok ? a.f - b.f : a.v - b.v));
      const weights = [.46, .27, .17, .1];
      let mx = 0, my = 0;
      for (let k = 0; k < MU; k++) { mx += pop[k].x * weights[k]; my += pop[k].y * weights[k]; }
      mean = [mx, my];
      if (pop[0].ok && (!best || pop[0].f < best.f)) best = { x: pop[0].x, y: pop[0].y, f: pop[0].f };
      sigma = Math.max(.004, sigma * (pop.slice(0, MU).every((p) => p.ok) ? .8 : .9));
      samples.push(...pop);
      samples = samples.filter((s) => gen - s.gen < 4);
      path.push([...mean]);
      gen++;
      if (sigma < .009 || gen > 26) {
        doneAt = clock;
        if (best) bestLine = contour(field, N, best.f);
      }
    };
    const settleNow = () => { restart(...STARTS[0]); while (doneAt < 0) step(); };

    const draw = ({ ctx, w, h, dt, pointer, still, sans }: SceneFrame) => {
      if (still) { if (doneAt < 0 || run !== -1) { run = -1; settleNow(); } }
      else {
        clock += dt;
        if (doneAt < 0) { if (clock >= (gen + 1) * GEN) step(); }
        else if (clock - doneAt > HOLD) { run = (run + 1) % STARTS.length; restart(...STARTS[run]); }
      }

      const left = Math.max(26, w * .07), right = w - Math.max(16, w * .045);
      const top = h * .07, bottom = h - Math.max(24, h * .09);
      frame = { left, right, top, bottom };
      const X = (x: number) => left + x * (right - left);
      const Y = (y: number) => bottom - y * (bottom - top);

      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, right - left, bottom - top);
      ctx.clip();

      // Infeasible regions: union of the three constraints, hatched.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(X(0), Y(1));
      for (let s = 0; s <= 60; s++) { const x = s / 60; ctx.lineTo(X(x), Y(Math.max(-.05, curve(x)))); }
      ctx.lineTo(X(1), Y(1));
      ctx.closePath();
      ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(.3), Y(0)); ctx.lineTo(X(0), Y(.3 / .52)); ctx.closePath();
      ctx.moveTo(X(HOLE.x + HOLE.r), Y(HOLE.y));
      ctx.ellipse(X(HOLE.x), Y(HOLE.y), HOLE.r * (right - left), HOLE.r * (bottom - top), 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = ink(.05);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let d = -h; d < w + h; d += 5) { ctx.moveTo(d, bottom); ctx.lineTo(d + (bottom - top), top); }
      ctx.stroke();
      ctx.restore();

      // Objective isolines.
      const drawSegments = (segs: number[], alpha: number, width = 1) => {
        ctx.strokeStyle = ink(alpha);
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let k = 0; k < segs.length; k += 4) { ctx.moveTo(X(segs[k]), Y(segs[k + 1])); ctx.lineTo(X(segs[k + 2]), Y(segs[k + 3])); }
        ctx.stroke();
      };
      isolines.forEach((segs, i) => drawSegments(segs, i % 3 === 0 ? .17 : .09));

      // Constraint boundaries.
      ctx.strokeStyle = ink(.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let s = 0; s <= 80; s++) { const x = s / 80; const y = curve(x); if (s === 0) ctx.moveTo(X(x), Y(y)); else ctx.lineTo(X(x), Y(y)); }
      ctx.moveTo(X(.3), Y(0)); ctx.lineTo(X(0), Y(.3 / .52));
      ctx.moveTo(X(HOLE.x + HOLE.r), Y(HOLE.y));
      ctx.ellipse(X(HOLE.x), Y(HOLE.y), HOLE.r * (right - left), HOLE.r * (bottom - top), 0, 0, Math.PI * 2);
      ctx.stroke();

      // Samples of recent generations.
      for (const s of samples) {
        const age = gen - 1 - s.gen;
        const a = age <= 0 ? .95 : .55 / (age + 1);
        if (s.ok) box(ctx, X(s.x), Y(s.y), 3, a);
        else cross(ctx, X(s.x), Y(s.y), 4, a * .7);
      }

      // Search mean trajectory.
      ctx.strokeStyle = ink(.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      path.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
      ctx.stroke();
      path.forEach(([x, y]) => box(ctx, X(x), Y(y), 2, .4));
      const [mx, my] = path[path.length - 1];
      box(ctx, X(mx), Y(my), 7, 0, .95);

      // Converged: tangent isoline, crosshair and label.
      if (doneAt >= 0 && best) {
        const k = still ? 1 : easeOut(span(clock, doneAt, .7));
        dashed(ctx, [3, 3], () => drawSegments(bestLine, .45 * k));
        const bx = X(best.x), by = Y(best.y);
        dashed(ctx, [2, 4], () => { line(ctx, left, by, right, by, .18 * k); line(ctx, bx, top, bx, bottom, .18 * k); });
        ctx.strokeStyle = ink(.85 * k);
        ctx.beginPath(); ctx.arc(bx, by, 10 + 6 * (1 - k), 0, Math.PI * 2); ctx.stroke();
        text(ctx, optimumLabel, bx - 15, by + 4, { font: sans, size: 10, alpha: .78 * k, align: "right" });
      }

      // Probe.
      if (pointer.inside && pointer.x > left && pointer.x < right && pointer.y > top && pointer.y < bottom) {
        const px = (pointer.x - left) / (right - left), py = (bottom - pointer.y) / (bottom - top);
        drawSegments(contour(field, N, objective(px, py)), .32);
        dashed(ctx, [2, 3], () => { line(ctx, left, pointer.y, pointer.x, pointer.y, .22); line(ctx, pointer.x, pointer.y, pointer.x, bottom, .22); });
        if (violation(px, py) === 0) box(ctx, pointer.x, pointer.y, 8, 0, .95);
        else cross(ctx, pointer.x, pointer.y, 8, .95);
      }
      text(ctx, feasibleLabel, X(.66), Y(.1), { font: sans, size: 10, alpha: .42 });
      ctx.restore();

      // Axes.
      line(ctx, left - .5, top, left - .5, bottom, .22);
      line(ctx, left, bottom + .5, right, bottom + .5, .22);
      for (let k = 0; k <= 5; k++) {
        const x = Math.round(X(k / 5)) + .5, y = Math.round(Y(k / 5)) + .5;
        line(ctx, x, bottom, x, bottom + 4, .22);
        line(ctx, left - 4, y, left, y, .22);
      }
    };
    const press = (x: number, y: number) => {
      const { left, right, top, bottom } = frame;
      if (x < left || x > right || y < top || y > bottom) return;
      restart((x - left) / (right - left), (bottom - y) / (bottom - top));
      if (run === -1) { while (doneAt < 0) step(); }
    };
    return { draw, press };
  });

  return <canvas ref={ref} className={`${styles.canvas} ${styles.card} ${styles.probe}`} role="img" aria-label={alt} />;
}
