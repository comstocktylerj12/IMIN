// tasks.jsx — Workflow kanban board with dynamic columns, filters, calendar

// ---- generic board columns (shown for "All tasks") ----
const GEN_COLS = [
  { id: 'todo', label: 'To do', accent: 'var(--muted-foreground)' },
  { id: 'in_progress', label: 'In progress', accent: 'var(--accent)' },
  { id: 'blocked', label: 'Blocked / waiting', accent: 'var(--destructive)' },
  { id: 'done', label: 'Done', accent: 'var(--success)', tail: true }];


// ---- workflows, each with its own pipeline columns ----
const WF = {
  press: {
    label: 'Press clearance', icon: 'megaphone', color: 'var(--success)', tint: 'var(--success-subtle)',
    cols: [
    { id: 'intake', label: 'Intake' },
    { id: 'airev', label: 'AI risk review' },
    { id: 'counsel', label: 'Counsel clearance' },
    { id: 'cleared', label: 'Cleared', tail: true }] },

  relevance: {
    label: 'Relevance coding', icon: 'inbox', color: 'var(--accent)', tint: 'var(--accent-subtle)',
    cols: [
    { id: 'queue', label: 'Review queue' },
    { id: 'first', label: 'First-level' },
    { id: 'qc', label: 'Conflicts / QC' },
    { id: 'coded', label: 'Coded', tail: true }] },

  brief: {
    label: 'Brief review', icon: 'pen', color: 'var(--cat-red)', tint: 'var(--cat-red-subtle)',
    cols: [
    { id: 'draft', label: 'Drafting' },
    { id: 'counsel', label: 'Counsel review' },
    { id: 'revise', label: 'Revisions' },
    { id: 'filed', label: 'Filed', tail: true }] },

  privilege: {
    label: 'Privilege sign-off', icon: 'shield', color: 'var(--brand-gold)', tint: '#F8F0DA',
    cols: [
    { id: 'flagged', label: 'Flagged' },
    { id: 'review', label: 'Privilege review' },
    { id: 'log', label: 'On the log' },
    { id: 'signed', label: 'Signed off', tail: true }] },

  deposition: {
    label: 'Deposition prep', icon: 'mic', color: 'var(--secondary-foreground)', tint: 'var(--secondary)',
    cols: [
    { id: 'outline', label: 'Outline' },
    { id: 'exhibits', label: 'Exhibits' },
    { id: 'desig', label: 'Designations' },
    { id: 'ready', label: 'Depo-ready', tail: true }] },

  production: {
    label: 'Production sign-off', icon: 'shield_check', color: 'var(--cat-teal)', tint: 'var(--cat-teal-subtle)',
    cols: [
    { id: 'stage', label: 'Staging' },
    { id: 'qc', label: 'Conversion / QC' },
    { id: 'priv', label: 'Privilege check' },
    { id: 'produced', label: 'Produced', tail: true }] } };



const WF_ORDER = ['press', 'relevance', 'brief', 'privilege', 'deposition', 'production'];
// each workflow's home workspace: a card opens its item there
const WF_HOME = { press: 'clearance', relevance: 'review', brief: 'memos', privilege: 'review', deposition: 'briefings', production: 'review', translation: 'le2' };

const PRI_COLOR = { urgent: 'var(--destructive)', high: 'var(--brand-gold)' };

// people for this board (name + initials + color)
const P = {
  jordan: { name: 'Jordan Cole', initials: 'JC', color: 'var(--primary)' },
  okafor: { name: 'Ade Okafor', initials: 'AO', color: 'var(--primary)' },
  park: { name: 'Lisa Park', initials: 'LP', color: 'var(--primary)' },
  team: { name: 'Review team', initials: 'RT', color: 'var(--primary)' },
  self: { name: 'Tyler Chen', initials: 'TC', color: 'var(--accent)' },
  foster: { name: 'Dana Foster', initials: 'DF', color: 'var(--primary)' },
  mine: true };
Object.entries(P).forEach(([k, p]) => { if (p && typeof p === 'object' && k !== 'team') { p.full = p.name; p.name = shortName(p.name); } });


