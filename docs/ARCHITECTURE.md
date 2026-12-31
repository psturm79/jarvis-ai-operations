# JARVIS architecture

## Runtime

- Dashboard: React + TypeScript + Vite.
- API and orchestration: Cloudflare Workers and Agents SDK.
- Per-agent durable state: Durable Objects through the Agents SDK.
- Relational project data and audit events: Cloudflare D1.
- Long-running jobs: Cloudflare Workflows (later phase).

## Boundaries

The dashboard is a presentation layer. The Worker validates requests and enforces policy. The JARVIS Agent coordinates tasks and records state. Provider adapters own external API details and must not bypass policy checks.

## Initial delivery sequence

1. Establish shared domain types, D1 schema, and health/policy endpoints.
2. Add read-only GitHub repository, pull request, and workflow status adapters.
3. Add project/task CRUD and activity persistence.
4. Add agent provider adapters and task routing.
5. Add an approval queue and controlled write operations only after security review.

## Deployment

No Cloudflare resources are created by this scaffold. Configure a D1 database and Durable Object migration deliberately, then add the real D1 database ID and secrets in the Cloudflare environment before deployment.
