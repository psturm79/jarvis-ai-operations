# Security and approval model

## Default-deny posture

The MVP starts in read-only mode. Provider credentials and write-capable integrations are intentionally absent.

## Human approval required

The following operations must always create an approval request and wait for an explicit human decision:

- Merging or pushing GitHub changes.
- Changing repository settings, branch protections, or collaborators.
- Deploying or deleting Cloudflare resources.
- Creating, rotating, or exposing secrets.
- Escalating agent or integration permissions.

## Credential handling

- Store credentials as Cloudflare secrets, never in Git.
- Use separate credentials per integration and environment.
- Prefer read-only GitHub scopes for the first integration.
- Do not expose secrets to model prompts, browser clients, logs, or activity events.

## Auditability

Record actor, requested action, project, risk, decision, timestamp, and outcome. Never label an operation successful until the provider confirms success.

## Incident response

Disable the affected integration, revoke its credential at the provider, preserve relevant audit events, and review the scope of access before reconnecting.
