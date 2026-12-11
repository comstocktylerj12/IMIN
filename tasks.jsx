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
    label: 'Press clearance', icon: 'megaphone', color: 'var(--success-foreground)', tint: 'var(--success-subtle)',
    cols: [
    { id: 'intake', label: 'Intake' },
    { id: 'airev', label: 'AI risk review' },
    { id: 'counsel', label: 'Counsel clearance' },
    { id: 'cleared', label: 'Cleared', tail: true }] },

  relevance: {
    label: 'Relevance coding', icon: 'inbox', color: 'var(--accent-hover)', tint: 'var(--accent-subtle)',
    cols: [
    { id: 'queue', label: 'Review queue' },
    { id: 'first', label: 'First-level' },
    { id: 'qc', label: 'Conflicts / QC' },
    { id: 'coded', label: 'Coded', tail: true }] },

  brief: {
    label: 'Brief review', icon: 'pen', color: 'var(--cat-red-fg)', tint: 'var(--cat-red-subtle)',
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
    label: 'Production sign-off', icon: 'shield_check', color: 'var(--cat-teal-fg)', tint: 'var(--cat-teal-subtle)',
    cols: [
    { id: 'stage', label: 'Staging' },
    { id: 'qc', label: 'Conversion / QC' },
    { id: 'priv', label: 'Privilege check' },
    { id: 'produced', label: 'Produced', tail: true }] } };



// D-065: only built workspaces get a board, one workflow at a time (no "All workflows": their steps differ)
const WF_ORDER = ['triage', 'translation'];
const WF_KEY = 'imin_tasks_wf';
// each workflow's home workspace: a card opens its item there
const WF_HOME = { press: 'clearance', relevance: 'review', brief: 'memos', privilege: 'review', deposition: 'briefings', production: 'review', translation: 'le2', triage: 'review' };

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

