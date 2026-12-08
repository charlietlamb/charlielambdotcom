"use client";

import type { ReactNode } from "react";
import { Terminal } from "@/components/shell/terminal";
import { useShellTransition } from "@/components/shell/use-shell-transition";

export function ShellSwitch({ children }: { children: ReactNode }) {
  const { shown, terminalMounted } = useShellTransition();

  return (
    <>
      <div data-shell-view="portfolio" hidden={shown === true}>
        {children}
      </div>
      {terminalMounted && (
        <div data-shell-view="terminal" hidden={shown !== true}>
          <Terminal active={shown === true} />
        </div>
      )}
    </>
  );
}
