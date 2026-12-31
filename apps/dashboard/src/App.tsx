import { useEffect, useState } from "react";
import { Activity, Bot, CheckCircle2, CircleDot, GitBranch, Layers3, ShieldCheck, Workflow, RefreshCw, ExternalLink } from "lucide-react";

type Repo = {
  id: number;
  fullName: string;
  description: string | null;
  private: boolean;
  htmlUrl: string;
  defaultBranch: string;
  updatedAt: string;
};
type GitHubResponse = { connected: boolean; repositories?: Repo[]; error?: string; setup?: string };
type WorkflowRun = { id: number; name: string; displayTitle: string; status: string; conclusion: string | null; htmlUrl: string; updatedAt: string };
type WorkflowResponse = { connected: boolean; workflowRuns?: WorkflowRun[] };
type Mission = { id: string; title: string; description: string; project: string; status: "queued" | "running" | "blocked" | "succeeded" | "failed"; priority: "low" | "normal" | "high" | "urgent"; owner: string; createdAt: string };
type MissionResponse = { missions: Mission[]; total: number };

const featured = [
  { fullName: "psturm79/MeikeOS-Public-repository", label: "MeikeOS" },
  { fullName: "psturm79/jarvis-ai-operations", label: "JARVIS" }
];

function App() {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [connection, setConnection] = useState<"loading" | "connected" | "missing" | "error">("loading");
  const [message, setMessage] = useState("Connecting to the local JARVIS Worker…");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [latestRun, setLatestRun] = useState<WorkflowRun | null>(null);
  const [openPulls, setOpenPulls] = useState<number | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [newMission, setNewMission] = useState("");
  const [missionError, setMissionError] = useState("");
  const [savingMission, setSavingMission] = useState(false);

  async function loadRepositories() {
    setConnection("loading");
    setMessage("Connecting to the local JARVIS Worker…");
    try {
      const response = await fetch("/api/github/repos", { headers: { accept: "application/json" } });
      const data = await response.json() as GitHubResponse;
      if (!response.ok || !data.connected || !data.repositories) {
        setRepos([]);
        setConnection(response.status === 503 ? "missing" : "error");
        setMessage(data.setup || data.error || `GitHub returned HTTP ${response.status}`);
        return;
      }
      setRepos(data.repositories);
      setConnection("connected");
      setMessage(`${data.repositories.length} repositories loaded from GitHub`);
      setLastUpdated(new Date().toLocaleTimeString());
      const [workflowResponse, pullResponse] = await Promise.all([
        fetch("/api/github/repos/psturm79/jarvis-ai-operations/actions/runs"),
        fetch("/api/github/repos/psturm79/jarvis-ai-operations/pulls")
      ]);
      if (workflowResponse.ok) {
        const workflowData = await workflowResponse.json() as WorkflowResponse;
        setLatestRun(workflowData.workflowRuns?.[0] || null);
      }
      if (pullResponse.ok) {
        const pullData = await pullResponse.json() as { pullRequests?: unknown[] };
        setOpenPulls(pullData.pullRequests?.length ?? 0);
      }
    } catch {
      setRepos([]);
      setConnection("error");
      setMessage("Worker not reachable. Start the Worker on port 8787 and the dashboard on port 5173.");
    }
  }

  useEffect(() => {
    void loadRepositories();
    void fetch("/api/missions").then((response) => response.ok ? response.json() as Promise<MissionResponse> : null)
      .then((data) => { if (data) setMissions(data.missions); }).catch(() => undefined);
  }, []);

  async function addMission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newMission.trim() || savingMission) return;
    setSavingMission(true);
    setMissionError("");
    try {
      const response = await fetch("/api/missions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: newMission, project: "JARVIS", priority: "normal" })
      });
      const data = await response.json() as { mission?: Mission; error?: string };
      if (!response.ok || !data.mission) throw new Error(data.error || "Could not create mission.");
      setMissions((current) => [data.mission!, ...current]);
      setNewMission("");
    } catch (error) {
      setMissionError(error instanceof Error ? error.message : "Could not create mission.");
    } finally {
      setSavingMission(false);
    }
  }

  async function advanceMission(mission: Mission) {
    const next = mission.status === "queued" ? "running" : mission.status === "running" ? "succeeded" : "queued";
    const response = await fetch(`/api/missions/${mission.id}/status`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next })
    });
    if (response.ok) {
      const data = await response.json() as { mission: Mission };
      setMissions((current) => current.map((item) => item.id === mission.id ? data.mission : item));
    }
  }

  const selected = featured.map((item) => ({
    ...item,
    repo: repos.find((repo) => repo.fullName.toLowerCase() === item.fullName.toLowerCase())
  }));
  const shown = selected.filter((item) => item.repo);

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">J</div><div><strong>JARVIS</strong><small>PROJECT OPERATIONS</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <a className="nav active"><Layers3 size={17}/> Overview</a>
      <a className="nav"><Workflow size={17}/> Projects <span>{shown.length}</span></a>
      <a className="nav"><Bot size={17}/> Agents <span>0</span></a>
      <a className="nav"><ShieldCheck size={17}/> Approvals <span>0</span></a>
      <a className="nav"><Activity size={17}/> Activity</a>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={16}/><span><b>Protected mode</b><small>Human approval required</small></span></div><small className="version">JARVIS MVP · v0.1.0</small></div>
    </aside>
    <section className="content">
      <header className="topbar"><div><div className="eyebrow">WORKSPACE / OVERVIEW</div><h1>Command center</h1><p>Your projects, agents and operational signals in one place.</p></div><div className="top-right"><span className={connection === "connected" ? "live-dot" : "idle-dot"}/>{connection === "connected" ? "GITHUB CONNECTED" : "LOCAL PREVIEW"}<div className="avatar">P</div></div></header>
      <section className="welcome"><div><div className="eyebrow light">JARVIS PROJECT OPERATIONS</div><h2>One command center.<br/><em>Every project in sync.</em></h2><p>Read-only GitHub visibility is the first live integration.</p></div><div className="orb"><div className="orb-inner">J</div></div></section>
      <div className="section-heading"><div><h3>Workspace overview</h3><p>Live repository data when the Worker is connected.</p></div><span className="muted-pill"><CircleDot size={13}/> {connection === "connected" ? "Live data" : "Connection status"}</span></div>
      <div className="stats">
        <div className="stat"><span>GITHUB REPOSITORIES</span><strong>{connection === "connected" ? repos.length : "—"}</strong><small>{connection === "connected" ? "Visible to configured token" : "Waiting for connection"}</small></div>
        <div className="stat"><span>FEATURED PROJECTS</span><strong>{shown.length}</strong><small>Matched from live repository data</small></div>
        <div className="stat"><span>OPEN PULL REQUESTS</span><strong>{openPulls === null ? "—" : openPulls}</strong><small>JARVIS repository · GitHub</small></div>
        <div className="stat"><span>LAST CI RESULT</span><strong className="runtime">{latestRun ? (latestRun.conclusion || latestRun.status) : "—"}</strong><small>{latestRun ? latestRun.name : "No workflow result yet"}</small></div>
      </div>
      <section className="panel mission-panel">
        <div className="panel-head"><div><h3>Mission control</h3><p>Durable task queue · stored by the JARVIS Agent</p></div><span className="muted-pill"><Workflow size={13}/> {missions.length} missions</span></div>
        <form className="mission-form" onSubmit={addMission}>
          <input value={newMission} onChange={(event) => setNewMission(event.target.value)} maxLength={120} placeholder="Give JARVIS a mission…" aria-label="New mission title"/>
          <button type="submit" disabled={!newMission.trim() || savingMission}>{savingMission ? "Adding…" : "Add mission"}</button>
        </form>
        {missionError && <p className="mission-error">{missionError}</p>}
        <div className="mission-list">
          {missions.map((mission) => <article className="mission" key={mission.id}>
            <div className={`mission-state ${mission.status}`}>{mission.status === "succeeded" ? "✓" : mission.status === "blocked" ? "!" : "•"}</div>
            <div className="mission-copy"><div className="mission-title"><b>{mission.title}</b><span className={`mission-badge ${mission.status}`}>{mission.status}</span></div><p>{mission.description || mission.project}</p><small>{mission.project} · {mission.owner} · {mission.priority} priority</small></div>
            {(mission.status === "queued" || mission.status === "running") && <button className="mission-action" type="button" onClick={() => void advanceMission(mission)}>{mission.status === "queued" ? "Start" : "Complete"}</button>}
          </article>)}
          {missions.length === 0 && <div className="empty-state">No missions yet. Add the first one above.</div>}
        </div>
      </section>
      <div className="columns">
        <section className="panel projects"><div className="panel-head"><div><h3>Connected projects</h3><p>Selected repositories from GitHub</p></div><button type="button" onClick={() => void loadRepositories()} aria-label="Refresh repositories"><RefreshCw size={14}/> Refresh</button></div>
          {connection === "loading" && <div className="empty-state">Loading repository data…</div>}
          {connection !== "loading" && connection !== "connected" && <div className="connection-box"><b>GitHub is not connected yet</b><p>{message}</p><small>Configure GITHUB_TOKEN as a local Worker secret to enable live data.</small></div>}
          {connection === "connected" && shown.length === 0 && <div className="empty-state">GitHub is connected, but the featured repositories were not returned by this token. Check its repository access.</div>}
          {shown.map(({ label, repo }) => repo && <article className="project" key={repo.id}><div className="project-icon blue">{label.slice(0,1)}</div><div className="project-info"><div className="project-title"><b>{label}</b><span className={`status ${repo.private ? "violet" : "green"}`}>{repo.private ? "Private" : "Public"}</span></div><p>{repo.description || repo.fullName}</p><div className="repo-meta">Default branch: {repo.defaultBranch}</div></div><a className="repo-link" href={repo.htmlUrl} target="_blank" rel="noreferrer" aria-label={`Open ${repo.fullName}`}><ExternalLink size={15}/></a></article>)}
        </section>
        <section className="panel activity"><div className="panel-head"><div><h3>Integration status</h3><p>Operational signals</p></div><Activity size={18}/></div>
          <article className="event"><div className="event-icon"><CheckCircle2 size={16}/></div><div><b>Read-only GitHub API</b><p>{message}</p><small>{lastUpdated ? `Last refreshed ${lastUpdated}` : "Not yet connected"}</small></div></article>
          <article className="event"><div className="event-icon"><ShieldCheck size={16}/></div><div><b>Human approval policy</b><p>Push, merge, deployment and destructive actions are disabled.</p><small>Enforced by design</small></div></article>
          <article className="event"><div className="event-icon"><GitBranch size={16}/></div><div><b>CI visibility</b><p>{latestRun ? latestRun.displayTitle : "No JARVIS workflow run available yet."}</p><small>{latestRun ? <a href={latestRun.htmlUrl} target="_blank" rel="noreferrer">View latest run <ExternalLink size={10}/></a> : "Waiting for GitHub Actions"}</small></div></article>
          <article className="event"><div className="event-icon"><Bot size={16}/></div><div><b>Agent providers</b><p>Claude, Kimi and ChatGPT adapters are not connected.</p><small>Credentials not configured</small></div></article>
        </section>
      </div>
      <footer><span>JARVIS · PROJECT OPERATIONS</span><span><ShieldCheck size={13}/> SAFE BY DESIGN</span></footer>
    </section>
  </main>;
}

export default App;
