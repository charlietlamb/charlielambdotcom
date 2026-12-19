import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

const PETAL = "M-9-44H9L19-34L9-28L13-23L8-18H-8L-13-23L-9-28L-19-34Z";
const BACKGROUND = "#0a0a0a";
const FOREGROUND = "#fafafa";
const MUTED = "#8a8a8a";
const BORDER = "#1f1f1f";

async function loadGeist(weight: 400 | 500) {
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=Geist:wght@${weight}`,
  ).then((response) => response.text());
  const url = css.match(/src: url\((.+?)\) format\('truetype'\)/)?.[1];
  if (!url) throw new Error(`Geist ${weight} not found`);
  return fetch(url).then((response) => response.arrayBuffer());
}

async function loadFonts() {
  try {
    const [regular, medium] = await Promise.all([
      loadGeist(400),
      loadGeist(500),
    ]);
    return [
      {
        name: "Geist",
        data: regular,
        weight: 400 as const,
        style: "normal" as const,
      },
      {
        name: "Geist",
        data: medium,
        weight: 500 as const,
        style: "normal" as const,
      },
    ];
  } catch {
    return undefined;
  }
}

function Mark() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="-46 -46 92 92"
      fill={FOREGROUND}
      aria-hidden="true"
    >
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <path key={angle} d={PETAL} transform={`rotate(${angle})`} />
      ))}
    </svg>
  );
}

export async function renderOgImage({
  label = "Charlie Lamb",
  eyebrow,
  title,
  description,
}: {
  label?: string;
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: BACKGROUND,
        color: FOREGROUND,
        fontFamily: "Geist",
        border: `1px solid ${BORDER}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Mark />
        <span style={{ fontSize: 26, fontWeight: 500, letterSpacing: -0.3 }}>
          {label}
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {eyebrow ? (
          <span style={{ fontSize: 24, color: MUTED, letterSpacing: -0.2 }}>
            {eyebrow}
          </span>
        ) : null}
        <span
          style={{
            fontSize: title.length > 40 ? 68 : 84,
            fontWeight: 500,
            letterSpacing: -1.6,
            lineHeight: 1.05,
            maxWidth: 1000,
          }}
        >
          {title}
        </span>
        {description ? (
          <span
            style={{
              fontSize: 28,
              color: MUTED,
              lineHeight: 1.4,
              letterSpacing: -0.3,
              maxWidth: 900,
            }}
          >
            {description}
          </span>
        ) : null}
      </div>
    </div>,
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
