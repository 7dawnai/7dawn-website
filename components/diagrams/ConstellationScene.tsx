"use client";

import type { RefObject } from "react";
import { box, clamp, dashed, easeInOut, ink, line, smooth, text, useCanvasScene, type SceneFrame } from "./scene";
import styles from "./diagrams.module.css";

/*
 * Constellation design study, driven by scroll progress (0..1, four stages):
 * 0  the service region on the globe;
 * 1  candidate orbital planes, filtered to one inclination, replicated into a Walker pattern;
 * 2  satellites run; footprints and region coverage are computed live;
 * 3  coverage of three candidate designs compared, with the chosen one sent to review.
 * Orthographic projection with proper occlusion. Drag rotates the view.
 */

const D = Math.PI / 180;
type V = [number, number, number];

const REGION = { lat: [18, 46], lon: [92, 128] };
const VIEW_LON = 110 * D;
const BETA = 22 * D;
const ALT = 1.3;
const FOOT = 22 * D;
const INC = 55 * D;
const RAAN0 = 20 * D;
const CANDIDATES = [28, 41, 55, 70, 84, 98].map((v) => v * D);
const KEPT = 2;
const PLANS = [{ planes: 2, sats: 3 }, { planes: 3, sats: 4 }, { planes: 4, sats: 5 }];
const CHOSEN = 1;
const OMEGA = .2; // rad/s, visual orbital rate
// The traces span 1770° of orbital motion while the Earth turns 120° beneath
// the planes (≈ LEO ratio). For the chosen 3×4 Walker pattern that is an exact
// period: plane j lands on plane j+1 and every satellite on a neighbour's slot,
// so the live view and its trace stay in step indefinitely.
const TRACE_SPAN = 1770 * D;
const EARTH = (120 * D) / TRACE_SPAN;

type Plane = { raan: number; alpha: number; frac: number; inc: number; rejected: boolean };

