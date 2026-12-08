import type { Model } from "@/components/contributions/model";

export const STEP = 14;
export const GAP = 3;
export const HEIGHT = 7 * STEP - GAP;
const SIZE = 11;
const RADIUS = 2;
const STAGGER_MS = 5;
const LEVEL_FILLS = [
  "var(--contrib-0)",
  "var(--contrib-1)",
  "var(--contrib-2)",
  "var(--contrib-3)",
  "var(--contrib-4)",
];

type ContributionGridProps = { model: Model; activeDate: string | null };

export function ContributionGrid({ model, activeDate }: ContributionGridProps) {
  return (
    <>
      {model.cells.map((cell) => (
        <rect
          key={`${cell.col}-${cell.row}`}
          x={cell.col * STEP}
          y={cell.row * STEP}
          width={SIZE}
          height={SIZE}
          rx={RADIUS}
          fill={LEVEL_FILLS[cell.level] ?? LEVEL_FILLS[0]}
          data-hot={
            (activeDate !== null && cell.day?.date === activeDate) || undefined
          }
          className="contribution-cell"
          style={{
            animationDelay: `${(model.columns - 1 - cell.col) * STAGGER_MS}ms`,
          }}
        />
      ))}
    </>
  );
}
