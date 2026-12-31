# JARVIS — Project Operations

JARVIS is a project-focused AI operations command center. It coordinates specialist agents and connected engineering tools while keeping consequential actions under human approval.

## Product principles

- **Human control first:** no merge, deployment, destructive change, or permission escalation without explicit approval.
- **Least privilege:** integrations begin read-only and use narrowly scoped credentials.
- **Traceability:** decisions, task transitions, tool calls, and approvals are recorded.
- **Provider-neutral orchestration:** Claude, Kimi, ChatGPT, and future agents are adapters, not hard-coded dependencies.
- **Honest status:** every operation is marked passed, failed, blocked, or not run.

## MVP scope

1. Responsive project dashboard.
2. Project, task, agent, and approval domain model.
3. Cloudflare Worker with an Agents SDK coordinator.
4. Read-only GitHub repository and pull-request visibility.
5. Approval queue before any future write-capable operation.

## Architecture

```text
React + TypeScript dashboard
          |
          v
Cloudflare Worker API
          |
          v
JARVIS Agent (Durable Object)
          |
     +----+-------------------+
     |                        |
  D1 database            Agent adapters
  (next phase)          Claude / Kimi /
                        ChatGPT / GitHub
```

The current scaffold uses a SQLite-backed Durable Object for agent state. D1 is deferred until a database is deliberately provisioned. Cloudflare Workflows will be introduced for long-running, retryable jobs after the API and persistence layer are validated.

## Repository layout

- `apps/dashboard` — React + TypeScript command center.
- `apps/worker` — Cloudflare Worker and Agents SDK runtime.
- `packages/core` — shared domain types and approval policy.
- `migrations` — planned D1 schema.
- `docs` — architecture, security, and integration instructions.

## Local development

Requirements: Node.js 22 and pnpm 10.

```sh
pnpm install
```

In a first terminal:

```sh
pnpm dev:worker
```

In a second terminal:

```sh
pnpm dev
```

The dashboard is served on port 5173 and proxies API and Agent requests to the local Worker on port 8787.

To enable live GitHub repository data, copy `apps/worker/.dev.vars.example` to `apps/worker/.dev.vars` and add a fine-grained read-only GitHub token. Never commit the real `.dev.vars` file or any credential.

## Validation

```sh
pnpm typecheck
pnpm build
```

GitHub Actions runs the same typecheck and build commands on pushes to `main` and pull requests.

## Safety boundary

The MVP is read-only against GitHub. It must not merge pull requests, push commits, alter repository settings, or deploy applications. Such capabilities require a separate implementation, explicit user approval, and auditable policy checks.

## Status

**Stage:** foundation + read-only GitHub adapter  
**Deployment:** not configured  
**Cloudflare resources:** none created by this repository  
**CI:** configured; passing status must be confirmed from GitHub Actions
