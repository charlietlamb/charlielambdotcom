"use client";

import { type ReactNode, useState } from "react";
import { UltramarineControls } from "@/components/ultramarine-page/controls";
import { POSTS, SITE, SITE_PROJECTS, SOCIALS, STACK } from "@/lib/site";
import { useContributions } from "@/lib/ultramarine-page/use-contributions";

const EXTERNAL = { target: "_blank", rel: "noopener noreferrer" } as const;

const FOCUS_RING =
  "outline-none focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-2";

const LINK = `underline decoration-1 underline-offset-2 hover:decoration-2 ${FOCUS_RING}`;

const TOGGLE = `cursor-pointer text-left ${LINK}`;

const HEATMAP_GLYPHS = ["·", "░", "▒", "▓", "█"] as const;
const WEEKDAY_LABELS = ["   ", "Mon", "   ", "Wed", "   ", "Fri", "   "];
const DAYS_PER_WEEK = 7;
const SIZE_WIDTH = 4;

const LATEST_POST_DATE = [...POSTS]
  .map((post) => post.publishedAt)
  .sort()
  .at(-1);

type EntryKind = "parent" | "dir" | "file" | "link";

type Entry = {
  path: string;
  name: string;
  kind: EntryKind;
  modified?: string;
  size?: number;
  description?: ReactNode;
  href?: string;
  external?: boolean;
  preview?: ReactNode;
  children?: Entry[];
};

type ContributionsData = NonNullable<ReturnType<typeof useContributions>>;

function hostOf(url: string) {
  return new URL(url).host.replace(/^www\./, "");
}

