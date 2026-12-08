import type { Command } from "just-bash/browser";
import { defineCommand } from "just-bash/browser";
import type { Contributions } from "@/lib/github/contributions";
import type { Repo } from "@/lib/github/repos";
import {
  compact,
  fail,
  monthYear,
  ok,
  relative,
  table,
} from "@/lib/shell/format";
import { HELP, HELP_FOOTER } from "@/lib/shell/help";
import { POSTS, SITE, SITE_PROJECTS, SOCIALS, STACK } from "@/lib/site";

export type ShellHost = {
  open: (url: string) => void;
  setTheme: (theme: "light" | "dark") => void;
  theme: () => "light" | "dark";
  startedAt: number;
};

function helpText(): string {
  return [
    table(HELP.map((entry) => [entry.usage, entry.description])),
    "",
    HELP_FOOTER,
  ].join("\n");
}

function repoRows(repos: Repo[]): string[][] {
  return repos.map((repo) => [
    repo.name,
    `★ ${repo.stars}`,
    repo.language ?? "-",
    relative(repo.pushedAt),
  ]);
}

function totalStars(repos: Repo[]): number {
  return repos.reduce((sum, repo) => sum + repo.stars, 0);
}

function findRepo(repos: Repo[], name: string): Repo | undefined {
  const needle = name.toLowerCase();
  return repos.find((repo) => repo.name.toLowerCase() === needle);
}

function openTargets(repos: Repo[]): Map<string, string> {
  return new Map<string, string>([
    ...repos.map((repo): [string, string] => [
      repo.name.toLowerCase(),
      repo.homepage || repo.url,
    ]),
    ...SITE_PROJECTS.map((project): [string, string] => [
      project.slug,
      project.website,
    ]),
    ...POSTS.map((post): [string, string] => [post.slug, post.href]),
    ...SOCIALS.map((social): [string, string] => [social.slug, social.href]),
    ["twitter", SOCIALS[1].href],
    ["email", `mailto:${SITE.email}`],
    ["autumn", "https://useautumn.com"],
  ]);
}

export const HEATMAP_LEVELS = ["·", "░", "▒", "▓", "█"];

function heatmap(data: Contributions): string {
  const recent = data.days.slice(-7 * 52);
  const offset = new Date(`${recent[0].date}T00:00:00Z`).getUTCDay();
  const padded = [...Array.from({ length: offset }, () => null), ...recent];
  const weeks = Math.ceil(padded.length / 7);
  const rows = Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: weeks }, (_, week) => {
      const cell = padded[week * 7 + day];
      return cell ? HEATMAP_LEVELS[cell.level] : " ";
    }).join(""),
  );
  return [
    ...rows,
    "",
    `${data.total.toLocaleString("en-GB")} contributions in the last year`,
  ].join("\n");
}

function uptime(startedAt: number): string {
  const seconds = Math.floor((Date.now() - startedAt) / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes === 0) return `${seconds} secs`;
  return `${minutes} mins, ${seconds % 60} secs`;
}

const LOGO = ["  ___ _    ", " / __| |   ", "| (__| |__ ", " \\___|____|"];

