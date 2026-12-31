# GitHub integration

The first adapter is deliberately read-only.

## Endpoints

- `GET /api/github/repos` — list repositories visible to the configured token.
- `GET /api/github/repos/:owner/:repo/pulls` — list open pull requests for a repository.

All other methods are rejected. The adapter does not create branches, push commits, merge pull requests, change repository settings, or trigger deployments.

## Configure locally

1. Create a fine-grained GitHub token restricted to the repositories JARVIS should inspect.
2. Grant only the minimum read permissions required for repository metadata and pull requests.
3. Copy `apps/worker/.dev.vars.example` to `apps/worker/.dev.vars`.
4. Put the token in the local `.dev.vars` file. This file is ignored by Git.
5. Start the Worker locally with `pnpm dev:worker`.

For a deployed Worker, configure `GITHUB_TOKEN` as a Cloudflare Worker secret. Do not put credentials in `wrangler.jsonc`, source files, dashboard code, or GitHub Actions logs.

## Response behavior

If no token is configured, the endpoint returns HTTP 503 with setup guidance. Upstream GitHub errors are surfaced with a generic message and status code; token contents are never returned.
