"use client";

import { GitCommitIcon } from "@phosphor-icons/react";
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ContributionGrid,
  GAP,
  HEIGHT,
  STEP,
} from "@/components/contributions/grid";
import { buildModel, formatDate } from "@/components/contributions/model";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  ContribDay,
  Contributions as ContributionsData,
} from "@/lib/github/contributions";
import { cn } from "@/lib/utils";

const DEFAULT_COLUMNS = 53;

const random = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * (salt + 1) * 999) * 10_000;
  return value - Math.floor(value);
};
const SKELETON_CELLS = Array.from(
  { length: DEFAULT_COLUMNS * 7 },
  (_, index) => ({
    key: `${Math.floor(index / 7)}-${index % 7}`,
    delay: `${(-random(index, 1) * 3).toFixed(2)}s`,
    duration: `${(2.6 + random(index, 2) * 1.6).toFixed(2)}s`,
  }),
);

const SWAP =
  "col-start-1 row-start-1 inline-flex items-center gap-1.5 transition-[opacity,filter,translate] duration-200 ease-out motion-reduce:translate-0";

export function Contributions() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [data, setData] = useState<ContributionsData | null>(null);
  const [day, setDay] = useState<ContribDay | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/github-heatmap")
      .then((response) => (response.ok ? response.json() : null))
      .then((json: ContributionsData | null) => {
        if (!cancelled && json) setData(json);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const dismiss = (event: globalThis.PointerEvent) => {
      if (!svgRef.current?.contains(event.target as Node)) setActive(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [active]);

  const model = useMemo(() => (data ? buildModel(data.days) : null), [data]);
  const width = (model?.columns ?? DEFAULT_COLUMNS) * STEP - GAP;

  const [monthDay, year] = day ? formatDate(day.date).split(", ") : [];

  const mountSvg = useCallback((node: SVGSVGElement | null) => {
    svgRef.current = node;
    const scroller = scrollRef.current;
    if (node && scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, []);

  const track = (event: PointerEvent<SVGSVGElement>) => {
    if (!model) return;
    const box = event.currentTarget.getBoundingClientRect();
    const scale = width / box.width;
    const col = Math.floor(((event.clientX - box.left) * scale) / STEP);
    const row = Math.floor(((event.clientY - box.top) * scale) / STEP);
    const hit = model.cellAt.get(`${col}-${row}`)?.day;
    if (!hit) {
      setActive(false);
      return;
    }
    setDay(hit);
    setActive(true);
  };

  const release = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== "touch") setActive(false);
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="whitespace-nowrap font-medium text-foreground">
          Recent Contributions
        </h2>
        <div className="grid justify-items-end whitespace-nowrap text-sm text-muted-foreground tabular-nums">
          <div
            className={cn(
              SWAP,
              active && "-translate-y-1 opacity-0 blur-[2px]",
            )}
          >
            <GitCommitIcon weight="fill" className="size-3.5" />
            {data ? (
              data.total.toLocaleString("en-US")
            ) : (
              <Skeleton className="h-3 w-8 rounded-sm">
                <span className="sr-only">Loading</span>
              </Skeleton>
            )}{" "}
            last yr
          </div>
          {day ? (
            <div
              aria-live="polite"
              className={cn(
                SWAP,
                !active && "translate-y-1 opacity-0 blur-[2px]",
              )}
            >
              <GitCommitIcon weight="fill" className="size-3.5" />
              <span className="text-foreground">
                {day.count.toLocaleString("en-US")}
              </span>
              <span>
                {monthDay}
                <span className="max-sm:hidden">, {year}</span>
              </span>
            </div>
          ) : null}
        </div>
      </div>
      <div
        ref={scrollRef}
        onScroll={() => setActive(false)}
        className="overflow-x-auto overflow-y-hidden [scrollbar-width:none] max-sm:[mask-image:linear-gradient(to_right,transparent,black_32px)] [&::-webkit-scrollbar]:hidden"
      >
        <svg
          key={model ? "ready" : "loading"}
          ref={mountSvg}
          aria-label="github contributions over the last year"
          aria-busy={!data}
          role="img"
          viewBox={`0 0 ${width} ${HEIGHT}`}
          className="block w-full min-w-[560px] select-none [-webkit-tap-highlight-color:transparent]"
          onPointerMove={track}
          onPointerDown={track}
          onPointerLeave={release}
          onPointerCancel={() => setActive(false)}
        >
          {model ? (
            <ContributionGrid
              model={model}
              activeDate={active && day ? day.date : null}
            />
          ) : (
            <foreignObject width={width} height={HEIGHT}>
              <div className="grid grid-flow-col grid-cols-[repeat(53,11px)] grid-rows-[repeat(7,11px)] gap-[3px]">
                {SKELETON_CELLS.map((cell) => (
                  <Skeleton
                    key={cell.key}
                    shimmer={false}
                    className="size-[11px] rounded-[2px]"
                    style={{
                      animationDelay: cell.delay,
                      animationDuration: cell.duration,
                    }}
                  />
                ))}
              </div>
            </foreignObject>
          )}
        </svg>
      </div>
    </section>
  );
}
