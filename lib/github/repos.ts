export type Repo = {
  name: string;
  description: string | null;
  url: string;
  homepage: string | null;
  language: string | null;
  stars: number;
  forks: number;
  topics: string[];
  pushedAt: string;
  createdAt: string;
};

type GitHubRepo = {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics?: string[];
  pushed_at: string;
  created_at: string;
  fork: boolean;
  archived: boolean;
};

const REPO_NAME = /^[\w.-]{1,100}$/;

export function isRepoName(name: string): boolean {
  return REPO_NAME.test(name);
}

function githubHeaders(token: string | undefined, accept: string) {
  return {
    accept,
    "user-agent": "charlielamb-portfolio-shell",
    ...(token ? { authorization: `bearer ${token}` } : {}),
  };
}

export async function fetchRepos(
  login: string,
  token: string | undefined,
): Promise<Repo[]> {
  const response = await fetch(
    `https://api.github.com/users/${login}/repos?type=owner&sort=pushed&per_page=100`,
    {
      headers: githubHeaders(token, "application/vnd.github+json"),
      next: { revalidate: 3600 },
    },
  );
  if (!response.ok) throw new Error(`GitHub responded ${response.status}`);

  const repos = (await response.json()) as GitHubRepo[];
  return repos
    .filter((repo) => !repo.fork && !repo.archived)
    .map((repo) => ({
      name: repo.name,
      description: repo.description,
      url: repo.html_url,
      homepage: repo.homepage || null,
      language: repo.language,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      topics: repo.topics ?? [],
      pushedAt: repo.pushed_at,
      createdAt: repo.created_at,
    }));
}

export async function fetchReadme(
  login: string,
  repo: string,
  token: string | undefined,
): Promise<string | null> {
  const response = await fetch(
    `https://api.github.com/repos/${login}/${repo}/readme`,
    {
      headers: githubHeaders(token, "application/vnd.github.raw+json"),
      next: { revalidate: 3600 },
    },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub responded ${response.status}`);
  return response.text();
}
