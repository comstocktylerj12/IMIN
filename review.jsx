// review.jsx — Evidence Review & Coding workspace (opened from Explore › View Files)

// ---- file-type presentation ----
const RV_TYPE = {
  mail:  { icon: 'mail',  color: 'var(--secondary-foreground)' },
  zip:   { icon: 'archive', color: 'var(--secondary-foreground)' },
  sheet: { icon: 'sheet',  color: 'var(--success)' },
  audio: { icon: 'audio', color: 'var(--secondary-foreground)' },
  image: { icon: 'image', color: 'var(--info)' },
  video: { icon: 'video', color: 'var(--brand-gold)' },
  pdf:   { icon: 'file',  color: 'var(--destructive)' },
  doc:   { icon: 'file',  color: 'var(--accent)' },
  txt:   { icon: 'file',  color: 'var(--muted-foreground)' },
};

// custodian initials/colors
const RV_PPL = {
  Henderson: { full: 'Mark Henderson', role: 'Custodian', dept: 'Vantage v. Meridian', initials: 'MH', color: 'var(--primary)' },
  Brenner:   { full: 'Kate Brenner', role: 'Custodian', dept: 'Vantage v. Meridian', initials: 'KB', color: 'var(--primary)' },
  Tran:      { full: 'David Tran', role: 'Custodian', dept: 'Vantage v. Meridian', initials: 'DT', color: 'var(--primary)' },
  Anand:     { full: 'Ravi Anand', role: 'Custodian', dept: 'Vantage v. Meridian', initials: 'RA', color: 'var(--primary)' },
  Vasquez:   { full: 'Luis Vasquez', role: 'Custodian', dept: 'Vantage v. Meridian', initials: 'LV', color: 'var(--primary)' },
  Caldwell:  { full: 'Jon Caldwell', role: 'Custodian', dept: 'Vantage v. Meridian', initials: 'JC', color: 'var(--primary)' },
};

// ---- the four issues this matter is coded against ----
const RV_ISSUES = [
  { id: 'safety',   n: 1, label: 'Safety Complaints',        sub: 'Knowledge of the Line 3 conveyor defect & internal reports' },
  { id: 'retal',    n: 2, label: 'Retaliation / Termination', sub: "Decision-making around Henderson's separation" },
  { id: 'trade',    n: 3, label: 'Trade Secret / NDA',        sub: 'Project Atlas materials & the confidentiality counterclaim' },
  { id: 'damages',  n: 4, label: 'Damages / Comp',            sub: 'Compensation, severance, and economic loss' },
];

// ---- cases this reviewer is currently working (a file can touch several) ----
// Codes are short + stable so position is consistent everywhere the strip appears.
const RV_CASES = [
  { id: 'vant',   code: 'VN', name: 'Vantage v. Henderson' },
  { id: 'atlas',  code: 'AT', name: 'Atlas Trade-Secret' },
  { id: 'safety', code: 'SF', name: 'Line 3 Safety / OSHA' },
  { id: 'comp',   code: 'CP', name: 'Comp & Severance' },
];

// ---- per-case relevance states ----
// WCAG 2.1 AA: each state carries a distinct GLYPH + BORDER SHAPE (solid/dashed/dotted)
// + the case CODE text + a full text label via title/aria-label. Color is redundant, never the only cue.
const RV_REL = {
  relevant:  { glyph: '\u2713', short: 'Relevant',  bd: 'var(--success)', bg: 'var(--success-subtle)', fg: 'var(--success-foreground)', style: 'solid'  },
  notrel:    { glyph: '\u2715', short: 'Not rel.',  bd: 'var(--muted-foreground)', bg: '#FFFFFF', fg: 'var(--secondary-foreground)', style: 'solid'  },
  maybe:     { glyph: '?',      short: 'Maybe',     bd: 'var(--brand-gold)', bg: 'var(--warning-subtle)', fg: '#8A6410', style: 'dashed' },
  undecided: { glyph: '\u00B7', short: 'Not reviewed', bd: 'var(--neutral-400)', bg: '#FFFFFF', fg: 'var(--neutral-400)', style: 'dotted' },
};
const RV_REL_ORDER = ['relevant', 'notrel', 'maybe', 'undecided'];
function relFull(caseId, state) {
  const c = RV_CASES.find((x) => x.id === caseId);
  return c.name + ' \u2014 ' + (RV_REL[state] || RV_REL.undecided).short;
}

// one case marker: code + state glyph, distinguishable without color
function RvRelMark({ caseId, state, size = 'md' }) {
  const c = RV_CASES.find((x) => x.id === caseId);
  const s = RV_REL[state] || RV_REL.undecided;
  const sm = size === 'sm';
  const label = relFull(caseId, state);
  return (
    <span role="img" title={label} aria-label={label}
      style={{ display: 'inline-flex', alignItems: 'center', gap: sm ? 3 : 4, height: sm ? 17 : 20,
        padding: sm ? '0 var(--space-1)' : '0 var(--space-1-5)', borderRadius: 5, border: '1.5px ' + s.style + ' ' + s.bd,
        background: s.bg, whiteSpace: 'nowrap', lineHeight: 1 }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--neutral-700)', letterSpacing: '.02em' }}>{c.code}</span>
      <span style={{ fontSize: sm ? 'var(--text-2xs)' : 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: s.fg, minWidth: sm ? 7 : 9, textAlign: 'center' }}>{s.glyph}</span>
    </span>);
}

// full strip of every case a reviewer touches
function RvRelStrip({ rel, size = 'md' }) {
  const r = rel || {};
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: size === 'sm' ? 4 : 6, flexWrap: 'wrap' }}>
      {RV_CASES.map((c) => <RvRelMark key={c.id} caseId={c.id} state={r[c.id] || 'undecided'} size={size} />)}
    </span>);
}

// legend so the compact strips are self-explanatory (codes + state glyphs)
function RvRelLegend() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)', flexWrap: 'wrap', padding: 'var(--space-3) var(--space-3-5)', margin: '0 0 var(--space-3-5)',
      border: '1px solid var(--border)', borderRadius: 10, background: 'var(--background)' }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--muted-foreground)' }}>
        <Icon name="layers" size={13} />Your cases
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        {RV_CASES.map((c) => (
          <span key={c.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1-5)', fontSize: 'var(--text-xs)', color: 'var(--secondary-foreground)' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--neutral-700)', border: '1px solid var(--border-strong)', borderRadius: 4, padding: '1px var(--space-1)' }}>{c.code}</span>
            {c.name}
          </span>))}
      </span>
      <span style={{ width: 1, height: 16, background: 'var(--border-strong)' }}></span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        {RV_REL_ORDER.map((k) => (
          <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1-5)', fontSize: 'var(--text-xs)', color: 'var(--secondary-foreground)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18, borderRadius: 5,
              border: '1.5px ' + RV_REL[k].style + ' ' + RV_REL[k].bd, background: RV_REL[k].bg, color: RV_REL[k].fg, fontSize: 'var(--text-2xs)', fontWeight: 'var(--weight-semibold)' }}>{RV_REL[k].glyph}</span>
            {RV_REL[k].short}
          </span>))}
      </span>
    </div>);
}

