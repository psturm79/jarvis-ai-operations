const API = "https://api.github.com";

export interface GitHubEnv {
  GITHUB_TOKEN?: string;
}

async function githubRequest(path: string, token: string): Promise<Response> {
  return fetch(`${API}${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "x-github-api-version": "2022-11-28",
      "user-agent": "JARVIS-Project-Operations"
    }
  });
}

export async function handleGitHubRequest(
  request: Request,
  env: GitHubEnv,
  url: URL
): Promise<Response | null> {
  if (!url.pathname.startsWith("/api/github/")) return null;

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data, null, 2), {
      status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    });

  if (request.method !== "GET") return json({ error: "Read-only endpoint. Only GET is supported." }, 405);
  if (!env.GITHUB_TOKEN) {
    return json({
      connected: false,
      error: "GitHub integration is not configured.",
      setup: "Add a read-only GITHUB_TOKEN Worker secret. Never put it in source control."
    }, 503);
  }

  if (url.pathname === "/api/github/repos") {
    const response = await githubRequest("/user/repos?per_page=30&sort=updated&direction=desc", env.GITHUB_TOKEN);
    if (!response.ok) return json({ connected: false, error: "GitHub API request failed", upstreamStatus: response.status }, response.status);
    const repos = await response.json() as Array<Record<string, unknown>>;
    return json({
      connected: true,
      repositories: repos.map((repo) => ({
        id: repo.id,
        fullName: repo.full_name,
        description: repo.description,
        private: repo.private,
        htmlUrl: repo.html_url,
        defaultBranch: repo.default_branch,
        updatedAt: repo.updated_at
      }))
    });
  }

  const workflowMatch = url.pathname.match(/^\/api\/github\/repos\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/actions\/runs$/);
  if (workflowMatch) {
    const [, owner, name] = workflowMatch;
    const response = await githubRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/actions/runs?per_page=10`, env.GITHUB_TOKEN);
    if (!response.ok) return json({ connected: false, error: "GitHub API request failed", upstreamStatus: response.status }, response.status);
    const payload = await response.json() as { workflow_runs?: Array<Record<string, unknown>> };
    return json({
      connected: true,
      workflowRuns: (payload.workflow_runs || []).map((run) => ({
        id: run.id,
        name: run.name,
        displayTitle: run.display_title,
        status: run.status,
        conclusion: run.conclusion,
        htmlUrl: run.html_url,
        event: run.event,
        headSha: run.head_sha,
        createdAt: run.created_at,
        updatedAt: run.updated_at
      }))
    });
  }

  const match = url.pathname.match(/^\/api\/github\/repos\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pulls$/);
  if (match) {
    const [, owner, name] = match;
    const response = await githubRequest(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/pulls?state=open&per_page=30`, env.GITHUB_TOKEN);
    if (!response.ok) return json({ connected: false, error: "GitHub API request failed", upstreamStatus: response.status }, response.status);
    const pulls = await response.json() as Array<Record<string, unknown>>;
    return json({
      connected: true,
      pullRequests: pulls.map((pull) => ({
        number: pull.number,
        title: pull.title,
        state: pull.state,
        draft: pull.draft,
        htmlUrl: pull.html_url,
        updatedAt: pull.updated_at,
        head: (pull.head as Record<string, unknown> | undefined)?.ref,
        base: (pull.base as Record<string, unknown> | undefined)?.ref
      }))
    });
  }

  return json({ error: "Unknown GitHub endpoint" }, 404);
}
