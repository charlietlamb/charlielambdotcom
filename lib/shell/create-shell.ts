import type { Repo } from "@/lib/github/repos";
import { createCommands, type ShellHost } from "@/lib/shell/commands";
import { buildFiles } from "@/lib/shell/filesystem";
import { HOME } from "@/lib/shell/format";
import { HELP } from "@/lib/shell/help";
import { POSTS, SITE, SITE_PROJECTS, SOCIALS } from "@/lib/site";

export type RunResult = { stdout: string; stderr: string; exitCode: number };

export type Completion = { line: string; matches: string[] };

export type Shell = {
  cwd: () => string;
  run: (line: string) => Promise<RunResult>;
  complete: (line: string) => Promise<Completion>;
  commandNames: string[];
};

const CWD_MARKER = "\u001f";

async function loadRepos(): Promise<Repo[]> {
  const response = await fetch("/api/github-repos").catch(() => null);
  if (!response?.ok) return [];
  return (await response.json()) as Repo[];
}

function commonPrefix(values: string[]): string {
  return values.reduce((prefix, value) => {
    let i = 0;
    while (i < prefix.length && prefix[i] === value[i]) i++;
    return prefix.slice(0, i);
  });
}

function argumentCandidates(tokens: string[], repos: Repo[]): string[] | null {
  const [command, ...rest] = tokens;
  const repoNames = repos.map((repo) => repo.name);
  if (command === "open" && rest.length === 1) {
    return [
      ...SITE_PROJECTS.map((project) => project.slug),
      ...POSTS.map((post) => post.slug),
      ...SOCIALS.map((social) => social.slug),
      "email",
      ...repoNames,
    ];
  }
  if (command === "theme" && rest.length === 1)
    return ["light", "dark", "toggle"];
  if (command === "gh" && rest.length === 1) return ["repo"];
  if (command === "gh" && rest.length === 2) return ["list", "view", "browse"];
  if (command === "gh" && rest.length === 3) return repoNames;
  return null;
}

export async function createShell(host: ShellHost): Promise<Shell> {
  const [{ Bash, getCommandNames }, repos] = await Promise.all([
    import("just-bash/browser"),
    loadRepos(),
  ]);

  const bash = new Bash({
    files: buildFiles(repos),
    cwd: HOME,
    env: {
      HOME,
      USER: "visitor",
      HOSTNAME: SITE.host,
      TZ: "Europe/London",
    },
    customCommands: createCommands(repos, host),
  });

  const commandNames = [
    ...new Set([...HELP.map((entry) => entry.name), ...getCommandNames()]),
  ].sort();

  let cwd = HOME;

  async function run(line: string): Promise<RunResult> {
    const result = await bash.exec(
      `${line}\n__status=$?; printf '${CWD_MARKER}%s' "$PWD"; exit $__status`,
      { cwd },
    );
    const marker = result.stdout.lastIndexOf(CWD_MARKER);
    if (marker === -1) return result;
    cwd = result.stdout.slice(marker + 1) || cwd;
    return { ...result, stdout: result.stdout.slice(0, marker) };
  }

  async function pathCandidates(word: string): Promise<string[]> {
    const slash = word.lastIndexOf("/");
    const dirPart = slash === -1 ? "" : word.slice(0, slash + 1);
    const expanded = dirPart.replace(/^~(?=\/|$)/, HOME);
    const dir = bash.fs.resolvePath(cwd, expanded || ".");
    const entries = await bash.fs.readdir(dir).catch(() => []);
    return Promise.all(
      entries.map(async (entry) => {
        const stat = await bash.fs.stat(`${dir}/${entry}`).catch(() => null);
        return `${dirPart}${entry}${stat?.isDirectory ? "/" : ""}`;
      }),
    );
  }

  async function complete(line: string): Promise<Completion> {
    const tokens = line.split(/\s+/);
    const word = tokens[tokens.length - 1];
    const head = line.slice(0, line.length - word.length);

    const candidates =
      tokens.length === 1
        ? commandNames
        : (argumentCandidates(tokens, repos) ?? (await pathCandidates(word)));

    const matches = candidates.filter((candidate) =>
      candidate.startsWith(word),
    );
    if (matches.length === 0) return { line, matches: [] };

    if (matches.length === 1) {
      const [match] = matches;
      return {
        line: `${head}${match}${match.endsWith("/") ? "" : " "}`,
        matches: [],
      };
    }

    const prefix = commonPrefix(matches);
    if (prefix.length > word.length)
      return { line: `${head}${prefix}`, matches: [] };

    const slash = word.lastIndexOf("/");
    return {
      line,
      matches: matches.map((match) =>
        slash === -1 ? match : match.slice(slash + 1),
      ),
    };
  }

  return { cwd: () => cwd, run, complete, commandNames };
}
