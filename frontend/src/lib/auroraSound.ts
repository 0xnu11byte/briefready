import { useEffect, useState, useRef, useCallback } from "react";

export function useAuroraSound() {
  const [sound, enable] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const enabled = useRef(false);
  const ping = useCallback(() => {
    if (!enabled.current || document.hidden) return;
    const player = (audio.current ??= new Audio("/droplet.wav"));
    player.volume = 0.25;
    if (!player.paused) return;
    player.currentTime = 0;
    void player.play().catch(() => {
      /* Browsers can block output until interaction. */
    });
  }, []);
  useEffect(() => {
    try {
      enabled.current = localStorage.getItem("br-sound") === "on";
      enable(enabled.current);
    } catch {}
    const stop = () => {
      if (document.hidden) audio.current?.pause();
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      audio.current?.pause();
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);
  function toggleSound() {
    enabled.current = !enabled.current;
    enable(enabled.current);
    try {
      localStorage.setItem("br-sound", enabled.current ? "on" : "off");
    } catch {}
    if (enabled.current) ping();
    else audio.current?.pause();
  }
  return { sound, toggleSound, ping };
}
