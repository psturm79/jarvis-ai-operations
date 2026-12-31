export type ProjectStatus = "active" | "paused" | "archived";
export type TaskStatus = "queued" | "running" | "blocked" | "succeeded" | "failed" | "cancelled";
export type AgentProvider = "claude" | "kimi" | "chatgpt" | "github" | "system";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "expired";
export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface Project {
  id: string;
  name: string;
  description: string;
  repositoryUrl?: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AgentProfile {
  id: string;
  name: string;
  provider: AgentProvider;
  role: string;
  enabled: boolean;
  capabilities: string[];
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  assignedAgentId?: string;
  risk: RiskLevel;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalRequest {
  id: string;
  projectId: string;
  taskId?: string;
  action: string;
  rationale: string;
  risk: RiskLevel;
  status: ApprovalStatus;
  requestedAt: string;
  decidedAt?: string;
}

export interface ActivityEvent {
  id: string;
  projectId?: string;
  actor: string;
  event: string;
  outcome: "passed" | "failed" | "blocked" | "not_run";
  createdAt: string;
}

export const PROTECTED_ACTIONS = [
  "github.merge",
  "github.push",
  "github.settings.write",
  "cloudflare.deploy",
  "cloudflare.resource.delete",
  "secrets.write",
  "permissions.escalate"
] as const;

export function requiresHumanApproval(action: string): boolean {
  return PROTECTED_ACTIONS.some((protectedAction) =>
    action === protectedAction || action.startsWith(`${protectedAction}:`)
  );
}
