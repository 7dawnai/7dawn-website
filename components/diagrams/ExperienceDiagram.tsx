"use client";

import { box, clamp, dashed, easeOut, ink, line, span, text, useCanvasScene, type SceneFrame } from "./scene";
import styles from "./diagrams.module.css";

/*
 * Experience reuse across successive tasks. Each lane is one task run; a loop
 * is rework. After review, each rework point is filed as a method on the
 * shelf below, and later runs apply it at the same step, so the loop does not
 * recur. Hovering a filed method traces where it came from and where it was used.
 */

type Method = { at: number; from: number };
const METHODS: Method[] = [{ at: .22, from: 0 }, { at: .45, from: 0 }, { at: .64, from: 0 }, { at: .34, from: 1 }];
const LOOPS = [[.22, .45, .64], [.34], []];
const GATE = .84;
const SPEED = .36; // lane widths per second
const LOOP_R = 14;

export default function ExperienceDiagram({ alt, runLabels, reviewLabel, libraryLabel }: {
  alt: string; runLabels: string[]; reviewLabel: string; libraryLabel: string;
}) {
  const ref = useCanvasScene(() => {
    let hover = -1;
    let focus = 0;

    const draw = ({ ctx, w, h, t, dt, pointer, still, sans }: SceneFrame) => {
      ctx.font = `400 10px ${sans}`;
      const labelW = Math.max(...[...runLabels, libraryLabel].map((s) => ctx.measureText(s).width));
      const L = Math.max(78, w * .15, labelW + 32), R = w - Math.max(22, w * .04);
      const laneY = [h * .22, h * .43, h * .64];
      const shelfY = h * .86;
      const span01 = R - L;
      const X = (u: number) => L + u * span01;
      const r = Math.min(LOOP_R, h * .05);

      // Path for each run in pixels, with arc length for progressive drawing.
      const paths = laneY.map((y, k) => {
        const pts: number[] = [];
        let x = L;
        pts.push(x, y);
        // Rework: run past the step, arc back over it, then redo the stretch.
        for (const u of LOOPS[k]) {
          const px = X(u), a = px + r, b = px - r;
          for (let s = x + 4; s < a; s += 4) pts.push(s, y);
          pts.push(a, y);
          for (let s = 1; s <= 20; s++) { const phi = (s / 20) * Math.PI; pts.push(px + r * Math.cos(phi), y - r * 1.15 * Math.sin(phi)); }
          for (let s = b + 4; s < a; s += 4) pts.push(s, y);
          x = a;
        }
        for (let s = x + 4; s < R; s += 4) pts.push(s, y);
        pts.push(R, y);
        const len = [0];
        for (let i = 2; i < pts.length; i += 2) len.push(len[len.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
        return { pts, len, total: len[len.length - 1] };
      });
      // Timeline: run, review, file methods, extend reuse lines, next run.
      const timeline: { start: number; end: number; file: number; reach: number }[] = [];
      let clock = .4;
      paths.forEach((p) => {
        const duration = p.total / (span01 * SPEED);
        const start = clock, end = start + duration;
        timeline.push({ start, end, file: end + .15, reach: end + .85 });
        clock = end + 1.5;
      });
      const cycle = clock + 2.6;
      const local = still ? cycle - 1.2 : t % cycle;
      const fade = still ? 1 : 1 - span(local, cycle - .8, .8);

      // Hover a filed method (its column) or nothing.
      let target = -1;
      if (pointer.inside && pointer.y > laneY[0] - 24 && pointer.y < shelfY + 14) {
        let best = 12;
        METHODS.forEach((m, i) => { const d = Math.abs(pointer.x - X(m.at)); if (d < best) { best = d; target = i; } });
      }
      if (target >= 0) hover = target;
      focus = still ? (target >= 0 ? 1 : 0) : clamp(focus + (target >= 0 ? 1 : -1) * dt * 6);
      const dimFor = (method: number) => (hover >= 0 && method !== hover ? 1 - .7 * focus : 1);
      const dimAll = hover >= 0 ? 1 - .55 * focus : 1;

      // Labels.
      laneY.forEach((y, k) => text(ctx, runLabels[k] ?? "", 14, y + 3.5, { font: sans, size: 10, alpha: .45 }));
      text(ctx, libraryLabel, 14, shelfY + 3.5, { font: sans, size: 10, alpha: .45 });
      text(ctx, reviewLabel, X(GATE), laneY[0] - 17, { font: sans, size: 9.5, alpha: .4, align: "center" });

      // Shelf.
      line(ctx, L, Math.round(shelfY) + .5, R, Math.round(shelfY) + .5, .22);
      for (let u = 0; u <= 1.0001; u += .1) { const x = Math.round(X(u)) + .5; line(ctx, x, shelfY + 1, x, shelfY + 4, .16); }

      // Reuse lines: from a filed method up to every later lane.
      METHODS.forEach((m, i) => {
        const filed = timeline[m.from];
        const reach = still ? 1 : easeOut(span(local, filed.reach, .7));
        if (reach <= 0) return;
        const x = Math.round(X(m.at)) + .5;
        const topY = laneY[m.from + 1] + 4;
        const y0 = shelfY - 5;
        const y1 = y0 - (y0 - topY) * reach;
        const k = dimFor(i) * fade;
        dashed(ctx, [1, 3], () => line(ctx, x, y0, x, y1, (.28 + .5 * (hover === i ? focus : 0)) * k));
      });

      // Lanes.
      paths.forEach((p, k) => {
        const y = laneY[k];
        const run = timeline[k];
        const prog = still ? 1 : clamp((local - run.start) / (run.end - run.start));
        // Track and step ticks.
        dashed(ctx, [1, 4], () => line(ctx, L, y, R, y, .1));
        for (let u = .1; u < 1; u += .1) { const x = Math.round(X(u)) + .5; line(ctx, x, y - 2, x, y + 2, .12); }
        // Pen position along the run.
        const target = prog * p.total;
        let n = 1;
        while (n < p.len.length && p.len[n] <= target) n++;
        const head = Math.min(n, p.len.length - 1);
        const headX = prog > 0 ? p.pts[head * 2] : L - 1;
        // Review gate, which flashes as the run passes it.
        const gx = Math.round(X(GATE)) + .5;
        const gateIndex = p.pts.findIndex((v, i) => i % 2 === 0 && v >= X(GATE)) / 2;
        const gateTime = run.start + (p.len[gateIndex] / p.total) * (run.end - run.start);
        const flash = still ? 0 : (local >= gateTime ? 1 - span(local, gateTime, .9) : 0);
        line(ctx, gx - 3, y - 7, gx - 3, y + 7, (.35 + .6 * flash) * dimAll);
        line(ctx, gx + 3, y - 7, gx + 3, y + 7, (.35 + .6 * flash) * dimAll);
        // Drawn path.
        if (prog > 0) {
          const isOrigin = hover >= 0 && METHODS[hover].from === k;
          polylinePart(ctx, p.pts, n, (.72 * dimAll + (isOrigin ? .2 * focus : 0)) * fade);
          LOOPS[k].forEach((u) => {
            const idx = METHODS.findIndex((m) => m.from === k && m.at === u);
            if (hover === idx && focus > 0 && (prog >= 1 || headX > X(u) + r)) {
              ctx.strokeStyle = ink(.95 * focus * fade);
              ctx.lineWidth = 1.5;
              ctx.beginPath(); ctx.ellipse(X(u), y, r, r * 1.15, 0, 0, Math.PI, true); ctx.stroke();
              ctx.lineWidth = 1;
            }
          });
          if (prog < 1) box(ctx, p.pts[head * 2], p.pts[head * 2 + 1], 4, .95 * fade);
        }
        box(ctx, L, y, 6, 0, .55 * dimAll);
        box(ctx, R, y, 6, prog >= 1 ? .85 * fade * dimAll : 0, .55 * dimAll);
        // Applied methods: a filed method meets a later lane at the same step.
        METHODS.forEach((m, i) => {
          if (k <= m.from) return;
          if (!still && local < timeline[m.from].reach + .5) return;
          const x = X(m.at);
          const lit = prog >= 1 || headX >= x;
          box(ctx, x, y, 6, (lit ? .9 : 0) * dimFor(i) * fade, .6 * dimFor(i) * fade);
        });
      });

      // Methods falling from a rework point to the shelf.
      METHODS.forEach((m, i) => {
        const filed = timeline[m.from];
        const fall = still ? 1 : span(local, filed.file + i * .08, .65);
        if (fall <= 0) return;
        const x = X(m.at);
        const y0 = laneY[m.from] - r * 1.15;
        const y = y0 + (shelfY - y0) * (fall < 1 ? fall * fall : 1);
        const k = dimFor(i) * fade;
        box(ctx, x, y, 6, (.9 + (hover === i ? .1 : 0)) * k, hover === i ? focus : 0);
        if (hover === i && focus > 0) box(ctx, x, shelfY, 12, 0, .5 * focus);
        if (fall < 1) dashed(ctx, [1, 2], () => line(ctx, x, y0, x, y - 4, .35 * (1 - fall)));
      });
    };
    return { draw };
  });

  return <canvas ref={ref} className={`${styles.canvas} ${styles.wide}`} role="img" aria-label={alt} />;
}

function polylinePart(ctx: CanvasRenderingContext2D, pts: number[], count: number, alpha: number) {
  if (count < 2) return;
  ctx.strokeStyle = ink(alpha);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 1; i < count; i++) ctx.lineTo(pts[i * 2], pts[i * 2 + 1]);
  ctx.stroke();
}
