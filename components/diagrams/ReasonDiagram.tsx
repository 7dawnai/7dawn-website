"use client";

import { box, clamp, dashed, ink, line, smooth, span, text, useCanvasScene, type SceneFrame } from "./scene";
import styles from "./diagrams.module.css";

/*
 * Task reasoning: a requirement decomposes into dependent discipline tasks and
 * tool runs. The graph executes in dependency order; the strip below is the
 * resulting schedule. Hovering a task traces what it depends on and what
 * depends on it.
 */

type Task = { col: number; row: number; dur: number; preds: number[]; mono?: boolean };

const TASKS: Task[] = [
  { col: 0, row: .5, dur: .8, preds: [] },
  { col: 1, row: .12, dur: 1.2, preds: [0] },
  { col: 1, row: .5, dur: 1, preds: [0] },
  { col: 1, row: .88, dur: 1.4, preds: [0] },
  { col: 2, row: .12, dur: 1.6, preds: [1, 2], mono: true },
  { col: 2, row: .5, dur: .9, preds: [1, 2] },
  { col: 2, row: .88, dur: 1.1, preds: [3], mono: true },
  { col: 3, row: .5, dur: 1.1, preds: [5], mono: true },
  { col: 3, row: .88, dur: 1.4, preds: [6, 2], mono: true },
  { col: 4, row: .5, dur: .7, preds: [4, 7, 8] },
];
const HANDOFF = .35;
const RUN_SCALE = 1.05; // seconds per schedule unit
const HOLD = 3.2;
const FADE = .9;

function schedule() {
  const start: number[] = [], end: number[] = [];
  TASKS.forEach((task, i) => {
    start[i] = task.preds.length ? Math.max(...task.preds.map((p) => end[p])) + HANDOFF : 0;
    end[i] = start[i] + task.dur;
  });
  const critical = new Set<number>();
  let cursor = TASKS.length - 1;
  critical.add(cursor);
  while (TASKS[cursor].preds.length) {
    cursor = TASKS[cursor].preds.reduce((best, p) => (end[p] > end[best] ? p : best));
    critical.add(cursor);
  }
  return { start, end, makespan: end[TASKS.length - 1], critical };
}

function related(index: number) {
  const set = new Set<number>([index]);
  const up = (i: number) => TASKS[i].preds.forEach((p) => { if (!set.has(p)) { set.add(p); up(p); } });
  const down = (i: number) => TASKS.forEach((task, j) => { if (task.preds.includes(i) && !set.has(j)) { set.add(j); down(j); } });
  up(index);
  down(index);
  return set;
}

function bezier(x1: number, y1: number, x2: number, y2: number, k: number): [number, number] {
  const cx = (x2 - x1) * .5;
  const u = 1 - k;
  const x = u * u * u * x1 + 3 * u * u * k * (x1 + cx) + 3 * u * k * k * (x2 - cx) + k * k * k * x2;
  const y = u * u * u * y1 + 3 * u * u * k * y1 + 3 * u * k * k * y2 + k * k * k * y2;
  return [x, y];
}

