export const HOME = "/home/charlie";

export function displayPath(path: string): string {
  if (path === HOME) return "~";
  if (path.startsWith(`${HOME}/`)) return `~${path.slice(HOME.length)}`;
  return path;
}

export function table(rows: string[][], gap = 2): string {
  const widths = rows.reduce<number[]>(
    (acc, row) => row.map((cell, i) => Math.max(acc[i] ?? 0, cell.length)),
    [],
  );
  return rows
    .map((row) =>
      row
        .map((cell, i) =>
          i === row.length - 1 ? cell : cell.padEnd(widths[i] + gap),
        )
        .join("")
        .trimEnd(),
    )
    .join("\n");
}

export function compact(value: number): string {
  return new Intl.NumberFormat("en-GB", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

const MONTH_YEAR = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function monthYear(iso: string): string {
  return MONTH_YEAR.format(new Date(iso));
}

const RELATIVE = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

export function relative(iso: string, now = Date.now()): string {
  const seconds = (new Date(iso).getTime() - now) / 1000;
  const [unit, size] = UNITS.find(([, size]) => Math.abs(seconds) >= size) ?? [
    "second",
    1,
  ];
  return RELATIVE.format(Math.round(seconds / size), unit);
}

export function ok(stdout: string) {
  return {
    stdout: stdout.endsWith("\n") ? stdout : `${stdout}\n`,
    stderr: "",
    exitCode: 0,
  };
}

export function fail(stderr: string, exitCode = 1) {
  return { stdout: "", stderr: `${stderr}\n`, exitCode };
}
