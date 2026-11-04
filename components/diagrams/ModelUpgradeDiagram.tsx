"use client";

import { box, clamp, cross, dashed, easeInOut, easeOut, ink, line, random, span, text, useCanvasScene, type SceneFrame } from "./scene";
import styles from "./diagrams.module.css";

/*
 * Model improvement behind an evaluation gate. Left: training data over a
 * grid of operating conditions; sparse cells are where the current model
 * fails. New samples go there, the candidate is re-evaluated on every case,
 * and it only replaces the current model when nothing regresses. The first
 * candidate regresses on one case and is sent back; the second passes.
 */

const ROWS = 5, COLS = 8;
const WEAK = new Set(["1,5", "1,6", "2,5", "2,6", "2,7", "3,6"]);
const REGRESS = "4,1";
const T = {
  trainA: .7, trainDur: 1.5, evalA: 2.5, evalDur: 2.4, gateA: 5.0, back: 5.5, backDur: 1.1,
  trainB: 6.9, evalB: 8.4, gateB: 10.9, promote: 11.5, promoteDur: 1.1, cycle: 15.4,
};

type Cell = "pass" | "fail" | "pending";

export default function ModelUpgradeDiagram({ alt, dataLabel, candidateLabel, currentLabel, passLabel, failLabel }: {
  alt: string; dataLabel: string; candidateLabel: string; currentLabel: string; passLabel: string; failLabel: string;
}) {
  const ref = useCanvasScene(() => {
    const rand = random(11);
    const base: [number, number][] = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const n = WEAK.has(`${r},${c}`) ? (rand() < .4 ? 1 : 0) : 4 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) base.push([c + .15 + rand() * .7, r + .15 + rand() * .7]);
    }
    const added = (cells: string[], each: number) => cells.flatMap((key) => {
      const [r, c] = key.split(",").map(Number);
      return Array.from({ length: each }, () => [c + .12 + rand() * .76, r + .12 + rand() * .76] as [number, number]);
    });
    const batchA = added([...WEAK], 3);
    const batchB = added([REGRESS, "0,3", "4,6"], 2);
    let hover: [number, number] | null = null;
    let focus = 0;

    const draw = ({ ctx, w, h, t, dt, pointer, still, sans }: SceneFrame) => {
      const local = still ? T.gateB + .8 : t % T.cycle;
      const fade = still ? 1 : 1 - span(local, T.cycle - .8, .8);
      const glowOn = still ? 0 : 1;

      const margin = Math.max(18, w * .035), gap = Math.max(26, w * .06), gateW = Math.max(18, w * .03);
      const P = (w - margin * 2 - gap * 2 - gateW) / 3;
      const cell = P / (COLS + (COLS - 1) * .38), step = cell * 1.38;
      const H = ROWS * cell + (ROWS - 1) * cell * .38;
      const top = h * .46 - H / 2;
      const x0 = margin, x1 = x0 + P + gap, gateX = Math.round(x1 + P + gap / 2 + gateW / 2) + .5, x2 = x1 + P + gap + gateW;
      const cx = (x: number, c: number) => x + c * step + cell / 2;
      const cy = (r: number) => top + r * step + cell / 2;
      const gy = top + H / 2;

      // Hover: one test case, highlighted in all three panels.
      let target: [number, number] | null = null;
      if (pointer.inside) {
        for (const x of [x0, x1, x2]) {
          const c = Math.floor((pointer.x - x) / step), r = Math.floor((pointer.y - top) / step);
          if (c >= 0 && c < COLS && r >= 0 && r < ROWS) target = [r, c];
        }
      }
      if (target) hover = target;
      focus = still ? (target ? 1 : 0) : clamp(focus + (target ? 1 : -1) * dt * 6);

      const labelY = top - 18;
      text(ctx, dataLabel, x0, labelY, { font: sans, size: 10, alpha: .45 });
      text(ctx, candidateLabel, x1, labelY, { font: sans, size: 10, alpha: .45 });
      text(ctx, currentLabel, x2, labelY, { font: sans, size: 10, alpha: .45 });

      // Data panel: operating conditions and sample density.
      const corner = (x: number, y: number, sx: number, sy: number) => { line(ctx, x, y, x + 6 * sx, y, .32); line(ctx, x, y, x, y + 6 * sy, .32); };
      const dl = x0 - cell * .19, dt0 = top - cell * .19;
      corner(dl, dt0, 1, 1); corner(dl + COLS * step, dt0, -1, 1); corner(dl, dt0 + ROWS * step, 1, -1); corner(dl + COLS * step, dt0 + ROWS * step, -1, -1);
      dashed(ctx, [1, 4], () => {
        for (let r = 1; r < ROWS; r++) line(ctx, dl, dt0 + r * step, dl + COLS * step, dt0 + r * step, .08);
        for (let c = 1; c < COLS; c++) line(ctx, dl + c * step, dt0, dl + c * step, dt0 + ROWS * step, .08);
      });
      const dot = ([c, r]: [number, number], alpha: number, size = 1.7) => {
        ctx.fillStyle = ink(alpha);
        ctx.fillRect(dl + c * step - size / 2, dt0 + r * step - size / 2, size, size);
      };
      base.forEach((p) => dot(p, .4));
      const pop = (batch: [number, number][], start: number) => batch.forEach((p, i) => {
        const k = span(local, start + (i / batch.length) * T.trainDur, .25);
        if (k > 0) dot(p, (.95 - .5 * span(local, start + T.trainDur + .6, 1)) * fade + .4 * (1 - fade), 1.7 + 2.4 * (1 - k));
      });
      pop(batchA, T.trainA);
      pop(batchB, T.trainB);

      // Connectors; a token travels while training.
      line(ctx, x0 + P + 8, gy, x1 - 8, gy, .16);
      line(ctx, x1 + P + 8, gy, gateX - 7, gy, .16);
      line(ctx, gateX + 7, gy, x2 - 8, gy, .16);
      const training = (local > T.trainA && local < T.evalA) || (local > T.trainB && local < T.evalB);
      if (training && !still) box(ctx, x0 + P + 8 + (x1 - x0 - P - 16) * ((local * 1.3) % 1), gy, 3, .9);

      const drawCell = (x: number, y: number, state: Cell, alpha: number, glow = 0) => {
        if (alpha <= 0) return;
        if (state === "pass") box(ctx, x, y, cell, .52 * alpha + .4 * glow);
        else if (state === "fail") { box(ctx, x, y, cell, 0, .55 * alpha); line(ctx, x - cell / 2 + 2, y + cell / 2 - 2, x + cell / 2 - 2, y - cell / 2 + 2, .55 * alpha); }
        else box(ctx, x, y, cell, 0, .15 * alpha);
        if (glow > 0) box(ctx, x, y, cell + 4 + 6 * (1 - glow), 0, .75 * glow);
      };
      const currentPass = (r: number, c: number) => !WEAK.has(`${r},${c}`);

      // Current model; fades as the candidate takes its place.
      const promote = easeInOut(span(local, T.promote, T.promoteDur));
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawCell(cx(x2, c), cy(r), currentPass(r, c) ? "pass" : "fail", (1 - promote) * fade);

      // Candidate, evaluated column by column.
      const roundB = local >= T.trainB + .3;
      const clearA = span(local, T.trainB - .2, .5);
      const progress = roundB ? span(local, T.evalB, T.evalDur) : span(local, T.evalA, T.evalDur);
      const evalStart = roundB ? T.evalB : T.evalA;
      const slide = (x2 - x1) * promote;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const key = `${r},${c}`;
        const x = cx(x1, c) + slide, y = cy(r);
        const reached = progress * COLS > c + .5;
        const shownA = roundB ? 0 : 1 - clearA;
        if (!reached || shownA < 1) drawCell(x, y, "pending", (reached ? 1 - shownA : 1) * fade * (1 - promote));
        if (!reached) continue;
        const pass = roundB || key !== REGRESS;
        const alpha = (roundB ? 1 : shownA) * fade;
        const revealAt = evalStart + ((c + .5) / COLS) * T.evalDur;
        const changed = currentPass(r, c) !== pass;
        const glow = changed ? (1 - span(local, revealAt, 1.4)) * glowOn * alpha : 0;
        if (!pass) { box(ctx, x, y, cell, 0, .9 * alpha); cross(ctx, x, y, cell * .55, .95 * alpha); if (glow > 0) box(ctx, x, y, cell + 4 + 6 * (1 - glow), 0, .75 * glow); }
        else drawCell(x, y, "pass", alpha * (1 + .35 * promote), glow);
      }
      // New, empty candidate slot after promotion.
      if (promote > 0) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawCell(cx(x1, c), cy(r), "pending", promote * fade);
      if (progress > 0 && progress < 1) {
        const sx = x1 - cell * .19 + progress * COLS * step;
        line(ctx, sx, top - 7, sx, top + H + 7, .55);
      }

      // Gate: closed bar that parts in the middle when the candidate passes.
      const gateHalf = H / 2 + 7;
      const open = easeOut(span(local, T.gateB, .5)) * (1 - span(local, T.cycle - 1.4, .5));
      const rejected = local >= T.gateA && local < T.trainB;
      const flash = rejected ? 1 - span(local, T.gateA, 1.4) : 0;
      const gapHalf = open * (H / 2 - 2);
      line(ctx, gateX, gy - gateHalf, gateX, gy - gapHalf, .7 + .3 * flash, 1 + flash);
      line(ctx, gateX, gy + gapHalf, gateX, gy + gateHalf, .7 + .3 * flash, 1 + flash);
      line(ctx, gateX - 4, gy - gateHalf, gateX + 4, gy - gateHalf, .45);
      line(ctx, gateX - 4, gy + gateHalf, gateX + 4, gy + gateHalf, .45);
      const statusY = top + H + 34;
      if (rejected) {
        const a = .85 * (1 - span(local, T.trainB - .5, .5));
        cross(ctx, gateX, gy - gateHalf - 11, 7, a);
        text(ctx, failLabel, gateX, statusY, { font: sans, size: 10, alpha: a, align: "center" });
      }
      if (open > 0) text(ctx, passLabel, gateX, statusY, { font: sans, size: 10, alpha: .85 * open * fade, align: "center" });

      // Rejected candidate goes back to training.
      const back = easeOut(span(local, T.back, T.backDur)) * (1 - span(local, T.trainB + .4, .6));
      if (back > 0) {
        const y = top + H + 16;
        const pts: [number, number][] = [[gateX, top + H + 10], [gateX, y], [x0 + P / 2, y], [x0 + P / 2, top + H + 8]];
        const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
        let remain = back * lens.reduce((s, v) => s + v, 0);
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = ink(.55);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(...pts[0]);
        for (let i = 0; i < 3 && remain > 0; i++) {
          const k = Math.min(1, remain / lens[i]);
          ctx.lineTo(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k);
          remain -= lens[i];
        }
        ctx.stroke();
        ctx.restore();
      }

      // Hover: the same case across panels.
      if (hover && focus > 0) {
        const [r, c] = hover;
        box(ctx, dl + (c + .5) * step, dt0 + (r + .5) * step, step - 1, 0, .55 * focus);
        box(ctx, cx(x1, c) + slide, cy(r), cell + 6, 0, .85 * focus);
        if (promote < 1) box(ctx, cx(x2, c), cy(r), cell + 6, 0, .85 * focus * (1 - promote));
      }
    };
    return { draw };
  });

  return <canvas ref={ref} className={`${styles.canvas} ${styles.wide}`} role="img" aria-label={alt} />;
}
