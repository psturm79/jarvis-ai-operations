import { Activity, Bot, CheckCircle2, CircleDot, GitBranch, Layers3, ShieldCheck, Workflow } from "lucide-react";

const projects = [
  { name: "Mundo Mágico", detail: "Educational web experience · GitHub connected", status: "In progress", tone: "blue", progress: 72 },
  { name: "MeikeOS", detail: "Debian-based operating system · GitHub connected", status: "Review", tone: "violet", progress: 54 },
  { name: "JARVIS", detail: "Project operations and multi-agent orchestration", status: "Foundation", tone: "green", progress: 18 }
];

const events = [
  { title: "JARVIS workspace initialized", detail: "Repository and domain model scaffolded", time: "Just now", icon: CheckCircle2 },
  { title: "Human approval policy enabled", detail: "Write and deployment actions remain disabled", time: "Just now", icon: ShieldCheck },
  { title: "GitHub integration planned", detail: "Read-only repository and CI visibility is next", time: "Queued", icon: GitBranch }
];

function App() {
  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">J</div><div><strong>JARVIS</strong><small>PROJECT OPERATIONS</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <a className="nav active"><Layers3 size={17}/> Overview</a>
      <a className="nav"><Workflow size={17}/> Projects <span>3</span></a>
      <a className="nav"><Bot size={17}/> Agents <span>0</span></a>
      <a className="nav"><ShieldCheck size={17}/> Approvals <span>0</span></a>
      <a className="nav"><Activity size={17}/> Activity</a>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={16}/><span><b>Protected mode</b><small>Human approval required</small></span></div><small className="version">JARVIS MVP · v0.1.0</small></div>
    </aside>
    <section className="content">
      <header className="topbar"><div><div className="eyebrow">WORKSPACE / OVERVIEW</div><h1>Command center</h1><p>Your projects, agents and operational signals in one place.</p></div><div className="top-right"><span className="live-dot"/> LOCAL PREVIEW <div className="avatar">P</div></div></header>
      <section className="welcome"><div><div className="eyebrow light">GOOD TO HAVE YOU HERE</div><h2>One command center.<br/><em>Every project in sync.</em></h2><p>JARVIS is being assembled as your project operations layer.</p></div><div className="orb"><div className="orb-inner">J</div></div></section>
      <div className="section-heading"><div><h3>Workspace overview</h3><p>A live view of your current project portfolio.</p></div><span className="muted-pill"><CircleDot size={13}/> Initial data</span></div>
      <div className="stats">
        <div className="stat"><span>ACTIVE PROJECTS</span><strong>3</strong><small>Across your workspace</small></div>
        <div className="stat"><span>CONNECTED AGENTS</span><strong>0</strong><small>Integrations not enabled</small></div>
        <div className="stat"><span>PENDING APPROVALS</span><strong>0</strong><small>Nothing awaiting action</small></div>
        <div className="stat"><span>RUNTIME</span><strong className="runtime">Not deployed</strong><small>Cloudflare setup pending</small></div>
      </div>
      <div className="columns">
        <section className="panel projects"><div className="panel-head"><div><h3>Projects</h3><p>Selected initiatives</p></div><button type="button">View all <span>↗</span></button></div>
          {projects.map((p) => <article className="project" key={p.name}><div className={`project-icon ${p.tone}`}>{p.name.slice(0,1)}</div><div className="project-info"><div className="project-title"><b>{p.name}</b><span className={`status ${p.tone}`}>{p.status}</span></div><p>{p.detail}</p><div className="progress"><i style={{width:`${p.progress}%`}}/></div></div><strong className="percent">{p.progress}%</strong></article>)}
        </section>
        <section className="panel activity"><div className="panel-head"><div><h3>Activity stream</h3><p>Recent operational events</p></div><Activity size={18}/></div>
          {events.map((e) => <article className="event" key={e.title}><div className="event-icon"><e.icon size={16}/></div><div><b>{e.title}</b><p>{e.detail}</p><small>{e.time}</small></div></article>)}
        </section>
      </div>
      <footer><span>JARVIS · PROJECT OPERATIONS</span><span><ShieldCheck size={13}/> SAFE BY DESIGN</span></footer>
    </section>
  </main>;
}

export default App;