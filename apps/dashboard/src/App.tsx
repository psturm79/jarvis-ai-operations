import { useEffect, useState } from "react";
import { Activity, Bot, CheckCircle2, CircleDot, GitBranch, Layers3, ShieldCheck, Workflow, RefreshCw, ExternalLink, LockKeyhole } from "lucide-react";

const API = "https://jarvis-project-operations.jarvis-psturm79.workers.dev";
type Repo={id:number;fullName:string;description:string|null;private:boolean;htmlUrl:string;defaultBranch:string;updatedAt:string};
type Mission={id:string;title:string;description:string;project:string;status:"queued"|"running"|"blocked"|"succeeded"|"failed";priority:"low"|"normal"|"high"|"urgent";owner:string;createdAt:string};
type Health={status:string;github:string;missionWrites:string;providers:{claude:string;kimi:string;chatgpt:string}};
const featured=[{fullName:"psturm79/MeikeOS-Public-repository",label:"MeikeOS"},{fullName:"psturm79/jarvis-ai-operations",label:"JARVIS"}];

function App(){
 const [repos,setRepos]=useState<Repo[]>([]),[health,setHealth]=useState<Health|null>(null);
 const [connection,setConnection]=useState<"loading"|"connected"|"missing"|"error">("loading");
 const [message,setMessage]=useState("Connecting to JARVIS Cloudflare Worker…");
 const [lastUpdated,setLastUpdated]=useState<string|null>(null);
 const [latestRun,setLatestRun]=useState<any>(null),[openPulls,setOpenPulls]=useState<number|null>(null);
 const [missions,setMissions]=useState<Mission[]>([]),[newMission,setNewMission]=useState("");
 const [missionError,setMissionError]=useState(""),[savingMission,setSavingMission]=useState(false);

 async function load(){
  setConnection("loading");setMessage("Connecting to JARVIS Cloudflare Worker…");
  try{
   const [h,r,m,w,p]=await Promise.all([
    fetch(API+"/api/health"),fetch(API+"/api/github/repos"),fetch(API+"/api/missions"),
    fetch(API+"/api/github/repos/psturm79/jarvis-ai-operations/actions/runs"),
    fetch(API+"/api/github/repos/psturm79/jarvis-ai-operations/pulls")
   ]);
   if(h.ok)setHealth(await h.json());
   if(m.ok){const data=await m.json();setMissions(data.missions||[]);}
   if(r.ok){const data=await r.json();setRepos(data.repositories||[]);setConnection("connected");setMessage((data.repositories||[]).length+" repositories loaded from GitHub");}
   else{const data=await r.json().catch(()=>({}));setRepos([]);setConnection(r.status===503?"missing":"error");setMessage(data.setup||data.error||"GitHub connection unavailable.");}
   if(w.ok){const data=await w.json();setLatestRun(data.workflowRuns?.[0]||null);}
   if(p.ok){const data=await p.json();setOpenPulls(data.pullRequests?.length??0);}
   setLastUpdated(new Date().toLocaleTimeString());
  }catch{setConnection("error");setMessage("The JARVIS Worker could not be reached. Check the Cloudflare endpoint.");}
 }
 useEffect(()=>{void load();},[]);
 async function addMission(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();if(!newMission.trim()||savingMission)return;
  setSavingMission(true);setMissionError("");
  try{
   const response=await fetch(API+"/api/missions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({title:newMission,project:"JARVIS",priority:"normal"})});
   const data=await response.json();if(!response.ok||!data.mission)throw new Error(data.error||"Mission creation failed.");
   setMissions(current=>[data.mission,...current]);setNewMission("");
  }catch(error){setMissionError(error instanceof Error?error.message:"Mission creation failed.");}
  finally{setSavingMission(false);}
 }
 async function advanceMission(mission:Mission){
  const next=mission.status==="queued"?"running":"succeeded";
  try{const response=await fetch(API+"/api/missions/"+mission.id+"/status",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({status:next})});const data=await response.json();if(response.ok)setMissions(current=>current.map(item=>item.id===mission.id?data.mission:item));else setMissionError(data.error||"Mission update blocked.");}
  catch{setMissionError("Worker unavailable; mission was not changed.");}
 }
 const selected=featured.map(item=>({...item,repo:repos.find(repo=>repo.fullName.toLowerCase()===item.fullName.toLowerCase())}));
 const shown=selected.filter(item=>item.repo);
 return <main className="shell">
  <aside className="sidebar"><div className="brand"><div className="brand-mark">J</div><div><strong>JARVIS</strong><small>PROJECT OPERATIONS</small></div></div><div className="nav-label">WORKSPACE</div><a className="nav active"><Layers3 size={17}/> Overview</a><a className="nav"><Workflow size={17}/> Projects <span>{shown.length}</span></a><a className="nav"><Bot size={17}/> Agents <span>{health?Object.values(health.providers).filter(x=>x==="configured").length:0}</span></a><a className="nav"><ShieldCheck size={17}/> Approvals <span>0</span></a><a className="nav"><Activity size={17}/> Activity</a><div className="sidebar-bottom"><div className="secure"><ShieldCheck size={16}/><span><b>Protected mode</b><small>Human approval required</small></span></div><small className="version">JARVIS MVP · v0.4.0</small></div></aside>
  <section className="content"><header className="topbar"><div><div className="eyebrow">WORKSPACE / OVERVIEW</div><h1>Command center</h1><p>Your projects, agents and operational signals in one place.</p></div><div className="top-right"><span className={connection==="connected"?"live-dot":"idle-dot"}/>{connection==="connected"?"WORKER ONLINE":"WORKER STATUS"}<div className="avatar">P</div></div></header>
   <section className="welcome"><div><div className="eyebrow light">JARVIS PROJECT OPERATIONS</div><h2>One command center.<br/><em>Every project in sync.</em></h2><p>Live Cloudflare API · GitHub read access · protected agent adapters.</p></div><div className="orb"><div className="orb-inner">J</div></div></section>
   <div className="section-heading"><div><h3>Workspace overview</h3><p>Live data from the deployed Cloudflare Worker.</p></div><span className="muted-pill"><CircleDot size={13}/> {health?.status==="ok"?"Worker online":"Checking API"}</span></div>
   <div className="stats"><div className="stat"><span>GITHUB REPOSITORIES</span><strong>{connection==="connected"?repos.length:"—"}</strong><small>{connection==="connected"?"Visible to configured token":"GitHub token required"}</small></div><div className="stat"><span>FEATURED PROJECTS</span><strong>{shown.length}</strong><small>Matched from live repository data</small></div><div className="stat"><span>OPEN PULL REQUESTS</span><strong>{openPulls===null?"—":openPulls}</strong><small>JARVIS repository · GitHub</small></div><div className="stat"><span>LAST CI RESULT</span><strong className="runtime">{latestRun?(latestRun.conclusion||latestRun.status):"—"}</strong><small>{latestRun?latestRun.name:"No workflow result yet"}</small></div></div>
   <section className="panel mission-panel"><div className="panel-head"><div><h3>Mission control</h3><p>Persistent tasks · SQLite Durable Object</p></div><span className="muted-pill"><Workflow size={13}/> {missions.length} missions</span></div><form className="mission-form" onSubmit={addMission}><input value={newMission} onChange={event=>setNewMission(event.target.value)} maxLength={120} placeholder="Give JARVIS a mission…" aria-label="New mission title"/><button type="submit" disabled={!newMission.trim()||savingMission}>{savingMission?"Adding…":"Add mission"}</button></form>{missionError&&<p className="mission-error"><LockKeyhole size={12}/> {missionError}</p>}<div className="mission-list">{missions.map(mission=><article className="mission" key={mission.id}><div className={"mission-state "+mission.status}>{mission.status==="succeeded"?"✓":mission.status==="blocked"?"!":"•"}</div><div className="mission-copy"><div className="mission-title"><b>{mission.title}</b><span className={"mission-badge "+mission.status}>{mission.status}</span></div><p>{mission.description||mission.project}</p><small>{mission.project} · {mission.owner} · {mission.priority} priority</small></div>{(mission.status==="queued"||mission.status==="running")&&<button className="mission-action" type="button" onClick={()=>void advanceMission(mission)}>{mission.status==="queued"?"Start":"Complete"}</button>}</article>)}{missions.length===0&&<div className="empty-state">No saved missions yet. Mission writes require a JARVIS access key.</div>}</div></section>
   <div className="columns"><section className="panel projects"><div className="panel-head"><div><h3>Connected projects</h3><p>Selected repositories from GitHub</p></div><button type="button" onClick={()=>void load()} aria-label="Refresh data"><RefreshCw size={14}/> Refresh</button></div>{connection==="loading"&&<div className="empty-state">Loading live data…</div>}{connection!=="loading"&&connection!=="connected"&&<div className="connection-box"><b>GitHub is not connected yet</b><p>{message}</p><small>Set GITHUB_TOKEN in Cloudflare Worker secrets to enable read-only access.</small></div>}{connection==="connected"&&shown.length===0&&<div className="empty-state">GitHub is connected, but the featured repositories were not returned by this token.</div>}{shown.map(({label,repo})=>repo&&<article className="project" key={repo.id}><div className="project-icon blue">{label.slice(0,1)}</div><div className="project-info"><div className="project-title"><b>{label}</b><span className={"status "+(repo.private?"violet":"green")}>{repo.private?"Private":"Public"}</span></div><p>{repo.description||repo.fullName}</p><div className="repo-meta">Default branch: {repo.defaultBranch}</div></div><a className="repo-link" href={repo.htmlUrl} target="_blank" rel="noreferrer" aria-label={"Open "+repo.fullName}><ExternalLink size={15}/></a></article>)}</section>
   <section className="panel activity"><div className="panel-head"><div><h3>Agent & integration status</h3><p>{lastUpdated?"Refreshed "+lastUpdated:"Operational signals"}</p></div><Activity size={18}/></div><article className="event"><div className="event-icon"><CheckCircle2 size={16}/></div><div><b>Cloudflare Worker API</b><p>{health?.status==="ok"?"Online · persistent mission storage":message}</p><small>{health?.version||"Awaiting health response"}</small></div></article><article className="event"><div className="event-icon"><ShieldCheck size={16}/></div><div><b>Human approval policy</b><p>GitHub writes, deployments and destructive actions remain disabled.</p><small>Enforced by Worker policy</small></div></article><article className="event"><div className="event-icon"><GitBranch size={16}/></div><div><b>GitHub read adapter</b><p>{health?.github==="configured"?"Token configured; read-only API enabled":"Waiting for GITHUB_TOKEN secret."}</p><small>{latestRun? <a href={latestRun.htmlUrl} target="_blank" rel="noreferrer">View latest run <ExternalLink size={10}/></a>:"No live CI result"}</small></div></article>{(["claude","kimi","chatgpt"] as const).map(provider=><article className="event" key={provider}><div className="event-icon"><Bot size={16}/></div><div><b>{provider==="chatgpt"?"OpenAI / ChatGPT":provider==="claude"?"Anthropic / Claude":"Moonshot / Kimi"}</b><p>{health?.providers?.[provider]==="configured"?"API key configured · analysis-only adapter":"API key not configured"}</p><small>{health?.providers?.[provider]||"Checking"}</small></div></article>)}</section></div>
   <footer><span>JARVIS · PROJECT OPERATIONS</span><span><ShieldCheck size={13}/> SAFE BY DESIGN</span></footer>
  </section>
 </main>;
}
export default App;