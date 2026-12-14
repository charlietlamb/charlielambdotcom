"use client";

import { useEffect, useRef } from "react";
import { playPixelTransition } from "@/lib/shell/pixel-transition";
import {
  isUltramarine,
  setUltramarine,
  useUltramarine,
} from "@/lib/ultramarine";

const CELL = 8;
const FOLD = { rest: 5 * CELL, hover: 6 * CELL, lift: CELL, turn: 16 * CELL };
const HIT_SIZE = 8 * CELL;
const SPRING = {
  follow: { stiffness: 260, damping: 32 },
  settle: { stiffness: 420, damping: 41 },
};
const REST_EPSILON = 0.05;
const TAP_SLOP = 4;
const FLICK = { velocity: 0.6, minFold: FOLD.hover + 3 * CELL };
const MAX_FOLD_RATIO = 0.55;
const OVERDRAG_FRICTION = 0.18;
const TURN_LEAD_MS = 140;
const COLOUR_CHANGE = { cover: 320, reveal: 420 };
const COLOUR_SOFTNESS = 0.22;
const ULTRAMARINE = "#1200ff";
const SHADE = {
  under: { crease: 0.18, corner: 0.85 },
  flap: { tip: 0.02, crease: 0.11 },
};

type Spring = (typeof SPRING)[keyof typeof SPRING];
type Gesture = {
  startX: number;
  startY: number;
  moved: boolean;
  lastTip: number;
  lastTime: number;
  velocity: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function maxFold() {
  return Math.min(window.innerWidth, window.innerHeight) * MAX_FOLD_RATIO;
}

function commitFold() {
  return Math.max(120, Math.min(window.innerWidth, window.innerHeight) * 0.2);
}

function tipFrom(event: React.PointerEvent) {
  return (
    (window.innerWidth - event.clientX + window.innerHeight - event.clientY) / 2
  );
}

function withFriction(fold: number) {
  const limit = maxFold();
  if (fold <= limit) return Math.max(fold, FOLD.rest);
  return limit + (fold - limit) * OVERDRAG_FRICTION;
}

function backgroundWhen(on: boolean) {
  const root = document.documentElement;
  const current = root.hasAttribute("data-ultramarine");
  root.toggleAttribute("data-ultramarine", on);
  const colour = getComputedStyle(document.body).backgroundColor;
  root.toggleAttribute("data-ultramarine", current);
  return colour;
}

function paintFold(canvas: HTMLCanvasElement, fold: number) {
  const span = fold / CELL;
  const cells = Math.max(1, Math.ceil(span));
  const size = cells * CELL;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== size * ratio) {
    canvas.width = size * ratio;
    canvas.height = size * ratio;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
  }
  const context = canvas.getContext("2d");
  if (!context) return;
  const { color: under, borderTopColor: flap } = getComputedStyle(canvas);
  const reach = Math.max(span - 1, 1);

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, size, size);
  for (let across = 0; across < cells; across++) {
    for (let up = 0; up < cells; up++) {
      const diagonal = across + up;
      const underCover = clamp(span - 1 - diagonal, 0, 1);
      const flapCover =
        clamp(span - Math.max(across, up), 0, 1) * (1 - underCover);
      const x = size - (across + 1) * CELL;
      const y = size - (up + 1) * CELL;

      if (underCover > 0) {
        const depth = 1 - diagonal / reach;
        context.globalAlpha =
          underCover *
          (SHADE.under.crease +
            (SHADE.under.corner - SHADE.under.crease) * depth);
        context.fillStyle = under;
        context.fillRect(x, y, CELL, CELL);
      }
      if (flapCover > 0) {
        const nearCrease = clamp(1 - (diagonal - (span - 1)) / reach, 0, 1);
        context.globalAlpha =
          flapCover *
          (SHADE.flap.tip + (SHADE.flap.crease - SHADE.flap.tip) * nearCrease);
        context.fillStyle = flap;
        context.fillRect(x, y, CELL, CELL);
      }
    }
  }
  context.globalAlpha = 1;
}

