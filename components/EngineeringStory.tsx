"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import ConstellationScene, { type ConstellationLabels } from "./diagrams/ConstellationScene";
import styles from "./HomeContent.module.css";

export default function EngineeringStory() {
  const t = useTranslations("home.story");
  const root = useRef<HTMLElement>(null);
  const progress = useRef(1);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const desktop = window.matchMedia("(min-width: 1000px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const value = desktop.matches ? Math.max(0, Math.min(1, (88 - rect.top) / (rect.height - window.innerHeight + 88))) : 1;
      progress.current = value;
      el.style.setProperty("--journey", String(value));
      setStage(Math.min(3, Math.floor(value * 4)));
    };
    const requestUpdate = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    desktop.addEventListener("change", requestUpdate);
    const observer = new ResizeObserver(requestUpdate);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      desktop.removeEventListener("change", requestUpdate);
    };
  }, []);

  const jumpTo = (index: number) => {
    const el = root.current;
    if (!el) return;
    const distance = el.offsetHeight - window.innerHeight + 88;
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 88 + distance * (index / 4 + .1), behavior: "smooth" });
  };

  return (
    <section ref={root} id="workflow" className={styles.story} data-stage={stage} aria-labelledby="workflow-title">
      <div className={styles.storySticky}>
        <div className={styles.storyHeader}>
          <p className={styles.eyebrow}>01 / ENGINEERING, IN MOTION</p>
          <h2 id="workflow-title">{t("title")}<br /><span>{t("titleEnd")}</span></h2>
          <p>{t("lead")}</p>
        </div>
        <div className={styles.storyBody}>
          <ol className={styles.storySteps}>
            {[0, 1, 2, 3].map((i) => (
              <li key={i} data-active={stage === i}>
                <span className={styles.stepNumber}>0{i + 1}</span>
                <div>
                  <button type="button" onClick={() => jumpTo(i)} aria-current={stage === i ? "step" : undefined}>{t(`steps.${i}.title`)}</button>
                  <h3 className={styles.staticStepTitle}>{t(`steps.${i}.title`)}</h3>
                  <p>{t(`steps.${i}.description`)}</p>
                </div>
              </li>
            ))}
          </ol>
          <figure className={styles.engineeringFigure}>
            <ConstellationScene progress={progress} alt={t("figureAlt")} labels={t.raw("labels") as ConstellationLabels} />
            <div className={styles.storyProgress} aria-hidden="true"><span /></div>
            <figcaption>{t("caption")}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