// ---- review queue ----
function rdoc(id, type, title, who, date, o = {}) {
  return { id, type, title, who, date, bates: o.bates, size: o.size, source: o.source,
    tags: o.tags || [], hot: !!o.hot, priv: !!o.priv, reviewed: o.reviewed || null, body: o.body, archive: o.archive,
    summary: o.summary, summaryPts: o.summaryPts, rel: o.rel || null };
}

// AI summary fallback for docs without an authored one
const RV_TYPE_NOUN = { mail: 'email', pdf: 'PDF document', doc: 'document', sheet: 'spreadsheet', image: 'image', audio: 'audio recording', video: 'video', zip: 'archive', txt: 'text file' };
function rvSummary(d) {
  if (d.summary) return d.summary;
  const noun = RV_TYPE_NOUN[d.type] || 'file';
  const tagPart = d.tags.length ? ` It is tagged ${d.tags.join(', ')}.` : '';
  return `${d.size} ${noun} from ${d.source || 'the collection'}, custodian ${d.who}, dated ${d.date}.${tagPart} No issues auto-detected — review the contents to code for relevance and privilege.`;
}

const RV_DOCS = [
  rdoc('d1', 'zip', 'Henderson_personal_export.zip', 'Henderson', 'Apr 2, 24',
    { bates: 'VANT-0001501', size: '18 MB', source: 'Henderson Personal', tags: ['Project Atlas', 'confidential'], hot: true,
      summary: 'Self-collected export from Henderson\u2019s personal drive containing six files exfiltrated near his resignation date. Bundles Project Atlas routing specs and a confidential west-region client list alongside a resignation draft \u2014 a likely trade-secret / misappropriation exhibit.',
      summaryPts: ['Project Atlas specs + client list present', 'Pulled 4 days before resignation', 'Mixed media: docs, image, voicemail'],
      archive: [
        { name: 'Project_Atlas_specs_v3.pdf', type: 'pdf',   size: '2.2 MB', tags: ['Project Atlas', 'confidential'], hot: true },
        { name: 'routing_algorithm_notes.docx', type: 'doc', size: '96 KB',  tags: ['Project Atlas'] },
        { name: 'client_list_west.xlsx',     type: 'sheet', size: '142 KB', tags: ['confidential'] },
        { name: 'resignation_draft.txt',     type: 'txt',   size: '4 KB',   tags: [] },
        { name: 'IMG_4471.jpg',              type: 'image', size: '3.0 MB', tags: [] },
        { name: 'voicemail_from_recruiter.m4a', type: 'audio', size: '980 KB', tags: [] },
      ] }),
  rdoc('d2', 'mail', 'FW: Atlas specs (to personal)', 'Henderson', 'Mar 29, 24',
    { bates: 'VANT-0001488', size: '88 KB', source: 'Exchange', tags: ['Project Atlas'], hot: true,
      summary: 'Henderson forwards Project Atlas routing specs v3 from his work account to a personal Gmail, explicitly asking not to reply on the thread \u2014 strong evidence of intent to retain proprietary materials before departure.',
      summaryPts: ['Work \u2192 personal Gmail transfer', '\u201CBefore things get complicated\u201D', 'Atlas specs v3 attached'],
      body: ['From: m.henderson@vantage.com', 'To: marcus.h.personal@gmail.com', 'Subject: FW: Atlas specs',
        'Forwarding these so I have a copy at home before things get complicated. Don\u2019t reply to this thread.',
        'Begin forwarded message — Project Atlas routing specs v3 attached.'] }),
  rdoc('d3', 'sheet', 'Q1 Incident Log \u2014 Warehouse', 'Brenner', 'Mar 29, 24',
    { bates: 'VANT-0001460', size: '212 KB', source: 'SharePoint', tags: ['Safety'], reviewed: 'relevant' }),
  rdoc('d4', 'mail', 'Lunch & learn', 'Henderson', 'Mar 28, 24',
    { bates: 'VANT-0001455', size: '24 KB', source: 'Exchange', tags: [] }),
  rdoc('d5', 'sheet', 'PO log Q1', 'Henderson', 'Mar 26, 24',
    { bates: 'VANT-0001440', size: '180 KB', source: 'SharePoint', tags: [] }),
  rdoc('d6', 'sheet', 'Henderson_severance_calc.xlsx', 'Tran', 'Mar 21, 24',
    { bates: 'VANT-0001399', size: '64 KB', source: 'HR Drive', tags: ['confidential'] }),
  rdoc('d7', 'audio', 'Voicemail \u2014 Henderson to Anand', 'Anand', 'Mar 20, 24',
    { bates: 'VANT-0001388', size: '1.4 MB', source: 'Voicemail', tags: [] }),
  rdoc('d8', 'mail', 'RE: performance file \u2014 Henderson', 'Anand', 'Mar 19, 24',
    { bates: 'VANT-0001377', size: '40 KB', source: 'Exchange', tags: ['HR'],
      summary: 'HR thread discussing Henderson\u2019s performance file. Relevant to the company\u2019s stated, non-retaliatory rationale for termination; check timing against his safety complaints before coding.',
      summaryPts: ['HR documents performance concerns', 'Bears on retaliation timeline', 'Potential pretext evidence'] }),
  rdoc('d9', 'mail', 'PRIVILEGED & CONFIDENTIAL \u2014 strategy', 'Vasquez', 'Mar 19, 24',
    { bates: 'VANT-0001372', size: '52 KB', source: 'Exchange', tags: ['Privileged'], priv: true,
      summary: 'Counsel strategy memo marked attorney-client privileged. Auto-flagged for the privilege log \u2014 do not produce. Confirm the privilege call and add to the log rather than the production set.',
      summaryPts: ['Attorney-client privileged', 'Withhold from production', 'Add to privilege log'] }),
  rdoc('d10', 'audio', 'Recorded line \u2014 Tran & Caldwell', 'Tran', 'Mar 18, 24',
    { bates: 'VANT-0001360', size: '6.1 MB', source: 'Call recording', tags: [], hot: true }),
  rdoc('d11', 'mail', 'RE: Henderson situation \u2014 next steps', 'Caldwell', 'Mar 18, 24',
    { bates: 'VANT-0001351', size: '36 KB', source: 'Exchange', tags: ['Retaliation'], hot: true, reviewed: 'relevant' }),
  rdoc('d12', 'mail', 'Conveyor safety \u2014 URGENT', 'Henderson', 'Mar 18, 24',
    { bates: 'VANT-0001349', size: '30 KB', source: 'Exchange', tags: ['Safety'] }),
  rdoc('d13', 'mail', 'Line 1 throughput numbers', 'Tran', 'Mar 16, 24',
    { bates: 'VANT-0001330', size: '28 KB', source: 'Exchange', tags: [] }),
  rdoc('d14', 'zip', 'scanned_docs.zip', 'Brenner', 'Mar 15, 24',
    { bates: 'VANT-0001318', size: '44 MB', source: 'Scanner', tags: [],
      archive: [
        { name: 'maintenance_ticket_0312.pdf', type: 'pdf', size: '1.1 MB', tags: ['Safety'] },
        { name: 'inspection_signoff.pdf', type: 'pdf', size: '820 KB', tags: [] },
        { name: 'parts_invoice.pdf', type: 'pdf', size: '410 KB', tags: [] },
      ] }),
  rdoc('d15', 'sheet', 'Overtime tracker', 'Brenner', 'Mar 15, 24',
    { bates: 'VANT-0001315', size: '96 KB', source: 'SharePoint', tags: [] }),
  rdoc('d16', 'audio', 'town_hall_audio.mp3', 'Caldwell', 'Mar 15, 24',
    { bates: 'VANT-0001310', size: '38 MB', source: 'Recording', tags: [] }),
  rdoc('d17', 'pdf', 'Internal Safety Audit \u2014 Line 3', 'Henderson', 'Mar 15, 24',
    { bates: 'VANT-0001305', size: '2.8 MB', source: 'SharePoint', tags: ['Safety'], hot: true, reviewed: 'relevant',
      summary: 'Internal audit flagging actuator wear on the Line 3 conveyor as a serious safety risk. Corroborates Henderson\u2019s protected complaints and is central to the retaliation claim \u2014 already coded relevant.',
      summaryPts: ['Documents the Line 3 hazard', 'Supports protected-activity element', 'Authored by Henderson'] }),
  rdoc('d18', 'image', 'line3_actuator_closeup.png', 'Brenner', 'Mar 13, 24',
    { bates: 'VANT-0001290', size: '4.2 MB', source: 'Field photo', tags: ['Safety'] }),
  rdoc('d19', 'mail', 'Re: 1:1 notes', 'Vasquez', 'Mar 12, 24',
    { bates: 'VANT-0001282', size: '22 KB', source: 'Exchange', tags: [] }),
  rdoc('d20', 'zip', 'attachments_bundle.zip', 'Henderson', 'Mar 12, 24',
    { bates: 'VANT-0001270', size: '12 MB', source: 'Exchange', tags: [],
      archive: [
        { name: 'org_chart.pdf', type: 'pdf', size: '300 KB', tags: [] },
        { name: 'shift_schedule.xlsx', type: 'sheet', size: '88 KB', tags: [] },
      ] }),
  rdoc('d21', 'video', 'Line3_CCTV_0312_0900.mp4', 'Brenner', 'Mar 12, 24',
    { bates: 'VANT-0001265', size: '210 MB', source: 'CCTV', tags: ['Safety'] }),
  rdoc('d22', 'video', 'safety_training.mp4', 'Caldwell', 'Mar 10, 24',
    { bates: 'VANT-0001240', size: '180 MB', source: 'Training', tags: [] }),
];

