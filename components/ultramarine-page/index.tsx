"use client";

import { useEffect, useRef, useState } from "react";
import { setUltramarine } from "@/lib/ultramarine";

const flights = new WeakMap<HTMLCanvasElement, Promise<() => () => void>>();
export function prepareSkyline(canvas: HTMLCanvasElement) {
  let flight = flights.get(canvas);
  if (!flight) {
    flight = import("./effects/skyline/flight").then(({ prepare }) =>
      prepare(canvas),
    );
    flights.set(canvas, flight);
  }
  return flight;
}

export function UltramarinePage({ running }: { running: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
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
    if (!canvas || !running) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    prepareSkyline(canvas)
      .then((fly) => {
        if (!disposed) stop = fly();
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      stop?.();
    };
  }, [running]);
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
        className="absolute inset-0 invisible data-ready:visible size-full cursor-crosshair touch-none [image-rendering:pixelated]"
        aria-label="Skyline. Hold and drag to fly. WASD to move, arrow keys to look, Q and E to descend and climb, Shift to boost, R to reset. Fly through rings to cross worlds. Press F for folded space, 1 through 9 or double-tap to change scenes, 0 for the original. Press M or touch with two fingers to toggle sound."
      />
    </main>
  );
}
