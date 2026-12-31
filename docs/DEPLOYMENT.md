# Production Worker deployment

The mobile Pages preview is a separate static prototype. The actual JARVIS API and Agent runtime are deployed as the Cloudflare Worker defined in `apps/worker/wrangler.jsonc`.

## Required GitHub Actions secrets

Add these repository secrets in GitHub → Settings → Secrets and variables → Actions:

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token scoped to the JARVIS account with **Workers Scripts: Edit**. Do not use the Global API Key.
- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID.

The deployment workflow is `.github/workflows/deploy-worker.yml`. It runs manually or when Worker-related files change on `main`. It installs dependencies, typechecks the Worker, and deploys with Wrangler.

## First deployment

1. Add the two secrets above.
2. Open the repository Actions tab.
3. Select **Deploy JARVIS Worker** and run the workflow on `main`.
4. Verify the Worker health endpoint at `https://jarvis-project-operations.<your-workers-subdomain>.workers.dev/api/health`.

The Worker may require enabling its workers.dev subdomain in Cloudflare if the account has not enabled one yet.

## Integrations are deliberately not implied

The Worker currently has a read-only GitHub adapter and a Durable Object mission coordinator. A GitHub token is not configured by this repository. Claude, Kimi and ChatGPT API adapters are not connected yet. Do not add provider credentials until their adapters, permission boundaries, and tests are implemented.

## Security

- Never paste API tokens into issues, pull requests, chat, source files, or logs.
- Use fine-grained GitHub credentials with read-only repository and Actions permissions for the initial integration.
- Keep merges, pushes, deployments, destructive actions, secret changes, and permission changes behind explicit approval.
- The deployment workflow deploys code only; it does not grant agents permission to perform those actions.
