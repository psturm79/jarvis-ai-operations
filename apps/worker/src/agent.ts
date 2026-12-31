import { Agent } from "agents";

export interface Env {
  GITHUB_TOKEN?: string;
  JARVIS_AGENT: DurableObjectNamespace<JarvisAgent>;
}

export type MissionStatus = "queued" | "running" | "blocked" | "succeeded" | "failed";
export type MissionPriority = "low" | "normal" | "high" | "urgent";

export interface Mission {
  id: string;
  title: string;
  description: string;
  project: string;
  status: MissionStatus;
  priority: MissionPriority;
  owner: "JARVIS" | "PABLO";
  createdAt: string;
  updatedAt: string;
}

export interface JarvisState {
  status: "ready";
  version: "0.2.0";
  missions: Mission[];
}

const starterMissions: Mission[] = [
  {
    id: "mission-001",
    title: "Connect GitHub project intelligence",
    description: "Read repositories, pull requests and latest workflow runs without write permissions.",
    project: "JARVIS",
    status: "succeeded",
    priority: "high",
    owner: "JARVIS",
    createdAt: "2026-12-31T12:00:00.000Z",
    updatedAt: "2026-12-31T12:00:00.000Z"
  },
  {
    id: "mission-002",
    title: "Build persistent mission queue",
    description: "Store tasks in the Agent's SQLite-backed state and expose safe task APIs.",
    project: "JARVIS",
    status: "running",
    priority: "high",
    owner: "JARVIS",
    createdAt: "2026-12-31T12:05:00.000Z",
    updatedAt: "2026-12-31T12:05:00.000Z"
  },
  {
    id: "mission-003",
    title: "Create agent provider adapters",
    description: "Define capability boundaries and connection health for Claude, Kimi and ChatGPT.",
    project: "JARVIS",
    status: "queued",
    priority: "normal",
    owner: "JARVIS",
    createdAt: "2026-12-31T12:10:00.000Z",
    updatedAt: "2026-12-31T12:10:00.000Z"
  },
  {
    id: "mission-004",
    title: "Add MeikeOS project health panel",
    description: "Track repository activity, pull requests, CI and release readiness.",
    project: "MeikeOS",
    status: "queued",
    priority: "normal",
    owner: "JARVIS",
    createdAt: "2026-12-31T12:15:00.000Z",
    updatedAt: "2026-12-31T12:15:00.000Z"
  },
  {
    id: "mission-005",
    title: "Review and approve next milestones",
    description: "Choose which integrations may be enabled after their permissions and costs are reviewed.",
    project: "JARVIS",
    status: "blocked",
    priority: "high",
    owner: "PABLO",
    createdAt: "2026-12-31T12:20:00.000Z",
    updatedAt: "2026-12-31T12:20:00.000Z"
  }
];

export class JarvisAgent extends Agent<Env, JarvisState> {
  initialState: JarvisState = {
    status: "ready",
    version: "0.2.0",
    missions: starterMissions
  };

  async getStatus() {
    return {
      name: "JARVIS",
      ...this.state,
      safety: {
        writeOperationsEnabled: false,
        humanApprovalRequired: true
      }
    };
  }

  async listMissions(): Promise<Mission[]> {
    return [...(this.state.missions || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createMission(input: {
    title: string;
    description?: string;
    project?: string;
    priority?: MissionPriority;
  }): Promise<Mission> {
    const title = input.title.trim();
    if (!title || title.length > 120) throw new Error("Title must contain 1–120 characters.");
    const description = (input.description || "").trim().slice(0, 1000);
    const project = (input.project || "JARVIS").trim().slice(0, 60) || "JARVIS";
    const priority: MissionPriority = ["low", "normal", "high", "urgent"].includes(input.priority || "")
      ? input.priority as MissionPriority
      : "normal";
    const now = new Date().toISOString();
    const mission: Mission = {
      id: crypto.randomUUID(),
      title,
      description,
      project,
      status: "queued",
      priority,
      owner: "JARVIS",
      createdAt: now,
      updatedAt: now
    };
    this.setState({ ...this.state, missions: [mission, ...(this.state.missions || [])] });
    return mission;
  }

  async updateMissionStatus(id: string, status: MissionStatus): Promise<Mission | null> {
    const allowed: MissionStatus[] = ["queued", "running", "blocked", "succeeded", "failed"];
    if (!allowed.includes(status)) throw new Error("Invalid mission status.");
    const missions = this.state.missions || [];
    const existing = missions.find((mission) => mission.id === id);
    if (!existing) return null;
    const updated = { ...existing, status, updatedAt: new Date().toISOString() };
    this.setState({
      ...this.state,
      missions: missions.map((mission) => mission.id === id ? updated : mission)
    });
    return updated;
  }
}