// wf: workflow id · g: generic column · w: workflow column · pri · due · tone · done · doneDate · mine
function wt(id, wf, g, w, title, desc, who, opts = {}) {
  return { id, wf, g, w, title, desc, who, ref: opts.ref || null, pri: opts.pri || null,
    due: opts.due || '', tone: opts.tone || null, done: !!opts.done, doneDate: opts.doneDate || '', mine: !!opts.mine };
}

const WF_TASKS = [
wt('M1', 'press', 'todo', 'airev', 'Clear press release — MSJ filing',
'5 AI findings open · 2 high-risk (privilege + Rule 3.6)', 'jordan',
{ ref: 's1', pri: 'urgent', due: 'today', tone: 'today', mine: true }),
wt('M2', 'brief', 'todo', 'counsel', 'Review draft — Motion for Summary Judgment',
'Argument section needs counsel review before filing', 'okafor',
{ ref: 'M-3041', pri: 'high', due: 'in 2d' }),
wt('M3', 'privilege', 'todo', 'review', 'Privilege sign-off — 12 flagged documents',
'GC separation memo & related A/C communications for the log', 'park',
{ ref: 'd3', pri: 'high', due: 'in 5d' }),
wt('M4', 'relevance', 'todo', 'qc', 'Second-level review — VANT-PROD-002 hot docs',
'Confirm relevance calls on 8 documents flagged hot', 'team',
{ ref: 'd2', due: 'in 7d' }),
wt('M5', 'deposition', 'in_progress', 'exhibits', 'Prep outline — Henderson deposition',
'Cross-reference exhibits to the chronology before 7/9', 'self',
{ ref: 'bk1', pri: 'high', due: 'in 6d', mine: true }),
wt('M6', 'press', 'in_progress', 'counsel', 'Review media statement — depositions',
'1 minor accuracy finding; awaiting your clearance', 'jordan',
{ ref: 's2', due: 'tomorrow', tone: 'tomorrow', mine: true }),
wt('M7', 'relevance', 'blocked', 'qc', 'Resolve coding conflicts — Caldwell custodian',
'Two reviewers disagree on 4 documents; needs your call', 'team',
{ ref: 'd4', due: 'in 8d', mine: true }),
wt('M8', 'production', 'blocked', 'qc', 'Sign off — PLF-PROD-003 before service',
'Waiting on vendor TIFF conversion to complete', 'foster',
{ ref: 'd5', due: 'in 9d' }),
wt('M9', 'deposition', 'done', 'ready', 'Reviewed — Caldwell deposition designations',
'Designations & counter-designations finalized', 'okafor',
{ ref: 'bk2', pri: 'high', done: true, doneDate: 'Jun 26, 24' }),
wt('M10', 'press', 'done', 'cleared', 'Cleared — initial filing press release',
'Approved & released 4/11', 'jordan',
{ ref: 's3', done: true, doneDate: 'Apr 10, 24' }),
wt('M11', 'brief', 'done', 'filed', 'Approve — Motion in Limine (Atlas materials)',
'Cleared for filing', 'park',
{ ref: 'M-3038', done: true, doneDate: 'Jun 27, 24' })];


const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";

