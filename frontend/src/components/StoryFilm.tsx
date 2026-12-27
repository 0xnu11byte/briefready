"use client";

import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";
import styles from "./StoryFilm.module.css";

export function StoryFilm({ trySample }: { trySample?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const fromLink = () => {
      if (location.hash === "#cafe-film") setOpen(true);
    };
    fromLink();
    window.addEventListener("hashchange", fromLink);
    return () => window.removeEventListener("hashchange", fromLink);
  }, []);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  return (
    <>
      <button type="button" aria-haspopup="dialog" className={styles.watch}
        onClick={() => setOpen(true)}>
        <Play fill="currentColor" size={14} aria-hidden />
        Watch the café story <span>1:30</span>
      </button>
      {open && (
        <dialog ref={dialog} className={styles.frame} aria-labelledby="film-name"
          onClose={() => {
            setOpen(false);
            if (location.hash === "#cafe-film")
              history.replaceState(history.state, "", location.pathname + location.search);
          }}>
          <div className={styles.bar}>
            <strong id="film-name">A Table for Two</strong>
            <button aria-label="Close film" type="button" onClick={() => dialog.current?.close()}>
              <X size={20} />
            </button>
          </div>
          <video aria-label="How Meera and Kabir agree on a café website" controls
            playsInline preload="metadata" poster="/cafe-poster.webp" src="/cafe-story.mp4">
            <track kind="captions" srcLang="en" label="English" src="/cafe-story.vtt" />
          </video>
          <div className={styles.bar}>
            <a href="/cafe-story.mp4" download>Download video</a>
            {trySample && <button type="button" onClick={() => {
              dialog.current?.close();
              trySample();
            }}>Try the café example</button>}
          </div>
        </dialog>
      )}
    </>
  );
}
