"use client";

import { useEffect, useRef, useState } from "react";
import { prepareSkyline, UltramarinePage } from "@/components/ultramarine-page";
import { prepareSheet, printSheet } from "@/lib/page-sheet";
import {
  isUltramarine,
  setUltramarine,
  useUltramarine,
} from "@/lib/ultramarine";

type Point = { x: number; y: number };
type Spring = { stiffness: number; damping: number };
type Gesture = {
  offset: Point;
  start: Point;
  moved: boolean;
  last: Point;
  lastTime: number;
  speed: number;
};

const FOLD = { rest: 20, hover: 28, press: 34 };
const HIT_SIZE = 40;
const SPRING = {
  follow: { stiffness: 900, damping: 60 },
  settle: { stiffness: 380, damping: 39 },
  turn: { stiffness: 140, damping: 24 },
} satisfies Record<string, Spring>;
const REST_EPSILON = 0.05;
const TAP_SLOP = 4;
const COMMIT = {
  progress: 0.28,
  flickSpeed: 0.5,
  flickProgress: 0.06,
  flickWindow: 90,
};
const TURN_OVERSHOOT = 80;
const PREVIEW_SOURCE = '[data-shell-view="portfolio"]';
function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function viewport() {
  return {
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
  };
}

function corner(): Point {
  if (isUltramarine()) return { x: 0, y: 0 };
  const { width, height } = viewport();
  return { x: width, y: height };
}

function inward(): Point {
  return isUltramarine() ? { x: 1, y: 1 } : { x: -1, y: -1 };
}

function restingTip(fold: number): Point {
  const from = corner();
  const direction = inward();
  return { x: from.x + direction.x * fold, y: from.y + direction.y * fold };
}

function rectangle(): Point[] {
  const { width, height } = viewport();
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
}

function keepInside(polygon: Point[], side: (point: Point) => number) {
  const kept: Point[] = [];
  polygon.forEach((current, index) => {
    const next = polygon[(index + 1) % polygon.length];
    const a = side(current);
    const b = side(next);
    if (a <= 0) kept.push(current);
    if (a <= 0 !== b <= 0) {
      const t = a / (a - b);
      kept.push({
        x: current.x + (next.x - current.x) * t,
        y: current.y + (next.y - current.y) * t,
      });
    }
  });
  return kept;
}

function foldShapes(tip: Point) {
  const from = corner();
  const along = { x: tip.x - from.x, y: tip.y - from.y };
  const lengthSquared = along.x ** 2 + along.y ** 2;
  if (lengthSquared < 1) {
    return { revealed: [], flap: [], covered: false };
  }
  const middle = { x: (from.x + tip.x) / 2, y: (from.y + tip.y) / 2 };
  const side = (point: Point) =>
    (point.x - middle.x) * along.x + (point.y - middle.y) * along.y;
  const reflect = (point: Point) => {
    const t = (2 * side(point)) / lengthSquared;
    return { x: point.x - t * along.x, y: point.y - t * along.y };
  };
  const revealed = keepInside(rectangle(), side);
  return {
    revealed,
    flap: revealed.map(reflect),
    covered: rectangle().every((point) => side(point) < 0),
  };
}

function polygon(points: Point[]) {
  if (points.length < 3) return "polygon(0 0, 0 0, 0 0)";
  return `polygon(${points.map(({ x, y }) => `${x}px ${y}px`).join(", ")})`;
}

function turnTarget(tip: Point): Point {
  const from = corner();
  const along = { x: tip.x - from.x, y: tip.y - from.y };
  const length = Math.hypot(along.x, along.y);
  const fallback = inward();
  const unit =
    length > 1
      ? { x: along.x / length, y: along.y / length }
      : { x: fallback.x / Math.SQRT2, y: fallback.y / Math.SQRT2 };
  const farthest = Math.max(
    ...rectangle().map(
      (point) => (point.x - from.x) * unit.x + (point.y - from.y) * unit.y,
    ),
  );
  const reach = farthest * 2 + TURN_OVERSHOOT;
  return { x: from.x + unit.x * reach, y: from.y + unit.y * reach };
}

function progressOf(tip: Point) {
  const from = corner();
  const { width, height } = viewport();
  return Math.hypot(tip.x - from.x, tip.y - from.y) / Math.hypot(width, height);
}

function buildPreview(host: HTMLElement) {
  if (host.firstChild) return;
  const source = document.querySelector(PREVIEW_SOURCE);
  if (!source) return;
  if (!isUltramarine()) {
    const canvas = source.querySelector<HTMLCanvasElement>(
      ".ultramarine-view canvas",
    );
    if (canvas) void prepareSkyline(canvas).catch(() => {});
    return;
  }
  const page = document.createElement("div");
  page.style.position = "absolute";
  page.style.left = "0";
  page.style.top = `${-window.scrollY}px`;
  page.style.width = `${document.documentElement.clientWidth}px`;
  for (const child of source.children) {
    if (child.hasAttribute("data-page-turn")) continue;
    page.append(child.cloneNode(true));
  }
  host.append(page);
}