function TasksPage({ openCreate, openTask, openRun, flash, glyph='diamond', framing='codename', flat=false }) {
  const [view, setView] = React.useState((window.__tasksView)||'board'); // board | fleet | calendar
  const [scope, setScope] = React.useState('teams'); // teams | mine
  const [asgPick, setAsg] = React.useState(window.__tasksAsg||'all'); // all | people | agents
  const fleetOn = labActive('agent_fleet');
  const asg = fleetOn ? asgPick : 'people'; // agent runs only exist with the AI agent fleet Lab on
  const [wf, setWf] = React.useState(window.__tasksWf||'all'); // all | <workflow id>
  const [items, setItems] = React.useState(WF_TASKS);
  React.useEffect(()=>{
    if(window.__tasksView){ setView(window.__tasksView); window.__tasksView=null; }
    if(window.__tasksAsg){ setAsg(window.__tasksAsg); window.__tasksAsg=null; }
    if(window.__tasksWf){ setWf(window.__tasksWf); window.__tasksWf=null; }
  },[]);

  // scope filter (Only Mine / My Teams) is independent of the workflow chips
  // translation tasks from Language Exploitation join the board as their own workflow
  const leCards = (typeof useLeTaskCards !== 'undefined') ? useLeTaskCards() : [];
  const allItems = leCards.length ? [...items, ...leCards] : items;
  const scoped = scope === 'mine' ? allItems.filter((t) => t.mine) : allItems;

  // open = not done; counts used by the workflow chips
  const wfCount = (id) => scoped.filter((t) => t.wf === id && !t.done).length;
  const allOpen = scoped.filter((t) => !t.done).length;

  // board mode: generic columns for "all", pipeline columns for a workflow
  const isWf = wf !== 'all';
  const cols = isWf ? WF[wf].cols : GEN_COLS;
  const colKey = isWf ? 'w' : 'g';
  const boardTasks = isWf ? scoped.filter((t) => t.wf === wf) : scoped;

  // tasks move through their workflow inside each workspace, so the board is read-only: a card opens its item
  function moveTask() {}

  const due48 = scoped.filter((t) => !t.done && t.tone).length;
  const summary = isWf
    ? `${boardTasks.filter((t) => !t.done).length} open in ${WF[wf].label}`
    : `${allOpen} open across ${GEN_COLS.length - 1} stages · ${due48} due within 48h`;
  const wfList = [...WF_ORDER].filter((id) => WF[id]);

  return (
    <div className="rise">
      <PageHeader title="Tasks" tour="tasks-title"
        extra={<span className="muted" style={{ fontSize: 'var(--text-sm)', whiteSpace: 'nowrap' }}>{summary}</span>}
        action={<button className="btn btn-primary" data-tour="tasks-new" onClick={openCreate}><Icon name="plus" size={16} sw={2.2} />New request</button>} />

      <div className="page" style={{ paddingTop: 'var(--space-5)' }}>
        {/* toolbar: workflow and scope on the left; assignee type and view on the right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
          {view !== 'calendar' && <TasksWfMenu wf={wf} setWf={setWf} list={wfList} count={wfCount} allOpen={allOpen} />}
          <SegControl label="Scope" value={scope} onChange={setScope} options={[['mine', 'Only mine'], ['teams', 'My teams']]} />
          <div style={{ flex: 1 }}></div>
          {fleetOn &&
          <SegControl label="Assigned to" tour="tasks-assignee" value={asg} onChange={setAsg}
            options={[['all', 'All', 'list'], ['people', 'People', 'users'], ['agents', 'Agents', 'cpu', null, { agent: true }]]} />}
          <SegControl label="View" tour="tasks-views" value={view} onChange={setView}
            options={[['board', 'Board', 'columns'], ['fleet', 'List', 'list'], ['calendar', 'Calendar', 'calendar']]} />
        </div>

        {view === 'board' ?
        <Kanban cols={cols} colKey={colKey} tasks={asg === 'agents' ? [] : boardTasks} moveTask={moveTask} openCreate={openCreate} accentColor={isWf ? WF[wf].color : null}
          agentRuns={asg === 'people' ? [] : boardRunsFor(wf)} isWf={isWf} glyph={glyph} flat={flat} framing={framing} /> :
        view === 'fleet' ?
        <UnifiedFeed wf={wf} scoped={scoped} asg={asg} openRun={openRun || window.__openRun} glyph={glyph} flat={flat} framing={framing} flash={flash} P={P} WF={WF} /> :
        <CalendarView openTask={openTask} openCreate={openCreate} />}
      </div>
    </div>);

}

// workflow picker: a design-system Select (more than five options), one board per workflow or all on generic columns
function TasksWfMenu({ wf, setWf, list, count, allOpen }) {
  return (
    <div data-tour="tasks-workflows">
      <label htmlFor="tasks-wf" className="sr-only">Workflow</label>
      <select id="tasks-wf" value={wf} onChange={(e) => setWf(e.target.value)}
        style={{ height: 32, minWidth: 200, borderRadius: 6, border: '1px solid var(--border-strong)', padding: '0 var(--space-3)', fontSize: 'var(--text-sm)',
          fontFamily: 'inherit', color: 'var(--foreground)', background: '#fff' }}>
        <option value="all">All workflows ({allOpen})</option>
        {list.map((id) => <option key={id} value={id}>{WF[id].label} ({count(id)})</option>)}
      </select>
    </div>);
}

function Kanban({ cols, colKey, tasks, moveTask, openCreate, accentColor, agentRuns=[], isWf=false, glyph='diamond', flat=false, framing='codename' }) {
  const [dragId, setDragId] = React.useState(null);
  const [overCol, setOverCol] = React.useState(null);

  // accent for a pipeline column: gray start → workflow color middle → green tail
  const colAccent = (col, i) => {
    if (col.accent) return col.accent;
    if (col.tail) return 'var(--success)';
    if (i === 0) return 'var(--muted-foreground)';
    return accentColor || 'var(--accent)';
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols.length},minmax(0,1fr))`, gap: 'var(--space-4)', alignItems: 'start' }} data-tour="tasks-board">
      {cols.map((col, ci) => {
        const accent = colAccent(col, ci);
        const list = tasks.filter((t) => t[colKey] === col.id);
        const runs = agentRuns.filter((r) => runCol(r, isWf) === col.id);
        const total = list.length + runs.length;
        return (
          <div key={col.id} className="kcol" role="region" aria-label={col.label + ', ' + total + ' tasks'}
          style={{ background: '#F1F4F8', border: '1px solid transparent', borderRadius: 12, padding: 'var(--space-2)', minHeight: 220 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: 'var(--space-1-5) var(--space-2) var(--space-3)' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: accent }}></span>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)' }}>{col.label}</span>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)' }}>{total}</span>
              {runs.length>0 && <span title={runs.length+' agent'+(runs.length===1?'':'s')} style={{display:'inline-flex'}}><FleetToken size={15}/></span>}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', minHeight: 40 }}>
              {runs.map((r) => <AgentRunCard key={r.id} run={r} glyph={glyph} flat={flat} framing={framing} />)}
              {list.map((t) => <WFCard key={t.id} t={t} dragId={dragId} setDragId={setDragId} setOverCol={setOverCol} />)}
              {total === 0 &&
              <div style={{ padding: 'var(--space-6) var(--space-2-5)', textAlign: 'center', border: '1.5px dashed var(--border-strong)', borderRadius: 10, color: 'var(--ink-4)', fontSize: 'var(--text-sm)' }}>
                  No tasks
                </div>
              }
            </div>
          </div>);

      })}
    </div>);

}

function WFCard({ t, dragId, setDragId, setOverCol }) {
  const w = WF[t.wf];
  const who = P[t.who] || { name: '—', initials: '?', color: 'var(--neutral-400)' };
  const stage = ((w.cols || []).find((c) => c.id === t.w) || {}).label;
  const late = !t.done && (t.tone === 'today' || t.tone === 'tomorrow');
  const home = WF_HOME[t.wf];
  const homeName = ((typeof WORKSPACES !== 'undefined' && WORKSPACES.find((x) => x.id === home)) || {}).name || 'its workspace';
  // opens the workspace with this item already open
  const open = () => t.le ? leOpenRequest(t.req) : openInWorkspace(home, t.ref);
  return (
    <div className="kcard" role="link" tabIndex={0} aria-label={t.title + ' — open in ' + homeName}
    onClick={open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}>
      <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--weight-semibold)', lineHeight: 1.35, color: t.done ? 'var(--secondary-foreground)' : 'var(--foreground)' }}>{t.title}</div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', marginTop: 'var(--space-1)', marginBottom: 'var(--space-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={t.desc}>
        {w.label}{stage ? ' · ' + stage : ''}
        {t.pri && !t.done && <span style={{ color: PRI_COLOR[t.pri], fontWeight: 'var(--weight-semibold)' }}> · {t.pri === 'urgent' ? 'Urgent' : 'High'}</span>}
      </div>
      {/* agent affordance: live run strip, or "run with agent" */}
      {(() => {
        const run = (typeof runForTask !== 'undefined') && runForTask(t.id);
        const agId = (typeof WF_AGENT !== 'undefined') && WF_AGENT[t.wf];
        const gl = window.__agentTweaks || {};
        if (run && labActive('agent_fleet')) {
          const ag = AGENTS[run.agent], s = RUN_STATUS[run.status];
          return (
            <div onClick={(e) => { e.stopPropagation(); window.__openRun && window.__openRun(run.id); }}
              style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: 'var(--space-2) var(--space-2-5)', margin: '0 0 var(--space-3)', borderRadius: 9,
                background: withAlpha(s.tint,'aa'), border: '1px solid ' + withAlpha(s.color,'33'), cursor: 'pointer' }}>
              <AgentToken id={run.agent} size={22} glyph={gl.glyph} flat={gl.flat} live={run.status === 'running'} />
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: ag.color, letterSpacing: '.02em' }}>{ag.code}</span>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: s.color }}>{s.label}</span>
              <div style={{ flex: 1 }}></div>
              <span style={{ fontSize: 'var(--text-xs)', fontFamily: MONO, fontWeight: 'var(--weight-semibold)', color: ag.color }}>{run.status === 'running' ? run.progress + '%' : '→'}</span>
            </div>
          );
        }
        if (agId && !t.done && labActive('agent_delegate')) {
          const ag = AGENTS[agId];
          return (
            <button onClick={(e) => { e.stopPropagation(); window.__openKickoff && window.__openKickoff(agId, { label: t.title }); }}
              style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', width: '100%', padding: 'var(--space-1-5) var(--space-2-5)', margin: '0 0 var(--space-3)', borderRadius: 9,
                border: '1px dashed var(--border-strong)', background: 'transparent', cursor: 'pointer', color: 'var(--muted-foreground)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', transition: '.13s' }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = ag.color; e.currentTarget.style.color = ag.color; e.currentTarget.style.background = withAlpha(ag.tint,'66'); }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.color = 'var(--muted-foreground)'; e.currentTarget.style.background = 'transparent'; }}>
              <Icon name="sparkle" size={12} />Run with {ag.code}
            </button>
          );
        }
        return null;
      })()}
      {/* footer: who, and when */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', minWidth: 0 }}>
          <span className="av" data-person={t.who} style={{ width: 20, height: 20, fontSize: 8.5 }}>{who.initials}</span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--secondary-foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{who.name}</span>
        </span>
        {t.done ?
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>{t.doneDate}</span> :
        t.due ? <span style={{ fontSize: 'var(--text-xs)', fontWeight: late ? 500 : 400, color: late ? 'var(--destructive)' : 'var(--secondary-foreground)', whiteSpace: 'nowrap' }}>{late ? 'Due ' + t.due : 'Due ' + t.due}</span> : null}
      </div>
    </div>);

}