// seed per-case relevance so the demo reads realistically; unset cases default to 'undecided'
const RV_REL_DATA = {
  d1:  { vant: 'maybe',    atlas: 'relevant', safety: 'undecided', comp: 'notrel' },
  d2:  { vant: 'maybe',    atlas: 'relevant', safety: 'notrel',    comp: 'undecided' },
  d3:  { vant: 'relevant', atlas: 'notrel',   safety: 'relevant',  comp: 'undecided' },
  d6:  { vant: 'maybe',    atlas: 'notrel',   safety: 'notrel',    comp: 'relevant' },
  d8:  { vant: 'relevant', atlas: 'undecided',safety: 'undecided', comp: 'maybe' },
  d9:  { vant: 'maybe',    atlas: 'maybe',    safety: 'undecided', comp: 'undecided' },
  d11: { vant: 'relevant', atlas: 'undecided',safety: 'maybe',     comp: 'notrel' },
  d12: { vant: 'relevant', atlas: 'notrel',   safety: 'relevant',  comp: 'undecided' },
  d17: { vant: 'relevant', atlas: 'notrel',   safety: 'relevant',  comp: 'undecided' },
  d21: { vant: 'undecided',atlas: 'notrel',   safety: 'relevant',  comp: 'notrel' },
};
RV_DOCS.forEach((d) => { if (RV_REL_DATA[d.id]) d.rel = RV_REL_DATA[d.id]; });

const RV_TABS = [
  { id: 'coding', label: 'Coding', icon: 'check' },
  { id: 'meta', label: 'Meta', icon: 'list' },
  { id: 'entities', label: 'Entities', icon: 'user', count: 1 },
  { id: 'comments', label: 'Comments', icon: 'comment' },
  { id: 'history', label: 'History', icon: 'history' },
];

// ---- review-team assignment (me = Tyler; team = Aria/Sam/Priya) ----
const RV_ASG = {
  d1: 'tyler', d2: 'tyler', d3: 'aria', d4: 'priya', d5: 'priya', d6: 'sam', d7: 'priya', d8: 'sam',
  d9: 'aria', d10: 'tyler', d11: 'tyler', d12: 'aria', d13: 'priya', d14: 'priya', d15: 'priya',
  d16: 'sam', d17: 'tyler', d18: 'aria', d19: 'priya', d20: 'priya', d21: 'aria', d22: 'sam',
};
const RV_SCOPES = [{ id: 'me', label: 'Assigned to me' }, { id: 'team', label: 'My team' }, { id: 'all', label: 'All' }];
function rvScope(d) { return RV_ASG[d.id] === 'tyler' ? 'me' : 'team'; }

