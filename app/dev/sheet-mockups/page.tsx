"use client";

import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import type { SheetPattern } from "@/lib/sheet-patterns/contract";
import { SHEET_PATTERNS } from "@/lib/sheet-patterns/registry";
import {
  readSheetColours,
  renderFlapSwatch,
} from "@/lib/sheet-patterns/render";
import { setUltramarine, useUltramarine } from "@/lib/ultramarine";

const SWATCH = { card: 96, full: 160 };

function useSelected() {
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const read = () =>
      setSelected(new URLSearchParams(window.location.search).get("id"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const select = (slug: string | null) => {
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("id", slug);
    else url.searchParams.delete("id");
    window.history.pushState(null, "", url);
    setSelected(slug);
  };

  return [selected, select] as const;
}

function Swatch({
  pattern,
  size,
  className,
}: {
  pattern: SheetPattern;
  size: number;
  className: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let colours = readSheetColours(canvas);
    const observer = new MutationObserver(() => {
      colours = readSheetColours(canvas);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-ultramarine"],
    });
    const started = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      renderFlapSwatch(canvas, pattern, (now - started) / 1000, colours);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pattern]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`border-0 border-background text-(--page-under) [image-rendering:pixelated] ${className}`}
    />
  );
}

function Ordinal({ index }: { index: number }) {
  return (
    <span className="font-mono text-muted-foreground text-xs tabular-nums">
      {String(index + 1).padStart(2, "0")}
    </span>
  );
}

function Controls() {
  const ultramarine = useUltramarine();
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => setUltramarine(!ultramarine)}
        aria-pressed={ultramarine}
        className="font-mono text-muted-foreground text-xs transition-colors hover:text-foreground aria-pressed:text-foreground"
      >
        ultramarine
      </button>
      <ThemeToggle />
    </div>
  );
}

function FullView({
  index,
  onStep,
  onClose,
}: {
  index: number;
  onStep: (delta: number) => void;
  onClose: () => void;
}) {
  const pattern = SHEET_PATTERNS[index];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") onStep(1);
      if (event.key === "ArrowLeft") onStep(-1);
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStep, onClose]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-baseline gap-3">
        <Ordinal index={index} />
        <h2 className="font-medium">{pattern.name}</h2>
        <span className="text-muted-foreground text-sm">{pattern.thesis}</span>
      </div>
      <div className="flex justify-end">
        <Swatch
          pattern={pattern}
          size={SWATCH.full}
          className="size-[min(640px,80vw)] drop-shadow-[0_2px_12px_rgb(0_0_0/0.18)]"
        />
      </div>
      <p className="font-mono text-muted-foreground text-xs">
        {pattern.inspiration} · ← → to step · esc for grid
      </p>
    </div>
  );
}

export default function SheetMockupsPage() {
  const [selected, select] = useSelected();
  const index = SHEET_PATTERNS.findIndex(
    (pattern) => pattern.slug === selected,
  );

  const step = (delta: number) => {
    const next =
      (index + delta + SHEET_PATTERNS.length) % SHEET_PATTERNS.length;
    select(SHEET_PATTERNS[next].slug);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12">
      <header className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-medium text-xl tracking-tight">
            Sheet underside
          </h1>
          <p className="text-muted-foreground text-sm">
            Ten animated pixel prints for the back of the page turn. Each swatch
            is the flap: crease bottom-right, tip top-left.
          </p>
        </div>
        <Controls />
      </header>

      {index >= 0 ? (
        <FullView index={index} onStep={step} onClose={() => select(null)} />
      ) : (
        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-5">
          {SHEET_PATTERNS.map((pattern, position) => (
            <li key={pattern.slug} className="bg-background">
              <button
                type="button"
                onClick={() => select(pattern.slug)}
                className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-accent"
              >
                <Swatch
                  pattern={pattern}
                  size={SWATCH.card}
                  className="aspect-square w-full"
                />
                <div className="flex items-baseline gap-2">
                  <Ordinal index={position} />
                  <span className="font-medium text-sm">{pattern.name}</span>
                </div>
                <span className="text-pretty text-muted-foreground text-xs">
                  {pattern.thesis}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