function TasksPage({ openCreate, openTask, openRun, flash, role, glyph='diamond', framing='codename', flat=false }) {
  const [view, setView] = React.useState((window.__tasksView)||'board'); // board | fleet | calendar
  const [scope, setScope] = React.useState('teams'); // teams | mine
  const [asgPick, setAsg] = React.useState(window.__tasksAsg||'all'); // all | people | agents
  const fleetOn = labActive('agent_fleet');
  const asg = fleetOn ? asgPick : 'people'; // agent runs only exist with the AI agent fleet Lab on
  // the workflow last picked, File Triage the first time (D-065)
  const [wf, setWfState] = React.useState(()=>{ let v = window.__tasksWf; if(!v){ try{ v = localStorage.getItem(WF_KEY); }catch(e){} } return WF_ORDER.includes(v) ? v : WF_ORDER[0]; });
  const setWf = v=>{ setWfState(v); try{ localStorage.setItem(WF_KEY, v); }catch(e){} };
  React.useEffect(()=>{
    if(window.__tasksView){ setView(window.__tasksView); window.__tasksView=null; }
    if(window.__tasksAsg){ setAsg(window.__tasksAsg); window.__tasksAsg=null; }
    if(window.__tasksWf){ if(WF_ORDER.includes(window.__tasksWf)) setWf(window.__tasksWf); window.__tasksWf=null; }
  },[]);

  // scope filter (Only Mine / My Teams) is independent of the workflow chips
  // translation tasks from Language Support join the board as their own workflow
  const leCards = (typeof useLeTaskCards !== 'undefined') ? useLeTaskCards() : [];
  const tgCards = (typeof useTgTaskCards !== 'undefined') ? useTgTaskCards() : [];
  // D-065: the older sample workflows (press, brief, privilege…) have no workspace yet, so their tasks aren't shown
  const allItems = [...tgCards, ...leCards];
  const scoped = scope === 'mine' ? allItems.filter((t) => t.mine) : allItems;

  // open = not done; counts used by the workflow chips
  const wfCount = (id) => scoped.filter((t) => t.wf === id && !t.done).length;
  const allOpen = scoped.filter((t) => !t.done).length;

  // board mode: generic columns for "all", pipeline columns for a workflow
  const isWf = true;
  const cols = WF[wf].cols;
  const colKey = 'w';
  const wfTasks = scoped.filter((t) => t.wf === wf);
  // D-108: filters (the shared FilterPopover). Language Support: language, person, request type, due; File Triage: person, kind
  const [filt, setFilt] = React.useState({});
  React.useEffect(() => { setFilt({}); }, [wf]);
  const dueBand = (t) => !t.dueAt ? null : t.dueAt < Date.now() ? 'overdue' : t.dueAt - Date.now() < 48 * 3600e3 ? 'soon' : 'later';
  const peopleOf = (t) => t.people || (t.who ? [t.who] : []);
  const kindOf = (t) => String(t.key || '').startsWith('pkg:') ? 'package' : 'file';
  const tally = (fn) => { const m = {}; wfTasks.forEach((t) => [].concat(fn(t)).forEach((v) => { if (v != null) m[v] = (m[v] || 0) + 1; })); return m; };
  const opts = (m, label) => Object.keys(m).sort((a, b) => label(a).localeCompare(label(b))).map((v) => [v, label(v), m[v]]);
  const nameOf = (id) => ((typeof LE_TEAM_BY_ID !== 'undefined' && LE_TEAM_BY_ID[id]) || P[id] || { name: id }).name;
  const dueM = tally(dueBand);
  const filtGroups = wf === 'translation' ? [
    { key: 'langs', title: 'Language', options: opts(tally((t) => t.lang), (v) => v) },
    { key: 'people', title: 'Person', options: opts(tally(peopleOf), nameOf) },
    { key: 'types', title: 'Request type', options: opts(tally((t) => t.rtype), (v) => (TR_TYPES[v] || { label: v }).label) },
    { key: 'due', title: 'Due', options: [['overdue', 'Overdue'], ['soon', 'Due within 48 hours'], ['later', 'Due in 2 days or more']].filter(([v]) => dueM[v]).map(([v, l]) => [v, l, dueM[v]]) }]
  : [
    { key: 'people', title: 'Person', options: opts(tally(peopleOf), nameOf) },
    { key: 'kinds', title: 'Kind', options: opts(tally(kindOf), (v) => v === 'package' ? 'Packages' : 'Files') }];
  const has = (k) => (filt[k] || []).length;
  const match = (t, skipDue) => (!has('langs') || filt.langs.includes(t.lang)) && (!has('people') || peopleOf(t).some((x) => filt.people.includes(x)))
    && (!has('types') || filt.types.includes(t.rtype)) && (skipDue || !has('due') || filt.due.includes(dueBand(t))) && (!has('kinds') || filt.kinds.includes(kindOf(t)));
  const boardTasks = wfTasks.filter(match);
  const filtering = filtGroups.some((g) => has(g.key));
  // applied filters as removable chips
  const applied = filtGroups.flatMap((g) => (filt[g.key] || []).map((v) => ({ g, v, label: ((g.options.find((o) => o[0] === v) || [v, v])[1]) })));

  // tasks move through their workflow inside each workspace, so the board is read-only: a card opens its item
  function moveTask() {}

  // D-110: header counts use the cards' rule (red overdue, orange under 48 hours), follow the scope and other filters,
  // and each one toggles that Due filter
  const forDue = wfTasks.filter((t) => !t.done && match(t, true));
  const nOver = forDue.filter((t) => dueBand(t) === 'overdue').length, nSoon = forDue.filter((t) => dueBand(t) === 'soon').length;
  const toggleDue = (b) => { const cur = filt.due || []; setFilt({ ...filt, due: cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b] }); };
  const who = scope === 'mine' ? 'for you' : 'for your teams';
  const summary = `${boardTasks.filter((t) => !t.done).length} open ${who} in ${WF[wf].label}` + (filtering ? ` (of ${wfTasks.filter((t) => !t.done).length})` : '');
  const dueBtn = (b, n, label, color) => n > 0 && <React.Fragment key={b}><span aria-hidden="true"> · </span>
    <button type="button" className="tasks-duebtn" aria-pressed={(filt.due || []).includes(b)} style={{ color }}
      title={(filt.due || []).includes(b) ? 'Remove the ' + label + ' filter' : 'Show only ' + label + ' tasks'} onClick={() => toggleDue(b)}>{n} {label}</button></React.Fragment>;
  const wfList = [...WF_ORDER].filter((id) => WF[id]);

  return (
    <div className="rise">
      <PageHeader title="Tasks" tour="tasks-title"
        extra={<span className="muted" style={{ fontSize: 'var(--text-sm)', whiteSpace: 'nowrap' }}>{summary}
          {view !== 'calendar' && dueBtn('overdue', nOver, 'overdue', 'var(--destructive-hover)')}
          {view !== 'calendar' && dueBtn('soon', nSoon, 'due soon', 'var(--cat-orange)')}</span>}
        action={<button className="btn btn-primary" data-tour="tasks-new" onClick={openCreate}><Icon name="plus" size={16} sw={2.2} />New request</button>} />

      <div className="page" style={{ paddingTop: 'var(--space-5)' }}>
        {/* toolbar: workflow and scope on the left; assignee type and view on the right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
          {view !== 'calendar' && <TasksWfMenu wf={wf} setWf={setWf} list={wfList} count={wfCount} allOpen={allOpen} />}
          {view !== 'calendar' && <SegControl label="Scope" value={scope} onChange={setScope} options={[['mine', 'Only mine'], ['teams', 'My teams']]} />}
          {view !== 'calendar' && <FilterPopover title={'Filter ' + WF[wf].label + ' tasks'} groups={filtGroups} value={filt} onChange={setFilt} />}
          <div style={{ flex: 1 }}></div>
          {fleetOn &&
          <SegControl label="Assigned to" tour="tasks-assignee" value={asg} onChange={setAsg}
            options={[['all', 'All', 'list'], ['people', 'People', 'users'], ['agents', 'Agents', 'cpu', null, { agent: true }]]} />}
          <SegControl label="View" tour="tasks-views" value={view} onChange={setView}
            options={[['board', 'Board', 'columns'], ['fleet', 'List', 'list'], ['calendar', 'Calendar', 'calendar']]} />
        </div>

        {view !== 'calendar' && applied.length > 0 &&
        <div role="group" aria-label="Applied filters" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-1-5)', margin: 'calc(-1 * var(--space-2)) 0 var(--space-4)' }}>
          {applied.map(({ g, v, label }) =>
          <span key={g.key + v} className="chip"><span className="muted">{g.title}:</span>&nbsp;{label}
              <button type="button" className="chip__x" aria-label={'Remove filter ' + g.title + ': ' + label}
              onClick={() => setFilt({ ...filt, [g.key]: filt[g.key].filter((x) => x !== v) })}><Icon name="x" size={12} /></button></span>)}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFilt({})}>Clear all</button>
        </div>}
        {view === 'board' ?
        <Kanban cols={cols} colKey={colKey} tasks={asg === 'agents' ? [] : boardTasks} moveTask={moveTask} openCreate={openCreate} accentColor={isWf ? WF[wf].color : null}
          agentRuns={asg === 'people' ? [] : boardRunsFor(wf)} isWf={isWf} glyph={glyph} flat={flat} framing={framing} /> :
        view === 'fleet' ?
        <UnifiedFeed wf={wf} scoped={filtering ? scoped.filter((t) => t.wf !== wf || match(t)) : scoped} asg={asg} openRun={openRun || window.__openRun} glyph={glyph} flat={flat} framing={framing} flash={flash} P={P} WF={WF} /> :
        <CalendarView role={role} flash={flash} />}
      </div>
    </div>);

}

// workflow picker: one board per workflow, each with its workspace's own steps (D-065)
function TasksWfMenu({ wf, setWf, list, count }) {
  // D-094: the design-system ListSelect, like other pickers; no search for two options
  return (
    <div data-tour="tasks-workflows" style={{ width: 260 }}>
      <ListSelect id="tasks-wf" value={wf} onChange={setWf} label="Workflow" search={false} minWidth={260}
        options={list.map((id) => ({ value: id, label: WF[id].label, sub: count(id) + ' open' }))} />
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
    <div className="kboard-scroll" tabIndex={0} role="group" aria-label="Board columns">
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols.length},minmax(240px,1fr))`, gap: 'var(--space-2-5)', alignItems: 'start', minWidth: 'min-content' }} data-tour="tasks-board">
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
              {leGroups(list).map((g) => g.le ? (g.items.length > 1 ? <LEStack key={g.key} items={g.items} /> : <LECard key={g.key} t={g.items[0]} />)
                : <WFCard key={g.key} t={g.items[0]} dragId={dragId} setDragId={setDragId} setOverCol={setOverCol} />)}
              {total === 0 &&
              <div style={{ padding: 'var(--space-6) var(--space-2-5)', textAlign: 'center', border: '1.5px dashed var(--border-strong)', borderRadius: 10, color: 'var(--ink-4)', fontSize: 'var(--text-sm)' }}>
                  No tasks
                </div>
              }
            </div>
          </div>);

      })}
    </div>
    </div>);   /* D-113: columns stay at least 240px wide; past that the board scrolls sideways */

}

function WFCard({ t, dragId, setDragId, setOverCol }) {
  const w = WF[t.wf];
  const who = P[t.who] || { name: '—', initials: '?', color: 'var(--neutral-400)' };
  const stage = ((w.cols || []).find((c) => c.id === t.w) || {}).label;
  const late = !t.done && (t.tone === 'today' || t.tone === 'tomorrow');
  const home = WF_HOME[t.wf];
  const homeName = ((typeof WORKSPACES !== 'undefined' && WORKSPACES.find((x) => x.id === home)) || {}).name || 'its workspace';
  // opens the workspace with this item already open
  const open = () => t.le ? leOpenRequest(t.req) : t.tg ? openTriage(t.key) : openInWorkspace(home, t.ref);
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

// D-094/D-095: Language Support card. ID · request type + Details · file name (opens the task at its step) · part, if split ·
// when it reached this step · Language · Scope · dotted rule · people (one: avatar + name; more: stacked) and the due line
// (red overdue, orange < 48h, gray 2d+). Parts of a split request at the same step stack (LEStack); a part elsewhere still says "Part 2 of 3".
function leGroups(list) {
  const out = [], byReq = {};
  list.forEach((t) => {
    if (!t.le) { out.push({ key: t.id, items: [t] }); return; }
    if (!byReq[t.req]) { byReq[t.req] = { key: 'req:' + t.req, le: true, items: [] }; out.push(byReq[t.req]); }
    byReq[t.req].items.push(t);
  });
  return out;
}
const leNameOf = (id) => ((typeof LE_TEAM_BY_ID !== 'undefined' && LE_TEAM_BY_ID[id]) || P[id] || { name: id }).name;
const leInitials = (id) => ((typeof LE_TEAM_BY_ID !== 'undefined' && LE_TEAM_BY_ID[id]) || {}).initials || '?';
function LEPeople({ ids }) {
  if (ids.length === 1) return (
    <span className="kcard__who"><span className="av" data-person={ids[0]} style={{ width: 20, height: 20, fontSize: 8.5 }}>{leInitials(ids[0])}</span>
      <span className="kcard__name" title={((LE_TEAM_BY_ID[ids[0]] || {}).full) || leNameOf(ids[0])}>{leNameOf(ids[0])}</span></span>);
  return (
    <span className="av-stack" role="img" aria-label={ids.map(leNameOf).join(', ')} title={ids.map(leNameOf).join(', ')}>
      {ids.map((id) => <span key={id} className="av" data-person={id} style={{ width: 22, height: 22, fontSize: 8.5, boxShadow: '0 0 0 2px #fff' }}>{leInitials(id)}</span>)}
    </span>);
}
function LEDue({ t }) {
  if (t.done) return <span className="kcard__due" style={{ color: 'var(--muted-foreground)' }}>Complete</span>;
  const due = leBoardDue(t.dueAt);
  return due ? <span className="kcard__due" style={{ color: due.color, fontWeight: due.weight }}>{due.label}</span> : null;
}
function LETop({ t, onDetails }) {
  return (
    <div className="kcard__top">
      {/* D-107: request type as its icon only (name on hover and for screen readers), then the request ID */}
      <span className="kcard__type"><LeTypeIcon rt={t.rtype} size={22} /><span className="kcard__id">{t.req}</span></span>
      <button type="button" className="btn btn-secondary btn-sm kcard__details" aria-haspopup="dialog" aria-label={'Details for ' + t.req}
        onClick={onDetails} title="Details"><Icon name="panel_right" size={13} /><span className="kcard__details-lbl">Details</span></button>
    </div>);
}
function LECard({ t }) {
  const [details, setDetails] = React.useState(false);
  const open = () => t.rtype === 'interpretation' ? leOpenRequest(t.req) : leOpenTask(t.req, t.n);
  return (
    <div className="kcard kcard--le">
      <LETop t={t} onDetails={() => setDetails(true)} />
      <button type="button" className="kcard__title" onClick={open}
        title={t.mine ? 'Open your task' : 'Open task (read-only)'}>{t.file}</button>
      <div className="kcard__meta"><FileUid name={t.file} /></div>
      {t.part && <div className="kcard__meta">Part {t.part.n} of {t.part.of} · {t.part.range}</div>}
      <div className="kcard__meta">{t.done ? 'Completed ' : 'Since '}{leSinceLabel(t.stageAt)}</div>
      <div className="kcard__meta">{t.lang}<span aria-hidden="true"> · </span>{t.scope}</div>
      <div className="kcard__foot"><LEPeople ids={t.people || [t.who]} /><LEDue t={t} /></div>
      {details && <LeCardDetails card={t} onClose={() => setDetails(false)} />}
    </div>);
}
// D-096: a part inside an open stack leads with who has it; clicking the name opens that part's task
function LEPart({ t }) {
  const open = () => t.rtype === 'interpretation' ? leOpenRequest(t.req) : leOpenTask(t.req, t.n);
  const m = LE_TEAM_BY_ID[t.who] || {};
  const others = (t.people || []).filter((x) => x !== t.who);
  return (
    <div className="kcard kcard--le kcard--part">
      <div className="kcard__person">
        <span className="av" data-person={t.who} style={{ width: 24, height: 24, fontSize: 9.5 }}>{leInitials(t.who)}</span>
        <button type="button" className="kcard__title" onClick={open}
          title={t.mine ? 'Open your part' : 'Open ' + (m.name || 'their') + '’s part (read-only)'}>{leNameOf(t.who)}</button>
        {others.length > 0 && <span className="kcard__also" title={'Also on this part: ' + others.map(leNameOf).join(', ')}>+{others.length}</span>}
      </div>
      <div className="kcard__meta">Part {t.part.n} of {t.part.of} · {t.part.range}</div>
      <div className="kcard__meta">{t.done ? 'Completed ' : 'Since '}{leSinceLabel(t.stageAt)}</div>
    </div>);
}
// D-095/D-096: parts of one request at the same step. The top card is the request; open, the parts fan out by who has them
function LEStack({ items }) {
  const [open, setOpen] = React.useState(false);
  const [details, setDetails] = React.useState(false);
  const t = items[0];
  const urgent = items.filter((x) => !x.done && x.dueAt).sort((a, b) => a.dueAt - b.dueAt)[0] || t;
  const toggle = () => setOpen((v) => !v);
  return (
    <div className={'kstack' + (open ? ' is-open' : '')}>
      <div className="kcard kcard--le">
        <LETop t={t} onDetails={() => setDetails(true)} />
        <button type="button" className="kcard__title" aria-expanded={open} onClick={toggle}
          title={open ? 'Hide the parts' : 'Show who has each part'}>{t.file}</button>
        <div className="kcard__meta"><FileUid name={t.file} /></div>
        <div className="kcard__meta">{t.lang}<span aria-hidden="true"> · </span>{t.scope}</div>
        <div className="kcard__foot">
          <span className="kcard__parts"><Icon name="layers" size={13} />{items.length} of {t.part.of} parts
            <Icon name={open ? 'chevron_up' : 'chevron_down'} size={13} /></span>
          <LEDue t={urgent} />
        </div>
      </div>
      {open && <div className="kstack__parts" role="group" aria-label={t.req + ' parts'}>
        {items.map((x) => <LEPart key={x.id} t={x} />)}
      </div>}
      {details && <LeCardDetails card={t} onClose={() => setDetails(false)} />}
    </div>);
}

// ---------- Calendar (D-066): leave and due dates for Language Support ----------
// Translators see their own leave and work; everyone else sees the whole team. "Add leave" opens LeLeaveDialog.
const CAL_DOWS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const calIso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function CalendarView({ role, flash }) {
  const mine = role === 'translator';
  const [mode, setMode] = React.useState('month');
  const [anchor, setAnchor] = React.useState(() => new Date());
  const [dlg, setDlg] = React.useState(null);   // {entry} or {from}
  const leave = typeof useLeLeave !== 'undefined' ? useLeLeave() : [];
  const items = typeof useLeItems !== 'undefined' ? useLeItems() : [];
  const today = calIso(new Date());
  const people = mine ? [LE_ME] : null;
  const shownLeave = leave.filter((l) => !people || people.includes(l.who));
  const due = [];
  items.forEach((i) => { if (i.hold || !i.dueAt || i.stage === 'complete') return;
    const owners = [...new Set(i.tasks.filter((t) => t.stage !== 'complete').map(leTaskOwner).filter(Boolean))];
    if (people && !owners.some((o) => people.includes(o))) return;
    due.push({ i, day: calIso(new Date(i.dueAt)), owners }); });
  const name = (id) => (LE_TEAM_BY_ID[id] || {}).name || id;
  function eventsOn(iso) {
    const lv = shownLeave.filter((l) => l.from <= iso && l.to >= iso).map((l) => ({ key: l.id, kind: 'leave', l,
      label: (mine ? '' : name(l.who) + ' · ') + LE_LEAVE_TYPES[l.type].label, mine: l.who === LE_ME }));
    const dd = due.filter((d) => d.day === iso).map((d) => ({ key: d.i.id, kind: 'due', d, label: 'Due · ' + d.i.title }));
    return [...lv, ...dd];
  }
  // month grid or the week around the anchor
  const y = anchor.getFullYear(), mo = anchor.getMonth();
  let days = [];
  if (mode === 'month') {
    const first = new Date(y, mo, 1), n = new Date(y, mo + 1, 0).getDate();
    for (let k = 0; k < first.getDay(); k++) days.push(null);
    for (let d = 1; d <= n; d++) days.push(new Date(y, mo, d));
    while (days.length % 7) days.push(null);
  } else {
    const start = new Date(y, mo, anchor.getDate() - anchor.getDay());
    for (let k = 0; k < 7; k++) days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + k));
  }
  const step = (dir) => setAnchor((a) => mode === 'month' ? new Date(a.getFullYear(), a.getMonth() + dir, 1) : new Date(a.getFullYear(), a.getMonth(), a.getDate() + 7 * dir));
  const title = mode === 'month' ? anchor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : days[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' – ' + days[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const chip = (e) => {
    const leaveCh = e.kind === 'leave';
    const color = leaveCh ? 'var(--secondary-foreground)' : 'var(--accent-hover)', tint = leaveCh ? 'var(--secondary)' : 'var(--accent-subtle)';
    const act = leaveCh ? (e.mine ? () => setDlg({ entry: e.l }) : null) : () => leOpenRequest(e.d.i.id);
    const tip = leaveCh ? name(e.l.who) + ' · ' + LE_LEAVE_TYPES[e.l.type].label + ' · ' + leLeaveRange(e.l) + (e.l.note ? ' — ' + e.l.note : '') : e.d.i.title + ' · ' + e.d.owners.map(name).join(', ');
    const st = { display: 'flex', alignItems: 'center', gap: 'var(--space-1-5)', width: '100%', padding: 'var(--space-1) var(--space-1-5)', borderRadius: 5, border: 0, background: tint,
      fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'left', fontFamily: 'inherit', cursor: act ? 'pointer' : 'default' };
    const inner = <><Icon name={leaveCh ? 'calendar' : 'clock'} size={11} style={{ flex: 'none' }} /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.label}</span></>;
    return act ? <button key={e.key} title={tip} style={st} onClick={(ev) => { ev.stopPropagation(); act(); }} aria-label={tip + (leaveCh ? ' — change' : ' — open request')}>{inner}</button>
      : <div key={e.key} title={tip} style={st}>{inner}</div>;
  };
  const max = mode === 'month' ? 3 : 12;
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', flexWrap: 'wrap', padding: 'var(--space-4) var(--space-5)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span aria-live="polite" style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', letterSpacing: '-.02em', minWidth: 150 }}>{title}</span>
          <div style={{ display: 'flex', gap: 'var(--space-0-5)' }}>
            <button aria-label={'Previous ' + mode} title={'Previous ' + mode} className="btn btn-ghost btn-icon" onClick={() => step(-1)}><Icon name="chevron_left" size={16} /></button>
            <button aria-label={'Next ' + mode} title={'Next ' + mode} className="btn btn-ghost btn-icon" onClick={() => step(1)}><Icon name="chevron_right" size={16} /></button>
          </div>
          <button className="btn btn-secondary" onClick={() => setAnchor(new Date())}><Icon name="calendar" size={15} />Today</button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)' }}>
          <span className="muted" style={{ fontSize: 'var(--text-sm)' }}>{mine ? 'Your leave and due dates' : 'Language team leave and due dates'}</span>
          <SegControl size="sm" label="Calendar view" value={mode} onChange={setMode} options={[['month', 'Month'], ['week', 'Week']]} />
          <button className="btn btn-secondary" onClick={() => setDlg({})}><Icon name="plus" size={15} />Add leave</button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', borderBottom: '1px solid var(--border)' }}>
        {CAL_DOWS.map((d, k) => <div key={d} style={{ padding: 'var(--space-2-5) var(--space-3)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--muted-foreground)' }}>
          {mode === 'week' ? d + ' ' + days[k].getDate() : d}</div>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)' }}>
        {days.map((d, k) => {
          const iso = d && calIso(d), isToday = iso === today, past = iso && iso < today;
          const evs = d ? eventsOn(iso) : [];
          return (
            <div key={k} style={{ minHeight: mode === 'month' ? 112 : 320, padding: 'var(--space-2)', borderRight: k % 7 !== 6 ? '1px solid var(--border)' : 0,
              borderBottom: k < days.length - 7 ? '1px solid var(--border)' : 0, background: !d ? 'var(--background)' : isToday ? 'var(--accent-subtle)' : '#fff', display: 'flex', flexDirection: 'column', gap: 'var(--space-1-5)' }}>
              {d && <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                {past ? <span style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', padding: 'var(--space-0-5) var(--space-1-5)' }}>{d.getDate()}</span>
                  : <button className="btn btn-ghost" onClick={() => setDlg({ from: iso })} aria-label={'Add leave from ' + d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} title="Add leave from this day"
                    style={{ height: 22, minWidth: 22, padding: '0 var(--space-1-5)', borderRadius: 11, fontSize: 'var(--text-xs)', fontWeight: isToday ? 700 : 550,
                      background: isToday ? 'var(--primary)' : undefined, color: isToday ? '#fff' : 'var(--secondary-foreground)' }}>{d.getDate()}</button>}
              </div>}
              {evs.slice(0, max).map(chip)}
              {evs.length > max && <span className="muted" style={{ fontSize: 'var(--text-xs)', paddingLeft: 'var(--space-1-5)' }} title={evs.slice(max).map((e) => e.label).join('\n')}>+{evs.length - max} more</span>}
            </div>);
        })}
      </div>
      {dlg && <LeLeaveDialog entry={dlg.entry} initialFrom={dlg.from} onClose={() => setDlg(null)} flash={flash} />}
    </div>);
}

Object.assign(window, { TasksPage, Kanban, WFCard, CalendarView, WF, WF_TASKS });
