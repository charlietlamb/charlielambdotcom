"use client";

import { useSyncExternalStore } from "react";
import { ATTRIBUTE, STORAGE_KEY } from "@/lib/ultramarine-boot";

const CHANGE = "ultramarine-change";

export function isUltramarine(): boolean {
  return document.documentElement.hasAttribute(ATTRIBUTE);
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  return () => window.removeEventListener(CHANGE, onChange);
}

export function useUltramarine(): boolean {
  return useSyncExternalStore(subscribe, isUltramarine, () => false);
}

export function setUltramarine(on: boolean) {
  document.documentElement.toggleAttribute(ATTRIBUTE, on);
  try {
    if (on) localStorage.setItem(STORAGE_KEY, "on");
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
  window.dispatchEvent(new Event(CHANGE));
}
