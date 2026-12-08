import type { ContribDay } from "@/lib/github/contributions";

const DAY_MS = 86_400_000;

export type Cell = {
  col: number;
  row: number;
  level: number;
  day?: ContribDay;
};
export type Model = {
  cells: Cell[];
  cellAt: Map<string, Cell>;
  columns: number;
};

export function buildModel(days: ContribDay[]): Model {
  const cells: Cell[] = [];
  if (days.length > 0) {
    const start = Date.parse(`${days[0].date}T00:00:00Z`);
    const end = Date.parse(`${days[days.length - 1].date}T00:00:00Z`);
    const gridStart = start - new Date(start).getUTCDay() * DAY_MS;
    const byDate = new Map(days.map((day) => [day.date, day]));

    for (let t = gridStart; t <= end; t += DAY_MS) {
      const date = new Date(t);
      const col = Math.floor((t - gridStart) / (7 * DAY_MS));
      const day =
        t >= start ? byDate.get(date.toISOString().slice(0, 10)) : undefined;
      cells.push({ col, row: date.getUTCDay(), level: day?.level ?? 0, day });
    }
  }

  return {
    cells,
    cellAt: new Map(cells.map((cell) => [`${cell.col}-${cell.row}`, cell])),
    columns: cells.length > 0 ? cells[cells.length - 1].col + 1 : 53,
  };
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`)
    .toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
    .toLowerCase();
}
