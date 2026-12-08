import type { InitialFiles } from "just-bash/browser";
import type { Repo } from "@/lib/github/repos";
import { HOME, monthYear } from "@/lib/shell/format";
import { POSTS, SITE, SITE_PROJECTS, SOCIALS, STACK } from "@/lib/site";

async function loadReadme(repo: string): Promise<string> {
  const response = await fetch(
    `/api/github-repos?readme=${encodeURIComponent(repo)}`,
  );
  if (response.status === 404) return `# ${repo}\n\nNo README yet.\n`;
  if (!response.ok) throw new Error(`could not fetch README for ${repo}`);
  return response.text();
}

function projectFile(
  project: (typeof SITE_PROJECTS)[number],
  repo: Repo | undefined,
): string {
  return [
    `# ${project.name}`,
    "",
    project.description,
    "",
    `website  ${project.website}`,
    project.repo
      ? `source   https://github.com/${SITE.github}/${project.repo}`
      : "source   private",
    ...(repo
      ? [`stars    ${repo.stars}`, `language ${repo.language ?? "-"}`]
      : []),
    "",
  ].join("\n");
}

function postFile(post: (typeof POSTS)[number]): string {
  return [
    `# ${post.title}`,
    "",
    `${post.publication} · ${monthYear(post.publishedAt)}`,
    "",
    post.href,
    "",
  ].join("\n");
}

function repoFile(repo: Repo): string {
  return `${JSON.stringify(repo, null, 2)}\n`;
}

export function buildFiles(repos: Repo[]): InitialFiles {
  const byName = new Map(repos.map((repo) => [repo.name, repo]));

  const files: InitialFiles = {
    [`${HOME}/about.md`]: `# ${SITE.name}\n\n${SITE.intro}\n`,
    [`${HOME}/contact.md`]: [
      "# Contact",
      "",
      `email     ${SITE.email}`,
      ...SOCIALS.map((social) => `${social.slug.padEnd(9)} ${social.href}`),
      "",
    ].join("\n"),
    [`${HOME}/stack.md`]: [
      "# Stack",
      "",
      ...STACK.map((tool) => `${tool.name.padEnd(10)} ${tool.url}`),
      "",
      "Realistically whatever my agent wants...",
      "",
    ].join("\n"),
  };

  for (const project of SITE_PROJECTS) {
    files[`${HOME}/projects/${project.slug}.md`] = projectFile(
      project,
      project.repo ? byName.get(project.repo) : undefined,
    );
  }

  for (const post of POSTS) {
    files[`${HOME}/writing/${post.slug}.md`] = postFile(post);
  }

  for (const repo of repos) {
    files[`${HOME}/repos/${repo.name}/README.md`] = () => loadReadme(repo.name);
    files[`${HOME}/repos/${repo.name}/repo.json`] = repoFile(repo);
  }

  return files;
}