function strokeCurve(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, from: number, to: number, alpha: number, width = 1) {
  if (to <= from) return;
  ctx.strokeStyle = ink(alpha);
  ctx.lineWidth = width;
  ctx.beginPath();
  const steps = 28;
  for (let s = 0; s <= steps; s++) {
    const [x, y] = bezier(x1, y1, x2, y2, from + (to - from) * (s / steps));
    if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export default function ReasonDiagram({ alt, labels, scheduleLabel }: { alt: string; labels: string[]; scheduleLabel: string }) {
  const ref = useCanvasScene(() => {
    const plan = schedule();
    const cycle = plan.makespan * RUN_SCALE + HOLD + FADE;
    const families = TASKS.map((_, i) => related(i));
    let hover = -1;
    let focus = 0; // eased 0..1 emphasis for hover

    const draw = ({ ctx, w, h, t, dt, pointer, still, mono, sans }: SceneFrame) => {
      const padX = Math.max(26, w * .075);
      const top = h * .1, bottom = h * .56;
      const gTop = h * .7, gBottom = h * .9;
      const col = (c: number) => padX + (c / 4) * (w - padX * 2);
      const pos = TASKS.map((task) => [col(task.col), top + task.row * (bottom - top)] as const);
      const tx = (u: number) => padX + (u / plan.makespan) * (w - padX * 2);
      const rowH = (gBottom - gTop) / TASKS.length;

      const local = still ? plan.makespan * RUN_SCALE + .5 : t % cycle;
      const tau = Math.min(local / RUN_SCALE, plan.makespan);
      const finished = local >= plan.makespan * RUN_SCALE;
      const settle = finished ? smooth((local - plan.makespan * RUN_SCALE) / .8) : 0;
      const fade = 1 - span(local, cycle - FADE, FADE);

      // Hover: nearest task in the graph, or its row in the schedule strip.
      let target = -1;
      if (pointer.inside) {
        let best = 18 * 18;
        pos.forEach(([x, y], i) => { const d = (pointer.x - x) ** 2 + (pointer.y - y) ** 2; if (d < best) { best = d; target = i; } });
        if (target < 0 && pointer.y > gTop - 4 && pointer.y < gBottom + 4) target = clamp(Math.floor((pointer.y - gTop) / rowH), 0, TASKS.length - 1);
      }
      if (target >= 0) hover = target;
      focus = clamp(focus + (target >= 0 ? 1 : -1) * dt * 6, 0, 1);
      if (still) focus = target >= 0 ? 1 : 0;
      const family = hover >= 0 ? families[hover] : null;
      const weight = (i: number) => (family && !family.has(i) ? 1 - .72 * focus : 1);
      const edgeWeight = (a: number, b: number) => (family && !(family.has(a) && family.has(b)) ? 1 - .78 * focus : 1);

      // Edges: base wiring, then the hand-off travelling from a finished task to the next.
      TASKS.forEach((task, j) => task.preds.forEach((p) => {
        const [x1, y1] = pos[p], [x2, y2] = pos[j];
        const sx = x1 + 6, ex = x2 - 6;
        const k = edgeWeight(p, j);
        const onCritical = plan.critical.has(p) && plan.critical.has(j);
        strokeCurve(ctx, sx, y1, ex, y2, 0, 1, .11 * k);
        const travel = clamp((tau - plan.end[p]) / HANDOFF);
        if (travel > 0) {
          const lit = (.3 + (onCritical ? .5 : 0) * settle) * fade * k + (family && family.has(p) && family.has(j) ? .35 * focus : 0);
          strokeCurve(ctx, sx, y1, ex, y2, 0, travel, lit, onCritical && settle > 0 ? 1.2 : 1);
          if (travel < 1) {
            const [hx, hy] = bezier(sx, y1, ex, y2, travel);
            box(ctx, hx, hy, 3, .95 * fade);
          }
        }
      }));

      // Tasks.
      TASKS.forEach((task, i) => {
        const [x, y] = pos[i];
        const k = weight(i);
        const started = tau >= plan.start[i];
        const done = tau >= plan.end[i];
        const size = 7;
        if (done) {
          box(ctx, x, y, size, (.88 * fade + .18 * (1 - fade)) * k, .9 * k);
        } else if (started) {
          const phase = ((tau - plan.start[i]) / .9) % 1;
          box(ctx, x, y, size, .18 * k, .95 * k);
          box(ctx, x, y, size + 4 + phase * 8, 0, .5 * (1 - phase) * k);
          // progress tick under the task
          const p = (tau - plan.start[i]) / task.dur;
          line(ctx, x - 7, y + 9.5, x - 7 + 14 * p, y + 9.5, .7 * k);
        } else {
          box(ctx, x, y, size, 0, .38 * k);
        }
        if (hover === i && focus > 0) box(ctx, x, y, size + 8, 0, .6 * focus);
        const labelAlpha = (done || started ? .72 : .42) * k + (hover === i ? .25 * focus : 0);
        text(ctx, labels[i] ?? "", x, y + 22, {
          font: task.mono ? mono : sans, size: task.mono ? 9 : 10, alpha: labelAlpha, align: "center", tracking: task.mono ? .3 : 0,
        });
      });

      // Schedule strip: one row per task, bars grow as the graph executes.
      text(ctx, scheduleLabel, padX, gTop - 12, { font: sans, size: 9.5, alpha: .4 });
      line(ctx, padX, Math.round(gBottom) + 4.5, w - padX, Math.round(gBottom) + 4.5, .14);
      for (let u = 0; u <= Math.floor(plan.makespan); u++) {
        const x = Math.round(tx(u)) + .5;
        line(ctx, x, gBottom + 4, x, gBottom + 7, .2);
      }
      TASKS.forEach((_, i) => {
        const y = gTop + rowH * (i + .5);
        const k = weight(i);
        if (hover === i && focus > 0) {
          ctx.fillStyle = ink(.045 * focus);
          ctx.fillRect(padX - 6, y - rowH / 2, w - padX * 2 + 12, rowH);
        }
        dashed(ctx, [1, 3], () => line(ctx, padX, y, w - padX, y, .06 * k));
        const end = Math.min(tau, plan.end[i]);
        if (end > plan.start[i]) {
          const crit = plan.critical.has(i);
          const alpha = (.42 + (crit ? .45 : .12) * settle + (tau < plan.end[i] ? .3 : 0)) * k * fade + (hover === i ? .3 * focus : 0);
          ctx.fillStyle = ink(alpha);
          ctx.fillRect(tx(plan.start[i]), y - 1.25, tx(end) - tx(plan.start[i]), 2.5);
        }
      });
      if (!finished && !still) {
        const x = tx(tau);
        line(ctx, x, gTop - 4, x, gBottom + 4, .38);
      }
    };
    return { draw };
  });

  return <canvas ref={ref} className={`${styles.canvas} ${styles.card}`} role="img" aria-label={alt} />;
}