export function PageCorner() {
  const active = useUltramarine();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motion = useRef({
    fold: FOLD.rest,
    velocity: 0,
    target: FOLD.rest,
    spring: SPRING.settle as Spring,
    frame: 0,
    last: 0,
    hovered: false,
    turning: false,
    gesture: null as Gesture | null,
  });

  const draw = () => {
    if (canvasRef.current) paintFold(canvasRef.current, motion.current.fold);
  };

  const step = (now: number) => {
    const state = motion.current;
    const elapsed = Math.min(now - state.last, 32) / 1000;
    state.last = now;
    const { stiffness, damping } = state.spring;
    const force =
      stiffness * (state.target - state.fold) - damping * state.velocity;
    state.velocity += force * elapsed;
    state.fold += state.velocity * elapsed;
    const resting =
      Math.abs(state.target - state.fold) < REST_EPSILON &&
      Math.abs(state.velocity) < REST_EPSILON;
    if (resting) {
      state.fold = state.target;
      state.velocity = 0;
    }
    draw();
    state.frame = resting ? 0 : requestAnimationFrame(step);
  };

  const foldTo = (target: number, spring: Spring) => {
    const state = motion.current;
    state.target = target;
    state.spring = spring;
    if (prefersReducedMotion()) {
      state.fold = target;
      state.velocity = 0;
      draw();
      return;
    }
    if (state.frame) return;
    state.last = performance.now();
    state.frame = requestAnimationFrame(step);
  };

  const settle = () => {
    const state = motion.current;
    const pressed = state.gesture !== null;
    const base = state.hovered ? FOLD.hover : FOLD.rest;
    foldTo(pressed ? base + FOLD.lift : base, SPRING.settle);
  };

  const turn = async (animated: boolean) => {
    const state = motion.current;
    if (state.turning) return;
    const next = !isUltramarine();
    if (!animated || prefersReducedMotion()) {
      setUltramarine(next);
      return;
    }
    state.turning = true;
    foldTo(Math.max(state.target, FOLD.turn), SPRING.follow);
    await wait(TURN_LEAD_MS);
    await playPixelTransition({
      origin: { x: window.innerWidth, y: window.innerHeight },
      timing: COLOUR_CHANGE,
      softness: COLOUR_SOFTNESS,
      color: next ? ULTRAMARINE : backgroundWhen(false),
      onCovered: () => {
        setUltramarine(next);
        cancelAnimationFrame(state.frame);
        state.frame = 0;
        state.fold = FOLD.rest;
        state.target = FOLD.rest;
        state.velocity = 0;
        draw();
      },
    });
    state.turning = false;
    settle();
  };

  useEffect(() => {
    const state = motion.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const repaint = () => paintFold(canvas, state.fold);
    repaint();
    const observer = new MutationObserver(repaint);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-ultramarine"],
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(state.frame);
    };
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    const state = motion.current;
    if (state.turning || state.gesture || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    state.gesture = {
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      lastTip: tipFrom(event),
      lastTime: event.timeStamp,
      velocity: 0,
    };
    settle();
  };

  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const gesture = motion.current.gesture;
    if (!gesture) return;
    const travelled = Math.hypot(
      event.clientX - gesture.startX,
      event.clientY - gesture.startY,
    );
    if (travelled > TAP_SLOP) gesture.moved = true;
    if (!gesture.moved) return;
    const tip = tipFrom(event);
    const elapsed = Math.max(event.timeStamp - gesture.lastTime, 1);
    gesture.velocity = (tip - gesture.lastTip) / elapsed;
    gesture.lastTip = tip;
    gesture.lastTime = event.timeStamp;
    foldTo(withFriction(tip), SPRING.follow);
  };

  const onPointerUp = () => {
    const state = motion.current;
    const gesture = state.gesture;
    state.gesture = null;
    if (!gesture) return;
    const flicked =
      gesture.moved &&
      gesture.velocity > FLICK.velocity &&
      state.target > FLICK.minFold;
    const pulledFar = state.target > commitFold();
    if (!gesture.moved || flicked || pulledFar) {
      turn(true);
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
      motion.current.hovered = hovered;
      if (!motion.current.gesture && !motion.current.turning) settle();
    };

  return (
    <button
      type="button"
      aria-label={
        active ? "Turn back to the normal theme" : "Turn to ultramarine"
      }
      aria-pressed={active}
      onClick={(event) => {
        if (event.detail === 0) turn(false);
      }}
      onPointerEnter={onHoverChange(true)}
      onPointerLeave={onHoverChange(false)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      style={{ width: HIT_SIZE, height: HIT_SIZE }}
      className="fixed right-0 bottom-0 z-50 cursor-grab touch-none outline-none focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-foreground/40 active:cursor-grabbing"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute right-0 bottom-0 border-0 border-foreground text-(--page-under)"
      />
    </button>
  );
}
