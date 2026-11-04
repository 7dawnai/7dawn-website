"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import styles from "./HomeContent.module.css";

export default function FilmPlayer({
  src, poster, title, duration, playLabel, resumeLabel, replayLabel, pauseLabel, errorLabel, openLabel,
}: {
  src: string;
  poster: string;
  title: string;
  duration: string;
  playLabel: string;
  resumeLabel: string;
  replayLabel: string;
  pauseLabel: string;
  errorLabel: string;
  openLabel: string;
}) {
  const [active, setActive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const cover = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (active) {
      video.current?.focus({ preventScroll: true });
      video.current?.play().catch(() => { returnFocus.current = document.activeElement === video.current; setActive(false); });
    } else if (returnFocus.current) {
      cover.current?.focus({ preventScroll: true });
      returnFocus.current = false;
    }
  }, [active]);

  const showCover = () => {
    returnFocus.current = video.current?.parentElement?.contains(document.activeElement) ?? false;
    if (document.fullscreenElement === video.current) void document.exitFullscreen();
    setActive(false);
  };
  const label = ended ? replayLabel : loaded ? resumeLabel : playLabel;

  return (
    <div className={styles.film}>
      {loaded && (
        <video
          ref={video}
          src={src}
          poster={poster}
          controls
          hidden={!active}
          playsInline
          tabIndex={0}
          aria-label={title}
          onError={() => { setFailed(true); showCover(); }}
          onPause={(event) => { if (!event.currentTarget.seeking) showCover(); }}
          onEnded={() => { setEnded(true); showCover(); }}
          onPlay={() => {
            setActive(true);
            document.querySelectorAll("video").forEach((other) => {
              if (other !== video.current) other.pause();
            });
          }}
        />
      )}
      {active && <button type="button" className={`${styles.filmControls} ${styles.filmPause}`} onClick={() => video.current?.pause()}>
        <span className={styles.playIcon} aria-hidden="true">Ⅱ</span><span>{pauseLabel}</span><span className={styles.duration}>{duration}</span>
      </button>}
      {!active && (
        <button ref={cover} className={styles.filmButton} onClick={() => {
          if (ended && video.current) video.current.currentTime = 0;
          setEnded(false);
          setLoaded(true);
          setActive(true);
        }} aria-label={`${label}：${title}`}>
          <Image src={poster} alt="" width={1280} height={720} sizes="(max-width: 760px) 100vw, 50vw" />
          <span className={styles.filmControls}>
            <span className={styles.playIcon} aria-hidden="true">▶</span>
            <span>{label}</span>
            <span className={styles.duration}>{duration}</span>
          </span>
        </button>
      )}
      {failed && <p className={styles.mediaError} role="alert">{errorLabel} <a href={src}>{openLabel}</a></p>}
    </div>
  );
}