export function createCommands(repos: Repo[], host: ShellHost): Command[] {
  const targets = openTargets(repos);
  const sorted = [...repos].sort(
    (a, b) => b.stars - a.stars || b.pushedAt.localeCompare(a.pushedAt),
  );

  return [
    defineCommand("help", async () => ok(helpText())),

    defineCommand("about", async () =>
      ok(`${SITE.name}\n${SITE.role} · ${SITE.location}\n\n${SITE.intro}`),
    ),

    defineCommand("projects", async () =>
      ok(
        table(
          SITE_PROJECTS.map((project) => {
            const repo = project.repo
              ? findRepo(repos, project.repo)
              : undefined;
            return [
              project.slug,
              project.description,
              repo ? `★ ${repo.stars}` : "",
            ];
          }),
        ),
      ),
    ),

    defineCommand("repos", async (args) => {
      if (repos.length === 0)
        return fail("repos: github is unavailable right now");
      const all = args.includes("-a") || args.includes("--all");
      const shown = all ? sorted : sorted.slice(0, 12);
      const footer = all
        ? `${repos.length} repos · ★ ${totalStars(repos)}`
        : `showing ${shown.length} of ${repos.length} · repos -a for all · ls ~/repos`;
      return ok(`${table(repoRows(shown))}\n\n${footer}`);
    }),

    defineCommand("writing", async () =>
      ok(
        table(
          POSTS.map((post) => [
            post.slug,
            post.publication,
            monthYear(post.publishedAt),
          ]),
        ),
      ),
    ),

    defineCommand("stack", async () =>
      ok(table(STACK.map((tool) => [tool.name, tool.url]))),
    ),

    defineCommand("contact", async () =>
      ok(
        table([
          ["email", SITE.email],
          ...SOCIALS.map((social) => [social.slug, social.href]),
        ]),
      ),
    ),

    defineCommand("open", async (args) => {
      const name = args[0]?.toLowerCase();
      if (!name) return fail("usage: open <project|repo|post|social>");
      const url = /^https?:\/\//.test(name) ? args[0] : targets.get(name);
      if (!url)
        return fail(
          `open: ${args[0]}: not found. try projects, repos or contact`,
        );
      host.open(url);
      return ok(`opening ${url}`);
    }),

    defineCommand("gh", async (args, ctx) => {
      const [scope, action, name] = args;
      if (scope !== "repo")
        return fail("usage: gh repo <list|view|browse> [name]");
      if (action === "list") return ok(table(repoRows(sorted)));
      if (!name) return fail(`usage: gh repo ${action ?? "view"} <name>`);
      const repo = findRepo(repos, name);
      if (!repo)
        return fail(
          `gh: could not resolve to a repository: ${SITE.github}/${name}`,
        );
      if (action === "browse") {
        host.open(repo.url);
        return ok(`opening ${repo.url}`);
      }
      if (action !== "view")
        return fail(`gh repo: unknown command "${action}"`);
      const readme = await ctx.fs
        .readFile(`/home/charlie/repos/${repo.name}/README.md`)
        .catch(() => "");
      return ok(
        [
          `${SITE.github}/${repo.name}`,
          repo.description ?? "",
          "",
          table([
            ["stars", String(repo.stars)],
            ["forks", String(repo.forks)],
            ["language", repo.language ?? "-"],
            ["updated", relative(repo.pushedAt)],
            ["url", repo.url],
            ...(repo.homepage ? [["homepage", repo.homepage]] : []),
          ]),
          ...(readme ? ["", readme.trimEnd()] : []),
        ].join("\n"),
      );
    }),

    defineCommand("contributions", async () => {
      const response = await fetch("/api/github-heatmap").catch(() => null);
      if (!response?.ok)
        return fail("contributions: github is unavailable right now");
      return ok(heatmap((await response.json()) as Contributions));
    }),

    defineCommand("neofetch", async () => {
      const info = [
        `visitor@${SITE.host}`,
        "─".repeat(`visitor@${SITE.host}`.length),
        `name      ${SITE.name}`,
        `role      ${SITE.role}`,
        `location  ${SITE.location}`,
        `stack     ${STACK.map((tool) => tool.name).join(", ")}`,
        `repos     ${repos.length} public · ★ ${compact(totalStars(repos))}`,
        "shell     just-bash",
        `theme     ${host.theme()}`,
        `uptime    ${uptime(host.startedAt)}`,
      ];
      const lines = Array.from(
        { length: Math.max(LOGO.length, info.length) },
        (_, i) =>
          `${(LOGO[i] ?? "").padEnd(LOGO[0].length + 3)}${info[i] ?? ""}`.trimEnd(),
      );
      return ok(lines.join("\n"));
    }),

    defineCommand("theme", async (args) => {
      const opposite = host.theme() === "dark" ? "light" : "dark";
      const target = !args[0] || args[0] === "toggle" ? opposite : args[0];
      if (target !== "light" && target !== "dark")
        return fail("usage: theme [light|dark|toggle]");
      host.setTheme(target);
      return ok(`theme set to ${target}`);
    }),

    defineCommand("sudo", async () =>
      fail(
        "visitor is not in the sudoers file. This incident will be reported.",
      ),
    ),

    defineCommand("rm", async (args) =>
      args.some((arg) => arg.startsWith("-") && arg.includes("r"))
        ? fail("rm: nice try")
        : fail("rm: read-only file system"),
    ),
  ];
}