// ---- tag pill ----
function RvTag({ children }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', height: 19, padding: '0 var(--space-2)', borderRadius: 5,
      background: '#F4ECD7', color: '#94712B', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', whiteSpace: 'nowrap' }}>{children}</span>);
}

function RvAvatar({ who, size = 26 }) {
  const p = RV_PPL[who] || { initials: '?', color: 'var(--primary)' };
  return <span className="av" data-person={who} style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>{p.initials}</span>;
}

// ===================== entry: datatable of assigned docs =====================
function ReviewQueue({ setPage, flash, folderName }) {
  const [startId, setStartId] = React.useState(() => wsTake('review'));
  if (startId) return <RvWorkbench setPage={setPage} flash={flash} folderName={folderName} startId={startId} onBack={() => setStartId(null)} />;
  return <RvList setPage={setPage} flash={flash} folderName={folderName} onOpen={setStartId} />;
}

function RvList({ setPage, flash, folderName, onOpen }) {
  const firstId = RV_DOCS[0].id;
  const columns = [
    { label: 'Document', render: (d) => {
        const t = RV_TYPE[d.type];
        return <QTitle icon={t.icon} color={t.color} title={d.title} sub={d.archive ? d.archive.length + ' items · ' + d.size : d.source + ' · ' + d.size} />; } },
    { label: 'Custodian', width: 132, render: (d) => <QPerson av={<RvAvatar who={d.who} size={24} />} name={d.who} /> },
    { label: 'Reviewer', width: 128, render: (d) => {
        const a = RV_ASG[d.id];
        return <QPerson av={<Avatar id={a} size={24} ring={false} />} name={PEOPLE[a].name.split(' ')[0] + (a === 'tyler' ? ' (you)' : '')} />; } },
    { label: 'Flags', width: 92, render: (d) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          {d.priv && <span title="Privileged" style={{ display: 'inline-flex', color: 'var(--brand-gold)' }}><Icon name="shield" size={14} /></span>}
          {d.hot && <span title="Hot / key document" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)', color: 'var(--destructive)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)' }}><span style={{ width: 7, height: 7, borderRadius: 2, background: 'var(--destructive)' }}></span>Hot</span>}
          {!d.priv && !d.hot && <span style={{ color: 'var(--ink-4)' }}>&mdash;</span>}
        </span>) },
    { label: 'Case relevance', width: 188, render: (d) => <RvRelStrip rel={d.rel} size="sm" /> },
    { label: 'Coding', width: 120, render: (d) => d.reviewed
        ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1-5)', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--success)' }}><Icon name="check" size={14} sw={2.4} />Relevant</span>
        : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)' }}><span style={{ width: 8, height: 8, borderRadius: '50%', border: '1.5px solid var(--border-strong)' }}></span>Pending</span> },
    { label: 'Date', width: 80, align: 'right', render: (d) => <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-4)', whiteSpace: 'nowrap' }}>{d.date}</span> },
  ];
  return (
    <div className="rise">
      <WsHeader name="Triage" setPage={setPage}
        action={
          <button className="btn btn-primary" onClick={() => onOpen(firstId)}>
            <Icon name="eye" size={16} />Start review
          </button>} />
      <RvRelLegend />
      <WorkQueue
        blurb="Give new items their first pass — a quick, consistent read that separates what's relevant from noise before second-level review."
        scopes={RV_SCOPES} scopeOf={rvScope} rows={RV_DOCS} columns={columns} onOpen={onOpen}
        emptyLabel="No documents in this view." />
    </div>);
}

