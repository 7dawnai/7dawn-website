"use client";

import { clamp, ink, text, useCanvasScene, type SceneFrame } from "./scene";
import styles from "./diagrams.module.css";

/*
 * Three backgrounds converge into one body of work. Each bundle keeps the
 * line character of its field — signal curves for model training, 45° routed
 * traces for EDA, orbital arcs for aerospace — and the three interleave into
 * a single parallel bundle. Lines near the pointer brighten and part slightly.
 */

const PER = 5;

export default function LineageDiagram({ alt, sources, target }: { alt: string; sources: string[]; target: string }) {
  const ref = useCanvasScene(() => {
    let px = -999, py = -999, presence = 0;

    const draw = ({ ctx, w, h, t, dt, pointer, still, sans }: SceneFrame) => {
      const xs = w * .03, xm0 = w * .4, xm1 = w * .72, xe = w * .97;
      const band = [h * .2, h * .5, h * .8];
      const s = Math.max(5, h * .016);
      const merged = s * .82;
      const total = PER * 3;
      presence = still ? (pointer.inside ? 1 : 0) : clamp(presence + (pointer.inside ? 1 : -1) * dt * 4);
      if (pointer.inside) { px = pointer.x; py = pointer.y; }
      const time = still ? 0 : t;

      const shape = (b: number, i: number, x: number) => {
        const base = band[b] + (i - (PER - 1) / 2) * s;
        if (b === 0) {
          const env = clamp((x - xs) / (w * .06));
          return base + Math.sin((x / (w * .1)) * Math.PI * 2 - time * .9 + i * .55) * s * 1.05 * env;
        }
        if (b === 1) {
          // Routed traces: 45° jogs at staggered positions.
          const jogs: [number, number][] = [[w * .1 + i * s * .9, s * 1.6], [w * .2 - i * s * .7, -s * 2.4], [w * .3 + i * s * .5, s * 1.2]];
          let y = base;
          for (const [at, d] of jogs) y += clamp((x - at) / Math.abs(d)) * d;
          return y;
        }
        // Orbital arcs: nested domes.
        const lift = h * (.085 + i * .012);
        const xc = w * .2, rad = w * .15;
        return base - lift * Math.exp(-(((x - xc) / rad) ** 2)) + lift * .25;
      };
      const finalY = (b: number, i: number) => h * .5 + ((i * 3 + b) - (total - 1) / 2) * merged;
      const yAt = (b: number, i: number, x: number) => {
        const k = clamp((x - xm0) / (xm1 - xm0));
        const m = k * k * k * (k * (k * 6 - 15) + 10);
        let y = shape(b, i, x) * (1 - m) + finalY(b, i) * m;
        if (presence > 0) {
          const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
          y += Math.sign(dy || 1) * 7 * presence * Math.exp(-d2 / 1800);
        }
        return y;
      };
      const alphaAt = (x: number) => {
        const tail = x > xm1 ? 1 - ((x - xm1) / (xe - xm1)) ** 1.6 : 1;
        const head = clamp((x - xs) / (w * .05));
        return (.2 + .16 * clamp((x - xm0) / (xm1 - xm0))) * tail * head;
      };

      const stepX = 3;
      const gradient = ctx.createLinearGradient(xs, 0, xe, 0);
      for (let k = 0; k <= 12; k++) gradient.addColorStop(k / 12, ink(alphaAt(xs + (k / 12) * (xe - xs))));
      for (let b = 0; b < 3; b++) for (let i = 0; i < PER; i++) {
        const pts: number[] = [];
        for (let x = xs; x <= xe; x += stepX) pts.push(x, yAt(b, i, x));
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
        ctx.stroke();
        if (presence > 0) {
          for (let k = 2; k < pts.length; k += 2) {
            const d2 = (pts[k] - px) ** 2 + (pts[k + 1] - py) ** 2;
            if (d2 > 9000) continue;
            ctx.strokeStyle = ink(.55 * presence * Math.exp(-d2 / 2600));
            ctx.beginPath(); ctx.moveTo(pts[k - 2], pts[k - 1]); ctx.lineTo(pts[k], pts[k + 1]); ctx.stroke();
          }
        }
        // Vias on routed traces.
        if (b === 1 && i % 2 === 0) {
          [w * .1 + i * s * .9, w * .2 - i * s * .7].forEach((at) => {
            const y = yAt(b, i, at);
            ctx.strokeStyle = ink(.4);
            ctx.strokeRect(at - 2, y - 2, 4, 4);
          });
        }
        // Signals travelling along each line.
        if (!still) for (let n = 0; n < 2; n++) {
          const u = ((time * .045 + n * .5 + (b * PER + i) * .137) % 1);
          const x = xs + u * (xe - xs);
          const y = yAt(b, i, x);
          const a = alphaAt(x) * 2.6;
          ctx.fillStyle = ink(a);
          ctx.fillRect(x - 1, y - 1, 2, 2);
          ctx.strokeStyle = ink(a * .35);
          ctx.beginPath(); ctx.moveTo(x - 1, y);
          for (let k = 1; k <= 6; k++) { const tx = x - k * 3; ctx.lineTo(tx, yAt(b, i, tx)); }
          ctx.stroke();
        }
      }
      // A satellite on the outermost arc.
      const sx = w * (.07 + ((time * .02) % 1) * .26);
      const sy = yAt(2, PER - 1, sx);
      ctx.fillStyle = ink(.9 * clamp((sx - xs) / (w * .05)) * (1 - clamp((sx - w * .3) / (w * .03))));
      ctx.fillRect(sx - 2, sy - 2, 4, 4);

      sources.forEach((label, b) => text(ctx, label, xs, b === 2 ? band[b] + s * (PER / 2) + 20 : band[b] - s * (PER / 2) - 14, { font: sans, size: 11, alpha: .55 }));
      text(ctx, target, xe - 4, h * .5 - (total / 2) * merged - 14, { font: sans, size: 11, alpha: .55, align: "right" });
    };
    return { draw };
  });

  return <canvas ref={ref} className={`${styles.canvas} ${styles.lineage}`} role="img" aria-label={alt} />;
}
