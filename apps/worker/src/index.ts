import { routeAgentRequest } from "agents";
import { JarvisAgent, type Env, type MissionStatus } from "./agent";
import { handleGitHubRequest } from "./github";

export { JarvisAgent };

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });

function primaryAgent(env: Env) {
  return env.JARVIS_AGENT.get(env.JARVIS_AGENT.idFromName("primary"));
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      const agent = await primaryAgent(env).getStatus();
      return json({
        name: "JARVIS",
        status: "ok",
        version: agent.version,
        mode: "read-only integrations + local mission management",
        deploymentConfigured: false,
        missionCount: agent.missions.length
      });
    }

    if (url.pathname === "/api/policy") {
      return json({
        writeOperationsEnabled: false,
        approvalRequiredFor: [
          "GitHub merge or push",
          "Repository settings changes",
          "Cloudflare deployments and resource deletion",
          "Secret changes and permission escalation"
        ]
      });
    }

    if (url.pathname === "/api/missions" && request.method === "GET") {
      const missions = await primaryAgent(env).listMissions();
      return json({ missions, total: missions.length });
    }

    if (url.pathname === "/api/missions" && request.method === "POST") {
      try {
        const body = await request.json() as {
          title?: string;
          description?: string;
          project?: string;
          priority?: "low" | "normal" | "high" | "urgent";
        };
        if (typeof body.title !== "string") return json({ error: "A mission title is required." }, 400);
        const mission = await primaryAgent(env).createMission({ ...body, title: body.title });
        return json({ mission }, 201);
      } catch (error) {
        return json({ error: error instanceof Error ? error.message : "Invalid mission payload." }, 400);
      }
    }

    const missionStatusMatch = url.pathname.match(/^\/api\/missions\/([a-f0-9-]+)\/status$/i);
    if (missionStatusMatch && request.method === "PATCH") {
      try {
        const body = await request.json() as { status?: MissionStatus };
        if (!body.status) return json({ error: "A mission status is required." }, 400);
        const mission = await primaryAgent(env).updateMissionStatus(missionStatusMatch[1], body.status);
        return mission ? json({ mission }) : json({ error: "Mission not found." }, 404);
      } catch (error) {
        return json({ error: error instanceof Error ? error.message : "Invalid status." }, 400);
      }
    }

    if (url.pathname.startsWith("/api/missions")) {
      return json({ error: "Method not allowed." }, 405);
    }

    const githubResponse = await handleGitHubRequest(request, env, url);
    if (githubResponse) return githubResponse;

    const agentResponse = await routeAgentRequest(request, env);
    return agentResponse ?? json({ error: "Not found" }, 404);
  }
};