function CalendarView({ openTask, openCreate }) {
  const [mode, setMode] = React.useState('month');
  const tagColor = (t) => TAGS[t] && TAGS[t].color || (t === 'leave' ? 'var(--muted-foreground)' : t === 'campaign' ? 'var(--accent)' : 'var(--secondary-foreground)');
  const tagTint = (t) => TAGS[t] && TAGS[t].tint || (t === 'leave' ? 'var(--secondary)' : t === 'campaign' ? 'var(--accent-subtle)' : 'var(--secondary)');
  // June 2026: June 1 is a Monday
  const firstDow = new Date(2026, 5, 1).getDay(); // 1 = Monday
  const daysInMonth = 30;
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-4) var(--space-5)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', letterSpacing: '-.02em' }}>June 2026</span>
          <div style={{ display: 'flex', gap: 'var(--space-0-5)' }}>
            <button aria-label="Previous month" title="Previous month" className="btn btn-ghost btn-icon btn-sm"><Icon name="chevron_left" size={16} /></button>
            <button aria-label="Next month" title="Next month" className="btn btn-ghost btn-icon btn-sm"><Icon name="chevron_right" size={16} /></button>
          </div>
          <button className="btn btn-secondary btn-sm">Today</button>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-1)', background: 'var(--seg-track)', padding: 'var(--space-1)', borderRadius: 8 }}>
          {['month', 'week'].map((m) =>
          <button key={m} onClick={() => setMode(m)} style={{ border: 0, textTransform: 'capitalize', background: mode === m ? '#fff' : 'transparent',
            color: mode === m ? 'var(--foreground)' : 'var(--muted-foreground)', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)', padding: 'var(--space-1-5) var(--space-3-5)', borderRadius: 6, cursor: 'pointer',
            boxShadow: mode === m ? 'var(--shadow-sm)' : 'none' }}>{m}</button>
          )}
        </div>
      </div>

      {mode === 'month' ?
      <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', borderBottom: '1px solid var(--border)' }}>
            {dows.map((d) => <div key={d} style={{ padding: 'var(--space-2-5) var(--space-3)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--muted-foreground)' }}>{d}</div>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)' }}>
            {cells.map((d, i) => {
            const evs = d ? CAL_EVENTS[d] || [] : [];
            const isToday = d === 5;
            return (
              <div key={i} onClick={() => d && openCreate()} style={{ minHeight: 108, padding: 'var(--space-2)', borderRight: i % 7 !== 6 ? '1px solid var(--border)' : '0',
                borderBottom: i < cells.length - 7 ? '1px solid var(--border)' : '0', background: d ? isToday ? 'rgba(45,178,243,.04)' : '#fff' : 'var(--background)',
                cursor: d ? 'pointer' : 'default', transition: '.12s', position: 'relative' }}
              onMouseEnter={(e) => {if (d) e.currentTarget.style.background = isToday ? 'rgba(45,178,243,.08)' : 'var(--background)';}}
              onMouseLeave={(e) => {if (d) e.currentTarget.style.background = isToday ? 'rgba(45,178,243,.04)' : '#fff';}}>
                  {d && <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-1-5)' }}>
                    <span style={{ fontSize: 'var(--text-xs)', fontWeight: isToday ? 700 : 550, color: isToday ? '#fff' : 'var(--secondary-foreground)',
                    width: isToday ? 22 : 'auto', height: isToday ? 22 : 'auto', borderRadius: '50%', background: isToday ? 'var(--primary)' : 'transparent',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{d}</span>
                  </div>}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                    {evs.slice(0, 3).map((e, j) =>
                  <div key={j} onClick={(ev) => {ev.stopPropagation();openCreate();}} title={e.t}
                  style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1-5)', padding: 'var(--space-1) var(--space-1-5)', borderRadius: 5, background: tagTint(e.tag),
                    fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: tagColor(e.tag), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }}>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: tagColor(e.tag), flex: 'none' }}></span>{e.t}
                      </div>
                  )}
                    {evs.length > 3 && <span className="muted" style={{ fontSize: 'var(--text-xs)', paddingLeft: 'var(--space-1-5)' }}>+{evs.length - 3} more</span>}
                  </div>
                </div>);

          })}
          </div>
        </div> :
      <WeekView openTask={openTask} openCreate={openCreate} tagColor={tagColor} tagTint={tagTint} />}
    </div>);

}

