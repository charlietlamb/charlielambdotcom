"use client";

import { useTheme } from "next-themes";
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { preloadShell } from "@/components/shell/shell-trigger";
import { switchTheme } from "@/components/theme-toggle";
import type { ShellHost } from "@/lib/shell/commands";
import type { RunResult, Shell } from "@/lib/shell/create-shell";
import { displayPath, HOME } from "@/lib/shell/format";
import { HELP, HELP_FOOTER } from "@/lib/shell/help";
import { closeShell } from "@/lib/shell/mode";
import { SITE } from "@/lib/site";

type Rich = "help" | "contributions";

const RICH = new Set<string>(["help", "contributions"]);

type Entry =
  | { id: number; kind: "welcome" }
  | { id: number; kind: "matches"; items: string[] }
  | {
      id: number;
      kind: "command";
      cwd: string;
      input: string;
      result: RunResult | null;
      rich: Rich | null;
    };

const EXIT = new Set(["exit", "logout", "quit"]);
const LINK = new RegExp(
  `(https?:\\/\\/[^\\s)]+|${SITE.email.replaceAll(".", "\\.")})`,
  "g",
);

const LAST_LOGIN = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function Linkified({ text }: { text: string }) {
  const parts = text.split(LINK);
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const href =
      part.includes("://") || part.startsWith("mailto:")
        ? part
        : `mailto:${part}`;
    return (
      <a
        key={`${i}-${part}`}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-muted-foreground/40 underline-offset-[3px] transition-colors hover:decoration-foreground"
      >
        {part}
      </a>
    );
  });
}

function Prompt({ cwd }: { cwd: string }) {
  return (
    <span className="shrink-0 whitespace-pre select-none">
      <span className="text-muted-foreground">visitor</span>{" "}
      <span className="text-foreground">{cwd}</span>{" "}
      <span className="text-muted-foreground">$</span>{" "}
    </span>
  );
}

function CommandButton({
  children,
  onRun,
}: {
  children: ReactNode;
  onRun: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onRun();
      }}
      className="text-foreground underline decoration-muted-foreground/40 underline-offset-[3px] transition-colors hover:decoration-foreground"
    >
      {children}
    </button>
  );
}

