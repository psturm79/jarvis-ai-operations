const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET, POST, PATCH, OPTIONS" } });

export class JarvisAgent {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET, POST, PATCH, OPTIONS" } });
    let missions = await this.ctx.storage.get("missions") || [];
    if (url.pathname === "/missions" && request.method === "GET") return json({ missions, total: missions.length });
    if (url.pathname === "/missions" && request.method === "POST") {\n      if (!this.env.JARVIS_ACCESS_KEY) return json({ error: "Mission writes are locked until JARVIS_ACCESS_KEY is configured." }, 503);\n      if (request.headers.get("authorization") !== `Bearer ${this.env.JARVIS_ACCESS_KEY}`) return json({ error: "Unauthorized." }, 401);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title || title.length > 120) return json({ error: "Title must contain 1–120 characters." }, 400);
      const mission = { id: crypto.randomUUID(), title, description: String(body.description || "").slice(0,1000), project: String(body.project || "JARVIS").slice(0,60), status: "queued", priority: ["low","normal","high","urgent"].includes(body.priority) ? body.priority : "normal", owner: "JARVIS", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      missions = [mission, ...missions]; await this.ctx.storage.put("missions", missions); return json({ mission }, 201);
    }
    const match = url.pathname.match(/^\/missions\/([a-f0-9-]+)\/status$/i);
    if (match && request.method === "PATCH") {\n      if (!this.env.JARVIS_ACCESS_KEY) return json({ error: "Mission writes are locked until JARVIS_ACCESS_KEY is configured." }, 503);\n      if (request.headers.get("authorization") !== `Bearer ${this.env.JARVIS_ACCESS_KEY}`) return json({ error: "Unauthorized." }, 401);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
      const allowed = ["queued","running","blocked","succeeded","failed"];
      if (!allowed.includes(body.status)) return json({ error: "Invalid status." }, 400);
      const index = missions.findIndex(m => m.id === match[1]);
      if (index < 0) return json({ error: "Mission not found." }, 404);
      missions[index] = { ...missions[index], status: body.status, updatedAt: new Date().toISOString() };
      await this.ctx.storage.put("missions", missions); return json({ mission: missions[index] });
    }
    return json({ error: "Not found" }, 404);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET, POST, PATCH, OPTIONS" } });
    if (url.pathname === "/api/health") return json({ name: "JARVIS", status: "ok", version: "0.3.0", runtime: "Cloudflare Worker + SQLite Durable Object", missionStorage: "persistent", github: env.GITHUB_TOKEN ? "configured" : "not_configured", missionWrites: env.JARVIS_ACCESS_KEY ? "protected" : "locked_pending_access_key", providers: { claude: "not_configured", kimi: "not_configured", chatgpt: "not_configured" }, writeOperationsEnabled: false });
    if (url.pathname === "/api/policy") return json({ writeOperationsEnabled: false, approvalRequiredFor: ["GitHub push or merge","Cloudflare deployments and resource deletion","Secrets and permission changes"], providerExecutionEnabled: false });
    if (url.pathname.startsWith("/api/missions")) {
      const id = env.JARVIS_AGENT.idFromName("primary");
      const stub = env.JARVIS_AGENT.get(id);
      const target = new URL(request.url); target.pathname = target.pathname.replace(/^\/api/, "");
      return stub.fetch(new Request(target, request));
    }
    if (url.pathname.startsWith("/api/github/")) return json({ connected: false, error: "GitHub token is not configured in the Worker secret store.", setup: "Configure a fine-grained read-only GitHub token as GITHUB_TOKEN in Cloudflare Worker secrets." }, 503);
    return json({ name: "JARVIS", message: "Project operations API is online.", endpoints: ["/api/health","/api/policy","/api/missions","/api/github/repos"] });
  }
};