function WeekView({ openTask, openCreate, tagColor, tagTint }) {
  const days = [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 7]];
  const hours = ['9 AM', '11 AM', '1 PM', '3 PM', '5 PM'];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '56px repeat(7,1fr)' }}>
      <div style={{ borderRight: '1px solid var(--border)' }}>
        <div style={{ height: 46, borderBottom: '1px solid var(--border)' }}></div>
        {hours.map((h) => <div key={h} style={{ height: 70, fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', padding: 'var(--space-1) var(--space-2)', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>{h}</div>)}
      </div>
      {days.map(([dn, dd], ci) => {
        const evs = CAL_EVENTS[dd] || [];
        const isToday = dd === 5;
        return (
          <div key={dd} style={{ borderRight: ci < 6 ? '1px solid var(--border)' : '0' }}>
            <div style={{ height: 46, borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: isToday ? 'rgba(45,178,243,.05)' : '#fff' }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--muted-foreground)' }}>{dn}</span>
              <span style={{ fontSize: 'var(--text-base)', fontWeight: isToday ? 700 : 600, color: isToday ? 'var(--accent)' : 'var(--foreground)' }}>{dd}</span>
            </div>
            <div style={{ position: 'relative', background: isToday ? 'rgba(45,178,243,.02)' : '#fff' }} onClick={() => openCreate()}>
              {hours.map((h, hi) => <div key={hi} style={{ height: 70, borderBottom: '1px solid var(--border)' }}></div>)}
              <div style={{ position: 'absolute', inset: 0, padding: 'var(--space-1) var(--space-1)', display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                {evs.map((e, j) =>
                <div key={j} onClick={(ev) => {ev.stopPropagation();openCreate();}}
                style={{ padding: 'var(--space-1-5) var(--space-2)', borderRadius: 6, background: tagTint(e.tag), borderLeft: `2.5px solid ${tagColor(e.tag)}`,
                  fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: tagColor(e.tag), cursor: 'pointer', lineHeight: 1.3 }}>{e.t}</div>
                )}
              </div>
            </div>
          </div>);

      })}
    </div>);

}

Object.assign(window, { TasksPage, Kanban, WFCard, CalendarView, WeekView, WF, WF_TASKS });
