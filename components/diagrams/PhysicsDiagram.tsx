"use client";

import { box, clamp, dashed, ink, line, text, useCanvasScene, type SceneFrame } from "./scene";
import styles from "./diagrams.module.css";

/*
 * Physical response prediction on a tapered cantilever. The deflection and
 * bending stress come from Euler–Bernoulli beam theory, integrated numerically
 * for the current load position. Shading is stress magnitude; the curve below
 * is predicted tip deflection against load position, with a few points marked
 * as solver checks. The pointer moves the load.
 */

const SAMPLES = 96;
const NX = 30, NY = 6;
const TAPER = .44;
const A_MIN = .22;

const height = (x: number) => 1 - (1 - TAPER) * x; // normalised section height
function solve(a: number) {
  const theta = new Float64Array(SAMPLES + 1), v = new Float64Array(SAMPLES + 1);
  const dx = 1 / SAMPLES;
  const kappa = (x: number) => Math.max(0, a - x) / height(x) ** 3;
  for (let i = 1; i <= SAMPLES; i++) {
    const x0 = (i - 1) * dx, x1 = i * dx;
    theta[i] = theta[i - 1] + .5 * (kappa(x0) + kappa(x1)) * dx;
    v[i] = v[i - 1] + .5 * (theta[i - 1] + theta[i]) * dx;
  }
  return { theta, v };
}
const sample = (arr: Float64Array, x: number) => {
  const f = clamp(x) * SAMPLES, i = Math.min(SAMPLES - 1, Math.floor(f)), k = f - i;
  return arr[i] * (1 - k) + arr[i + 1] * k;
};
// |σ| ∝ M·y / I with I ∝ h³ and y ∝ η·h.
const stress = (a: number, x: number, eta: number) => (Math.max(0, a - x) * Math.abs(eta)) / height(x) ** 2;