export function Terminal({ active }: { active: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [entries, setEntries] = useState<Entry[]>([{ id: 0, kind: "welcome" }]);
  const [input, setInput] = useState("");
  const [cwd, setCwd] = useState(HOME);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [loggedInAt] = useState(() => new Date());

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<Promise<Shell> | null>(null);
  const nextId = useRef(1);
  const themeRef = useRef(resolvedTheme);
  themeRef.current = resolvedTheme;

  const getShell = useCallback(() => {
    if (!shellRef.current) {
      const host: ShellHost = {
        open: (url) => window.open(url, "_blank", "noopener,noreferrer"),
        setTheme: (theme) => switchTheme(setTheme, theme),
        theme: () => (themeRef.current === "light" ? "light" : "dark"),
        startedAt: loggedInAt.getTime(),
      };
      shellRef.current = preloadShell().then(({ createShell }) =>
        createShell(host),
      );
    }
    return shellRef.current;
  }, [setTheme, loggedInAt]);

  useEffect(() => {
    if (!active) return;
    getShell();
    inputRef.current?.focus({ preventScroll: true });
  }, [active, getShell]);

  const scrollToEnd = () =>
    requestAnimationFrame(() => {
      const element = scrollRef.current;
      if (element) element.scrollTop = element.scrollHeight;
    });

  const append = (entry: Entry) => {
    setEntries((current) => [...current, entry]);
    scrollToEnd();
  };

  const update = (
    id: number,
    patch: Partial<Extract<Entry, { kind: "command" }>>,
  ) => {
    setEntries((current) =>
      current.map((entry) =>
        entry.id === id && entry.kind === "command"
          ? { ...entry, ...patch }
          : entry,
      ),
    );
    scrollToEnd();
  };

  const queue = useRef(Promise.resolve());

  const enqueue = (line: string) => {
    setInput("");
    setHistoryIndex(null);
    queue.current = queue.current.then(() => run(line));
  };

  const run = async (line: string) => {
    const trimmed = line.trim();
    setHistoryIndex(null);
    if (trimmed)
      setHistory((current) => [
        ...current.filter((item) => item !== trimmed),
        trimmed,
      ]);

    if (trimmed === "clear") {
      setEntries([]);
      return;
    }

    const id = nextId.current++;
    append({
      id,
      kind: "command",
      cwd: displayPath(cwd),
      input: line,
      result: null,
      rich: RICH.has(trimmed) ? (trimmed as Rich) : null,
    });

    if (EXIT.has(trimmed)) {
      closeShell();
      return;
    }
    if (!trimmed) return;

    setBusy(true);
    const shell = await getShell();
    const result = await shell.run(line).catch((error: Error) => ({
      stdout: "",
      stderr: `${error.message}\n`,
      exitCode: 1,
    }));
    update(id, { result });
    setCwd(shell.cwd());
    setBusy(false);
    requestAnimationFrame(() =>
      inputRef.current?.focus({ preventScroll: true }),
    );
  };

  const suggestion = (() => {
    if (!input || historyIndex !== null) return "";
    const match = [...history]
      .reverse()
      .find((item) => item.startsWith(input) && item !== input);
    return match ? match.slice(input.length) : "";
  })();

  const onKeyDown = async (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      enqueue(input);
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      if (!input.trim()) return;
      const shell = await getShell();
      const completion = await shell.complete(input);
      setInput(completion.line);
      if (completion.matches.length > 0) {
        append({
          id: nextId.current++,
          kind: "matches",
          items: completion.matches,
        });
      }
      return;
    }

    if (event.key === "ArrowRight" && suggestion) {
      const element = event.currentTarget;
      if (element.selectionStart === input.length) {
        event.preventDefault();
        setInput(input + suggestion);
      }
      return;
    }

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (history.length === 0) return;
      event.preventDefault();
      const last = history.length - 1;
      const index =
        event.key === "ArrowUp"
          ? historyIndex === null
            ? last
            : Math.max(0, historyIndex - 1)
          : historyIndex === null || historyIndex === last
            ? null
            : historyIndex + 1;
      setHistoryIndex(index);
      setInput(index === null ? "" : history[index]);
      return;
    }

    if (event.ctrlKey && event.key === "c") {
      event.preventDefault();
      append({
        id: nextId.current++,
        kind: "command",
        cwd: displayPath(cwd),
        input: `${input}^C`,
        result: null,
        rich: null,
      });
      setInput("");
      setHistoryIndex(null);
      return;
    }

    if (event.ctrlKey && event.key === "l") {
      event.preventDefault();
      setEntries([]);
    }
  };

  const focusInput = useCallback(() => {
    if (window.getSelection()?.toString()) return;
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    element?.addEventListener("click", focusInput);
    return () => element?.removeEventListener("click", focusInput);
  }, [focusInput]);

  return (
    <div
      ref={scrollRef}
      className="h-dvh overflow-y-auto overscroll-contain px-5 py-4 font-(family-name:--font-geist-mono) text-[13px] leading-[1.65] [scrollbar-width:none] sm:px-8 sm:py-6 [&::-webkit-scrollbar]:hidden"
    >
      <div role="log" aria-live="polite" className="flex flex-col gap-3">
        {entries.map((entry) => {
          if (entry.kind === "welcome") {
            return (
              <div key={entry.id} className="text-muted-foreground">
                <p>
                  Last login: {LAST_LOGIN.format(loggedInAt).replace(",", "")}{" "}
                  on ttys001
                </p>
                <p>
                  Type{" "}
                  <CommandButton onRun={() => enqueue("help")}>
                    help
                  </CommandButton>{" "}
                  to look around, or{" "}
                  <CommandButton onRun={() => enqueue("exit")}>
                    exit
                  </CommandButton>{" "}
                  to head back.
                </p>
              </div>
            );
          }

          if (entry.kind === "matches") {
            return (
              <p
                key={entry.id}
                className="whitespace-pre-wrap text-muted-foreground"
              >
                {entry.items.join("  ")}
              </p>
            );
          }

          return (
            <div key={entry.id}>
              <p className="flex min-w-0">
                <Prompt cwd={entry.cwd} />
                <span className="min-w-0 whitespace-pre-wrap break-all text-foreground">
                  {entry.input}
                </span>
              </p>
              {entry.result &&
              entry.rich === "help" &&
              entry.result.exitCode === 0 ? (
                <HelpOutput
                  onRun={enqueue}
                  onInsert={(line) => {
                    setInput(line);
                    focusInput();
                  }}
                />
              ) : entry.result &&
                entry.rich === "contributions" &&
                entry.result.exitCode === 0 ? (
                <HeatmapOutput text={entry.result.stdout} />
              ) : entry.result ? (
                <>
                  {entry.result.stdout && (
                    <pre className="font-[inherit] whitespace-pre-wrap break-words text-foreground/80">
                      <Linkified
                        text={entry.result.stdout.replace(/\n$/, "")}
                      />
                    </pre>
                  )}
                  {entry.result.stderr && (
                    <pre className="font-[inherit] whitespace-pre-wrap break-words text-muted-foreground">
                      {entry.result.stderr.replace(/\n$/, "")}
                    </pre>
                  )}
                </>
              ) : null}
            </div>
          );
        })}
      </div>

      <label className={`mt-3 flex min-w-0 ${busy ? "opacity-0" : ""}`}>
        <Prompt cwd={displayPath(cwd)} />
        <span className="relative min-w-0 flex-1">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre"
          >
            <span className="invisible">{input}</span>
            <span className="text-muted-foreground/50">{suggestion}</span>
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              setHistoryIndex(null);
            }}
            onKeyDown={onKeyDown}
            aria-label="Terminal command"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            className="relative w-full bg-transparent text-base text-foreground caret-foreground outline-none [caret-shape:block] sm:text-[13px]"
          />
        </span>
      </label>
    </div>
  );
}

