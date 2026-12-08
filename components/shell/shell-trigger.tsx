"use client";

import { TerminalIcon } from "@phosphor-icons/react/dist/csr/Terminal";
import { toggleShell, useShellMode } from "@/lib/shell/mode";

export function preloadShell() {
  return Promise.all([
    import("@/lib/shell/create-shell"),
    import("just-bash/browser"),
  ]).then(([module]) => module);
}

export function ShellTrigger() {
  const open = useShellMode();

  return (
    <button
      type="button"
      data-shell-trigger
      onClick={toggleShell}
      onPointerEnter={preloadShell}
      onFocus={preloadShell}
      aria-label={open ? "Close terminal" : "Open terminal"}
      aria-pressed={open}
      className="-m-2 p-2 text-muted-foreground transition-[color,transform] duration-150 ease-out hover:text-foreground active:scale-[0.94] aria-pressed:text-foreground"
    >
      <TerminalIcon className="size-4" weight="bold" />
    </button>
  );
}
