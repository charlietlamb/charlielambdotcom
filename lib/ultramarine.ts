"use client";

import { useSyncExternalStore } from "react";

const ATTRIBUTE = "data-ultramarine";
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
  window.dispatchEvent(new Event(CHANGE));
}
