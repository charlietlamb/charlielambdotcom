"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { preloadShell } from "@/components/shell/shell-trigger";
import { useShellMode } from "@/lib/shell/mode";
import {
  PIXEL_TIMING,
  playPixelTransition,
} from "@/lib/shell/pixel-transition";

type ShellView = {
  shown: boolean | null;
  animating: boolean;
  terminalMounted: boolean;
};

function triggerOrigin() {
  const trigger = [...document.querySelectorAll("[data-shell-trigger]")].find(
    (element) => element.getClientRects().length > 0,
  );
  if (!trigger) return { x: window.innerWidth, y: 0 };
  const rect = trigger.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

const PRELOAD_BUDGET = 400;

function warmShell() {
  const budget = new Promise((resolve) => setTimeout(resolve, PRELOAD_BUDGET));
  return Promise.race([preloadShell(), budget]);
}

async function transition(commit: () => void) {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    await playPixelTransition({
      origin: triggerOrigin(),
      timing: PIXEL_TIMING,
      onCovered: commit,
    });
    return;
  }
  if (!document.startViewTransition) {
    commit();
    return;
  }
  await document.startViewTransition(commit)?.finished;
}

export function useShellTransition(): ShellView {
  const wanted = useShellMode();
  const [view, setView] = useState<ShellView>({
    shown: null,
    animating: false,
    terminalMounted: false,
  });

  useEffect(() => {
    if (view.shown === null) {
      delete document.documentElement.dataset.shell;
      setView({ shown: wanted, animating: false, terminalMounted: wanted });
      return;
    }
    if (view.shown === wanted || view.animating) return;

    setView((current) => ({
      ...current,
      animating: true,
      terminalMounted: current.terminalMounted || wanted,
    }));
    const commit = () => {
      flushSync(() => setView((current) => ({ ...current, shown: wanted })));
      window.scrollTo(0, 0);
    };
    (wanted ? warmShell() : Promise.resolve())
      .then(() => transition(commit))
      .finally(() => setView((current) => ({ ...current, animating: false })));
  }, [wanted, view.shown, view.animating]);

  return view;
}
