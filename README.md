# JARVIS — Project Operations

JARVIS is a project-focused AI operations command center. It coordinates specialist agents and connected engineering tools while keeping consequential actions under human approval.

## Product principles

- **Human control first:** no merge, deployment, destructive change, or permission escalation without explicit approval.
- **Least privilege:** integrations begin read-only and use narrowly scoped credentials.
- **Traceability:** decisions, task transitions, tool calls, and approvals are recorded.
- **Provider-neutral orchestration:** Claude, Kimi, ChatGPT, and future agents are adapters, not hard-coded dependencies.
- **Honest status:** every operation is marked passed, failed, blocked, or not run.

## MVP scope

1. Project dashboard and activity feed.
2. Project, task, agent, and approval data model.
3. Cloudflare Worker API with an Agents SDK coordinator.
4. Read-only GitHub visibility for repositories, pull requests, and CI status.
5. Approval queue for any future write-capable operation.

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
     |                  Claude / Kimi /
  audit + tasks          ChatGPT / GitHub
```

Cloudflare Workflows will be introduced for long-running, retryable jobs once the first API and persistence layer are validated.

## Repository layout

- `apps/dashboard` — web command center.
- `apps/worker` — Cloudflare Worker and Agent runtime.
- `packages/core` — shared domain types and policy helpers.
- `migrations` — D1 schema.
- `docs` — architecture, security, and operational decisions.

## Local development

The initial scaffold is being built incrementally. Runtime commands and environment setup will be added alongside the corresponding application packages. Never commit API keys, OAuth tokens, or production secrets.

## Safety boundary

The MVP is read-only against GitHub. It must not merge pull requests, push commits, alter repository settings, or deploy applications. Such capabilities require a separate implementation, explicit user approval, and auditable policy checks.

## Status

**Stage:** foundation scaffold  
**Deployment:** not configured  
**Production resources:** none created by this repository