function HelpOutput({
  onRun,
  onInsert,
}: {
  onRun: (line: string) => void;
  onInsert: (line: string) => void;
}) {
  return (
    <div className="grid grid-cols-[max-content_1fr] gap-x-6 text-foreground/80">
      {HELP.map((entry) => {
        const needsArgument = entry.usage.includes("<");
        return (
          <div key={entry.name} className="col-span-2 grid grid-cols-subgrid">
            <span>
              <CommandButton
                onRun={() =>
                  needsArgument
                    ? onInsert(`${entry.usage.split(" <")[0]} `)
                    : onRun(entry.name)
                }
              >
                {entry.name}
              </CommandButton>
              <span className="text-muted-foreground">
                {entry.usage.slice(entry.name.length)}
              </span>
            </span>
            <span className="text-muted-foreground">{entry.description}</span>
          </div>
        );
      })}
      <p className="col-span-2 mt-3 text-muted-foreground">{HELP_FOOTER}</p>
    </div>
  );
}

const CELL_OPACITY: Record<string, string> = {
  "·": "opacity-[0.08]",
  "░": "opacity-25",
  "▒": "opacity-45",
  "▓": "opacity-70",
  "█": "opacity-100",
};

function HeatmapOutput({ text }: { text: string }) {
  const lines = text.replace(/\n$/, "").split("\n");
  const rows = lines.slice(0, 7);
  const summary = lines.slice(7).join("\n").trim();
  const cells = rows.flatMap((row, rowIndex) =>
    [...row].map((char, columnIndex) => ({
      id: `${rowIndex}:${columnIndex}`,
      row: rowIndex + 1,
      column: columnIndex + 1,
      char,
    })),
  );

  return (
    <div className="flex flex-col gap-3 pt-1">
      <div
        aria-hidden
        className="grid w-fit max-w-full gap-[3px] overflow-x-auto"
        style={{ gridTemplateColumns: `repeat(${rows[0]?.length ?? 0}, 1fr)` }}
      >
        {cells.map((cell) => (
          <span
            key={cell.id}
            style={{ gridRow: cell.row, gridColumn: cell.column }}
            className={`size-[8px] rounded-[2px] bg-foreground ${CELL_OPACITY[cell.char] ?? "opacity-0"}`}
          />
        ))}
      </div>
      <p className="text-foreground/80">{summary}</p>
    </div>
  );
}
