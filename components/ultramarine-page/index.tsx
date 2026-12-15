"use client";

import { useEffect, useRef, useState } from "react";
import { setUltramarine, useUltramarine } from "@/lib/ultramarine";

export function UltramarinePage() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const active = useUltramarine();
  useEffect(() => {
    // Clear the preference left by older versions.
    try {
      localStorage.removeItem("ultramarine");
    } catch {}
    const reset = () => setUltramarine(false);
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("pagehide", reset);
      reset();
    };
  }, []);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !active) return;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) return setFailed(true);
    let disposed = false;
    let stop: (() => void) | undefined;
    import("./effects/skyline/flight")
      .then(({ fly }) => {
        if (!disposed) stop = fly(canvas, gl);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      stop?.();
    };
  }, [active]);
  if (failed)
    return (
      <main className="grid h-dvh place-items-center bg-background font-mono text-foreground">
        Skyline needs WebGL 2.
      </main>
    );
  return (
    <main className="relative h-dvh overflow-hidden bg-background text-foreground">
      <canvas
        ref={ref}
        className="absolute inset-0 size-full cursor-crosshair touch-none [image-rendering:pixelated]"
        aria-label="Skyline. Hold and drag to fly. WASD to move, arrow keys to look, Q and E to descend and climb, Shift to boost, R to reset."
      />
    </main>
  );
}
