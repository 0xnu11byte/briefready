"use client";
import { useEffect, useRef } from "react";

// Procedural lights only. Keep the reading surface still, including on touch devices.
export function Sky({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current,
      ctx = c?.getContext("2d");
    if (!ctx || !c || paused) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sparks = Array.from({ length: 100 }, () => [
      Math.random(),
      Math.random(),
      Math.random(),
      Math.random() * 6.28,
    ]);
    let frame = 0,
      last = 0,
      w = 0,
      h = 0;
    function size() {
      w = innerWidth;
      h = innerHeight;
      c!.width = w;
      c!.height = h;
    }
    function draw(ms: number) {
      frame = requestAnimationFrame(draw);
      if (ms - last < 41) return;
      last = ms;
      const t = ms / 1000,
        g = ctx!;
      g.clearRect(0, 0, w, h);
      for (const [x, y, s, phase] of sparks) {
        const fire = x < 0.23 || x > 0.77;
        const low = fire && y > 0.48;
        const px = w * x + (low ? Math.sin(t * 0.35 + phase) * 23 : 0);
        const py = low
          ? h * (0.64 + y * 0.28) + Math.sin(phase + t * 0.54) * 21
          : y * h * 0.52;
        g.globalAlpha = (0.5 + 0.44 * Math.sin(t * (s + 0.6) + phase)) * 0.87;
        g.fillStyle = low ? "#ffdda1" : "#b9fff7";
        g.beginPath();
        g.arc(px, py, (low ? 1.9 : 1.25) * s + 0.35, 0, Math.PI * 2);
        g.fill();
        if (low) {
          g.globalAlpha *= 0.14;
          g.beginPath();
          g.arc(px, py, 4 + s, 0, Math.PI * 2);
          g.fill();
        }
      }
      const u = (t % 13) / 1.7;
      if (u < 1) {
        const x = w * (0.61 - u * 0.28),
          y = h * (0.028 + u * 0.15);
        const trail = g.createLinearGradient(x, y, x + 108, y - 44);
        trail.addColorStop(0, "#d6fff9");
        trail.addColorStop(1, "#baf7ff00");
        g.globalAlpha = Math.sin(u * Math.PI) * 0.75;
        g.strokeStyle = trail;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 108, y - 44);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    function sync() {
      cancelAnimationFrame(frame);
      size();
      if (!document.hidden && !reduced.matches)
        frame = requestAnimationFrame(draw);
    }
    sync();
    window.addEventListener("resize", size);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", size);
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      ctx.clearRect(0, 0, w, h);
    };
  }, [paused]);
  return (
    <div className="sky" aria-hidden="true">
      <div className="veil" />
      <canvas ref={ref} />
    </div>
  );
}
