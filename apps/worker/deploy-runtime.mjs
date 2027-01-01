const ALLOWED_ORIGINS = new Set(["https://jarvis-mobile-command.pages.dev", "https://6606d33d.jarvis-mobile-command.pages.dev", "http://localhost:5173"]);
const headers = (origin) => ({
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "access-control-allow-origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://6606d33d.jarvis-mobile-command.pages.dev",
  "vary": "Origin",
  "access-control-allow-headers": "content-type, authorization",
  "access-control-allow-methods": "GET, POST, PATCH, OPTIONS"
});
const json = (value, status = 200, origin = "") => new Response(JSON.stringify(value), { status, headers: headers(origin) });
const providers = (env) => ({
  claude: env.ANTHROPIC_API_KEY ? "configured" : "not_configured",
  kimi: env.MOONSHOT_API_KEY ? "configured" : "not_configured",
  chatgpt: env.OPENAI_API_KEY ? "configured" : "not_configured"
});
const authorized = (request, env) => Boolean(env.JARVIS_ACCESS_KEY) && request.headers.get("authorization") === "Bearer " + env.JARVIS_ACCESS_KEY;

async function github(request, env, path, origin) {
  if (!env.GITHUB_TOKEN) return json({ connected: false, error: "GitHub token is not configured.", setup: "Add GITHUB_TOKEN as a Cloudflare Worker secret." }, 503, origin);
  const apiPath = path.replace(/^\/api\/github/, "");
  const response = await fetch("https://api.github.com" + apiPath, {
    headers: { authorization: "Bearer " + env.GITHUB_TOKEN, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "JARVIS-Project-Operations" }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) return json({ connected: false, error: payload.message || "GitHub API request failed.", status: response.status }, response.status, origin);
  if (apiPath === "/repos") return json({ connected: true, repositories: (Array.isArray(payload) ? payload : []).map((r) => ({ id:r.id, fullName:r.full_name, description:r.description, private:r.private, htmlUrl:r.html_url, defaultBranch:r.default_branch, updatedAt:r.updated_at })) }, 200, origin);
  if (apiPath.endsWith("/pulls")) return json({ connected:true, pullRequests: (Array.isArray(payload) ? payload : []).map((p) => ({number:p.number,title:p.title,state:p.state,htmlUrl:p.html_url})) }, 200, origin);
  if (apiPath.endsWith("/actions/runs")) return json({ connected:true, workflowRuns: (payload.workflow_runs || []).map((r) => ({id:r.id,name:r.name,displayTitle:r.display_title,status:r.status,conclusion:r.conclusion,htmlUrl:r.html_url,updatedAt:r.updated_at})) }, 200, origin);
  return json({ connected:true, data:payload }, 200, origin);
}

async function askProvider(provider, request, env, origin) {
  if (!authorized(request, env)) return json({ error: "A valid JARVIS access key is required." }, env.JARVIS_ACCESS_KEY ? 401 : 503, origin);
  let body;
  try { body = await request.json(); } catch { return json({ error:"Invalid JSON." },400,origin); }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > 12000) return json({ error:"Prompt must contain 1–12000 characters." },400,origin);
  const system = "You are a specialist assistant inside JARVIS Project Operations. Provide analysis and recommendations only. Do not claim to execute tools, change repositories, deploy, or perform external actions. Flag uncertainty and request human approval for consequential operations.";
  let endpoint, key, payload, extract;
  if (provider === "claude") {
    key=env.ANTHROPIC_API_KEY; endpoint="https://api.anthropic.com/v1/messages";
    payload={model:"claude-3-7-sonnet-latest",max_tokens:1600,system,messages:[{role:"user",content:prompt}]};
    extract=(data)=>(data.content||[]).filter((x)=>x.type==="text").map((x)=>x.text).join("\n");
  } else if (provider === "kimi") {
    key=env.MOONSHOT_API_KEY; endpoint="https://api.moonshot.ai/v1/chat/completions";
    payload={model:"kimi-k2.5",max_tokens:1600,messages:[{role:"system",content:system},{role:"user",content:prompt}]};
    extract=(data)=>data.choices?.[0]?.message?.content || "";
  } else if (provider === "chatgpt") {
    key=env.OPENAI_API_KEY; endpoint="https://api.openai.com/v1/responses";
    payload={model:"gpt-4.1",instructions:system,input:prompt,max_output_tokens:1600};
    extract=(data)=>data.output?.flatMap((item)=>item.content||[]).filter((x)=>x.type==="output_text").map((x)=>x.text).join("\n") || "";
  } else return json({error:"Unknown provider."},404,origin);
  if (!key) return json({error:provider+" API key is not configured."},503,origin);
  const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+key,...(provider==="claude"?{"anthropic-version":"2023-06-01"}:{})},body:JSON.stringify(payload)});
  const data=await response.json().catch(()=>({}));
  if (!response.ok) return json({error:data.error?.message || "Provider request failed.",provider,status:response.status},502,origin);
  return json({provider,answer:extract(data),model:provider==="claude"?payload.model:payload.model,executedTools:[],humanApprovalRequired:true},200,origin);
}