// ===================== single-doc workbench =====================
function RvWorkbench({ setPage, flash, folderName, startId, onBack }) {
  const [selId, setSelId] = React.useState(startId || RV_DOCS[0].id);
  const [tab, setTab] = React.useState('meta');
  const [coding, setCoding] = React.useState({});
  const [codeOpen, setCodeOpen] = React.useState(false);
  const listRef = React.useRef(null);

  const sel = RV_DOCS.find((d) => d.id === selId);
  const code = coding[selId] || {};
  const decision = code.decision || (sel.reviewed) || null;
  const reviewedCount = RV_DOCS.filter((d) => coding[d.id]?.decision || d.reviewed).length;
  const relOf = (d) => ({ ...(d.rel || {}), ...((coding[d.id] || {}).rel || {}) });
  const setRelCase = (caseId, state) => setCode({ rel: { ...relOf(sel), [caseId]: state } });

  function setCode(patch) { setCoding((c) => ({ ...c, [selId]: { ...c[selId], ...patch } })); }
  function markRelevant() { setCode({ decision: 'relevant' }); setCodeOpen(true); }
  function markNotRel() { setCode({ decision: 'notrel' }); flash && flash('Marked not relevant \u00B7 ' + sel.bates); }
  function toggleIssue(id) {
    const cur = code.issues || [];
    setCode({ issues: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
  }
  function nextUnreviewed() {
    const i = RV_DOCS.findIndex((d) => d.id === selId);
    for (let k = 1; k <= RV_DOCS.length; k++) {
      const d = RV_DOCS[(i + k) % RV_DOCS.length];
      if (!(coding[d.id]?.decision || d.reviewed)) { setSelId(d.id); return; }
    }
    flash && flash('Queue fully reviewed \u2014 nice work');
  }
  function save() {
    if (!decision) { flash && flash('Pick Relevant or Not relevant first'); return; }
    flash && flash('Coding saved \u00B7 ' + sel.bates);
    setCodeOpen(false);
    nextUnreviewed();
  }

  // keyboard shortcuts
  React.useEffect(() => {
    function onKey(e) {
      if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'r') markRelevant();
      else if (k === 'n') markNotRel();
      else if (k === 'p') setCode({ priv: !code.priv });
      else if (k === 'h') setCode({ hot: !code.hot });
      else if (['1', '2', '3', '4'].includes(k)) toggleIssue(RV_ISSUES[+k - 1].id);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <React.Fragment>
    <div className="rise" style={{ display: 'flex', height: 'calc(100vh - var(--app-top))', overflow: 'hidden', background: '#fff' }}>
      {/* ============ LEFT: queue ============ */}
      <aside style={{ width: 296, flex: 'none', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--background)' }}>
        <div style={{ padding: 'var(--space-3-5) var(--space-4) var(--space-3)', borderBottom: '1px solid var(--border)' }}>
          <button onClick={onBack} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1-5)', border: 0, background: 'transparent',
            color: 'var(--muted-foreground)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', cursor: 'pointer', padding: 0, marginBottom: 'var(--space-2-5)' }}>
            <Icon name="chevron_left" size={13} sw={2.2} />Triage queue
          </button>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--muted-foreground)' }}>Review Queue</span>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--muted-foreground)' }}>{reviewedCount}/{RV_DOCS.length}</span>
          </div>
          <div style={{ height: 3, borderRadius: 2, background: 'var(--border)', marginTop: 'var(--space-2-5)', overflow: 'hidden' }}>
            <div style={{ width: (reviewedCount / RV_DOCS.length * 100) + '%', height: '100%', background: 'var(--success)', borderRadius: 2, transition: 'width .25s' }}></div>
          </div>
        </div>
        <div ref={listRef} style={{ flex: 1, overflowY: 'auto' }}>
          {RV_DOCS.map((d) => {
            const t = RV_TYPE[d.type];
            const isSel = d.id === selId;
            const done = coding[d.id]?.decision || d.reviewed;
            return (
              <button key={d.id} onClick={() => { setSelId(d.id); setTab('meta'); }}
                style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)', width: '100%', textAlign: 'left', border: 0,
                  borderBottom: '1px solid var(--border)', borderLeft: isSel ? '2.5px solid var(--primary)' : '2.5px solid transparent',
                  background: isSel ? 'var(--primary-tint)' : 'transparent', padding: 'var(--space-3) var(--space-3-5) var(--space-3) var(--space-3)', cursor: 'pointer', transition: 'background .12s' }}
                onMouseEnter={(e) => { if (!isSel) e.currentTarget.style.background = 'var(--secondary)'; }}
                onMouseLeave={(e) => { if (!isSel) e.currentTarget.style.background = 'transparent'; }}>
                <span style={{ width: 26, height: 26, borderRadius: 7, flex: 'none', marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: withAlpha(t.color,'18'), color: t.color }}><Icon name={t.icon} size={15} /></span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1-5)' }}>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 'var(--text-sm)', fontWeight: isSel ? 600 : 550, color: isSel ? 'var(--primary)' : 'var(--foreground)',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.title}</span>
                    {d.priv && <Icon name="shield" size={12} style={{ color: 'var(--brand-gold)', flex: 'none' }} />}
                    {d.hot && <span style={{ width: 7, height: 7, borderRadius: 2, background: 'var(--destructive)', flex: 'none' }}></span>}
                  </span>
                  <span style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', marginTop: 'var(--space-0-5)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {d.who} &middot; {d.date}
                  </span>
                  <span style={{ display: 'block', marginTop: 'var(--space-2)' }}><RvRelStrip rel={relOf(d)} size="sm" /></span>
                </span>
                <span style={{ width: 8, height: 8, borderRadius: '50%', flex: 'none', marginTop: 'var(--space-1-5)',
                  background: done ? (done === 'notrel' ? 'var(--ink-4)' : 'var(--success)') : 'transparent',
                  border: done ? 'none' : '1.5px solid var(--border-strong)' }}></span>
              </button>);
          })}
        </div>
      </aside>

      {/* ============ CENTER: document ============ */}
      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', background: '#F7F8FB' }}>
        {/* doc header */}
        <div style={{ borderBottom: '1px solid var(--border)', background: '#fff', padding: 'var(--space-3-5) var(--space-6)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <span style={{ width: 30, height: 30, borderRadius: 8, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: withAlpha(RV_TYPE[sel.type].color,'18'), color: RV_TYPE[sel.type].color }}><Icon name={RV_TYPE[sel.type].icon} size={17} /></span>
            <h1 style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-semibold)', letterSpacing: '-.01em', margin: 0, color: 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sel.title}</h1>
            <div style={{ flex: 1 }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginRight: 'var(--space-1)' }}>
              <HdrDecisionBtn active={decision === 'relevant'} icon="check" label="Relevant" k="R" onClick={markRelevant} />
              <HdrDecisionBtn active={decision === 'notrel'} icon="x" label="Not relevant" k="N" onClick={markNotRel} />
            </div>
            <button className="btn btn-ghost btn-icon" title="Download"><Icon name="download" size={16} /></button>
            <button className="btn btn-ghost btn-icon" title="Open externally"><Icon name="external" size={15} /></button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)', marginTop: 'var(--space-3)', flexWrap: 'wrap', fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)' }}>
            <RvAvatar who={sel.who} size={22} />
            <span style={{ color: 'var(--secondary-foreground)', fontWeight: 'var(--weight-semibold)', whiteSpace: 'nowrap' }}>{sel.who}</span>
            <Dotsep /><span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 'var(--text-xs)', whiteSpace: 'nowrap' }}>{sel.bates}</span>
            <Dotsep /><span style={{ whiteSpace: 'nowrap' }}>{sel.date}</span>
            <Dotsep /><span style={{ whiteSpace: 'nowrap' }}>{sel.size}</span>
            {sel.source && <React.Fragment><Dotsep /><span style={{ whiteSpace: 'nowrap' }}>{sel.source}</span></React.Fragment>}
            {sel.tags.length > 0 && <span style={{ display: 'inline-flex', gap: 'var(--space-1-5)', marginLeft: 'var(--space-1)' }}>{sel.tags.map((tg) => <RvTag key={tg}>{tg}</RvTag>)}</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)', marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--muted-foreground)' }}>Case relevance</span>
            <RvRelStrip rel={relOf(sel)} size="md" />
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-4)' }}>Set in <b style={{ color: 'var(--muted-foreground)', fontWeight: 'var(--weight-semibold)' }}>Code document</b></span>
          </div>
        </div>

        {/* doc body (scrolls) */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-8) var(--space-6) var(--space-16)' }}>
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            {labActive('ai_file_summary') && <RvSummaryCard sel={sel} />}
            {sel.archive ? <RvArchive sel={sel} flash={flash} /> : sel.body ? <RvMail sel={sel} />
              : ['pdf', 'doc', 'txt'].includes(sel.type)
                ? <RxDocViewer r={{ id: sel.id, title: sel.title, pages: sel.pages }} paras={[sel.summary || 'Document text appears here.', ...(sel.summaryPts || []).map((p) => '• ' + p)]} />
                : <RvPlaceholder sel={sel} />}
          </div>
        </div>
      </main>

      {/* ============ RIGHT: metadata & context ============ */}
      <aside aria-label="File details" style={{ width: 'clamp(340px, 27vw, 460px)', flex: 'none', borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: '#fff' }}>
        <div style={{ padding: 'var(--space-2-5) var(--space-3)', borderBottom: '1px solid var(--border)', flex: 'none' }}>
          <SegControl tabs fill iconOnly="auto" label="File details" value={tab} onChange={setTab}
            options={RV_TABS.filter((tb) => tb.id !== 'coding').map((tb) => [tb.id, tb.label, tb.icon, tb.count])} />
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-5) var(--space-5) var(--space-2)' }}>
          <RvStub tab={tab} sel={sel} />
        </div>

        {/* footer */}
        <div style={{ borderTop: '1px solid var(--border)', padding: 'var(--space-3) var(--space-5)', flex: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: decision ? (decision === 'notrel' ? 'var(--muted-foreground)' : 'var(--success)') : 'var(--muted-foreground)', marginBottom: 'var(--space-3)' }}>
            <Icon name={decision ? 'check' : 'clock'} size={14} sw={decision ? 2.4 : 1.75} />
            {decision === 'relevant' ? 'Marked relevant' : decision === 'notrel' ? 'Marked not relevant' : 'Awaiting review'}
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2-5)' }}>
            <button onClick={() => setCodeOpen(true)} className="btn btn-primary" style={{ flex: 1 }}><Icon name="check" size={15} />Code document</button>
            <button onClick={nextUnreviewed} className="btn btn-secondary">Next unreviewed<Icon name="arrow_right" size={15} /></button>
          </div>
        </div>
      </aside>

    </div>
    {codeOpen && <RvCodingModal sel={sel} code={code} decision={decision} setCode={setCode} toggleIssue={toggleIssue}
      rel={relOf(sel)} setRelCase={setRelCase}
      onClose={() => setCodeOpen(false)} onSave={save} onNext={nextUnreviewed} />}
    </React.Fragment>);
}