const sph = (lat: number, lon: number): V => [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
const orbit = (inc: number, raan: number, u: number, k = ALT): V => {
  const cu = Math.cos(u), su = Math.sin(u), ci = Math.cos(inc), si = Math.sin(inc), co = Math.cos(raan), so = Math.sin(raan);
  return [k * (co * cu - so * su * ci), k * (so * cu + co * su * ci), k * su * si];
};
const satellites = (plan: { planes: number; sats: number }, u0: number) => {
  const out: { raan: number; u: number }[] = [];
  for (let j = 0; j < plan.planes; j++) for (let k = 0; k < plan.sats; k++) {
    out.push({ raan: RAAN0 + (j * 2 * Math.PI) / plan.planes - EARTH * u0, u: u0 + (k * 2 * Math.PI) / plan.sats + (j * 2 * Math.PI) / (plan.planes * plan.sats) });
  }
  return out;
};

const DEMAND: V[] = [];
for (let lat = 20; lat <= 44; lat += 4) for (let lon = 95; lon <= 125; lon += 5) DEMAND.push(sph(lat * D, lon * D));

function covered(plan: { planes: number; sats: number }, u0: number) {
  const cosF = Math.cos(FOOT);
  const subs = satellites(plan, u0).map((s) => orbit(INC, s.raan, s.u, 1));
  return DEMAND.map((d) => subs.some((s) => s[0] * d[0] + s[1] * d[1] + s[2] * d[2] > cosF));
}

export type ConstellationLabels = { region: string; candidates: string; coverage: string; plans: string[]; review: string };

export default function ConstellationScene({ progress, alt, labels }: { progress: RefObject<number>; alt: string; labels: ConstellationLabels }) {
  const ref = useCanvasScene(() => {
    const SAMPLES = 360;
    // Instantaneous coverage flickers as each satellite passes; plot a running
    // mean over ~80° of orbital motion so the designs can be compared at a glance.
    const traces = PLANS.map((plan) => {
      const raw = Array.from({ length: SAMPLES }, (_, i) => covered(plan, (i / SAMPLES) * TRACE_SPAN).filter(Boolean).length / DEMAND.length);
      const half = 8;
      return raw.map((_, i) => {
        let sum = 0;
        for (let k = -half; k <= half; k++) sum += raw[(i + k + SAMPLES) % SAMPLES];
        return sum / (half * 2 + 1);
      });
    });
    const traceMax = Math.max(...traces.flat(), .01) * 1.08;
    const ever = new Uint8Array(DEMAND.length);
    let dragLon = 0, dragBeta = 0, dragging = false;
    let simTime = 0; // seconds of simulated motion; runs from stage 2, rewinds before it

    const draw = ({ ctx, w, h, t, dt, still, mono, sans }: SceneFrame) => {
      const P = still ? 1 : clamp(progress.current ?? 1);
      const st = P * 4;
      const p1 = clamp(st - 1), p2 = clamp(st - 2), p3 = clamp(st - 3);
      const time = still ? 2.2 : t;
      if (still) simTime = 14;
      else if (st >= 2) simTime += dt;
      else simTime *= Math.exp(-dt * 3);

      if (!dragging) { const k = Math.exp(-dt * 1.6); dragLon *= k; dragBeta *= k; }
      const lonV = VIEW_LON + (still ? 0 : 12 * D * Math.sin(time * .06)) + dragLon;
      const beta = clamp(BETA + dragBeta, -10 * D, 50 * D);
      const cb = Math.cos(beta), sb = Math.sin(beta), cl = Math.cos(lonV), sl = Math.sin(lonV);

      const R = Math.min(w * .26, h * .27);
      const cx = w * .5, cy = h * .4;
      const view = (p: V): V => {
        const x1 = cl * p[0] + sl * p[1], y1 = -sl * p[0] + cl * p[1];
        return [cb * x1 + sb * p[2], y1, -sb * x1 + cb * p[2]];
      };
      const sx = (v: V) => cx + R * v[1];
      const sy = (v: V) => cy - R * v[2];
      const hidden = (v: V) => v[0] < 0 && v[1] * v[1] + v[2] * v[2] < 1;

      // Draws a sampled curve, split by visibility. pass 0 = behind the globe, pass 1 = in front.
      const curve = (sample: (k: number) => V, n: number, pass: 0 | 1, alpha: number, onSurface = false) => {
        ctx.strokeStyle = ink(pass === 0 ? alpha * .32 : alpha);
        ctx.beginPath();
        let open = false;
        for (let i = 0; i <= n; i++) {
          const v = view(sample(i / n));
          const front = onSurface ? v[0] > 0 : !hidden(v) && v[0] >= 0;
          const back = !onSurface && !hidden(v) && v[0] < 0;
          const want = pass === 1 ? front : back;
          if (want) { if (open) ctx.lineTo(sx(v), sy(v)); else { ctx.moveTo(sx(v), sy(v)); open = true; } }
          else open = false;
        }
        ctx.stroke();
      };

      // Stage values.
      const regionEmph = 1 - smooth((st - .85) / .5);
      const appear = (j: number) => smooth((p1 - j * .055) / .22);
      const reject = smooth((p1 - .48) / .22);
      const rejectedFade = (1 - .82 * reject) * (1 - smooth(p2 / .3));
      const replicate = easeInOut((p1 - .7) / .3);
      const satAlpha = smooth(p2 / .22);
      if (st < 2) ever.fill(0);

      // Orbital motion; the Earth turns slowly beneath the planes.
      const u0 = simTime * OMEGA;
      const drift = EARTH * u0;

      // Rejected candidates first, then the kept plane and its Walker copies.
      const planes: Plane[] = [];
      if (p1 > 0) {
        CANDIDATES.forEach((inc, j) => { if (j !== KEPT) planes.push({ raan: RAAN0 - drift, alpha: .42 * rejectedFade, frac: appear(j), inc, rejected: true }); });
        planes.push({ raan: RAAN0 - drift, alpha: .62, frac: appear(KEPT), inc: INC, rejected: false });
        if (replicate > 0) for (let j = 1; j < 3; j++) planes.push({ raan: RAAN0 - drift + replicate * j * (2 * Math.PI / 3), alpha: .62 * smooth(replicate * 4), frac: 1, inc: INC, rejected: false });
      }
      const orbitCurve = (pl: Plane) => (k: number) => orbit(pl.inc, pl.raan, -Math.PI / 2 + k * pl.frac * 2 * Math.PI);

      // Satellites of the chosen plan.
      const sats = satellites(PLANS[CHOSEN], u0).map((s) => ({ ...s, v: view(orbit(INC, s.raan, s.u)) }));
      const now = satAlpha > 0 ? covered(PLANS[CHOSEN], u0) : null;
      if (now && st >= 2) now.forEach((c, i) => { if (c) ever[i] = 1; });

      ctx.lineWidth = 1;
      // 1. behind the globe
      planes.forEach((pl) => { if (pl.frac > 0 && pl.alpha > .005) curve(orbitCurve(pl), 160, 0, pl.alpha); });
      if (satAlpha > 0) sats.forEach((s) => { if (s.v[0] < 0 && !hidden(s.v)) box(ctx, sx(s.v), sy(s.v), 3, .35 * satAlpha); });

      // 2. globe body
      const g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
      g.addColorStop(0, "#23262c");
      g.addColorStop(1, "#191b20");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink(.5);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

      // 3. graticule
      for (let lat = -60; lat <= 60; lat += 30) curve((k) => sph(lat * D, k * 2 * Math.PI), 90, 1, lat === 0 ? .16 : .09, true);
      for (let lon = 0; lon < 360; lon += 30) curve((k) => sph((-90 + k * 180) * D, lon * D), 60, 1, .09, true);

      // 4. service region and demand points
      const [la0, la1] = REGION.lat.map((v) => v * D), [lo0, lo1] = REGION.lon.map((v) => v * D);
      const edge = (k: number): V => {
        const q = k * 4, s = q % 1, side = Math.min(3, Math.floor(q));
        if (side === 0) return sph(la0, lo0 + (lo1 - lo0) * s);
        if (side === 1) return sph(la0 + (la1 - la0) * s, lo1);
        if (side === 2) return sph(la1, lo1 - (lo1 - lo0) * s);
        return sph(la1 - (la1 - la0) * s, lo0);
      };
      curve(edge, 160, 1, .45 + .45 * regionEmph, true);
      DEMAND.forEach((d, i) => {
        const v = view(d);
        if (v[0] <= 0) return;
        const on = now ? now[i] : false;
        const a = on ? .95 * satAlpha + .3 : ever[i] ? .6 : .26 + .2 * regionEmph;
        box(ctx, sx(v), sy(v), on ? 2.6 : 1.8, a);
      });

      // 5. footprints
      if (satAlpha > 0) sats.forEach((s) => {
        const n = orbit(INC, s.raan, s.u, 1);
        const e1x = -n[1], e1y = n[0];
        const len = Math.hypot(e1x, e1y) || 1;
        const e1: V = [e1x / len, e1y / len, 0];
        const e2: V = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
        const c = Math.cos(FOOT), sn = Math.sin(FOOT);
        curve((k) => {
          const a = k * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
          return [c * n[0] + sn * (ca * e1[0] + sa * e2[0]), c * n[1] + sn * (ca * e1[1] + sa * e2[1]), c * n[2] + sn * (ca * e1[2] + sa * e2[2])];
        }, 40, 1, .2 * satAlpha, true);
      });

      // 6. in front of the globe
      planes.forEach((pl) => {
        if (pl.frac <= 0 || pl.alpha <= .005) return;
        if (pl.rejected && reject > .5) dashed(ctx, [2, 4], () => curve(orbitCurve(pl), 160, 1, pl.alpha));
        else curve(orbitCurve(pl), 160, 1, pl.alpha);
      });
      if (satAlpha > 0) sats.forEach((s) => {
        if (hidden(s.v) || s.v[0] < 0) return;
        for (let k = 1; k <= 7; k++) {
          const a = view(orbit(INC, s.raan, s.u - (k - 1) * .045)), b = view(orbit(INC, s.raan, s.u - k * .045));
          if (hidden(b)) break;
          line(ctx, sx(a), sy(a), sx(b), sy(b), .5 * (1 - k / 8) * satAlpha);
        }
        box(ctx, sx(s.v), sy(s.v), 4.5, .95 * satAlpha);
      });

      // 7. labels on the globe
      if (regionEmph > .01) {
        const v = view(sph(la1, lo0));
        const ax = sx(v), ay = sy(v), lx = Math.max(56, ax - 64), ly = ay - 26;
        ctx.strokeStyle = ink(.4 * regionEmph);
        ctx.beginPath(); ctx.moveTo(ax - 2, ay - 2); ctx.lineTo(ax - 14, ly); ctx.lineTo(lx, ly); ctx.stroke();
        text(ctx, labels.region, lx - 6, ly + 3.5, { font: sans, size: 11, alpha: .85 * regionEmph, align: "right" });
      }
      const candLabel = smooth(p1 / .12) * (1 - smooth((p1 - .46) / .12));
      if (candLabel > .01) {
        // All candidate planes share a node line; label the node they converge on.
        const a = view(orbit(INC, RAAN0 - drift, Math.PI)), b = view(orbit(INC, RAAN0 - drift, 0));
        const v = sx(a) > sx(b) ? a : b;
        ctx.strokeStyle = ink(.4 * candLabel);
        ctx.beginPath(); ctx.moveTo(sx(v) + 5, sy(v)); ctx.lineTo(sx(v) + 18, sy(v) - 14); ctx.lineTo(sx(v) + 30, sy(v) - 14); ctx.stroke();
        text(ctx, labels.candidates, sx(v) + 36, sy(v) - 10.5, { font: sans, size: 11, alpha: .85 * candLabel });
      }
      const incLabel = smooth((p1 - .5) / .1) * (1 - smooth((p1 - .9) / .1));
      if (incLabel > .01) {
        const v = view(orbit(INC, RAAN0, Math.PI / 2));
        text(ctx, "i = 55°", sx(v) + 12, sy(v) - 4, { font: mono, size: 10, alpha: .8 * incLabel });
      }

      // 8. coverage: the chosen plan's trace grows as it is computed, then
      //    shrinks into the middle row as the other two designs join it.
      const left = w * .09, right = w * .91;
      const top = h * .79, bottom = h * .97;
      const rowH = (bottom - top) / 3;
      const traceAlpha = smooth((p2 - .1) / .3);
      if (traceAlpha > 0) {
        const wide = w > 480;
        const tl = left + (wide ? 64 : 50), tr = right - (wide ? 150 : 10);
        const reveal = smooth((p2 - .15) / .6);
        const cursor = (((u0 % TRACE_SPAN) + TRACE_SPAN) % TRACE_SPAN) / TRACE_SPAN;
        const compare = smooth(p3 / .35);
        const highlight = smooth((p3 - .5) / .25);
        PLANS.forEach((plan, k) => {
          const isChosen = k === CHOSEN;
          const rowAlpha = isChosen ? traceAlpha : smooth((p3 - .12 - (k ? .08 : 0)) / .3);
          if (rowAlpha <= 0) return;
          const rowBase = top + rowH * (k + 1) - 3, rowAmp = rowH * .7;
          const y0 = isChosen ? rowBase + (bottom - 3 - rowBase) * (1 - compare) : rowBase;
          const amp = isChosen ? rowAmp + ((bottom - top) * .78 - rowAmp) * (1 - compare) : rowAmp;
          const emph = isChosen ? 1 : 1 - .45 * highlight;
          const labelY = y0 - Math.min(amp, rowAmp) * .32;
          if (isChosen && compare < .5) text(ctx, labels.coverage, left, labelY, { font: sans, size: 10, alpha: .55 * rowAlpha * (1 - compare * 2) });
          else text(ctx, labels.plans[k], left, labelY, { font: sans, size: 10, alpha: (isChosen ? .55 + .4 * highlight : .5 * emph) * rowAlpha * (isChosen ? compare * 2 - 1 : 1) });
          dashed(ctx, [1, 3], () => line(ctx, tl, Math.round(y0) + .5, tr, Math.round(y0) + .5, .14 * rowAlpha));
          const trace = traces[k];
          const n = Math.max(2, Math.floor(trace.length * (isChosen ? reveal : 1)));
          ctx.beginPath();
          for (let i = 0; i < n; i++) {
            const x = tl + (i / (trace.length - 1)) * (tr - tl), y = y0 - (trace[i] / traceMax) * amp;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          }
          ctx.strokeStyle = ink((isChosen ? .72 + .23 * highlight : .5 * emph) * rowAlpha);
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.lineTo(tl + ((n - 1) / (trace.length - 1)) * (tr - tl), y0);
          ctx.lineTo(tl, y0);
          ctx.closePath();
          ctx.fillStyle = ink((isChosen ? .09 + .06 * highlight : .05 * emph) * rowAlpha);
          ctx.fill();
          if (isChosen && !still && reveal >= 1 && p3 < .4) {
            const x = tl + cursor * (tr - tl), i = Math.round(cursor * (trace.length - 1));
            line(ctx, x, y0 - amp - 3, x, y0 + 2, .3 * rowAlpha * (1 - p3 / .4));
            box(ctx, x, y0 - (trace[i] / traceMax) * amp, 4, .95 * rowAlpha * (1 - p3 / .4));
          }
          if (wide && compare > 0) {
            // Walker notation: planes × satellites per plane.
            text(ctx, `${plan.planes}×${plan.sats}`, tr + 16, labelY, { font: mono, size: 10, alpha: (isChosen ? .8 : .45 * emph) * rowAlpha * compare });
          }
          if (wide && isChosen && highlight > 0) {
            text(ctx, labels.review, right, labelY, { font: sans, size: 10, alpha: .9 * highlight, align: "right" });
            ctx.font = `400 10px ${sans}`;
            const tw = ctx.measureText(labels.review).width;
            const kx = right - tw - 11, ky = labelY - 3.5;
            ctx.strokeStyle = ink(.9 * highlight);
            ctx.beginPath(); ctx.moveTo(kx - 3.5, ky); ctx.lineTo(kx - 1, ky + 2.5); ctx.lineTo(kx + 3.5, ky - 3); ctx.stroke();
          }
        });
        if (wide && compare < 1) text(ctx, "STK", right, bottom - 3 - (bottom - top) * .78 * .32 * (1 - compare) - 2, { font: mono, size: 9.5, alpha: .45 * traceAlpha * (1 - compare), align: "right", tracking: .6 });
      }
    };
    return {
      draw,
      drag: (dx, dy) => { dragging = true; dragLon -= dx * .006; dragBeta += dy * .004; },
      release: () => { dragging = false; },
    };
  });

  return <canvas ref={ref} className={`${styles.canvas} ${styles.story} ${styles.grab}`} role="img" aria-label={alt} />;
}