export class JarvisAgent {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin") || "";
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers:headers(origin)});
    let missions = await this.ctx.storage.get("missions") || [];
    if (url.pathname === "/missions" && request.method === "GET") return json({missions,total:missions.length},200,origin);
    if (url.pathname === "/missions" && request.method === "POST") {
      if (!authorized(request,this.env)) return json({error:"Mission writes are locked until JARVIS_ACCESS_KEY is configured."},this.env.JARVIS_ACCESS_KEY?401:503,origin);
      let body; try { body=await request.json(); } catch { return json({error:"Invalid JSON"},400,origin); }
      const title=typeof body.title==="string"?body.title.trim():"";
      if (!title || title.length>120) return json({error:"Title must contain 1–120 characters."},400,origin);
      const now=new Date().toISOString();
      const mission={id:crypto.randomUUID(),title,description:String(body.description||"").slice(0,1000),project:String(body.project||"JARVIS").slice(0,60),status:"queued",priority:["low","normal","high","urgent"].includes(body.priority)?body.priority:"normal",owner:"JARVIS",createdAt:now,updatedAt:now};
      missions=[mission,...missions]; await this.ctx.storage.put("missions",missions); return json({mission},201,origin);
    }
    const match=url.pathname.match(/^\/missions\/([a-f0-9-]+)\/status$/i);
    if (match && request.method==="PATCH") {
      if (!authorized(request,this.env)) return json({error:"Mission writes are locked until JARVIS_ACCESS_KEY is configured."},this.env.JARVIS_ACCESS_KEY?401:503,origin);
      let body; try { body=await request.json(); } catch { return json({error:"Invalid JSON"},400,origin); }
      const allowed=["queued","running","blocked","succeeded","failed"];
      if (!allowed.includes(body.status)) return json({error:"Invalid status."},400,origin);
      const index=missions.findIndex((m)=>m.id===match[1]);
      if(index<0)return json({error:"Mission not found."},404,origin);
      missions[index]={...missions[index],status:body.status,updatedAt:new Date().toISOString()};
      await this.ctx.storage.put("missions",missions); return json({mission:missions[index]},200,origin);
    }
    return json({error:"Not found"},404,origin);
  }
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url), origin=request.headers.get("origin")||"";
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers:headers(origin)});
    if(url.pathname==="/api/health")return json({name:"JARVIS",status:"ok",version:"0.4.0",runtime:"Cloudflare Worker + SQLite Durable Object",missionStorage:"persistent",github:env.GITHUB_TOKEN?"configured":"not_configured",missionWrites:env.JARVIS_ACCESS_KEY?"protected":"locked_pending_access_key",providers:providers(env),writeOperationsEnabled:false},200,origin);
    if(url.pathname==="/api/policy")return json({writeOperationsEnabled:false,approvalRequiredFor:["GitHub push or merge","Cloudflare deployments and resource deletion","Secrets and permission changes"],providerExecutionEnabled:Boolean(env.JARVIS_ACCESS_KEY),providerToolsEnabled:false},200,origin);
    if(url.pathname==="/api/missions"||url.pathname.startsWith("/api/missions/")) {
      const id=env.JARVIS_AGENT.idFromName("primary"),stub=env.JARVIS_AGENT.get(id),target=new URL(request.url);
      target.pathname=target.pathname.replace(/^\/api/,""); return stub.fetch(new Request(target,request));
    }
    if(url.pathname.startsWith("/api/github/"))return github(request,env,url.pathname,origin);
    const providerMatch=url.pathname.match(/^\/api\/agents\/(claude|kimi|chatgpt)\/message$/);
    if(providerMatch&&request.method==="POST")return askProvider(providerMatch[1],request,env,origin);
    if(url.pathname==="/api/agents"&&request.method==="GET")return json({providers:providers(env),toolsEnabled:false,executionMode:"analysis_only"},200,origin);
    return json({name:"JARVIS",message:"Project operations API is online.",endpoints:["/api/health","/api/policy","/api/missions","/api/github/repos","/api/agents","/api/agents/:provider/message"]},200,origin);
  }
};