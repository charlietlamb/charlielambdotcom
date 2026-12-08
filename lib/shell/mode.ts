"use client";

import { useSyncExternalStore } from "react";

export const SHELL_PARAM = "sh";

const CHANGE = "shell-mode-change";

let pushedEntry = false;

function isShellUrl(): boolean {
  return new URLSearchParams(window.location.search).has(SHELL_PARAM);
}

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

export function useShellMode(): boolean {
  return useSyncExternalStore(subscribe, isShellUrl, () => false);
}

function urlWith(open: boolean): string {
  const url = new URL(window.location.href);
  if (open) url.searchParams.set(SHELL_PARAM, "");
  else url.searchParams.delete(SHELL_PARAM);
  return `${url.pathname}${url.search.replace(`${SHELL_PARAM}=`, SHELL_PARAM)}${url.hash}`;
}

export function openShell() {
  if (isShellUrl()) return;
  window.history.pushState(window.history.state, "", urlWith(true));
  pushedEntry = true;
  window.dispatchEvent(new Event(CHANGE));
}

export function closeShell() {
  if (!isShellUrl()) return;
  if (pushedEntry) {
    pushedEntry = false;
    window.history.back();
    return;
  }
  window.history.replaceState(window.history.state, "", urlWith(false));
  window.dispatchEvent(new Event(CHANGE));
}

export function toggleShell() {
  if (isShellUrl()) closeShell();
  else openShell();
}

export const SHELL_BOOT_SCRIPT = `if(new URLSearchParams(location.search).has("${SHELL_PARAM}"))document.documentElement.dataset.shell=""`;