// ---- coding modal (opens when a document is marked relevant) ----
function RvCodingModal({ sel, code, decision, setCode, toggleIssue, rel, setRelCase, onClose, onSave, onNext }) {
  return (
    <Dialog onClose={onClose} size="md" label="Code document" panelStyle={{maxHeight:'calc(100vh - 104px)'}}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-4) var(--space-5)', borderBottom: '1px solid var(--border)', flex: 'none' }}>
          <span style={{ width: 30, height: 30, borderRadius: 8, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: withAlpha(RV_TYPE[sel.type].color,'18'), color: RV_TYPE[sel.type].color }}><Icon name={RV_TYPE[sel.type].icon} size={17} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)' }}>Code document</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sel.title} &middot; {sel.bates}</div>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon" title="Close"><Icon name="x" size={16} /></button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-5) var(--space-5) var(--space-2-5)' }}>
          <RvCoding sel={sel} code={code} decision={decision} setCode={setCode} toggleIssue={toggleIssue} rel={rel} setRelCase={setRelCase} />
        </div>
        <div style={{ borderTop: '1px solid var(--border)', padding: 'var(--space-3) var(--space-5)', flex: 'none', display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: decision ? (decision === 'notrel' ? 'var(--muted-foreground)' : 'var(--success)') : 'var(--muted-foreground)' }}>
            <Icon name={decision ? 'check' : 'clock'} size={14} sw={decision ? 2.4 : 1.75} />
            {decision === 'relevant' ? 'Marked relevant' : decision === 'notrel' ? 'Marked not relevant' : 'Awaiting review'}
          </div>
          <div style={{ flex: 1 }}></div>
          <button onClick={onNext} className="btn btn-secondary">Next unreviewed<Icon name="arrow_right" size={15} /></button>
          <button onClick={onSave} className="btn btn-primary"><Icon name="download" size={15} />Save coding</button>
        </div>
      </Dialog>);
}

function Dotsep() { return <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'var(--ink-4)', flex: 'none' }}></span>; }

// ---- center: archive contents ----
function RvArchive({ sel, flash }) {
  return (
    <div className="card" style={{ borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3-5)', padding: 'var(--space-5) var(--space-6)', borderBottom: '1px solid var(--border)' }}>
        <span style={{ width: 42, height: 42, borderRadius: 11, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'var(--secondary)', color: 'var(--secondary-foreground)' }}><Icon name="files" size={21} /></span>
        <div>
          <div style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)' }}>{sel.title}</div>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', marginTop: 'var(--space-0-5)' }}>{sel.archive.length} items &middot; {sel.size} compressed</div>
        </div>
      </div>
      <div style={{ padding: 'var(--space-2) var(--space-2-5) var(--space-1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: 'var(--space-2-5) var(--space-3) var(--space-1-5)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--ink-4)' }}>
          <Icon name="folder" size={13} />Archive contents
        </div>
        {sel.archive.map((f, i) => {
          const t = RV_TYPE[f.type];
          return (
            <button key={i} onClick={() => flash && flash('Opening ' + f.name)}
              style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3-5)', width: '100%', textAlign: 'left', border: 0, background: 'transparent',
                padding: 'var(--space-3)', borderRadius: 9, cursor: 'pointer', transition: 'background .12s' }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--secondary)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
              <span style={{ width: 30, height: 30, borderRadius: 8, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: withAlpha(t.color,'18'), color: t.color }}><Icon name={t.icon} size={16} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <span style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--weight-medium)', color: 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</span>
                  {f.hot && <span style={{ width: 7, height: 7, borderRadius: 2, background: 'var(--destructive)', flex: 'none' }}></span>}
                </span>
                <span style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--ink-4)', marginTop: 'var(--space-0-5)' }}>{f.size}</span>
              </span>
              {f.tags.length > 0 && <span style={{ display: 'inline-flex', gap: 'var(--space-1-5)', flex: 'none' }}>{f.tags.map((tg) => <RvTag key={tg}>{tg}</RvTag>)}</span>}
              <Icon name="chevron_right" size={16} style={{ color: 'var(--ink-4)', flex: 'none' }} />
            </button>);
        })}
      </div>
      <div style={{ textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--ink-4)', padding: 'var(--space-3) 0 var(--space-5)' }}>Each item can be coded independently &mdash; click to open.</div>
    </div>);
}

// ---- center: email ----
function RvMail({ sel }) {
  return (
    <div className="card" style={{ borderRadius: 14, padding: 'var(--space-8) var(--space-10) var(--space-10)', boxShadow: 'var(--shadow-sm)' }}>
      {sel.body.map((line, i) => {
        const isHeader = i < 3 && /^(From|To|Subject):/.test(line);
        return <p key={i} style={{ margin: i === 0 ? '0 0 var(--space-1)' : isHeader ? '0 0 var(--space-1)' : '0 0 var(--space-3-5)',
          fontSize: isHeader ? 'var(--text-sm)' : 'var(--text-base)', lineHeight: 1.6, color: isHeader ? 'var(--muted-foreground)' : 'var(--foreground)',
          fontFamily: isHeader ? "ui-monospace, Menlo, monospace" : 'inherit', textWrap: 'pretty' }}>{line}</p>;
      })}
    </div>);
}