function paintFold(
  preview: HTMLElement | null,
  sheet: HTMLCanvasElement | null,
  tip: Point,
) {
  if (!preview || !sheet) return false;
  const shapes = foldShapes(tip);
  const layers = preview.parentElement;
  layers?.style.setProperty("--fold", polygon(shapes.revealed));
  if (!isUltramarine()) {
    const u = Math.min(1, Math.max(0, (progressOf(tip) - 0.75) / 0.95));
    layers?.style.setProperty(
      "--city-ink",
      String(0.1 + 0.9 * u * u * (3 - 2 * u)),
    );
  }
  printSheet(sheet, {
    corner: corner(),
    tip,
    flap: shapes.flap,
    time: sheetTime(),
  });
  return shapes.covered;
}

function sheetTime() {
  return prefersReducedMotion() ? 0 : performance.now() / 1000;
}

function markPreviewTheme(
  preview: HTMLElement | null,
  sheet: HTMLCanvasElement | null,
) {
  if (sheet) prepareSheet(sheet);
  preview?.setAttribute(
    "data-theme-preview",
    isUltramarine() ? "normal" : "ultramarine",
  );
}

export function PageTurn() {
  const active = useUltramarine();
  const [revealing, setRevealing] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLCanvasElement>(null);
  const motion = useRef({
    tip: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    spring: SPRING.settle as Spring,
    frame: 0,
    last: 0,
    hovered: false,
    turning: false,
    gesture: null as Gesture | null,
  });

  const render = () =>
    paintFold(previewRef.current, sheetRef.current, motion.current.tip);

  const syncPreviewTheme = () =>
    markPreviewTheme(previewRef.current, sheetRef.current);

  const clearPreview = () => {
    setRevealing(false);
    previewRef.current?.replaceChildren();
  };

  const finishTurn = () => {
    const state = motion.current;
    const root = document.documentElement;
    root.setAttribute("data-theme-switching", "");
    setUltramarine(!isUltramarine());
    getComputedStyle(root).color;
    state.turning = false;
    state.tip = corner();
    state.velocity = { x: 0, y: 0 };
    syncPreviewTheme();
    clearPreview();
    render();
    requestAnimationFrame(() => {
      root.removeAttribute("data-theme-switching");
      settle();
    });
  };

  const step = (now: number) => {
    const state = motion.current;
    const elapsed = Math.min(now - state.last, 32) / 1000;
    state.last = now;
    const { stiffness, damping } = state.spring;
    for (const axis of ["x", "y"] as const) {
      const force =
        stiffness * (state.target[axis] - state.tip[axis]) -
        damping * state.velocity[axis];
      state.velocity[axis] += force * elapsed;
      state.tip[axis] += state.velocity[axis] * elapsed;
    }
    const resting =
      Math.hypot(state.target.x - state.tip.x, state.target.y - state.tip.y) <
        REST_EPSILON &&
      Math.hypot(state.velocity.x, state.velocity.y) < REST_EPSILON;
    if (resting) {
      state.tip = { ...state.target };
      state.velocity = { x: 0, y: 0 };
    }
    const covered = render();
    if (state.turning && (covered || resting)) {
      state.frame = 0;
      finishTurn();
      return;
    }
    if (resting && !state.gesture && !state.turning) {
      if (!state.hovered) clearPreview();
      else setRevealing(false);
    }
    state.frame = resting ? 0 : requestAnimationFrame(step);
  };

  const moveTo = (target: Point, spring: Spring) => {
    const state = motion.current;
    state.target = target;
    state.spring = spring;
    if (state.frame) return;
    state.last = performance.now();
    state.frame = requestAnimationFrame(step);
  };

  const settle = () => {
    const state = motion.current;
    const fold = state.gesture
      ? FOLD.press
      : state.hovered
        ? FOLD.hover
        : FOLD.rest;
    moveTo(restingTip(fold), SPRING.settle);
  };

  const switchInstantly = () => {
    setUltramarine(!isUltramarine());
    clearPreview();
    const state = motion.current;
    state.tip = restingTip(FOLD.rest);
    state.velocity = { x: 0, y: 0 };
    syncPreviewTheme();
    render();
  };

  const turn = () => {
    const state = motion.current;
    if (state.turning) return;
    if (prefersReducedMotion()) {
      switchInstantly();
      return;
    }
    if (previewRef.current) buildPreview(previewRef.current);
    state.turning = true;
    moveTo(turnTarget(state.tip), SPRING.turn);
  };

  useEffect(() => {
    const state = motion.current;
    const refresh = () => {
      if (state.turning || state.gesture) return;
      cancelAnimationFrame(state.frame);
      state.frame = 0;
      state.tip = restingTip(state.hovered ? FOLD.hover : FOLD.rest);
      state.target = { ...state.tip };
      state.velocity = { x: 0, y: 0 };
      markPreviewTheme(previewRef.current, sheetRef.current);
      paintFold(previewRef.current, sheetRef.current, state.tip);
    };
    refresh();
    const observer = new MutationObserver(refresh);
    let idleFrame = 0;
    const animateSheet = () => {
      if (!state.frame && !prefersReducedMotion()) {
        paintFold(previewRef.current, sheetRef.current, state.tip);
      }
      idleFrame = requestAnimationFrame(animateSheet);
    };
    idleFrame = requestAnimationFrame(animateSheet);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-ultramarine"],
    });
    const realign = () => {
      if (state.turning || state.gesture || !previewRef.current) return;
      previewRef.current.replaceChildren();
      if (state.hovered) buildPreview(previewRef.current);
    };
    const abandonGesture = () => {
      if (!state.gesture) return;
      setRevealing(false);
      state.gesture = null;
      state.hovered = false;
      refresh();
      previewRef.current?.replaceChildren();
    };
    const viewport = new ResizeObserver(refresh);
    viewport.observe(document.documentElement);
    window.addEventListener("resize", refresh);
    window.addEventListener("scroll", realign, { passive: true });
    window.addEventListener("blur", abandonGesture);
    return () => {
      observer.disconnect();
      viewport.disconnect();
      window.removeEventListener("resize", refresh);
      window.removeEventListener("blur", abandonGesture);
      window.removeEventListener("scroll", realign);
      cancelAnimationFrame(state.frame);
      cancelAnimationFrame(idleFrame);
    };
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    const state = motion.current;
    if (state.turning || state.gesture || event.button !== 0) return;
    event.preventDefault();
    if (!active) setRevealing(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    if (previewRef.current) {
      previewRef.current.replaceChildren();
      buildPreview(previewRef.current);
    }
    const pointer = { x: event.clientX, y: event.clientY };
    const tip = restingTip(FOLD.press);
    state.gesture = {
      offset: { x: tip.x - pointer.x, y: tip.y - pointer.y },
      start: pointer,
      moved: false,
      last: pointer,
      lastTime: event.timeStamp,
      speed: 0,
    };
    settle();
  };

  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const gesture = motion.current.gesture;
    if (!gesture) return;
    const pointer = { x: event.clientX, y: event.clientY };
    if (
      Math.hypot(pointer.x - gesture.start.x, pointer.y - gesture.start.y) >
      TAP_SLOP
    ) {
      gesture.moved = true;
    }
    if (!gesture.moved) return;
    const direction = inward();
    const elapsed = Math.max(event.timeStamp - gesture.lastTime, 1);
    gesture.speed =
      ((pointer.x - gesture.last.x) * direction.x +
        (pointer.y - gesture.last.y) * direction.y) /
      Math.SQRT2 /
      elapsed;
    gesture.last = pointer;
    gesture.lastTime = event.timeStamp;
    moveTo(
      { x: pointer.x + gesture.offset.x, y: pointer.y + gesture.offset.y },
      SPRING.follow,
    );
  };

  const onPointerUp = () => {
    const state = motion.current;
    const gesture = state.gesture;
    state.gesture = null;
    if (!gesture) return;
    const progress = progressOf(state.target);
    const flicked =
      performance.now() - gesture.lastTime < COMMIT.flickWindow &&
      gesture.speed > COMMIT.flickSpeed &&
      progress > COMMIT.flickProgress;
    if (!gesture.moved || flicked || progress > COMMIT.progress) {
      turn();
      return;
    }
    settle();
  };

  const onPointerCancel = () => {
    motion.current.gesture = null;
    settle();
  };

  const onHoverChange =
    (hovered: boolean) => (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.pointerType !== "mouse") return;
      const state = motion.current;
      state.hovered = hovered;
      if (hovered && previewRef.current) buildPreview(previewRef.current);
      if (!state.gesture && !state.turning) settle();
    };

  return (
    <div data-page-turn="">
      <div
        ref={previewRef}
        aria-hidden="true"
        className="page-turn-layer pointer-events-none fixed inset-0 z-40 overflow-hidden bg-background text-foreground"
      />
      <div
        className="ultramarine-view"
        inert={!active}
        data-theme-preview={revealing && !active ? "ultramarine" : undefined}
      >
        <UltramarinePage running={active || revealing} />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 drop-shadow-[0_2px_10px_rgb(0_0_0/0.18)]"
      >
        <canvas
          ref={sheetRef}
          className="absolute top-0 left-0 border-0 border-background text-(--page-under) [image-rendering:pixelated]"
        />
      </div>
      <button
        type="button"
        aria-label={
          active ? "Turn back to the normal theme" : "Turn to ultramarine"
        }
        aria-pressed={active}
        onClick={(event) => {
          if (event.detail === 0) switchInstantly();
        }}
        onFocus={() => {
          if (!active && previewRef.current) buildPreview(previewRef.current);
        }}
        onPointerEnter={onHoverChange(true)}
        onPointerLeave={onHoverChange(false)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onLostPointerCapture={onPointerUp}
        style={{ width: HIT_SIZE, height: HIT_SIZE }}
        className="page-turn-handle fixed z-50 cursor-grab touch-none outline-none focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-foreground/40 active:cursor-grabbing"
      />
    </div>
  );
}