export default function PhysicsDiagram({ alt, predictLabel, verifyLabel }: { alt: string; predictLabel: string; verifyLabel: string }) {
  const ref = useCanvasScene(() => {
    const tipMax = solve(1).v[SAMPLES];
    let stressRef = 0;
    for (let i = 0; i <= 50; i++) stressRef = Math.max(stressRef, stress(1, i / 50, .5));
    const curve: number[] = [];
    for (let i = 0; i <= 60; i++) { const a = A_MIN + (1 - A_MIN) * (i / 60); curve.push(a, solve(a).v[SAMPLES] / tipMax); }
    const checks = [.4, .58, .76, .94].map((a, i) => [a, solve(a).v[SAMPLES] / tipMax * (1 + [.03, -.025, .02, -.015][i])]);

    let a = .7, vel = 0;

    const draw = ({ ctx, w, h, t, dt, pointer, still, mono, sans }: SceneFrame) => {
      const wallX = w * .13, tipX = w * .88;
      const cy = h * .33, h0 = h * .17;
      const len = tipX - wallX;
      const gx = (x: number) => wallX + x * len;
      const sag = h * .15;

      const inside = pointer.inside && pointer.y < h * .62;
      const target = inside ? clamp((pointer.x - wallX) / len, A_MIN, 1) : still ? .78 : .61 + .37 * Math.sin(t * .48);
      if (still) { a = target; vel = 0; }
      else {
        // Lightly damped spring so the structure settles like a structure.
        const k = 70, c = 11;
        vel += (k * (target - a) - c * vel) * dt;
        a = clamp(a + vel * dt, A_MIN - .02, 1.02);
      }
      const { theta, v } = solve(a);
      const node = (x: number, eta: number): [number, number] => {
        const s = eta * h0 * height(x);
        const th = sample(theta, x) / tipMax * sag / len;
        return [gx(x) - s * th, cy + sample(v, x) / tipMax * sag + s];
      };

      // Fixed support.
      const wallTop = cy - h0 * .85, wallBottom = cy + h0 * .85;
      line(ctx, wallX - .5, wallTop, wallX - .5, wallBottom, .6);
      for (let y = wallTop + 2; y < wallBottom; y += 6) line(ctx, wallX - 1, y, wallX - 7, y + 6, .26);

      // Undeformed outline.
      dashed(ctx, [2, 4], () => {
        ctx.strokeStyle = ink(.16);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx(0), cy - h0 / 2); ctx.lineTo(gx(1), cy - h0 * TAPER / 2);
        ctx.lineTo(gx(1), cy + h0 * TAPER / 2); ctx.lineTo(gx(0), cy + h0 / 2);
        ctx.stroke();
      });

      // Deformed mesh, shaded by stress magnitude.
      const grid: [number, number][][] = [];
      for (let i = 0; i <= NX; i++) { grid.push([]); for (let j = 0; j <= NY; j++) grid[i].push(node(i / NX, j / NY - .5)); }
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
        const r = stress(a, (i + .5) / NX, (j + .5) / NY - .5) / stressRef;
        ctx.fillStyle = ink(.02 + .78 * Math.pow(clamp(r), 1.35));
        ctx.beginPath();
        ctx.moveTo(...grid[i][j]); ctx.lineTo(...grid[i + 1][j]); ctx.lineTo(...grid[i + 1][j + 1]); ctx.lineTo(...grid[i][j + 1]);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = ink(.07);
      ctx.lineWidth = .7;
      ctx.beginPath();
      for (let i = 1; i < NX; i++) { ctx.moveTo(...grid[i][0]); for (let j = 1; j <= NY; j++) ctx.lineTo(...grid[i][j]); }
      for (let j = 1; j < NY; j++) { ctx.moveTo(...grid[0][j]); for (let i = 1; i <= NX; i++) ctx.lineTo(...grid[i][j]); }
      ctx.stroke();
      ctx.strokeStyle = ink(.75);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(...grid[0][0]);
      for (let i = 1; i <= NX; i++) ctx.lineTo(...grid[i][0]);
      for (let j = 1; j <= NY; j++) ctx.lineTo(...grid[NX][j]);
      for (let i = NX - 1; i >= 0; i--) ctx.lineTo(...grid[i][NY]);
      ctx.stroke();

      // Load: track, handle and arrow.
      const trackY = h * .07;
      const ax = gx(clamp(a, A_MIN, 1));
      line(ctx, gx(A_MIN), trackY + .5, gx(1), trackY + .5, .16);
      for (let k = 0; k <= 4; k++) { const x = Math.round(gx(A_MIN + (1 - A_MIN) * k / 4)) + .5; line(ctx, x, trackY - 2, x, trackY + 3, .2); }
      box(ctx, ax, trackY + .5, 6, .95);
      const [lx, ly] = node(clamp(a, 0, 1), -.5);
      dashed(ctx, [1, 3], () => line(ctx, ax, trackY + 5, lx, ly - 26, .26));
      line(ctx, lx, ly - 26, lx, ly - 3, .95);
      ctx.fillStyle = ink(.95);
      ctx.beginPath(); ctx.moveTo(lx, ly - 2); ctx.lineTo(lx - 3.5, ly - 8); ctx.lineTo(lx + 3.5, ly - 8); ctx.closePath(); ctx.fill();
      text(ctx, "F", lx + 6, ly - 18, { font: mono, size: 10, alpha: .65 });

      // Response curve: predicted tip deflection vs. load position.
      const cTop = h * .7, cBottom = h * .9;
      const cy2 = (d: number) => cBottom - d * (cBottom - cTop);
      line(ctx, gx(A_MIN), Math.round(cBottom) + .5, gx(1), Math.round(cBottom) + .5, .18);
      ctx.strokeStyle = ink(.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < curve.length; i += 2) { const x = gx(curve[i]), y = cy2(curve[i + 1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      checks.forEach(([ca, cd]) => box(ctx, gx(ca), cy2(cd), 6, 0, .7));
      const current = solve(clamp(a, A_MIN, 1)).v[SAMPLES] / tipMax;
      dashed(ctx, [1, 3], () => line(ctx, ax, grid[Math.round(clamp(a) * NX)][NY][1] + 6, ax, cy2(current) - 5, .16));
      ctx.fillStyle = ink(1);
      ctx.beginPath(); ctx.arc(ax, cy2(current), 2.6, 0, Math.PI * 2); ctx.fill();
      text(ctx, "δ", gx(A_MIN) - 12, cTop + 4, { font: mono, size: 10, alpha: .45 });

      // Legend.
      const legendY = h * .64;
      line(ctx, gx(A_MIN), legendY - 3.5, gx(A_MIN) + 12, legendY - 3.5, .55);
      text(ctx, predictLabel, gx(A_MIN) + 18, legendY, { font: sans, size: 9.5, alpha: .45 });
      const off = gx(A_MIN) + 30 + ctx.measureText(predictLabel).width;
      box(ctx, off, legendY - 3.5, 6, 0, .7);
      text(ctx, verifyLabel, off + 8, legendY, { font: sans, size: 9.5, alpha: .45 });
    };
    return { draw };
  });

  return <canvas ref={ref} className={`${styles.canvas} ${styles.card} ${styles.slide}`} role="img" aria-label={alt} />;
}
