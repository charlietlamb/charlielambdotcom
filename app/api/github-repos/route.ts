import { fetchReadme, fetchRepos, isRepoName } from "@/lib/github/repos";

const CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      ...(status === 200 ? { "cache-control": CACHE } : {}),
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  const login = process.env.GITHUB_LOGIN || "charlietlamb";
  const token = process.env.GITHUB_TOKEN;
  const readmeFor = new URL(request.url).searchParams.get("readme");

  try {
    if (readmeFor === null) return json(await fetchRepos(login, token));
    if (!isRepoName(readmeFor)) return json({ error: "invalid repo" }, 400);

    const readme = await fetchReadme(login, readmeFor, token);
    if (readme === null) return json({ error: "no readme" }, 404);
    return new Response(readme, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": CACHE,
      },
    });
  } catch (error) {
    return json({ error: (error as Error).message }, 502);
  }
}
