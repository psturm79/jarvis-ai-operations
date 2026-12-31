import { routeAgentRequest } from "agents";
import { JarvisAgent, type Env } from "./agent";
import { handleGitHubRequest } from "./github";

export { JarvisAgent };

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({
        name: "JARVIS",
        status: "ok",
        version: "0.1.0",
        mode: "read-only scaffold",
        deploymentConfigured: false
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

    const githubResponse = await handleGitHubRequest(request, env, url);
    if (githubResponse) return githubResponse;

    const agentResponse = await routeAgentRequest(request, env);
    return agentResponse ?? json({ error: "Not found" }, 404);
  }
};
