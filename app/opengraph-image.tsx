import { OG_SIZE, renderOgImage } from "@/lib/og";

export const alt = "Charlie Lamb";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    label: "charlielamb.com",
    title: "Charlie Lamb",
    description:
      "Founding engineer at Autumn. Thinking about complex problems that can be solved at scale with agents.",
  });
}
