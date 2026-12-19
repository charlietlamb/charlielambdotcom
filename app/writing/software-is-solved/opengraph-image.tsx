import { OG_SIZE, renderOgImage } from "@/lib/og";
import { POSTS } from "@/lib/site";

const post = POSTS.find((entry) => entry.slug === "software-is-solved");

export const alt = post?.title ?? "Essay";
export const size = OG_SIZE;
export const contentType = "image/png";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function Image() {
  if (!post) throw new Error("Missing software-is-solved post");
  return renderOgImage({
    eyebrow: `Essay · ${DATE_FORMAT.format(new Date(post.publishedAt))}`,
    title: post.title,
  });
}