// ---- center: AI file summary card (pinned atop the document) ----
function RvSummaryCard({ sel }) {
  const [open, setOpen] = React.useState(true);
  const pts = sel.summaryPts || [];
  return (
    <div className="card" style={{ padding: 0, marginBottom: 'var(--space-6)', overflow: 'hidden', borderColor: '#CBDDF5' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)', padding: 'var(--space-3) var(--space-4)', background: 'var(--accent-subtle, var(--accent-subtle))', borderBottom: open ? '1px solid #DCE8F7' : 0 }}>
        <span style={{ width: 22, height: 22, borderRadius: 6, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent)', color: '#fff' }}><Icon name="sparkle" size={13} /></span>
        <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--accent)' }}>File summary</span>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-4)', fontWeight: 'var(--weight-medium)' }}>VESTA</span>
        <div style={{ flex: 1 }}></div>
        <button onClick={() => setOpen(!open)} style={{ border: 0, background: 'transparent', cursor: 'pointer', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 'var(--space-1)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', padding: 0 }}>
          {open ? 'Hide' : 'Show'}<Icon name="chevron_right" size={14} style={{ transform: open ? 'rotate(90deg)' : 'none', transition: '.15s' }} />
        </button>
      </div>
      {open &&
        <div style={{ padding: 'var(--space-3-5) var(--space-4) var(--space-4)' }}>
          <p style={{ margin: 0, fontSize: 'var(--text-base)', lineHeight: 1.6, color: 'var(--secondary-foreground)', textWrap: 'pretty' }}>{rvSummary(sel)}</p>
          {pts.length > 0 &&
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-3-5)' }}>
              {pts.map((p, i) =>
                <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1-5)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-medium)', color: 'var(--secondary-foreground)',
                  background: 'var(--background)', border: '1px solid var(--border)', borderRadius: 999, padding: 'var(--space-1) var(--space-3) var(--space-1) var(--space-2-5)' }}>
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--accent)', flex: 'none' }}></span>{p}
                </span>
              )}
            </div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1-5)', marginTop: 'var(--space-3-5)', fontSize: 'var(--text-xs)', color: 'var(--ink-4)' }}>
            <Icon name="info" size={12} />AI-generated from file contents &mdash; verify before coding.
          </div>
        </div>}
    </div>);
}

// ---- center: non-previewable placeholder ----
function RvPlaceholder({ sel }) {
  const t = RV_TYPE[sel.type];
  return (
    <div className="card" style={{ borderRadius: 14, padding: 'var(--space-16) var(--space-8)', textAlign: 'center', boxShadow: 'var(--shadow-sm)',
      backgroundImage: 'repeating-linear-gradient(135deg, var(--background), var(--background) 12px, #fff 12px, #fff 24px)' }}>
      <span style={{ width: 60, height: 60, borderRadius: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        background: withAlpha(t.color,'18'), color: t.color }}><Icon name={t.icon} size={30} /></span>
      <div style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', marginTop: 'var(--space-4)' }}>{sel.title}</div>
      <div style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', marginTop: 'var(--space-1-5)' }}>{sel.size} &middot; {sel.source}</div>
      <div style={{ display: 'inline-flex', gap: 'var(--space-2-5)', marginTop: 'var(--space-5)' }}>
        <button className="btn btn-secondary"><Icon name="eye" size={14} />Open viewer</button>
        <button className="btn btn-ghost" style={{ border: '1px solid var(--border-strong)' }}><Icon name="download" size={14} />Download</button>
      </div>
      <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 'var(--text-xs)', color: 'var(--ink-4)', marginTop: 'var(--space-6)' }}>{sel.type.toUpperCase()} preview \u2014 drop a {sel.type} renderer here</div>
    </div>);
}

// ---- right: coding panel ----
function RvCoding({ sel, code, decision, setCode, toggleIssue, rel, setRelCase }) {
  const issues = code.issues || [];
  const priv = code.priv != null ? code.priv : sel.priv;
  const hot = code.hot != null ? code.hot : sel.hot;
  const r = rel || {};
  return (
    <React.Fragment>
      <SectionLabel main="Case relevance" sub="per case you're working" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
        {RV_CASES.map((c) => {
          const cur = r[c.id] || 'undecided';
          return (
            <div key={c.id} style={{ border: '1px solid var(--border)', borderRadius: 11, padding: 'var(--space-2-5) var(--space-3)', background: '#fff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--neutral-700)', border: '1px solid var(--border-strong)', borderRadius: 4, padding: '1px var(--space-1)', flex: 'none' }}>{c.code}</span>
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-1)' }}>
                {RV_REL_ORDER.map((k) => {
                  const on = cur === k;
                  const s = RV_REL[k];
                  return (
                    <button key={k} onClick={() => setRelCase(c.id, k)} aria-label={c.name + ': ' + s.short} aria-pressed={on}
                      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-1-5)', height: 30, borderRadius: 7, cursor: 'pointer',
                        border: '1.5px ' + s.style + ' ' + (on ? s.bd : 'var(--border)'), background: on ? s.bg : '#fff', transition: '.12s' }}>
                      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: on ? s.fg : 'var(--ink-4)', minWidth: 9, textAlign: 'center' }}>{s.glyph}</span>
                      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: on ? s.fg : 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>{s.short}</span>
                    </button>);
                })}
              </div>
            </div>);
        })}
      </div>

      <SectionLabel main="Flags" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
        <FlagRow on={priv} icon="shield" label="Privileged" sub="Attorney-client / work product" k="P" accent="var(--brand-gold)" onClick={() => setCode({ priv: !priv })} />
        <FlagRow on={hot} icon="flame" label="Hot / key document" sub="Flag for the trial team" k="H" accent="var(--destructive)" onClick={() => setCode({ hot: !hot })} />
      </div>

      <SectionLabel main="Assign to issue" sub="press 1\u20134" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
        {RV_ISSUES.map((iss) => {
          const on = issues.includes(iss.id);
          return (
            <button key={iss.id} onClick={() => toggleIssue(iss.id)} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)', textAlign: 'left',
              border: '1px solid ' + (on ? 'var(--primary)' : 'var(--border)'), background: on ? 'var(--primary-tint)' : '#fff', borderRadius: 11, padding: 'var(--space-3) var(--space-3-5)', cursor: 'pointer', transition: '.13s' }}>
              <span style={{ width: 18, height: 18, borderRadius: 5, flex: 'none', marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: on ? 'var(--primary)' : '#fff', border: on ? 'none' : '1.5px solid var(--border-strong)', color: '#fff' }}>
                {on && <Icon name="check" size={12} sw={3} />}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)' }}>{iss.label}</span>
                <span style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', marginTop: 'var(--space-0-5)', lineHeight: 1.4 }}>{iss.sub}</span>
              </span>
              <span className="kbd" style={{ flex: 'none', marginTop: 1 }}>{iss.n}</span>
            </button>);
        })}
      </div>

      <SectionLabel main="Notes" />
      <textarea value={code.note || ''} onChange={(e) => setCode({ note: e.target.value })}
        placeholder="Add a note for the team \u2014 why this matters, follow-ups, deposition flags\u2026"
        style={{ width: '100%', minHeight: 92, resize: 'vertical', border: '1px solid var(--border-strong)', borderRadius: 10, padding: 'var(--space-3) var(--space-3-5)',
          fontSize: 'var(--text-sm)', fontFamily: 'inherit', color: 'var(--foreground)', outline: 'none', lineHeight: 1.5, background: 'var(--background)', marginBottom: 'var(--space-6)' }} />

      <SectionLabel main="Attach to brief" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)', border: '1px dashed var(--border-strong)', borderRadius: 11, padding: 'var(--space-3-5) var(--space-4)',
        background: 'var(--background)', opacity: decision === 'relevant' ? 1 : .7 }}>
        <Icon name="paperclip" size={16} style={{ color: 'var(--muted-foreground)', flex: 'none' }} />
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', lineHeight: 1.45 }}>
          {decision === 'relevant'
            ? <React.Fragment>Ready &mdash; <span className="linkish">attach as an exhibit</span> to a brief.</React.Fragment>
            : <React.Fragment>Mark this document <b style={{ color: 'var(--success)' }}>Relevant</b> to attach it to a brief as an exhibit.</React.Fragment>}
        </span>
      </div>
    </React.Fragment>);
}

