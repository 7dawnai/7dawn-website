"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import styles from "../HomeContent.module.css";

export default function Instrument({ children, title, caption, hint, resting, inspecting, number }: {
  children: ReactNode; title: string; caption: string; hint: string; resting: string; inspecting: string; number: string;
}) {
  const root = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState(false);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => { el.dataset.visible = String(entry.isIntersecting); }, { threshold: .15 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const active = selected || hovered;
  return (
    <figure ref={root} className={`iso ${styles.instrument}`} data-active={active}>
      <div className={styles.instrumentHeading}><span>FIG. {number}</span><span>{title}</span></div>
      <button type="button" className={styles.instrumentStage} aria-label={`${title} — ${hint}`} aria-pressed={selected}
        onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}
        onClick={() => setSelected(!selected)} onKeyDown={(event) => { if (event.key === "Escape") { setSelected(false); setHovered(false); } }}>
        {children}
      </button>
      <div className={styles.instrumentReadout}><span>{hint}</span><span>{active ? inspecting : resting}<i aria-hidden="true" /></span></div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