function hashString(value: string) {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function apacheTimestamp(isoDate: string | undefined, seed: string) {
  if (!isoDate) return "-";
  const date = new Date(`${isoDate}T00:00:00Z`);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = date.toLocaleString("en-GB", {
    month: "short",
    timeZone: "UTC",
  });
  const hash = hashString(seed);
  const hours = String(hash % 24).padStart(2, "0");
  const minutes = String((hash >>> 5) % 60).padStart(2, "0");
  return `${day}-${month}-${date.getUTCFullYear()} ${hours}:${minutes}`;
}

function humanSize(bytes: number | undefined) {
  if (bytes === undefined) return "-";
  if (bytes < 1024) return String(bytes);
  return `${(bytes / 1024).toFixed(1)}K`;
}

function byteLength(value: string) {
  return new TextEncoder().encode(value).length;
}

function iconFor(kind: EntryKind) {
  if (kind === "parent") return "[UP]";
  if (kind === "dir") return "[DIR]";
  if (kind === "link") return "[LNK]";
  return "[TXT]";
}

function groupIntoWeeks(days: ContributionsData["days"]) {
  if (days.length === 0) return [];
  const leadingBlanks = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const cells = [...Array.from({ length: leadingBlanks }, () => null), ...days];
  const weeks: (typeof cells)[] = [];
  for (let start = 0; start < cells.length; start += DAYS_PER_WEEK) {
    weeks.push(cells.slice(start, start + DAYS_PER_WEEK));
  }
  return weeks;
}

function asciiHeatmap(contributions: ContributionsData) {
  const weeks = groupIntoWeeks(contributions.days);
  return WEEKDAY_LABELS.map((label, weekday) => {
    const cells = weeks
      .map((week) => {
        const day = week[weekday];
        return day ? HEATMAP_GLYPHS[day.level] : " ";
      })
      .join("");
    return `${label} ${cells}`;
  }).join("\n");
}

const ABOUT_TEXT = [
  SITE.name,
  `${SITE.role}, ${SITE.location}`,
  "",
  SITE.intro,
].join("\n");

const VCARD_TEXT = [
  "BEGIN:VCARD",
  "VERSION:4.0",
  `FN:${SITE.name}`,
  `TITLE:${SITE.role}`,
  `ADR:;;;${SITE.location};;;`,
  `EMAIL:${SITE.email}`,
  `URL:https://${SITE.host}`,
  ...SOCIALS.map((social) => `X-SOCIAL;TYPE=${social.label}:${social.href}`),
  "END:VCARD",
].join("\n");

const PLACEHOLDER_WEEKS = 53;
const PLACEHOLDER_TOTAL = "·····";

const placeholderHeatmap = WEEKDAY_LABELS.map(
  (label) => `${label} ${HEATMAP_GLYPHS[0].repeat(PLACEHOLDER_WEEKS)}`,
).join("\n");

const HEATMAP_LEGEND = HEATMAP_GLYPHS.map(
  (glyph, level) => `${glyph}=${level}`,
).join(" ");

function buildEntries(contributions: ContributionsData | null): Entry[] {
  const lastDay = contributions?.days.at(-1)?.date;
  const total = contributions ? String(contributions.total) : PLACEHOLDER_TOTAL;
  const heatmapText = contributions
    ? asciiHeatmap(contributions)
    : placeholderHeatmap;
  const contributionsSummary = `${total} contributions by @${contributions?.login ?? SITE.github} in the last year\nlegend: ${HEATMAP_LEGEND}`;
  const contributionsLog = `${heatmapText}\n\n${contributionsSummary}`;
  const contributionsPreview = (
    <>
      <span
        aria-busy={contributions === null}
        className="block max-w-[calc(100vw-4rem)] overflow-x-auto whitespace-pre leading-[1.15] transition-opacity duration-200 ease-out data-[loading=true]:opacity-40 md:max-w-none"
        data-loading={contributions === null}
      >
        {heatmapText}
      </span>
      {`\n${contributionsSummary}`}
    </>
  );

  return [
    {
      path: "..",
      name: "../",
      kind: "parent",
      href: "/",
      description: "Parent Directory",
    },
    {
      path: "about.txt",
      name: "about.txt",
      kind: "file",
      modified: LATEST_POST_DATE,
      size: byteLength(ABOUT_TEXT),
      description: `${SITE.role}, ${SITE.location}`,
      preview: ABOUT_TEXT,
    },
    {
      path: "projects",
      name: "projects/",
      kind: "dir",
      modified: LATEST_POST_DATE,
      description: `${SITE_PROJECTS.length} projects`,
      children: SITE_PROJECTS.map((project) => ({
        path: `projects/${project.slug}`,
        name: `${project.slug}/`,
        kind: "dir" as const,
        modified: LATEST_POST_DATE,
        description: project.description,
        children: [
          {
            path: `projects/${project.slug}/index.html`,
            name: "index.html",
            kind: "link" as const,
            href: project.website,
            external: true,
            modified: LATEST_POST_DATE,
            size: byteLength(project.website),
            description: `-> ${hostOf(project.website)}`,
          },
          ...(project.repo
            ? [
                {
                  path: `projects/${project.slug}/src.git`,
                  name: "src.git",
                  kind: "link" as const,
                  href: `https://github.com/${SITE.github}/${project.repo}`,
                  external: true,
                  modified: LATEST_POST_DATE,
                  size: byteLength(project.repo),
                  description: `-> github.com/${SITE.github}/${project.repo}`,
                },
              ]
            : []),
        ],
      })),
    },
    {
      path: "writing",
      name: "writing/",
      kind: "dir",
      modified: LATEST_POST_DATE,
      description: `${POSTS.length} post${POSTS.length > 1 ? "s" : ""}`,
      children: POSTS.map((post) => ({
        path: `writing/${post.slug}.html`,
        name: `${post.slug}.html`,
        kind: "file" as const,
        href: post.href,
        external: post.href.startsWith("http"),
        modified: post.publishedAt,
        size: byteLength(post.title) * 64,
        description: `${post.title} (${post.publication})`,
      })),
    },
    {
      path: "stack",
      name: "stack/",
      kind: "dir",
      modified: LATEST_POST_DATE,
      description: STACK.map((tool) => tool.name).join(", "),
      children: STACK.map((tool) => ({
        path: `stack/${tool.name.toLowerCase()}`,
        name: tool.name.toLowerCase(),
        kind: "link" as const,
        href: tool.url,
        external: true,
        description: `-> ${hostOf(tool.url)}`,
      })),
    },
    {
      path: "links",
      name: "links/",
      kind: "dir",
      modified: LATEST_POST_DATE,
      description: SOCIALS.map((social) => social.label).join(", "),
      children: SOCIALS.map((social) => ({
        path: `links/${social.slug}`,
        name: social.slug,
        kind: "link" as const,
        href: social.href,
        external: true,
        description: `${social.label} -> ${hostOf(social.href)}${new URL(social.href).pathname}`,
      })),
    },
    {
      path: "contributions.log",
      name: "contributions.log",
      kind: "file",
      modified: lastDay,
      size: byteLength(contributionsLog),
      description: `${total} contributions, last 365 days`,
      preview: contributionsPreview,
    },
    {
      path: "contact.vcf",
      name: "contact.vcf",
      kind: "file",
      modified: LATEST_POST_DATE,
      size: byteLength(VCARD_TEXT),
      description: (
        <a className={LINK} href={`mailto:${SITE.email}`}>
          {SITE.email}
        </a>
      ),
      preview: VCARD_TEXT,
    },
  ];
}

function treePrefix(ancestorsAreLast: readonly boolean[], isLast: boolean) {
  if (ancestorsAreLast.length === 0) return "";
  const continuation = ancestorsAreLast
    .slice(1)
    .map((ancestorIsLast) => (ancestorIsLast ? "    " : "│   "))
    .join("");
  return `${continuation}${isLast ? "└── " : "├── "}`;
}

function previewIndent(ancestorsAreLast: readonly boolean[], isLast: boolean) {
  if (ancestorsAreLast.length === 0) return "";
  return [...ancestorsAreLast.slice(1), isLast]
    .map((ancestorIsLast) => (ancestorIsLast ? "    " : "│   "))
    .join("");
}

function EntryName({
  entry,
  isOpen,
  onToggle,
}: {
  entry: Entry;
  isOpen: boolean;
  onToggle: () => void;
}) {
  if (entry.children || entry.preview) {
    return (
      <button
        aria-expanded={isOpen}
        className={TOGGLE}
        onClick={onToggle}
        type="button"
      >
        {entry.name}
      </button>
    );
  }
  if (entry.href) {
    return (
      <a
        className={LINK}
        href={entry.href}
        {...(entry.external ? EXTERNAL : {})}
      >
        {entry.name}
      </a>
    );
  }
  return <span>{entry.name}</span>;
}

function EntryRows({
  entry,
  ancestorsAreLast,
  isLast,
  openPaths,
  onToggle,
}: {
  entry: Entry;
  ancestorsAreLast: readonly boolean[];
  isLast: boolean;
  openPaths: ReadonlySet<string>;
  onToggle: (path: string) => void;
}) {
  const isOpen = openPaths.has(entry.path);
  const prefix = treePrefix(ancestorsAreLast, isLast);
  const childAncestors = [...ancestorsAreLast, isLast];

  return (
    <>
      <tr className="align-top transition-colors duration-100 ease-out hover:bg-foreground/10 motion-reduce:transition-none">
        <td className="hidden whitespace-nowrap pr-3 text-muted-foreground sm:table-cell">
          {iconFor(entry.kind)}
        </td>
        <td className="pr-4">
          <span className="flex items-start">
            {prefix ? (
              <span
                aria-hidden="true"
                className="shrink-0 whitespace-pre text-muted-foreground"
              >
                {prefix}
              </span>
            ) : null}
            <span className="min-w-0">
              <span className="break-all">
                <EntryName
                  entry={entry}
                  isOpen={isOpen}
                  onToggle={() => onToggle(entry.path)}
                />
              </span>
              {entry.description ? (
                <span className="block text-muted-foreground md:hidden">
                  {entry.description}
                </span>
              ) : null}
            </span>
          </span>
        </td>
        <td className="hidden whitespace-nowrap pr-4 tabular-nums sm:table-cell">
          {apacheTimestamp(entry.modified, entry.path)}
        </td>
        <td className="hidden whitespace-pre pr-4 text-right tabular-nums sm:table-cell">
          {humanSize(entry.size).padStart(SIZE_WIDTH)}
        </td>
        <td className="hidden md:table-cell">{entry.description ?? ""}</td>
      </tr>
      {isOpen && entry.preview ? (
        <tr>
          <td className="hidden sm:table-cell" />
          <td className="pt-1 pb-3" colSpan={4}>
            <div className="flex">
              <span
                aria-hidden="true"
                className="shrink-0 whitespace-pre text-muted-foreground"
              >
                {previewIndent(ancestorsAreLast, isLast)}
              </span>
              <pre className="max-w-full overflow-x-auto whitespace-pre-wrap border-foreground/30 border-l pl-3 font-mono md:max-w-[80ch]">
                {entry.preview}
              </pre>
            </div>
          </td>
        </tr>
      ) : null}
      {isOpen && entry.children
        ? entry.children.map((child, index, siblings) => (
            <EntryRows
              ancestorsAreLast={childAncestors}
              entry={child}
              isLast={index === siblings.length - 1}
              key={child.path}
              onToggle={onToggle}
              openPaths={openPaths}
            />
          ))
        : null}
    </>
  );
}

export function ListingPage() {
  const contributions = useContributions();
  const [openPaths, setOpenPaths] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );
  const entries = buildEntries(contributions);

  const togglePath = (path: string) => {
    setOpenPaths((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const expandAll = () => {
    const allPaths = new Set<string>();
    const collect = (list: Entry[]) => {
      for (const entry of list) {
        if (entry.children || entry.preview) allPaths.add(entry.path);
        if (entry.children) collect(entry.children);
      }
    };
    collect(entries);
    setOpenPaths(allPaths);
  };

  return (
    <main className="relative min-h-dvh bg-background font-mono text-[11px] text-foreground leading-[1.6] sm:text-xs">
      <div className="relative mx-auto w-full max-w-5xl px-4 pt-20 pb-12 sm:px-8 md:pt-12 md:pl-24 xl:pl-8">
        <div className="absolute top-5 right-4 sm:right-8">
          <UltramarineControls />
        </div>
        <h1 className="sr-only">{SITE.name}</h1>
        <table className="w-full border-collapse sm:[&_td]:whitespace-nowrap">
          <caption className="sr-only">
            Directory listing for {SITE.name}
          </caption>
          <thead>
            <tr className="border-foreground border-b text-left [&>th]:pb-1">
              <th className="hidden pr-3 font-normal sm:table-cell">
                <span className="sr-only">Type</span>
              </th>
              <th className="pr-4 font-normal">
                <span className={`${LINK} cursor-default`}>Name</span>
              </th>
              <th className="hidden pr-4 font-normal sm:table-cell">
                <span className={`${LINK} cursor-default`}>Last modified</span>
              </th>
              <th className="hidden pr-4 text-right font-normal sm:table-cell">
                <span className={`${LINK} cursor-default`}>Size</span>
              </th>
              <th className="hidden font-normal md:table-cell">
                <span className={`${LINK} cursor-default`}>Description</span>
              </th>
            </tr>
          </thead>
          <tbody className="border-foreground border-b [&>tr:first-child>td]:pt-2 [&>tr:last-child>td]:pb-2">
            {entries.map((entry, index, siblings) => (
              <EntryRows
                ancestorsAreLast={[]}
                entry={entry}
                isLast={index === siblings.length - 1}
                key={entry.path}
                onToggle={togglePath}
                openPaths={openPaths}
              />
            ))}
          </tbody>
        </table>
        <div className="mt-2 flex justify-end">
          <span className="flex gap-4 text-muted-foreground">
            <button className={TOGGLE} onClick={expandAll} type="button">
              expand all
            </button>
            <button
              className={TOGGLE}
              onClick={() => setOpenPaths(new Set())}
              type="button"
            >
              collapse all
            </button>
          </span>
        </div>
      </div>
    </main>
  );
}