function SectionLabel({ main, sub }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
      <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--secondary-foreground)' }}>{main}</span>
      {sub && <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-4)' }}>{sub}</span>}
    </div>);
}

function HdrDecisionBtn({ active, icon, label, k, onClick }) {
  return (
    <button onClick={onClick} title={label} className={'btn ' + (active ? 'btn-primary' : 'btn-secondary')}>
      <Icon name={icon} size={14} sw={2.2} />
      {label}
      <span className="kbd" style={{ marginLeft: 'var(--space-0-5)', background: active ? 'rgba(255,255,255,.16)' : '#fff',
        color: active ? '#fff' : 'var(--muted-foreground)', borderColor: active ? 'rgba(255,255,255,.4)' : 'var(--border-strong)' }}>{k}</span>
    </button>);
}

function DecisionBtn({ active, accent, icon, label, k, onClick }) {
  return (
    <button onClick={onClick} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-2)', border: '1.5px solid ' + (active ? accent : 'var(--border)'),
      background: active ? withAlpha(accent,'14') : '#fff', borderRadius: 12, padding: 'var(--space-4) var(--space-2-5)', cursor: 'pointer', transition: '.13s' }}>
      <Icon name={icon} size={20} sw={2.2} style={{ color: active ? accent : 'var(--muted-foreground)' }} />
      <span style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--weight-semibold)', color: active ? 'var(--foreground)' : 'var(--secondary-foreground)' }}>{label}</span>
      <span className="kbd">{k}</span>
    </button>);
}

function FlagRow({ on, icon, label, sub, k, accent, onClick }) {
  return (
    <button onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', textAlign: 'left', border: '1px solid ' + (on ? accent : 'var(--border)'),
      background: on ? withAlpha(accent,'12') : '#fff', borderRadius: 11, padding: 'var(--space-3) var(--space-3-5)', cursor: 'pointer', transition: '.13s' }}>
      <span style={{ width: 30, height: 30, borderRadius: 8, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: on ? withAlpha(accent,'22') : 'var(--background)', color: on ? accent : 'var(--muted-foreground)' }}><Icon name={icon} size={16} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)' }}>{label}</span>
        <span style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', marginTop: 1 }}>{sub}</span>
      </span>
      <span className="kbd" style={{ flex: 'none' }}>{k}</span>
    </button>);
}

// ---- right: other tabs (lightweight) ----
function RvStub({ tab, sel }) {
  if (tab === 'meta') {
    const rows = [['Custodian', sel.who], ['Bates', sel.bates], ['Date', sel.date], ['Size', sel.size], ['Source', sel.source || '\u2014'], ['Type', sel.type.toUpperCase()], ['Tags', sel.tags.join(', ') || '\u2014']];
    return (
      <div>
        <SectionLabel main="Document metadata" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3-5)', padding: 'var(--space-3) var(--space-0-5)', borderBottom: '1px solid var(--border)', fontSize: 'var(--text-sm)' }}>
              <span style={{ color: 'var(--muted-foreground)' }}>{k}</span>
              <span style={{ color: 'var(--foreground)', fontWeight: 'var(--weight-medium)', textAlign: 'right', wordBreak: 'break-word' }}>{v}</span>
            </div>
          ))}
        </div>
      </div>);
  }
  if (tab === 'entities') {
    return (
      <div>
        <SectionLabel main="Detected entities" sub="1 person" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', border: '1px solid var(--border)', borderRadius: 11, padding: 'var(--space-3) var(--space-3-5)' }}>
          <RvAvatar who={sel.who} size={32} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)' }}>{sel.who}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)' }}>Custodian &middot; mentioned in this document</div>
          </div>
        </div>
      </div>);
  }
  const empty = { comments: ['comment', 'No comments yet', 'Start a thread for the trial team on this document.'], history: ['history', 'No activity', 'Coding actions on this document will appear here.'] }[tab];
  return (
    <div style={{ textAlign: 'center', padding: 'var(--space-12) var(--space-4)', color: 'var(--muted-foreground)' }}>
      <span style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--background)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={empty[0]} size={21} style={{ color: 'var(--ink-4)' }} /></span>
      <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', marginTop: 'var(--space-3)' }}>{empty[1]}</div>
      <div style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--space-1)', maxWidth: 220, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.5 }}>{empty[2]}</div>
    </div>);
}

Object.assign(window, { ReviewQueue, RvWorkbench, RvList });
