// le2.jsx — Language Exploitation
// An investigator marks a file Valuable and requests a translation. The request lands here, routed to
// the team for that language. A Translation Manager turns the request into one or more TASKS — the whole
// file, or split into parts (page / time / message ranges, or equal splits). Each task has its own
// pipeline: Translation → QC → Format → Complete, with its own translator, QC reviewer and formatter.
// The request is complete when every part of the file is covered by a completed task.
// Live-linked: requests from "Send to translator" (translation.jsx store) appear alongside LE samples.

const LE_STAGES = [
  {id:'unassigned',  label:'New',  color:'var(--secondary-foreground)', tint:'var(--secondary)'},
  {id:'translation', label:'Translation', color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  {id:'qc',          label:'QC',          color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  {id:'format',      label:'Format',      color:'var(--primary)', tint:'var(--primary-tint)'},
  {id:'complete',    label:'Complete',    color:'var(--success-foreground)', tint:'var(--success-subtle)'},
];
// interpretation is a scheduled session, not a file
const LE_STAGES_INT = [
  {id:'unassigned', label:'New', color:'var(--secondary-foreground)', tint:'var(--secondary)'},
  {id:'scheduled',  label:'Scheduled',  color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  {id:'session',    label:'In session', color:'var(--cat-orange)', tint:'var(--cat-orange-subtle)'},
  {id:'notes',      label:'Notes',      color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  {id:'complete',   label:'Complete',   color:'var(--success-foreground)', tint:'var(--success-subtle)'},
];
const LE_STAGE = Object.fromEntries([...LE_STAGES, ...LE_STAGES_INT].map(s=>[s.id,s]));
const LE_STAGE_IDX = {...Object.fromEntries(LE_STAGES.map((s,n)=>[s.id,n])), scheduled:1, session:2, notes:3};
// stages each request type goes through
function leStages(rt){
  if(rt==='interpretation') return LE_STAGES_INT;
  if(rt==='qc') return LE_STAGES.filter(s=>s.id!=='translation');
  if(rt==='transcription') return LE_STAGES.map(s=>s.id==='translation'?{...s,label:'Transcription'}:s);
  return LE_STAGES;
}
function leIn(stage, rt){
  if(stage==='translation' && rt==='transcription') return 'In transcription';
  return {unassigned:'Not started', translation:'In translation', qc:'In QC', format:'In formatting', complete:'Complete',
    scheduled:'Scheduled', session:'In session', notes:'Notes due'}[stage];
}
// who works each step, per type
function leSteps(rt){
  if(rt==='interpretation') return [{field:'assignee', stage:'scheduled', label:'Interpreter', what:'interpretation'}];
  const first = rt==='transcription' ? {field:'assignee', stage:'translation', label:'Transcriber', what:'transcription'}
    : {field:'assignee', stage:'translation', label:'Translator', what:'translation'};
  const rest = [{field:'qc', stage:'qc', label:'QC reviewer', what:'QC'}, {field:'fmt', stage:'format', label:'Formatter', what:'formatting'}];
  return rt==='qc' ? rest : [first, ...rest];
}
function leFirstStage(rt){ return rt==='interpretation' ? 'scheduled' : rt==='qc' ? 'qc' : 'translation'; }
function leNext(stage, rt){
  if(rt==='interpretation') return {scheduled:['session','Start session'], session:['notes','End session'], notes:['complete','Submit notes and complete']}[stage];
  if(stage==='translation') return ['qc', rt==='transcription'?'Mark transcription complete':'Mark translation complete'];
  return {qc:['format','QC passed — send to formatting'], format:['complete','Mark complete']}[stage];
}
function leNeedPill(n, rt){
  if(n==='translator' && rt==='transcription') return {...LE_NEED.translator, label:'Needs transcriber'};
  return LE_NEED[n];
}
const LE_IN = {unassigned:'Not started', translation:'In translation', qc:'In QC', format:'In formatting', complete:'Complete'};
const LE_NEXT = {translation:['qc','Mark translation complete'], qc:['format','QC passed — send to formatting'], format:['complete','Mark complete']};
// each working stage of a task has its own person; any of them can be set ahead of time
const LE_STEPS = [
  {field:'assignee', stage:'translation', label:'Translator',  what:'translation'},
  {field:'qc',       stage:'qc',          label:'QC reviewer', what:'QC'},
  {field:'fmt',      stage:'format',      label:'Formatter',   what:'formatting'},
];
const LE_STEP_BY_STAGE = Object.fromEntries(LE_STEPS.map(x=>[x.stage,x]));
const LE_NEED = {
  translator:{label:'Needs translator',  color:'var(--accent-hover)', tint:'var(--accent-subtle)', field:'assignee'},
  partial:   {label:'Part unassigned',   color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  qc:        {label:'Needs QC reviewer', color:'var(--warning-foreground)', tint:'var(--warning-subtle)', field:'qc'},
  fmt:       {label:'Needs formatter',   color:'var(--primary)', tint:'var(--primary-tint)', field:'fmt'},
  several:   {label:'Tasks need people', color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  interpreter:{label:'Needs interpreter', color:'var(--cat-orange)', tint:'var(--cat-orange-subtle)', field:'assignee'},
};
const LE_HOLD = {
  cancelled:{label:'Cancelled', color:'var(--destructive-hover)', tint:'var(--destructive-subtle)', icon:'x'},
  on_hold:  {label:'On hold',   color:'var(--warning-foreground)', tint:'var(--warning-subtle)', icon:'clock'},
};
const LE_LEVELS = {5:'Native', 4:'Expert', 3:'Professional', 2:'Working', 1:'Elementary'};
const LE_PRI_ORDER = {flash:0, priority:1, routine:2};
const LE_KIND_ICON = {'Voice note':'mic', Audio:'mic', Video:'video', Email:'mail', Document:'file', SMS:'message', Chat:'message'};
const H = 3600e3, D = 24*H;

// ---------- task helpers ----------
// a task needs someone when its current stage has nobody on it
function leTaskNeeds(t){
  if(t.stage==='complete') return null;
  if(t.rtype==='interpretation') return t.assignee ? null : 'interpreter';
  if(t.rtype!=='qc' && !t.assignee) return 'translator';
  if(t.stage==='qc' && !t.qc) return 'qc';
  if(t.stage==='format' && !t.fmt) return 'fmt';
  return null;
}
function leTaskOwner(t){
  if(t.rtype==='interpretation') return t.assignee || null;
  const st=LE_STEP_BY_STAGE[t.stage]; return st ? t[st.field] : null;
}

// ---------- file units: what a task's range is measured in ----------
const LE_UNIT_BY_KIND = {Document:'pages', Email:'pages', Audio:'time', 'Voice note':'time', Video:'time', SMS:'messages', Chat:'messages'};
function leUnits(r){ return r.units || {type:LE_UNIT_BY_KIND[r.kind]||'pages', total:1}; }
function leClock(s){ s=Math.round(s); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=String(s%60).padStart(2,'0'); return h? h+':'+String(m).padStart(2,'0')+':'+x : m+':'+x; }
function leParseClock(v){ const p=String(v).trim().split(':').map(Number); if(p.some(isNaN)) return NaN; return p.reduce((a,b)=>a*60+b,0); }
// ranges are half-open [start, end) in units: pages and messages count from 0, time is seconds
function leRange(r, start, end){
  const u = leUnits(r);
  if(u.type==='time') return leClock(start)+'–'+leClock(end);
  const word = u.type==='pages' ? 'Page' : 'Message';
  return end-start===1 ? word+' '+(start+1) : word+'s '+(start+1)+'–'+end;
}
function leTotalLabel(r){ const u=leUnits(r); return u.type==='time' ? leClock(u.total) : u.total+' '+(u.type==='pages'?(u.total===1?'page':'pages'):(u.total===1?'message':'messages')); }
// parts of the file no task covers yet
function leGaps(r){
  const total = leUnits(r).total;
  const iv = (r.tasks||[]).map(t=>[t.start,t.end]).sort((a,b)=>a[0]-b[0]);
  const gaps = []; let at = 0;
  iv.forEach(([s,e])=>{ if(s>at) gaps.push([at,s]); at=Math.max(at,e); });
  if(at<total) gaps.push([at,total]);
  return gaps;
}
// equal parts of [start, end); whole units for pages and messages
function leSplitEven(r, start, end, n){
  const len = end-start, out = [];
  for(let k=0;k<n;k++){
    const a = Math.round(start + len*k/n), b = Math.round(start + len*(k+1)/n);
    if(b>a) out.push([a,b]);
  }
  return out;
}

// ---------- request view: everything derived from its tasks ----------
function leView(raw){
  const rt = raw.rtype || 'translation';
  const r = {...raw, rtype:rt, tasks:(raw.tasks||[]).map(t=>({...t, rtype:rt, stage:t.stage||(t.assignee?leFirstStage(rt):'unassigned')}))};
  const gaps = leGaps(r), total = leUnits(r).total;
  const covered = total - gaps.reduce((a,[s,e])=>a+(e-s),0);
  const taskNeeds = r.tasks.map(leTaskNeeds).filter(Boolean);
  let need = null;
  if(!r.hold){
    if(!r.tasks.length || gaps.length) need = rt==='qc' ? 'qc' : rt==='interpretation' ? 'interpreter' : 'translator';   // assignment always covers the whole file
    else if(taskNeeds.length===1 || (taskNeeds.length && taskNeeds.every(x=>x===taskNeeds[0]))) need = taskNeeds[0];
    else if(taskNeeds.length) need = 'several';
  }
  const done = r.tasks.length>0 && !gaps.length && r.tasks.every(t=>t.stage==='complete');
  const stage = done ? 'complete' : !r.tasks.length ? 'unassigned'
    : r.tasks.map(t=>t.stage).sort((a,b)=>LE_STAGE_IDX[a]-LE_STAGE_IDX[b])[0];
  const owners = [...new Set(r.tasks.filter(t=>t.stage!=='complete').map(leTaskOwner).filter(Boolean))];
  return {...r, gaps, covered, coverPct:total?covered/total:0, need:done?null:need, taskNeedCount:taskNeeds.length, stage, owners,
    completedAt: done ? (r.completedAt || Math.max(0,...r.tasks.map(t=>t.completedAt||0)) || null) : null};
}

// ---------- team ----------
const LE_TEAM = [
  {id:'tyler',  name:'Tyler Chen',      initials:'TC', title:'Translation Manager', base:8,  cap:16, langs:[['Spanish',3],['French',2]]},
  {id:'amira',  name:'Amira Haddad',    initials:'AH', title:'Senior Linguist',     base:28, cap:40, langs:[['Arabic',5],['French',4]]},
  {id:'dmitri', name:'Dmitri Sokolov',  initials:'DS', title:'Linguist',            base:30, cap:40, langs:[['Russian',5],['German',2]]},
  {id:'lucia',  name:'Lucía Fernández', initials:'LF', title:'Linguist',            base:14, cap:40, langs:[['Spanish',5],['French',3]]},
  {id:'emre',   name:'Emre Kaya',       initials:'EK', title:'Linguist',            base:22, cap:40, langs:[['Turkish',5],['German',3],['Arabic',2]]},
  {id:'claire', name:'Claire Dubois',   initials:'CD', title:'QC Lead',             base:20, cap:40, langs:[['French',5],['Spanish',3]]},
  {id:'hannah', name:'Hannah Weiss',    initials:'HW', title:'Linguist',            base:10, cap:40, langs:[['German',5],['Russian',3]]},
  {id:'yusuf',  name:'Yusuf Rahman',    initials:'YR', title:'Linguist',            base:0,  cap:40, langs:[['Arabic',4],['Turkish',3]], leave:'Back Mon 15 Jun'},
];
LE_TEAM.forEach(m=>{ m.full=m.name; m.name=shortName(m.name); m.dept='Language Services'; m.role=m.title; });
const LE_TEAM_BY_ID = Object.fromEntries(LE_TEAM.map(m=>[m.id,m]));
const LE_TASK_HOURS = 6;
function leLevel(m, lang){ const l=m.langs.find(x=>x[0]===lang); return l?l[1]:0; }
function leLoad(m, items){
  let active = 0;
  items.forEach(i=>{ if(!i.hold) (i.tasks||[]).forEach(t=>{ if(t.stage!=='complete' && leTaskOwner(t)===m.id) active++; }); });
  const hours = m.base + active*LE_TASK_HOURS;
  const pct = m.leave ? 0 : hours/m.cap;
  const state = m.leave ? 'leave' : pct>=1 ? 'full' : pct>=.75 ? 'near' : 'open';
  return {active, hours, pct, state};
}
const LE_CAP = {
  open:{label:'Has capacity',  color:'var(--success-foreground)', tint:'var(--success-subtle)'},
  near:{label:'Near capacity', color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  full:{label:'At capacity',   color:'var(--destructive-hover)', tint:'var(--destructive-subtle)'},
  leave:{label:'On leave',     color:'var(--secondary-foreground)', tint:'var(--secondary)'},
};
// the Tasks board and avatars elsewhere resolve people by id
if(typeof P!=='undefined') LE_TEAM.forEach(m=>{ if(!P[m.id]) P[m.id]={name:m.name, full:m.full, initials:m.initials, role:m.title, dept:'Language Services'}; });

// ---------- sample requests (own store; live TR- requests are merged in) ----------
function leSeed(){
  const now = Date.now();
  const mk = (o)=>({valuable:true, hold:null, history:[], tasks:[], ...o});
  // one task covering the whole file
  const whole = (total, o)=>[{n:1, start:0, end:total, ...o}];
  return [
    mk({id:'LX-2058', rtype:'transcription', lang:'Arabic', kind:'Audio', title:'PortSaid_broker_call_0412.mp3', priority:'flash', units:{type:'time', total:312},
      from:'Kwame O.', who:'lena', caseId:'21-0934', createdAt:now-2*H, dueAt:now+2*H,
      text:'الشحنة تصل ليلة الجمعة. الدفع نقداً عند الرصيف، ولا أحد يتكلم عن الحاوية الثانية.',
      machine:'The shipment arrives Friday night. Payment in cash at the dock, and no one talks about the second container.',
      note:'Names of vessels, the berth number, anything about the second container.'}),
    mk({id:'LX-2063', rtype:'translation', lang:'Spanish', kind:'Document', title:'Helios_Cyprus_account_opening_forms.pdf', priority:'priority', units:{type:'pages', total:5},
      from:'Maya O.', who:'diego', caseId:'22-1187', createdAt:now-28*H, dueAt:now+7*H,
      text:'Beneficiario final: Ricardo Hale. Origen de los fondos: honorarios de consultoría.',
      machine:'Ultimate beneficiary: Ricardo Hale. Source of funds: consulting fees.',
      note:'Beneficial owner and source of funds.',
      tasks:whole(5,{stage:'qc', assignee:'lucia', progress:100}), taskSeq:1,
      history:[{t:now-26*H, who:'tyler', what:'Assigned to Lucía F. for translation'},{t:now-2*H, who:'lucia', what:'Translation complete — needs a QC reviewer'}]}),
    mk({id:'LX-2062', rtype:'transcription', lang:'German', kind:'Audio', title:'Zurich_lawyer_call_2026-11-30.wav', priority:'routine', units:{type:'time', total:540},
      from:'Maya O.', who:'lena', caseId:'22-1187', createdAt:now-2*D, dueAt:now+26*H,
      text:'Die Struktur über Zypern bleibt, bis die Prüfung abgeschlossen ist.',
      machine:'The structure via Cyprus stays until the audit is completed.',
      tasks:whole(540,{stage:'qc', assignee:'hannah', progress:100}), taskSeq:1,
      history:[{t:now-44*H, who:'tyler', what:'Assigned to Hannah W. for transcription'},{t:now-4*H, who:'hannah', what:'Transcription complete — needs a QC reviewer'}]}),
    mk({id:'LX-2057', rtype:'translation', lang:'French', kind:'Email', title:'Lyon_office_wire_instructions_FINAL.eml', priority:'routine', units:{type:'pages', total:2},
      from:'Jonas R.', who:'maya', caseId:'22-1187', createdAt:now-5*H, dueAt:now+3*D,
      text:'Le virement de 142 500 € sera effectué vendredi. Merci de ne pas en parler au service finance avant la clôture.',
      machine:'The transfer of €142,500 will be made on Friday. Please do not mention it to the finance department before the close.',
      note:'Who is being kept out of the loop, and why.'}),
    mk({id:'LX-2055', rtype:'transcription', lang:'Arabic', kind:'Video', title:'AlNour_warehouse_meeting_2026-11-28.mp4', priority:'priority', units:{type:'time', total:1260},
      from:'Kwame O.', who:'lena', caseId:'21-0934', createdAt:now-9*H, dueAt:now+22*H,
      text:'نحتاج إلى نقل البضاعة قبل التفتيش. المخزن الثاني فارغ الآن.',
      machine:'We need to move the goods before the inspection. The second warehouse is empty now.',
      note:'Two speakers. Anything about the inspection date.',
      tasks:[{n:1, start:0, end:600, stage:'translation', assignee:'amira', qc:'yusuf', progress:33, note:'Both speakers'},
             {n:2, start:600, end:1260, stage:'translation', assignee:'emre', qc:'amira', progress:10}], taskSeq:2,
      history:[{t:now-7*H, who:'tyler', what:'Split into 2 tasks: 0:00–10:00 (Amira H.), 10:00–21:00 (Emre K.)'}]}),
    mk({id:'LX-2056', rtype:'transcription', lang:'Turkish', kind:'Voice note', title:'Demir_voice_note_unknown_number.m4a', priority:'priority', units:{type:'time', total:48},
      from:'Kwame O.', who:'diego', caseId:'21-0934', createdAt:now-20*H, dueAt:now+4*H,
      text:'Paketi Selin’e yükledik. Kaptan sorun çıkarmaz, parasını aldı.',
      machine:'We loaded the package onto the Selin. The captain won’t cause trouble, he got his money.'}),
    mk({id:'LX-2054', rtype:'translation', lang:'Spanish', kind:'Document', title:'Contrato_de_servicios_Helios_2026.pdf', priority:'flash', units:{type:'pages', total:14},
      from:'Maya O.', who:'diego', caseId:'22-1187', createdAt:now-2*D, dueAt:now+5*H,
      text:'El pago se realizará a través de una cuenta en Chipre, con renovación automática salvo aviso con 90 días de antelación.',
      machine:'Payment will be made through an account in Cyprus, with automatic renewal unless notice is given 90 days in advance.',
      note:'Payment terms and any named banks.'}),
    mk({id:'LX-2043', rtype:'translation', lang:'Russian', kind:'Document', title:'Odessa_port_customs_declaration.pdf', priority:'priority', units:{type:'pages', total:4},
      from:'Jonas R.', who:'maya', caseId:'22-1187', createdAt:now-4*D, dueAt:now-26*H,
      text:'Груз: запчасти. Отправитель: ООО «Меридиан».', machine:'Cargo: spare parts. Sender: Meridian LLC.',
      tasks:whole(4,{stage:'translation', assignee:'hannah', progress:75}), taskSeq:1,
      history:[{t:now-3*D, who:'tyler', what:'Assigned to Hannah W. for translation'}]}),
    mk({id:'LX-2053', rtype:'qc', lang:'German', kind:'Document', title:'Handelsregister_Vantage_GmbH_extract_translated.docx', priority:'priority', units:{type:'pages', total:3},
      from:'Jonas R.', who:'lena', caseId:'22-1187', createdAt:now-3*D, dueAt:now+14*H,
      text:'Geschäftsführer: R. Hale. Gesellschafter: Meridian Holdings Ltd., Limassol (100 %).',
      machine:'Managing director: R. Hale. Shareholder: Meridian Holdings Ltd., Limassol (100%).',
      note:'Officers and ownership.'}),
    mk({id:'LX-2052', rtype:'translation', lang:'Russian', kind:'SMS', title:'Warehouse7_driver_sms_export.txt', priority:'priority', units:{type:'messages', total:18},
      from:'Jonas R.', who:'maya', caseId:'22-1187', createdAt:now-26*H, dueAt:now+6*H,
      text:'Груз забрали. Водитель говорит, что номера сменили в Одессе.',
      machine:'The cargo has been picked up. The driver says the plates were changed in Odessa.',
      tasks:whole(18,{stage:'translation', assignee:'dmitri', progress:40}), taskSeq:1,
      history:[{t:now-20*H, who:'tyler', what:'Assigned to Dmitri S. for translation'}]}),
    mk({id:'LX-2041', rtype:'translation', lang:'Arabic', kind:'Chat', title:'WhatsApp_AlNour_group_export.txt', priority:'flash', units:{type:'messages', total:120},
      from:'Kwame O.', who:'lena', caseId:'21-0934', createdAt:now-3*D, dueAt:now+3*H,
      text:'الشاحنة الثانية جاهزة. لا تستخدموا الهاتف القديم بعد اليوم.',
      machine:'The second truck is ready. Do not use the old phone after today.',
      note:'Any phone numbers or vehicle details.',
      tasks:whole(120,{stage:'format', assignee:'amira', qc:'yusuf', progress:100}), taskSeq:1,
      history:[{t:now-3*D, who:'tyler', what:'Assigned to Amira H. for translation'},{t:now-30*H, who:'tyler', what:'Assigned to Yusuf R. for QC'},{t:now-1*H, who:'yusuf', what:'QC passed — needs a formatter'}]}),
    mk({id:'LX-2040', rtype:'translation', lang:'Russian', kind:'Document', title:'Meridian_LLC_charter_and_amendments.pdf', priority:'priority', units:{type:'pages', total:16},
      from:'Jonas R.', who:'maya', caseId:'22-1187', createdAt:now-4*D, dueAt:now+16*H,
      text:'Единственный участник общества: Meridian Holdings Ltd. (Кипр).',
      machine:'Sole member of the company: Meridian Holdings Ltd. (Cyprus).',
      note:'Directors, members and any changes of ownership.',
      tasks:[{n:1, start:0, end:8, stage:'qc', assignee:'dmitri', progress:100},{n:2, start:8, end:16, stage:'translation', assignee:'hannah', qc:'dmitri', progress:60}], taskSeq:2,
      history:[{t:now-4*D, who:'tyler', what:'Split into 2 tasks: Pages 1–8 (Dmitri S.), Pages 9–16 (Hannah W.)'},{t:now-3*H, who:'dmitri', what:'Task 1 translation complete — needs a QC reviewer'}]}),
    mk({id:'LX-2039', rtype:'translation', lang:'Turkish', kind:'Document', title:'Mersin_port_authority_letter.docx', priority:'routine', units:{type:'pages', total:2},
      from:'Kwame O.', who:'lena', caseId:'21-0934', createdAt:now-5*D, dueAt:now+2*D,
      text:'Konteyner MSKU 448210 gümrük denetimi için bekletilmektedir.',
      machine:'Container MSKU 448210 is being held for customs inspection.',
      tasks:whole(2,{stage:'format', assignee:'emre', qc:'yusuf', progress:100}), taskSeq:1,
      history:[{t:now-5*D, who:'tyler', what:'Assigned to Emre K. for translation'},{t:now-2*D, who:'tyler', what:'Assigned to Yusuf R. for QC'},{t:now-6*H, who:'yusuf', what:'QC passed — needs a formatter'}]}),
    mk({id:'LX-2038', rtype:'qc', lang:'French', kind:'Document', title:'Geneva_notary_deed_EN_vendor.docx', priority:'routine', units:{type:'pages', total:7},
      from:'Maya O.', who:'maya', caseId:'22-1187', createdAt:now-6*D, dueAt:now+36*H,
      text:'Les parts sont cédées à la société Aurelia SA pour un franc symbolique.',
      machine:'The shares are transferred to Aurelia SA for a symbolic franc.',
      note:'Vendor translation — formatting to match the original deed.',
      tasks:whole(7,{stage:'format', qc:'claire', progress:100}), taskSeq:1,
      history:[{t:now-5*D, who:'tyler', what:'Assigned to Claire D. for QC'},{t:now-20*H, who:'claire', what:'QC passed — needs a formatter'}]}),
    mk({id:'LX-2037', rtype:'translation', lang:'Spanish', kind:'Email', title:'Helios_CFO_to_Cyprus_bank.eml', priority:'priority', units:{type:'pages', total:2},
      from:'Maya O.', who:'diego', caseId:'22-1187', createdAt:now-2*D, dueAt:now+9*H,
      text:'Adjunto las instrucciones firmadas. Por favor, no copien a la auditoría externa.',
      machine:'Attached are the signed instructions. Please do not copy the external audit.',
      tasks:whole(2,{stage:'qc', assignee:'lucia', qc:'tyler', progress:100}), taskSeq:1,
      history:[{t:now-2*D, who:'tyler', what:'Assigned to Lucía F. for translation'},{t:now-5*H, who:'tyler', what:'Assigned to Tyler C. for QC'}]}),
    mk({id:'LX-2036', rtype:'translation', lang:'French', kind:'Document', title:'Aurelia_SA_share_register.pdf', priority:'routine', units:{type:'pages', total:3},
      from:'Jonas R.', who:'maya', caseId:'22-1187', createdAt:now-4*D, dueAt:now+2*D,
      text:'Actionnaire unique : Meridian Holdings Ltd., Limassol.',
      machine:'Sole shareholder: Meridian Holdings Ltd., Limassol.',
      tasks:whole(3,{stage:'format', assignee:'claire', qc:'lucia', fmt:'tyler', progress:100}), taskSeq:1,
      history:[{t:now-4*D, who:'tyler', what:'Assigned to Claire D. for translation'},{t:now-1*D, who:'lucia', what:'QC passed'},{t:now-20*H, who:'tyler', what:'Assigned to Tyler C. for formatting'}]}),
    mk({id:'LX-2051', rtype:'qc', lang:'French', kind:'Document', title:'Meridian_board_minutes_Q3_EN.docx', priority:'priority', units:{type:'pages', total:9},
      from:'Jonas R.', who:'maya', caseId:'22-1187', createdAt:now-3*D, dueAt:now+8*H,
      text:'Le conseil approuve le transfert des actifs vers la filiale chypriote avant la fin du trimestre.',
      machine:'The board approves the transfer of assets to the Cypriot subsidiary before the end of the quarter.',
      note:'Vendor translation — check names and figures against the original.',
      history:[{t:now-3*H, who:'tyler', what:'Vendor translation received — needs a QC reviewer'}]}),
    mk({id:'LX-2059', rtype:'interpretation', lang:'Turkish', kind:'Session', title:'Witness interview — Selin crew member', priority:'priority', units:{type:'time', total:5400},
      from:'Kwame O.', who:'lena', caseId:'21-0934', createdAt:now-3*H, dueAt:now+2*D,
      session:{when:now+2*D, duration:90, mode:'Video call', where:'Teams link sent to the interpreter', with:'Kwame O. and the witness'},
      note:'Witness speaks Turkish only. Expect place names around Mersin.'}),
    mk({id:'LX-2042', rtype:'interpretation', lang:'Arabic', kind:'Session', title:'Phone call — Port Said harbour master', priority:'flash', units:{type:'time', total:2700},
      from:'Jonas R.', who:'maya', caseId:'21-0934', createdAt:now-30*H, dueAt:now+20*H,
      session:{when:now+20*H, duration:45, mode:'Phone', where:'Bridge line +1 (212) 555-0190', with:'Jonas R.'},
      tasks:whole(2700,{stage:'scheduled', assignee:'amira'}), taskSeq:1,
      history:[{t:now-26*H, who:'tyler', what:'Assigned to Amira H. for interpretation'}]}),
    mk({id:'LX-2050', rtype:'translation', lang:'Arabic', kind:'Document', title:'MV_Selin_shipping_manifest.pdf', priority:'priority', units:{type:'pages', total:6},
      from:'Kwame O.', who:'lena', caseId:'21-0934', createdAt:now-2*D, dueAt:now+10*H,
      text:'الحمولة: قطع غيار آلات زراعية — ١٢ صندوقاً. المرسل إليه: شركة النور للتجارة، مرسين.',
      machine:'Cargo: agricultural machinery spare parts — 12 crates. Consignee: Al-Nour Trading Company, Mersin.',
      tasks:whole(6,{stage:'qc', assignee:'amira', qc:'claire', progress:100}), taskSeq:1,
      history:[{t:now-40*H, who:'tyler', what:'Assigned to Amira H. for translation'},{t:now-6*H, who:'amira', what:'Translation complete'},{t:now-5*H, who:'tyler', what:'Assigned to Claire D. for QC'}]}),
    mk({id:'LX-2048', rtype:'translation', lang:'Spanish', kind:'Document', title:'Banco_Atlantico_statements_Jan-Jun_2026.pdf', priority:'priority', units:{type:'pages', total:12},
      from:'Maya O.', who:'diego', caseId:'22-1187', createdAt:now-30*H, dueAt:now+18*H,
      text:'Transferencia recibida: 98.000 € — ordenante: Meridian Holdings Ltd. Concepto: consultoría.',
      machine:'Transfer received: €98,000 — originator: Meridian Holdings Ltd. Description: consulting.',
      note:'Every incoming transfer over €10,000.',
      tasks:[{n:1, start:0, end:6, stage:'translation', assignee:'lucia', qc:'claire', progress:50},{n:2, start:6, end:12, stage:'translation', assignee:'tyler', qc:'claire', progress:0}], taskSeq:2,
      history:[{t:now-26*H, who:'tyler', what:'Split into 2 tasks: Pages 1–6 (Lucía F.), Pages 7–12 (Tyler C.)'}]}),
    mk({id:'LX-2049', rtype:'translation', lang:'French', kind:'Chat', title:'Telegram_Geneva_contact_export.html', priority:'routine', units:{type:'messages', total:64},
      from:'Maya O.', who:'maya', caseId:'22-1187', createdAt:now-4*D, dueAt:now+28*H,
      text:'On se voit à Genève mardi. Apporte les clés USB, pas les ordinateurs.',
      machine:'See you in Geneva on Tuesday. Bring the USB keys, not the computers.',
      tasks:whole(64,{stage:'format', assignee:'claire', qc:'lucia', fmt:'claire'}), taskSeq:1,
      history:[{t:now-3*D, who:'tyler', what:'Assigned to Claire D. for translation'},{t:now-2*D, who:'tyler', what:'Assigned to Lucía F. for QC'},{t:now-1*D, who:'lucia', what:'QC passed'}]}),
    mk({id:'LX-2047', rtype:'translation', lang:'Spanish', kind:'Email', title:'Villa_Aurelia_caretaker.eml', priority:'routine', units:{type:'pages', total:1},
      from:'Kwame O.', who:'diego', caseId:'22-1187', createdAt:now-6*D, dueAt:now-2*D,
      text:'La villa está lista. Las llaves están con la abogada, no con el guardia.',
      machine:'The villa is ready. The keys are with the lawyer, not with the guard.',
      translation:'The villa is ready. The keys are with the lawyer (female), not with the guard.',
      tasks:whole(1,{stage:'complete', assignee:'lucia', qc:'claire', fmt:'lucia', completedAt:now-2*D}), taskSeq:1}),
    mk({id:'LX-2044', rtype:'translation', lang:'Russian', kind:'Document', title:'Ledger_page_2_scan.jpg', priority:'priority', units:{type:'pages', total:1},
      from:'Jonas R.', who:'maya', caseId:'22-1187', createdAt:now-8*D, dueAt:now-4*D,
      text:'Партия 15 — оплачено через Кипр.', machine:'Batch 15 — paid via Cyprus.', translation:'Batch 15 — paid through Cyprus.',
      tasks:whole(1,{stage:'complete', assignee:'dmitri', qc:'hannah', fmt:'dmitri', completedAt:now-4*D}), taskSeq:1}),
    mk({id:'LX-2046', rtype:'translation', lang:'Turkish', kind:'Document', title:'Mersin_freight_invoice_0921.pdf', priority:'routine', hold:'cancelled', units:{type:'pages', total:2},
      from:'Kwame O.', who:'lena', caseId:'21-0934', createdAt:now-5*D, dueAt:now-1*D, heldAt:now-3*D, holdReason:'Duplicate of an English copy already in the case file.',
      text:'Navlun bedeli: 4.800 USD. Ödeme vadesi: 30 gün.', machine:'Freight cost: 4,800 USD. Payment term: 30 days.'}),
    mk({id:'LX-2045', rtype:'transcription', lang:'German', kind:'Audio', title:'Frankfurt_bank_officer_voicemail.wav', priority:'priority', hold:'on_hold', units:{type:'time', total:95},
      from:'Maya O.', who:'lena', caseId:'22-1187', createdAt:now-4*D, dueAt:now+2*D, heldAt:now-1*D, holdReason:'Waiting on a cleaner audio copy from the lab.',
      text:'Rufen Sie mich bitte vor Freitag zurück, es geht um die Überweisung nach Zypern.',
      machine:'Please call me back before Friday, it is about the transfer to Cyprus.',
      tasks:whole(95,{stage:'translation', assignee:'hannah'}), taskSeq:1}),
  ];
}
const LE_KEY = 'imin_le2_items_v10';
function leLoadOwn(){ try{ const s=JSON.parse(localStorage.getItem(LE_KEY)||'null'); if(Array.isArray(s)) return s; }catch(e){} return leSeed(); }
function leSaveOwn(list){ try{ localStorage.setItem(LE_KEY, JSON.stringify(list)); }catch(e){} try{ window.dispatchEvent(new CustomEvent('le2:change')); }catch(e){} }

// translation-store request → LE request
const PRI_HOURS = {flash:4, priority:24, routine:72};
function leFromTr(r){
  const created = r.createdAt || 0;
  // older requests without tasks: an in-progress or delivered one was worked as a single task
  let tasks = r.tasks;
  if(!tasks){
    const total = (r.units&&r.units.total) || 1;
    tasks = r.status==='in_progress' ? [{n:1, start:0, end:total, stage:'translation', assignee:'tyler'}]
      : r.status==='delivered' ? [{n:1, start:0, end:total, stage:'complete', assignee:'tyler', completedAt:created||null}] : [];
  }
  return {
    id:r.id, live:true, rtype:r.rtype||'translation', session:r.session, lang:r.lang, kind:r.kind||'Document', title:r.title, priority:r.priority||'routine', units:r.units,
    hold:r.hold||null, holdReason:r.holdReason, heldAt:r.heldAt, tasks, taskSeq:r.taskSeq||tasks.length,
    from:r.from||'Investigator', who:'lena', caseId:r.caseId||'—', createdAt:created, valuable:true,
    dueAt:r.dueAt || (created ? created+PRI_HOURS[r.priority||'routine']*H : null), dueLabel:r.due,
    text:r.text, machine:r.machine, note:r.note, translation:r.translation, history:r.history||[], source:r.source,
  };
}
function leUpdate(item, patch){
  if(item.live){
    const p = {...patch};
    if(patch.tasks){
      const v = leView({...item, ...patch});
      p.status = v.stage==='complete' ? 'delivered' : v.tasks.length ? 'in_progress' : 'new';
      if(v.stage==='complete' && !item.translation) p.translation = item.machine || 'Reviewed translation delivered by the language team.';
      const firstT = v.tasks.find(t=>t.assignee); if(firstT) p.translator = LE_TEAM_BY_ID[firstT.assignee].name;
    }
    trUpdate(item.id, p);
  } else {
    leSaveOwn(leLoadOwn().map(i=>i.id===item.id?{...i, ...patch}:i));
  }
}
// change one task; returns nothing — the store event re-renders everyone
function leTaskUpdate(item, n, patch, what){
  const tasks = item.tasks.map(t=>t.n===n?{...t, ...patch}:t);
  leUpdate(item, {tasks, history:[...(item.history||[]), {t:Date.now(), who:'tyler', what}]});
}
function useLeItems(){
  const tr = useTranslations();
  const [own,setOwn] = React.useState(leLoadOwn);
  React.useEffect(()=>{
    const h=()=>setOwn(leLoadOwn());
    window.addEventListener('le2:change',h); window.addEventListener('storage',h);
    return ()=>{ window.removeEventListener('le2:change',h); window.removeEventListener('storage',h); };
  },[]);
  return React.useMemo(()=>[...tr.map(leFromTr), ...own].map(leView), [tr, own]);
}

// ---------- small helpers ----------
function leAgo(t){
  if(!t) return 'Earlier';
  const d = Date.now()-t;
  if(d<H) return Math.max(1,Math.round(d/60e3))+'m ago';
  if(d<D) return Math.round(d/H)+'h ago';
  const n=Math.round(d/D); return n===1?'Yesterday':n+' days ago';
}
function leDue(i){
  if(!i.dueAt) return {label:i.dueLabel||'—', tone:'var(--secondary-foreground)'};
  const d = i.dueAt-Date.now();
  if(d<0) return {label:'Overdue '+leAgo(i.dueAt).replace(' ago',''), tone:'var(--destructive-hover)'};
  if(d<H) return {label:'Due in '+Math.max(1,Math.round(d/60e3))+'m', tone:'var(--destructive-hover)'};
  if(d<D) return {label:'Due in '+Math.round(d/H)+'h', tone:d<6*H?'var(--destructive-hover)':'var(--warning-foreground)'};
  return {label:'Due in '+Math.round(d/D)+'d', tone:'var(--secondary-foreground)'};
}
function LeAvatar({id, size=26}){
  const m = LE_TEAM_BY_ID[id]; if(!m) return null;
  return <span className="av" data-person={id} style={{width:size,height:size,fontSize:size*.38,fontWeight:'var(--weight-semibold)',boxShadow:'none'}}>{m.initials}</span>;
}
function LePill({m, children}){ return <StatusPill m={m} variant="label">{children}</StatusPill>; }
function LeLevel({level}){
  return (
    <span style={{display:'inline-flex',alignItems:'center',gap:'var(--space-1-5)'}} aria-label={LE_LEVELS[level]+' ('+level+' of 5)'}>
      <span aria-hidden="true" style={{display:'inline-flex',gap:'var(--space-0-5)'}}>
        {[1,2,3,4,5].map(n=><span key={n} style={{width:6,height:6,borderRadius:2,background:n<=level?'var(--primary)':'var(--border)'}}></span>)}
      </span>
      <span style={{fontSize:'var(--text-xs)',color:'var(--secondary-foreground)'}}>{LE_LEVELS[level]}</span>
    </span>
  );
}
function LeCapBar({load, m}){
  const c = LE_CAP[load.state];
  return (
    <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',minWidth:0}}>
      <div style={{flex:1,height:6,borderRadius:3,background:'var(--secondary)',overflow:'hidden',minWidth:40}}>
        <div style={{width:Math.min(100,load.pct*100)+'%',height:'100%',background:c.color,borderRadius:3}}></div>
      </div>
      <span style={{fontSize:'var(--text-xs)',color:'var(--muted-foreground)',whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums'}}>{m.leave?'—':load.hours+'/'+m.cap+'h'}</span>
    </div>
  );
}

// right-side slide-out
function LeDrawer({title, sub, icon, onClose, width=560, children, head}){
  return (
    <Dialog side="right" size={width} label={title} onClose={onClose}>
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)'}}>
          <span style={{width:36,height:36,borderRadius:9,background:'var(--primary-tint)',color:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={icon} size={18}/></span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em'}}>{title}</div>
            {sub && <div className="muted" style={{fontSize:'var(--text-sm)'}}>{sub}</div>}
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close"><Icon name="x" size={18}/></button>
        </div>
        {head}
        <div style={{flex:1,overflowY:'auto',minHeight:0}}>{children}</div>
      </Dialog>
  );
}

// queue tabs and archive tabs use the design-system Segmented Control
function LeSeg({value, onChange, options, label}){
  return <SegControl value={value} onChange={onChange} label={label} size="sm" options={options.map(([id,lb,count])=>[id,lb,null,count])}/>;
}

// ---------- Archive drawer ----------
function LeArchive({items, onClose, onOpen, flash}){
  const [tab,setTab] = React.useState('completed');
  const lists = {
    cancelled: items.filter(i=>i.hold==='cancelled'),
    completed: items.filter(i=>!i.hold && i.stage==='complete').sort((a,b)=>(b.completedAt||0)-(a.completedAt||0)),
    on_hold:   items.filter(i=>i.hold==='on_hold'),
  };
  const rows = lists[tab];
  function reopen(i){ leUpdate(i, {hold:null, holdReason:null, history:[...(i.history||[]), {t:Date.now(), who:'tyler', what:'Reopened'}]}); flash&&flash('Reopened · '+i.id); }
  return (
    <LeDrawer title="Archive" sub="Translations that are finished or paused" icon="archive" onClose={onClose}
      head={<div style={{padding:'var(--space-3) var(--space-5)',borderBottom:'1px solid var(--border)'}}>
        <LeSeg label="Archive" value={tab} onChange={setTab} options={[['completed','Completed',lists.completed.length],['on_hold','On hold',lists.on_hold.length],['cancelled','Cancelled',lists.cancelled.length]]}/>
      </div>}>
      {rows.length===0 ? (
        <div style={{padding:'var(--space-12) var(--space-6)',textAlign:'center'}}>
          <Icon name="archive" size={26} style={{color:'var(--muted-foreground)'}}/>
          <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',marginTop:'var(--space-2)'}}>Nothing here</div>
          <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-1)'}}>{{completed:'Completed translations will show up here.',on_hold:'No translations are on hold.',cancelled:'No translations have been cancelled.'}[tab]}</div>
        </div>
      ) : rows.map(i=>(
        <div key={i.id} style={{padding:'var(--space-3-5) var(--space-5)',borderBottom:'1px solid var(--border)',display:'flex',gap:'var(--space-3)',alignItems:'flex-start'}}>
          <span style={{width:32,height:32,borderRadius:8,background:'var(--secondary)',color:'var(--secondary-foreground)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={LE_KIND_ICON[i.kind]||'file'} size={16}/></span>
          <div style={{flex:1,minWidth:0}}>
            <button className="linkish" onClick={()=>onOpen(i.id)} style={{border:0,background:'transparent',padding:0,cursor:'pointer',fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',textAlign:'left',fontFamily:'inherit'}}>{i.title}</button>
            <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>{i.id} · {i.lang} → English{i.tasks.length>1?' · '+i.tasks.length+' tasks':''}{[...new Set(i.tasks.map(t=>t.assignee).filter(Boolean))].map(id=>' · '+LE_TEAM_BY_ID[id].name).join('')}</div>
            <div style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1-5)',color:'var(--secondary-foreground)'}}>
              {tab==='completed' ? 'Completed '+leAgo(i.completedAt).toLowerCase() : (LE_HOLD[i.hold].label+' '+leAgo(i.heldAt).toLowerCase()+(i.holdReason?' — '+i.holdReason:''))}
            </div>
          </div>
          {tab!=='completed' && <button className="btn btn-sm btn-secondary" onClick={()=>reopen(i)}><Icon name="undo" size={13}/>Reopen</button>}
        </div>
      ))}
    </LeDrawer>
  );
}

// ---------- Team drawer ----------
function LeTeam({items, onClose}){
  const [lang,setLang] = React.useState('All');
  const members = LE_TEAM.map(m=>({m, load:leLoad(m, items)}))
    .filter(x=>lang==='All' || leLevel(x.m, lang)>0)
    .sort((a,b)=> lang!=='All' ? leLevel(b.m,lang)-leLevel(a.m,lang) || a.load.pct-b.load.pct : a.load.pct-b.load.pct);
  const avail = LE_TEAM.filter(m=>leLoad(m,items).state==='open').length;
  return (
    <LeDrawer title="My team" sub={LE_TEAM.length+' linguists · '+avail+' with capacity'} icon="users" onClose={onClose} width={600}
      head={<div style={{padding:'var(--space-3) var(--space-5)',borderBottom:'1px solid var(--border)',display:'flex',gap:'var(--space-1-5)',flexWrap:'wrap'}} role="group" aria-label="Filter by language">
        {['All',...TR_LANGS].map(l=>{
          const on=lang===l, n = l==='All'?LE_TEAM.length:LE_TEAM.filter(m=>leLevel(m,l)>0).length;
          return <button key={l} aria-pressed={on} onClick={()=>setLang(l)} className="badge"
            style={{height:26,padding:'0 var(--space-2-5)',border:'1px solid '+(on?'var(--accent)':'var(--border)'),background:on?'var(--accent-subtle)':'#fff',color:on?'var(--accent)':'var(--secondary-foreground)',cursor:'pointer',fontSize:'var(--text-xs)',fontWeight:on?600:500,fontFamily:'inherit'}}>
            {l==='All'?'All languages':l} <span style={{opacity:.7}}>{n}</span></button>;
        })}
      </div>}>
      {members.map(({m,load})=>(
        <div key={m.id} style={{padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)'}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
            <LeAvatar id={m.id} size={38}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)'}}>{m.name}{m.id==='tyler' && <span className="muted" style={{fontWeight:'var(--weight-regular)'}}> (you)</span>}</div>
              <div className="muted" style={{fontSize:'var(--text-xs)'}}>{m.title}{m.leave?' · '+m.leave:''}</div>
            </div>
            <LePill m={LE_CAP[load.state]}/>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1.3fr)',gap:'var(--space-5)',marginTop:'var(--space-3)',paddingLeft:'var(--space-12)'}}>
            <div>
              <div className="muted" style={{fontSize:'var(--text-xs)',marginBottom:'var(--space-1-5)'}}>Workload · {load.active} active</div>
              <LeCapBar load={load} m={m}/>
            </div>
            <div>
              <div className="muted" style={{fontSize:'var(--text-xs)',marginBottom:'var(--space-1-5)'}}>Languages</div>
              <div style={{display:'flex',flexDirection:'column',gap:'var(--space-1-5)'}}>
                {m.langs.slice().sort((a,b)=>b[1]-a[1]).map(([l,lv])=>(
                  <div key={l} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'var(--space-2-5)',fontSize:'var(--text-sm)',fontWeight:l===lang?600:500,color:'var(--foreground)'}}>
                    <span>{l}</span><LeLevel level={lv}/>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}
    </LeDrawer>
  );
}

// ⋮ more options on a queue row (portaled so the card's overflow doesn't clip it)
function LeRowMenu({item, role, onOpen, flash}){
  const log = what=>[...(item.history||[]), {t:Date.now(), who:'tyler', what}];
  const need = item.need, manager = role!=='translator';
  return (
    <Menu label={'Options for '+item.id} width={210}
      trigger={({props,open})=><button {...props} className="btn btn-secondary btn-icon btn-sm" aria-label={'More options for '+item.title}
        style={{flex:'none',background:open?'var(--secondary)':undefined}}><Icon name="dots-vertical" size={18}/></button>}
      items={[
        {icon:'eye', label:'View details', onSelect:()=>onOpen(item.id)},
        need && {icon:manager?'user_plus':'hand', label:manager?'Assign…':'Claim…', onSelect:()=>onOpen(item.id)},
        !need && manager && {icon:'user_plus', label:'Reassign…', onSelect:()=>onOpen(item.id)},
        {icon:'message', label:'Contact requestor', onSelect:()=>flash&&flash('Message to '+item.from+' about '+item.id+' started')},
        {icon:'link', label:'Copy link to request', onSelect:()=>{ try{ navigator.clipboard.writeText(location.href.split('#')[0]+'#'+item.id); }catch(e){} flash&&flash('Link copied · '+item.id); }},
        manager && 'sep',
        manager && {icon:'clock', label:'Place on hold', onSelect:()=>{ leUpdate(item, {hold:'on_hold', heldAt:Date.now(), history:log('On hold')}); flash&&flash('On hold · '+item.id+' moved to Archive'); }},
        manager && {icon:'x', label:'Cancel request', danger:true, onSelect:()=>{ leUpdate(item, {hold:'cancelled', heldAt:Date.now(), history:log('Cancelled')}); flash&&flash('Cancelled · '+item.id+' moved to Archive'); }},
      ]}/>
  );
}


// ---------- queue ----------
const LE_SEEN_KEY = 'imin_le2_seen';
const LE_DATE = t => new Date(t).toLocaleDateString('en-US',{weekday:'short', month:'short', day:'numeric'});

// how far the translators have got: confirmed share of the file (QC and later count as fully confirmed)
function leTaskPct(t){ return t.stage==='translation' ? (t.progress||0) : (t.stage==='unassigned' ? 0 : 100); }
function leConfirmed(r){
  const total = leUnits(r).total || 1;
  return Math.round(r.tasks.reduce((a,t)=>a+(t.end-t.start)*leTaskPct(t)/100,0)/total*100);
}
// status shown in the queue: what it needs, or where it is
const LE_QSTAT = {
  unassigned:{label:'New',            color:'var(--secondary-foreground)', tint:'var(--secondary)'},
  awaittrans:{label:'Translation',    color:'var(--accent-hover)', tint:'#fff', ring:true},
  awaittranscr:{label:'Transcription',color:'var(--accent-hover)', tint:'#fff', ring:true},
  preevent:  {label:'Pre-event',      color:'var(--cat-orange)', tint:'#fff', ring:true},
  assigned:  {label:'Assigned',       color:'var(--accent-hover)', tint:'#fff', ring:true},
  translation:{label:'In translation',color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  transcription:{label:'In transcription',color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  scheduled: {label:'Scheduled',      color:'var(--accent-hover)', tint:'#fff', ring:true},
  session:   {label:'In session',     color:'var(--cat-orange)', tint:'var(--cat-orange-subtle)'},
  notes:     {label:'Notes due',      color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  needqc:    {label:'Awaiting QC',    color:'var(--warning-foreground)', tint:'var(--warning-subtle)', ring:true},
  qc:        {label:'In QC',          color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  needfmt:   {label:'Awaiting formatting',color:'var(--primary)', tint:'#fff', ring:true},
  format:    {label:'In formatting',  color:'var(--primary)', tint:'var(--primary-tint)'},
  complete:  {label:'Complete',       color:'var(--success-foreground)', tint:'var(--success-subtle)'},
};
function leTaskStat(t){
  // interpretation: everything before the session is "Pre-event"
  if(t.rtype==='interpretation') return (!t.assignee || t.stage==='scheduled' || t.stage==='unassigned') ? 'preevent' : t.stage;
  if(t.stage==='unassigned') return 'unassigned';
  // the translator was removed mid-translation: the task is still in Translation, waiting for someone
  if(t.rtype!=='qc' && !t.assignee) return t.rtype==='transcription' ? 'awaittranscr' : 'awaittrans';
  if(t.stage==='translation') return (t.progress||0)>0 ? (t.rtype==='transcription'?'transcription':'translation') : 'assigned';
  if(t.stage==='qc') return t.qc ? 'qc' : 'needqc';
  if(t.stage==='format') return t.fmt ? 'format' : 'needfmt';
  return 'complete';
}
function leReqStat(r){
  if(!r.tasks.length) return r.rtype==='interpretation' ? 'preevent' : 'unassigned';
  const order = ['unassigned','awaittrans','awaittranscr','needqc','needfmt','preevent','assigned','translation','transcription','session','notes','qc','format','complete'];
  return r.tasks.map(leTaskStat).sort((a,b)=>order.indexOf(a)-order.indexOf(b))[0];
}
function LeQStat({k, sub}){
  const m = LE_QSTAT[k];
  return (
    <div style={{display:'flex',flexDirection:'column',alignItems:'flex-start',gap:'var(--space-1)'}}>
      <span className="badge" style={{background:m.tint,color:m.color,height:22,fontSize:'var(--text-2xs)',fontWeight:'var(--weight-semibold)',whiteSpace:'nowrap',
        border:'1px solid '+(m.ring?withAlpha(m.color,'55'):m.tint),padding:'0 var(--space-2-5)'}}>{m.label}</span>
      {sub && <span className="muted" style={{fontSize:'var(--text-xs)',paddingLeft:'var(--space-0-5)'}}>{sub}</span>}
    </div>
  );
}
function LeDueCell({r}){
  if(!r.dueAt) return <span className="muted" style={{fontSize:'var(--text-sm)'}}>{r.dueLabel||'—'}</span>;
  const d = r.dueAt-Date.now(), today = new Date().toDateString()===new Date(r.dueAt).toDateString();
  const sub = d<0 ? leAgo(r.dueAt).replace(' ago','').replace('Yesterday','1 day')+' overdue' : today ? 'due today' : 'in '+Math.max(1,Math.round(d/D))+'d';
  const tone = d<0 ? 'var(--destructive-hover)' : (today || d<D) ? 'var(--warning-foreground)' : 'var(--foreground)';
  return (
    <div style={{lineHeight:1.3}}>
      <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',color:tone}}>{LE_DATE(r.dueAt)}</div>
      <div style={{fontSize:'var(--text-xs)',color:d<0||today||d<D?tone:'var(--muted-foreground)'}}>{sub}</div>
    </div>
  );
}

// request type in the queue: icon tile with the type's own tint
function LeTypeIcon({rt, size=34}){
  const t = TR_TYPES[rt] || TR_TYPES.translation;
  return <span role="img" aria-label={t.label} title={t.label} style={{width:size,height:size,borderRadius:8,background:t.tint,color:t.color,display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={t.icon} size={Math.round(size*.5)}/></span>;
}
// long file names shorten in the middle so the extension always shows
function LeFileName({name, file=true}){
  const m = file && /^(.*?)(\.[A-Za-z0-9]{1,6})$/.exec(name||'');
  if(!m) return <span className="le-fname-base">{name}</span>;
  return <span className="le-fname"><span className="le-fname-base">{m[1]}</span><span className="le-fname-ext">{m[2]}</span></span>;
}
function leLangPair(r){
  if(r.rtype==='transcription') return r.lang+' transcript';
  if(r.rtype==='interpretation') return r.lang+' ↔ English';
  return r.lang+' → English';
}

// summary card that opens a list of what's behind the number
function LeStatCard({id, open, setOpen, icon, tone, tint, value, label, title, items, empty, footer}){
  const ref = React.useRef(null), on = open===id;
  React.useEffect(()=>{
    if(!on) return;
    const down = e=>{ if(!ref.current?.contains(e.target)) setOpen(null); };
    const key = e=>{ if(e.key==='Escape') setOpen(null); };
    document.addEventListener('mousedown',down); window.addEventListener('keydown',key);
    return ()=>{ document.removeEventListener('mousedown',down); window.removeEventListener('keydown',key); };
  },[on]);
  return (
    <div ref={ref} style={{position:'relative',minWidth:0}}>
      <button onClick={()=>setOpen(on?null:id)} aria-expanded={on} aria-controls={'le-pop-'+id} className="card"
        style={{width:'100%',display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-3-5) var(--space-3-5) var(--space-3-5) var(--space-4)',textAlign:'left',fontFamily:'inherit',cursor:'pointer',
          border:'1px solid '+(on?'var(--border-strong)':'var(--border)'),boxShadow:on?'var(--shadow-md)':'var(--shadow-sm)',background:'#fff',transition:'.14s'}}>
        <span style={{width:38,height:38,borderRadius:10,background:tint,color:tone,display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={icon} size={19}/></span>
        <span style={{flex:1,minWidth:0}}>
          <span style={{display:'block',fontSize:'var(--text-xl)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.03em',lineHeight:1.1,color:'var(--foreground)'}}>{value}</span>
          <span style={{display:'block',fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',marginTop:'var(--space-0-5)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{label}</span>
        </span>
        <Icon name="chevron_down" size={16} style={{color:'var(--muted-foreground)',flex:'none',transition:'transform .15s',transform:on?'rotate(180deg)':'none'}}/>
      </button>
      {on && (
        <div id={'le-pop-'+id} role="region" aria-label={label} className="pop card"
          style={{position:'absolute',top:'calc(100% + 6px)',left:0,width:'max(100%, 320px)',zIndex:60,boxShadow:'var(--shadow-lg)',borderRadius:10,overflow:'hidden'}}>
          {title && <div className="muted" style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',padding:'var(--space-2-5) var(--space-3-5) var(--space-1-5)'}}>{title}</div>}
          <div style={{maxHeight:300,overflowY:'auto'}}>
            {items.length===0 && <div className="muted" style={{padding:'var(--space-3-5)',fontSize:'var(--text-sm)'}}>{empty}</div>}
            {items.map((it,n)=>(
              <div key={it.key} style={{padding:'var(--space-2-5) var(--space-3-5)',borderTop:n||title?'1px solid var(--border)':0,fontSize:'var(--text-sm)',lineHeight:1.45,color:'var(--foreground)'}}>
                {it.body}
                <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>{it.meta}</div>
              </div>
            ))}
          </div>
          {footer && <div style={{padding:'var(--space-2) var(--space-3-5)',borderTop:'1px solid var(--border)',background:'var(--background)'}}>{footer}</div>}
        </div>
      )}
    </div>
  );
}

// filter popover: language, priority, file type
function LeFilter({value, onChange}){
  const [open,setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(()=>{
    if(!open) return;
    const down = e=>{ if(!ref.current?.contains(e.target)) setOpen(false); };
    const key = e=>{ if(e.key==='Escape') setOpen(false); };
    document.addEventListener('mousedown',down); window.addEventListener('keydown',key);
    return ()=>{ document.removeEventListener('mousedown',down); window.removeEventListener('keydown',key); };
  },[open]);
  const count = value.langs.length + value.pris.length + value.kinds.length;
  const toggle = (k,v)=>onChange({...value, [k]: value[k].includes(v) ? value[k].filter(x=>x!==v) : [...value[k], v]});
  const group = (title, k, opts)=>(
    <fieldset style={{border:0,margin:0,padding:'var(--space-2-5) var(--space-3-5)',borderTop:'1px solid var(--border)'}}>
      <legend className="muted" style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',padding:0,marginBottom:'var(--space-1-5)',float:'left',width:'100%'}}>{title}</legend>
      <div style={{clear:'both',display:'flex',flexDirection:'column',gap:'var(--space-1-5)'}}>
        {opts.map(([v,l])=>(
          <label key={v} style={{display:'flex',alignItems:'center',gap:'var(--space-2)',fontSize:'var(--text-sm)',cursor:'pointer'}}>
            <input type="checkbox" checked={value[k].includes(v)} onChange={()=>toggle(k,v)} style={{width:15,height:15,accentColor:'var(--accent)'}}/>{l}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div ref={ref} style={{position:'relative'}}>
      <button className="btn btn-secondary" aria-expanded={open} onClick={()=>setOpen(o=>!o)}
        style={count?{borderColor:'var(--accent)',color:'var(--accent)',background:'var(--accent-subtle)'}:undefined}>
        <Icon name="filter" size={15}/>Filter{count?' · '+count:''}</button>
      {open && (
        <div className="pop card" style={{position:'absolute',top:'calc(100% + 6px)',left:0,width:260,zIndex:60,boxShadow:'var(--shadow-lg)',borderRadius:10,overflow:'hidden'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'var(--space-2-5) var(--space-3-5)'}}>
            <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)'}}>Filter requests</span>
            {count>0 && <button className="linkish" onClick={()=>onChange({langs:[],pris:[],kinds:[]})} style={{border:0,background:'transparent',cursor:'pointer',fontSize:'var(--text-sm)',fontFamily:'inherit'}}>Clear all</button>}
          </div>
          <div style={{maxHeight:360,overflowY:'auto'}}>
            {group('Language','langs',TR_LANGS.map(l=>[l,l]))}
            {group('Priority','pris',[['flash','Flash'],['priority','Priority'],['routine','Routine']])}
            {group('File type','kinds',[['Document','Document'],['Email','Email'],['Audio','Audio & voice notes'],['Video','Video'],['SMS','SMS & chat']])}
          </div>
        </div>
      )}
    </div>
  );
}
const LE_KIND_GROUP = {'Voice note':'Audio', Chat:'SMS'};

function LeQueue({items, role, onOpen, seenAt, markSeen, flash}){
  const [tab,setTab] = React.useState('unassigned');
  const [filt,setFilt] = React.useState({langs:[], pris:[], kinds:[]});
  const [q,setQ] = React.useState('');
  const [sortDir,setSortDir] = React.useState(1);    // due date: 1 soonest first
  const [open,setOpen] = React.useState({});         // request id → tasks expanded
  const [card,setCard] = React.useState(null);       // which summary card is open
  const now = Date.now();
  const active = items.filter(i=>!i.hold && i.stage!=='complete');
  const unassigned = active.filter(i=>i.need);
  const inProgress = active.filter(i=>!i.need);
  const fresh = active.filter(i=>i.createdAt>seenAt).sort((a,b)=>b.createdAt-a.createdAt);
  const due24 = active.filter(i=>i.dueAt && i.dueAt-now<D).sort((a,b)=>a.dueAt-b.dueAt);
  const qcWait = []; active.forEach(i=>i.tasks.forEach(t=>{ if(t.stage==='qc' && !t.qc) qcWait.push({r:i,t}); }));
  // needs attention: overdue, flash requests nobody has, and work sitting with someone on leave
  const attention = [];
  active.forEach(i=>{
    if(i.dueAt && i.dueAt<now) attention.push({r:i, why:'Overdue by '+leAgo(i.dueAt).replace(' ago','').replace('Yesterday','1 day')});
    else if(i.priority==='flash' && i.need) attention.push({r:i, why:'Flash request with no one assigned'});
    i.tasks.forEach(t=>{ const o=leTaskOwner(t); if(o && LE_TEAM_BY_ID[o].leave) attention.push({r:i, why:(i.tasks.length>1?'Task '+t.n+' is':'It’s')+' with '+LE_TEAM_BY_ID[o].name+', who is on leave'}); });
  });

  const base = tab==='unassigned'?unassigned : tab==='progress'?inProgress : active;
  const rows = base
    .filter(i=>!filt.langs.length || filt.langs.includes(i.lang))
    .filter(i=>!filt.pris.length || filt.pris.includes(i.priority))
    .filter(i=>!filt.kinds.length || filt.kinds.includes(LE_KIND_GROUP[i.kind]||i.kind))
    .filter(i=>!q.trim() || (i.title+' '+i.id+' '+i.from+' '+i.lang+' '+i.tasks.map(t=>t.assignee?LE_TEAM_BY_ID[t.assignee].name:'').join(' ')).toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a,b)=>((a.dueAt||9e15)-(b.dueAt||9e15))*sortDir || LE_PRI_ORDER[a.priority]-LE_PRI_ORDER[b.priority]);
  const isTranslator = role==='translator';
  const go = id=>{ setCard(null); onOpen(id); };
  const link = (r)=> <button className="linkish" onClick={()=>go(r.id)} style={{border:0,background:'transparent',padding:0,cursor:'pointer',fontFamily:'inherit',fontSize:'inherit',fontWeight:'var(--weight-medium)',textAlign:'left'}}>{r.title}</button>;
  const names = ids=>ids.map(id=>LE_TEAM_BY_ID[id].name).join(', ');

  // the one button a row needs
  function action(r, t){
    const st = t ? leTaskStat(t) : leReqStat(r);
    const needsTranslator = t ? (st==='unassigned' || st==='awaittrans' || st==='awaittranscr') : (r.need==='translator' || r.need==='interpreter' || (r.rtype==='qc' && !r.tasks.length));
    if(needsTranslator) return <button className="btn btn-sm btn-primary" onClick={()=>go(r.id)}><Icon name={isTranslator?'hand':'user_plus'} size={13}/>{isTranslator?'Claim':'Assign'}</button>;
    if(st==='needqc') return <button className="btn btn-sm btn-primary" onClick={()=>go(r.id)}>{isTranslator?'Claim QC':'Assign QC'}</button>;
    if(st==='needfmt') return <button className="btn btn-sm btn-primary" onClick={()=>go(r.id)}>{isTranslator?'Claim':'Assign formatter'}</button>;
    return <button className="btn btn-sm btn-secondary" onClick={()=>go(r.id)}>View</button>;
  }

  return (
    <div className="page" style={{paddingTop:'var(--space-6)',paddingBottom:'var(--space-16)'}}>
      <div className="le-cards">
        <LeStatCard id="new" open={card} setOpen={setCard} icon="inbox" tone="var(--accent)" tint="var(--accent-subtle)"
          value={fresh.length} label="New requests" title={'Since your last visit '+leAgo(seenAt).toLowerCase()} empty="Nothing new since you were last here."
          items={fresh.map(r=>({key:r.id, body:<span><b style={{fontWeight:'var(--weight-semibold)'}}>{r.from}</b> requested {r.lang==='Arabic'?'an':'a'} {r.lang} translation for {link(r)}</span>, meta:leAgo(r.createdAt)+' · '+leTotalLabel(r)}))}
          footer={fresh.length>0 && <button className="linkish" onClick={()=>{ markSeen(); setCard(null); }} style={{border:0,background:'transparent',padding:0,cursor:'pointer',fontSize:'var(--text-sm)',fontFamily:'inherit'}}>Mark all as seen</button>}/>
        <LeStatCard id="due" open={card} setOpen={setCard} icon="clock" tone="var(--warning-foreground)" tint="var(--warning-subtle)"
          value={due24.length} label="Due in 24 hours" empty="Nothing is due in the next 24 hours."
          items={due24.map(r=>{ const d=leDue(r); return {key:r.id, body:<span>{link(r)}</span>,
            meta:<span><span style={{color:d.tone,fontWeight:'var(--weight-medium)'}}>{d.label}</span> · {r.lang} · {LE_QSTAT[leReqStat(r)].label}{r.owners.length?' · '+names(r.owners):''}</span>}; })}/>
        <LeStatCard id="qc" open={card} setOpen={setCard} icon="check_circle" tone="var(--warning-foreground)" tint="var(--warning-subtle)"
          value={qcWait.length} label="Ready for QC" empty="No translations are waiting for a QC reviewer."
          items={qcWait.map(({r,t})=>({key:r.id+t.n, body:<span>{link(r)}{r.tasks.length>1?' · Task '+t.n:''} is translated and needs a QC reviewer</span>,
            meta:'Translated by '+(t.assignee?LE_TEAM_BY_ID[t.assignee].name:'—')+' · '+r.lang}))}/>
        <LeStatCard id="attn" open={card} setOpen={setCard} icon="alert" tone="var(--destructive-hover)" tint="var(--destructive-subtle)"
          value={attention.length} label="Need attention" empty="Nothing needs your attention."
          items={attention.map((a,n)=>({key:a.r.id+n, body:<span>{link(a.r)}</span>, meta:<span style={{color:'var(--destructive-hover)'}}>{a.why}</span>}))}/>
      </div>

      <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',margin:'var(--space-6) 0 var(--space-3)',flexWrap:'wrap'}}>
        <LeSeg label="Queue" value={tab} onChange={setTab}
          options={[['unassigned','Unassigned',unassigned.length],['progress','In progress',inProgress.length],['all','All',active.length]]}/>
        <LeFilter value={filt} onChange={setFilt}/>
        <div style={{flex:1}}></div>
        <div style={{position:'relative'}}>
          <Icon name="search" size={15} style={{position:'absolute',left:10,top:9,color:'var(--muted-foreground)'}}/>
          <input aria-label="Search the queue" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by file, language, person or ID"
            style={{height:32,width:280,maxWidth:'100%',borderRadius:6,border:'1px solid var(--border-strong)',padding:'0 var(--space-2-5) 0 var(--space-8)',fontSize:'var(--text-sm)',fontFamily:'inherit',background:'#fff'}}/>
        </div>
      </div>

      <div className="le-grid le-head" role="row">
        <span>File</span><span className="le-c-lang">Language</span><span>Priority</span><span className="le-c-who">Assignees</span>
        <button onClick={()=>setSortDir(d=>-d)} aria-label={'Sort by due date, '+(sortDir>0?'soonest':'latest')+' first'}
          style={{display:'inline-flex',alignItems:'center',gap:'var(--space-1)',border:0,background:'transparent',padding:0,cursor:'pointer',font:'inherit',color:'var(--foreground)',letterSpacing:'inherit',textTransform:'inherit'}}>
          Due<Icon name="chevron_down" size={13} style={{transform:sortDir>0?'rotate(180deg)':'none'}}/></button>
        <span>Status</span><span></span>
      </div>

      {rows.length===0 ? (
        <div className="card" style={{padding:'var(--space-10) var(--space-5)',textAlign:'center'}}>
          <Icon name="check_circle" size={26} style={{color:'var(--success)'}}/>
          <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',marginTop:'var(--space-2)'}}>{tab==='unassigned'&&!q&&!filt.langs.length?'Everything is assigned':'No requests match'}</div>
          <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-1)'}}>{tab==='unassigned'&&!q?'New translation requests from investigators will land here.':'Try another filter or clear your search.'}</div>
        </div>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2)'}}>
          {rows.map(r=>{
            const isNew = r.createdAt>seenAt, split = r.tasks.length>1, expanded = split && open[r.id];
            const st = leReqStat(r), pct = leConfirmed(r);
            const sub = ['translation','transcription','qc','assigned'].includes(st) && r.tasks.length && r.rtype!=='interpretation' ? pct+'% confirmed' : null;
            return (
              <div key={r.id} className="le-rowcard">
                <div className="le-grid" role="row">
                  <div style={{display:'flex',gap:'var(--space-3)',alignItems:'center',minWidth:0}}>
                    <LeTypeIcon rt={r.rtype}/>
                    <div style={{minWidth:0}}>
                      <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',minWidth:0}}>
                        <button className="le-title" onClick={()=>go(r.id)} title={r.title}><LeFileName name={r.title} file={r.rtype!=='interpretation'}/></button>
                        {isNew && <span className="badge" style={{background:'var(--accent-subtle)',color:'var(--accent)',height:18,fontSize:'var(--text-2xs)',fontWeight:'var(--weight-semibold)',flex:'none'}}>New</span>}
                      </div>
                      <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
                        {TR_TYPES[r.rtype].label} · {r.rtype==='interpretation' && r.session ? r.session.mode+' · '+LE_DATE(r.session.when)+', '+new Date(r.session.when).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+' · '+r.session.duration+' min'
                          : r.kind+' · '+(leUnits(r).type==='time'?leClock(leUnits(r).total):leTotalLabel(r))} · {r.id}{split?' · '+r.tasks.length+' tasks':''}
                      </div>
                    </div>
                  </div>
                  <div className="le-c-lang" style={{fontSize:'var(--text-sm)'}}>{leLangPair(r)}</div>
                  <div><TrPill map={TR_PRIORITY} k={r.priority}/></div>
                  <div className="le-c-who" style={{fontSize:'var(--text-sm)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}} title={names(r.owners)}>{names(r.owners)||<span className="muted">—</span>}</div>
                  <LeDueCell r={r}/>
                  <LeQStat k={st} sub={sub}/>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'flex-end',gap:'var(--space-2)'}}>
                    {split && <button className="btn btn-sm btn-secondary" aria-expanded={!!expanded} onClick={()=>setOpen(o=>({...o,[r.id]:!o[r.id]}))}>
                      {r.tasks.length} tasks<Icon name="chevron_down" size={13} style={{transition:'transform .15s',transform:expanded?'rotate(180deg)':'none'}}/></button>}
                    {(!split || r.need) && action(r)}
                    <LeRowMenu item={r} role={role} onOpen={go} flash={flash}/>
                  </div>
                </div>
                {expanded && (
                  <div style={{borderTop:'1px solid var(--border)',background:'var(--background)',borderRadius:'0 0 10px 10px'}}>
                    {r.tasks.slice().sort((a,b)=>a.start-b.start).map(t=>{
                      const ts = leTaskStat(t), owner = leTaskOwner(t);
                      return (
                        <div key={t.n} className="le-grid le-subrow" role="row">
                          <div style={{paddingLeft:'var(--space-12)',fontSize:'var(--text-sm)',minWidth:0,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
                            <b style={{fontWeight:'var(--weight-semibold)'}}>Task {t.n}</b><span className="muted"> · {leRange(r,t.start,t.end)}{t.note?' · '+t.note:''}</span></div>
                          <div className="le-c-lang"></div><div></div>
                          <div className="le-c-who" style={{fontSize:'var(--text-sm)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{owner?LE_TEAM_BY_ID[owner].name:<span className="muted">—</span>}</div>
                          <div></div>
                          <LeQStat k={ts} sub={ts==='translation'||ts==='transcription'||ts==='qc'||ts==='assigned'?leTaskPct(t)+'% confirmed':null}/>
                          <div style={{display:'flex',alignItems:'center',justifyContent:'flex-end',gap:'var(--space-2)'}}>{action(r,t)}<span style={{width:26,flex:'none'}}></span></div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// status pill for a request: what it needs, or where it is
// status pills everywhere use the workflow names from the queue and the Tasks board
function leStatPill(k){ return LE_QSTAT[k]; }
function LeStatus({r}){
  if(r.hold) return <LePill m={LE_HOLD[r.hold]}/>;
  return <LePill m={leStatPill(leReqStat(r))}/>;
}
function LeTaskStatus({t}){ return <LePill m={leStatPill(leTaskStat(t))}/>; }

// ---------- assignment: tasks on the request page ----------
const leSelSt = {width:'100%',height:32,borderRadius:6,border:'1px solid var(--border-strong)',padding:'0 10px',fontSize:13,fontFamily:'inherit',background:'#fff'};

// range inputs in the file's own units (1-based pages/messages, m:ss for time)
function LeRangeInputs({item, value, onChange, idp}){
  const u = leUnits(item);
  const time = u.type==='time';
  const show = (v, end)=> time ? leClock(v) : String(end ? v : v+1);
  const [a,setA] = React.useState(show(value[0])), [b,setB] = React.useState(show(value[1], true));
  React.useEffect(()=>{ setA(show(value[0])); setB(show(value[1], true)); },[value[0], value[1]]);
  function commit(na, nb){
    const s = time ? leParseClock(na) : parseInt(na,10)-1, e = time ? leParseClock(nb) : parseInt(nb,10);
    onChange([s, e]);
  }
  const unit = time ? 'Time' : u.type==='pages' ? 'Pages' : 'Messages';
  const inp = {height:32,width:time?76:64,borderRadius:6,border:'1px solid var(--border-strong)',padding:'0 8px',fontSize:13,fontFamily:'inherit',fontVariantNumeric:'tabular-nums'};
  return (
    <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',flexWrap:'wrap'}}>
      <label htmlFor={idp+'-a'} className="field-label" style={{marginBottom:0}}>{unit}</label>
      <input id={idp+'-a'} value={a} inputMode={time?'text':'numeric'} onChange={e=>{ setA(e.target.value); commit(e.target.value, b); }} style={inp}/>
      <span className="muted" style={{fontSize:'var(--text-sm)'}}>to</span>
      <input aria-label={unit+' end'} value={b} inputMode={time?'text':'numeric'} onChange={e=>{ setB(e.target.value); commit(a, e.target.value); }} style={inp}/>
      <span className="muted" style={{fontSize:'var(--text-xs)'}}>of {time?leClock(u.total):u.total}</span>
    </div>
  );
}
function leRangeError(item, [s,e], others){
  const total = leUnits(item).total;
  if(isNaN(s) || isNaN(e)) return 'Enter a start and an end.';
  if(s<0 || e>total) return 'Must be within '+leRange(item,0,total)+'.';
  if(e<=s) return 'The end must come after the start.';
  return null;
}
function leOverlaps(item, [s,e], skipN){
  return item.tasks.filter(t=>t.n!==skipN && t.start<e && s<t.end).map(t=>'Task '+t.n);
}

// coverage bar: each task's part of the file, gaps in grey
function LeCoverage({item}){
  const total = leUnits(item).total || 1;
  return (
    <div>
      <div aria-hidden="true" style={{position:'relative',height:10,borderRadius:5,background:'repeating-linear-gradient(135deg,var(--seg-track) 0 5px,var(--border) 5px 10px)',overflow:'hidden'}}>
        {item.tasks.map(t=>(
          <span key={t.n} title={'Task '+t.n+' · '+leRange(item,t.start,t.end)} style={{position:'absolute',top:0,bottom:0,left:(t.start/total*100)+'%',width:((t.end-t.start)/total*100)+'%',
            background:LE_STAGE[t.stage].color,opacity:.85,borderRight:'2px solid #fff'}}></span>
        ))}
      </div>
      <div className="muted" style={{display:'flex',justifyContent:'space-between',fontSize:'var(--text-xs)',marginTop:'var(--space-1)'}}>
        <span>{leUnits(item).type==='time'?'0:00':'1'}</span>
        <span>{Math.round(item.coverPct*100)}% in tasks</span>
        <span>{leUnits(item).type==='time'?leClock(total):total}</span>
      </div>
    </div>
  );
}

// people for one task: three steps, each set on its own (saves on change)
function LeTaskPeople({item, t, items, role, flash, onBack}){
  const isTranslator = role==='translator';
  const sIdx = LE_STAGE_IDX[t.stage];
  const need = leTaskNeeds(t);
  const cands = (field)=> LE_TEAM.map(m=>({m, lv:leLevel(m,item.lang), load:leLoad(m,items)}))
    .filter(x=>x.lv>0 && !(field==='qc' && x.m.id===t.assignee) && !(field==='assignee' && x.m.id===t.qc))
    .sort((a,b)=>(a.load.state==='leave')-(b.load.state==='leave') || (a.load.state==='full')-(b.load.state==='full') || b.lv-a.lv || a.load.pct-b.load.pct);
  const label = 'Task '+t.n+(item.tasks.length>1?' ('+leRange(item,t.start,t.end)+')':'');
  function set(field, id){
    const st = leSteps(item.rtype).find(x=>x.field===field);
    const patch = {[field]:id||null};
    if(field==='assignee' && id && t.stage==='unassigned') patch.stage = leFirstStage(item.rtype);
    const what = id ? (id==='tyler'?'Claimed by Tyler C.':'Assigned to '+LE_TEAM_BY_ID[id].name)+' for '+st.what : st.label+' removed';
    leTaskUpdate(item, t.n, patch, what+(item.tasks.length>1?' · '+label:''));
    flash&&flash(what+' · '+item.id);
  }
  function claimBlock(field){
    if(leLevel(LE_TEAM_BY_ID.tyler, item.lang)===0) return 'you don’t know '+item.lang;
    if(field==='qc' && t.assignee==='tyler') return 'you translated it';
    if(field==='assignee' && t.qc==='tyler') return 'you’re the QC reviewer';
    return null;
  }
  function advance(){
    const [next, nextLabel] = leNext(t.stage, item.rtype);
    const patch = {stage:next};
    // formatting defaults to the original translator unless someone else was picked
    // formatting defaults to whoever did the first step (the QC reviewer on a QC Review)
    const firstDone = t.assignee || t.qc;
    if(next==='format' && !t.fmt && firstDone && !LE_TEAM_BY_ID[firstDone].leave) patch.fmt = firstDone;
    if(next==='complete') patch.completedAt = Date.now();
    const st = item.rtype==='interpretation' ? null : LE_STEP_BY_STAGE[next], gap = st && !(patch[st.field] || t[st.field]);
    const done = {qc:item.rtype==='transcription'?'Transcription complete':'Translation complete', format:'QC passed', complete:'Complete', session:'Session started', notes:'Session ended'}[next];
    leTaskUpdate(item, t.n, patch, done+(item.tasks.length>1?' · '+label:'')+(gap?' — needs a '+st.label.toLowerCase():''));
    const after = leView({...item, tasks:item.tasks.map(x=>x.n===t.n?{...x,...patch}:x)});
    if(after.stage==='complete'){ flash&&flash('Request complete · '+item.id); onBack(); }
    else if(gap) flash&&flash(done+' · '+(item.tasks.length>1?label+' is':item.id+' is')+' back in the queue for a '+st.label.toLowerCase());
    else if(st) flash&&flash(done+' · '+LE_TEAM_BY_ID[patch[st.field]||t[st.field]].name+' has it now');
    else flash&&flash(done+' · '+label);
  }
  return (
    <div>
      {leSteps(item.rtype).map((st,n)=>{
        const field = st.field, who = t[field];
        const stepIdx = LE_STAGE_IDX[st.stage];
        const past = item.rtype==='interpretation' ? t.stage==='complete' : (stepIdx<sIdx || t.stage==='complete');
        const current = item.rtype==='interpretation' ? (t.stage!=='complete' && t.stage!=='unassigned') : stepIdx===sIdx;
        const needsThis = need && LE_NEED[need].field===field;
        const list = cands(field), best = list.find(c=>c.load.state==='open'||c.load.state==='near');
        const id = 'le-'+item.id+'-'+t.n+'-'+field;
        return (
          <div key={field} style={{display:'grid',gridTemplateColumns:'92px minmax(0,1fr)',gap:'var(--space-2-5)',alignItems:'center',padding:'var(--space-1-5) 0'}}>
            <label htmlFor={id} style={{fontSize:'var(--text-xs)',color:'var(--secondary-foreground)',display:'flex',flexDirection:'column',lineHeight:1.3}}>
              <span style={{fontWeight:'var(--weight-semibold)'}}>{st.label}</span>
              {past ? <span style={{fontSize:'var(--text-xs)',color:'var(--success-foreground)'}}>Done</span>
                : current && who ? <span style={{fontSize:'var(--text-xs)',color:'var(--accent)',fontWeight:'var(--weight-semibold)'}}>Working now</span>
                : needsThis ? <span style={{fontSize:'var(--text-xs)',color:LE_NEED[need].color,fontWeight:'var(--weight-semibold)'}}>Needed now</span>
                : field==='fmt' && !who ? <span style={{fontSize:'var(--text-xs)'}}>Defaults to translator</span> : null}
            </label>
            {isTranslator ? (
              who ? <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',fontSize:'var(--text-sm)'}}><LeAvatar id={who} size={24}/>{LE_TEAM_BY_ID[who].name}</div>
              : (needsThis || (field==='assignee' && !who)) ? (()=>{ const blk=claimBlock(field); return (
                  <button className="btn btn-sm btn-primary" disabled={!!blk} onClick={()=>set(field,'tyler')}><Icon name="hand" size={13}/>{blk?'Can’t claim — '+blk:'Claim '+st.what}</button>); })()
              : <span className="muted" style={{fontSize:'var(--text-sm)'}}>Not assigned yet</span>
            ) : (
              <select id={id} value={who||''} disabled={past} onChange={e=>set(field, e.target.value)}
                style={{...leSelSt, borderColor:needsThis?LE_NEED[need].color:'var(--border-strong)', color:who?'var(--foreground)':'var(--muted-foreground)'}}>
                {(!who || field!=='assignee') && <option value="">{needsThis?'Choose a '+st.label.toLowerCase()+'…':'Not assigned yet'}</option>}
                {list.map(({m,lv,load})=><option key={m.id} value={m.id} disabled={load.state==='leave' && m.id!==who}>
                  {m.name}{m.id==='tyler'?' (me)':''} — {LE_LEVELS[lv]} · {m.leave?'on leave':LE_CAP[load.state].label.toLowerCase()}{best&&best.m.id===m.id&&field!=='fmt'?' · best match':''}{field==='fmt'&&m.id===t.assignee?' · translator':''}</option>)}
              </select>
            )}
          </div>
        );
      })}
      {!need && leNext(t.stage, item.rtype) && (
        <button className="btn btn-primary" style={{width:'100%',marginTop:'var(--space-2)'}} onClick={advance}><Icon name="arrow_right" size={15}/>{leNext(t.stage, item.rtype)[1]}</button>
      )}
      {t.stage==='complete' && <div style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',fontSize:'var(--text-sm)',color:'var(--success-foreground)',marginTop:'var(--space-1-5)'}}><Icon name="check_circle" size={15}/>Complete {t.completedAt?leAgo(t.completedAt).toLowerCase():''}</div>}
    </div>
  );
}

// one task in a split request
function LeTaskCard({item, t, items, role, flash, onBack, defaultOpen}){
  const [open,setOpen] = React.useState(defaultOpen);
  const [editing,setEditing] = React.useState(false);
  const [splitting,setSplitting] = React.useState(false);
  const [parts,setParts] = React.useState(2);
  const manager = role!=='translator';
  const sorted = item.tasks.slice().sort((a,b)=>a.start-b.start);
  const next = sorted[sorted.findIndex(x=>x.n===t.n)+1];
  const time = leUnits(item).type==='time';
  const [end,setEnd] = React.useState(t.end);
  React.useEffect(()=>setEnd(t.end),[t.end]);
  const endErr = !editing ? null
    : (isNaN(end) || end<=t.start) ? 'Task '+t.n+' needs to end after it starts.'
    : end>=next.end ? 'Leave at least part of the file for Task '+next.n+'.' : null;
  function saveBoundary(){
    // the next task starts where this one now ends, so the whole file stays covered
    const tasks = item.tasks.map(x=>x.n===t.n?{...x,end}:x.n===next.n?{...x,start:end}:x);
    leUpdate(item, {tasks, history:[...(item.history||[]), {t:Date.now(), who:'tyler', what:'Moved the split: Task '+t.n+' is now '+leRange(item,t.start,end)+', Task '+next.n+' is '+leRange(item,end,next.end)}]});
    setEditing(false); flash&&flash('Split moved · Task '+t.n+' is now '+leRange(item,t.start,end));
  }
  function splitTask(){
    // the parts keep this task's people and stage
    let seq = item.taskSeq || item.tasks.length;
    const pieces = leSplitEven(item, t.start, t.end, parts);
    const made = pieces.map(([s,e],k)=> k===0 ? {...t, start:s, end:e} : {...t, n:++seq, start:s, end:e});
    const tasks = item.tasks.flatMap(x=>x.n===t.n?made:[x]);
    leUpdate(item, {tasks, taskSeq:seq, history:[...(item.history||[]), {t:Date.now(), who:'tyler', what:'Split Task '+t.n+' into '+made.length+' tasks'}]});
    setSplitting(false); flash&&flash('Split into '+made.length+' tasks');
  }
  const canEdit = manager && t.stage!=='complete';
  return (
    <div style={{border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',padding:'var(--space-2-5) var(--space-2-5) var(--space-2-5) var(--space-3)',background:'#fff'}}>
        <button onClick={()=>setOpen(o=>!o)} aria-expanded={open} style={{flex:1,minWidth:0,display:'flex',alignItems:'center',gap:'var(--space-2)',border:0,background:'transparent',padding:0,cursor:'pointer',fontFamily:'inherit',textAlign:'left'}}>
          <Icon name="chevron_right" size={14} style={{color:'var(--muted-foreground)',transition:'transform .15s',transform:open?'rotate(90deg)':'none',flex:'none'}}/>
          <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',whiteSpace:'nowrap'}}>Task {t.n}</span>
          <span className="muted" style={{fontSize:'var(--text-sm)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{leRange(item,t.start,t.end)}</span>
        </button>
        <LeTaskStatus t={t}/>
        {leTaskOwner(t) && <LeAvatar id={leTaskOwner(t)} size={22}/>}
      </div>
      {open && (
        <div style={{padding:'var(--space-1) var(--space-3) var(--space-3)',borderTop:'1px solid var(--border)'}}>
          {t.note && <div style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',padding:'var(--space-2) 0 var(--space-0-5)'}}>{t.note}</div>}
          {editing ? (
            <div style={{padding:'var(--space-2-5) 0'}}>
              <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',flexWrap:'wrap',fontSize:'var(--text-sm)'}}>
                <label htmlFor={'le-end-'+item.id+'-'+t.n}>Task {t.n} ends at</label>
                <input id={'le-end-'+item.id+'-'+t.n} defaultValue={time?leClock(t.end):String(t.end)} inputMode={time?'text':'numeric'}
                  onChange={e=>setEnd(time?leParseClock(e.target.value):parseInt(e.target.value,10))}
                  style={{height:32,width:time?76:64,borderRadius:6,border:'1px solid var(--border-strong)',padding:'0 var(--space-2)',fontSize:'var(--text-sm)',fontFamily:'inherit'}}/>
                <span className="muted">Task {next.n} picks up right after</span>
              </div>
              {endErr && <div role="alert" style={{fontSize:'var(--text-xs)',color:'var(--destructive-hover)',marginTop:'var(--space-1-5)'}}>{endErr}</div>}
              <div style={{display:'flex',justifyContent:'flex-end',gap:'var(--space-2)',marginTop:'var(--space-2-5)'}}>
                <button className="btn btn-sm btn-ghost" onClick={()=>{ setEditing(false); setEnd(t.end); }}>Cancel</button>
                <button className="btn btn-sm btn-primary" disabled={!!endErr} onClick={saveBoundary}>Move split</button>
              </div>
            </div>
          ) : splitting ? (
            <div style={{padding:'var(--space-2-5) 0',display:'flex',alignItems:'center',gap:'var(--space-2)',flexWrap:'wrap'}}>
              <label htmlFor={'le-sp-'+item.id+'-'+t.n} style={{fontSize:'var(--text-sm)'}}>Split into</label>
              <select id={'le-sp-'+item.id+'-'+t.n} value={parts} onChange={e=>setParts(+e.target.value)} style={{...leSelSt,width:64}}>
                {[2,3,4,5,6].filter(n=>n<=t.end-t.start).map(n=><option key={n} value={n}>{n}</option>)}</select>
              <span style={{fontSize:'var(--text-sm)'}}>equal parts, same people</span>
              <span style={{flex:1}}></span>
              <button className="btn btn-sm btn-ghost" onClick={()=>setSplitting(false)}>Cancel</button>
              <button className="btn btn-sm btn-primary" onClick={splitTask}>Split</button>
            </div>
          ) : (
            <React.Fragment>
              <LeTaskPeople item={item} t={t} items={items} role={role} flash={flash} onBack={onBack}/>
              {canEdit && (next || t.end-t.start>1) && (
                <div style={{display:'flex',gap:'var(--space-1)',marginTop:'var(--space-2)',borderTop:'1px solid var(--border)',paddingTop:'var(--space-2)'}}>
                  {next && next.stage!=='complete' && <button className="btn btn-sm btn-ghost" onClick={()=>setEditing(true)}><Icon name="pen" size={13}/>Move split</button>}
                  {t.end-t.start>1 && <button className="btn btn-sm btn-ghost" onClick={()=>setSplitting(true)}><Icon name="split" size={13}/>Split</button>}
                </div>
              )}
            </React.Fragment>
          )}
        </div>
      )}
    </div>
  );
}

// assigning a new request: every part of the file gets a person before anything is saved
function leAssignTitle(rt){ return {translation:'Assign translators', transcription:'Assign transcribers', qc:'Assign QC reviewers', interpretation:'Assign an interpreter'}[rt]; }
function leAssignHelp(item){
  if(item.rtype==='interpretation') return 'Pick the interpreter for this session.';
  const who = leSteps(item.rtype)[0].label.toLowerCase();
  return 'Each task is one '+who+'’s share of this file. Give each person their own '+(leUnits(item).type==='time'?'stretch of the recording':leUnits(item).type)+'.';
}
function LeAssignPlan({item, items, flash}){
  const total = leUnits(item).total, time = leUnits(item).type==='time', unit = leUnits(item).type;
  const steps = leSteps(item.rtype), lead = steps[0];
  const blank = ()=>[{start:0, end:total, assignee:'', qc:'', fmt:''}];
  const [rows,setRows] = React.useState(blank);
  const [tried,setTried] = React.useState(false);
  const [splitting,setSplitting] = React.useState(false);
  const [parts,setParts] = React.useState(2);
  React.useEffect(()=>{ setRows(blank()); setTried(false); setSplitting(false); },[item.id]);
  const canSplit = item.rtype!=='interpretation';
  const setRow = (k, patch)=>setRows(rs=>rs.map((r,i)=>i===k?{...r,...patch}:r));
  // moving a task's end moves the next task's start, so tasks always cover the whole file
  const setEnd = (k, v)=>setRows(rs=>rs.map((r,i)=> i===k?{...r,end:v} : i===k+1?{...r,start:v} : r));
  function addTask(){
    // split the last task in two; the new one starts empty
    setRows(rs=>{ const last = rs[rs.length-1]; if(last.end-last.start<2) return rs;
      const mid = Math.round((last.start+last.end)/2);
      return [...rs.slice(0,-1), {...last, end:mid}, {start:mid, end:last.end, assignee:'', qc:'', fmt:''}]; });
  }
  function removeTask(k){
    // its part goes to the task before it (or after it, for the first one)
    setRows(rs=>{ if(rs.length<2) return rs;
      if(k===0) return [{...rs[1], start:rs[0].start}, ...rs.slice(2)];
      return rs.flatMap((r,i)=> i===k ? [] : i===k-1 ? [{...r, end:rs[k].end}] : [r]); });
  }
  function splitEven(n){
    const pieces = leSplitEven(item, 0, total, n);
    setRows(old=>pieces.map(([s,e],k)=>({start:s, end:e, assignee:(old[k]||{}).assignee||'', qc:(old[k]||{}).qc||'', fmt:(old[k]||{}).fmt||''})));
    setSplitting(false);
  }
  const cands = (field, row)=> LE_TEAM.map(m=>({m, lv:leLevel(m,item.lang), load:leLoad(m,items)}))
    .filter(x=>x.lv>0 && !(field==='qc' && x.m.id===row.assignee) && !(field==='assignee' && x.m.id===row.qc))
    .sort((a,b)=>(a.load.state==='leave')-(b.load.state==='leave') || (a.load.state==='full')-(b.load.state==='full') || b.lv-a.lv || a.load.pct-b.load.pct);
  const rangeBad = rows.some((r,k)=>isNaN(r.end) || r.end<=r.start || (k<rows.length-1 && r.end>=rows[k+1].end));
  const missing = rows.filter(r=>!r[lead.field]).length;
  const ready = !rangeBad && !missing;
  const amount = n => time ? leClock(n) : n+' '+(unit==='pages'?(n===1?'page':'pages'):(n===1?'message':'messages'));
  const assigned = rows.filter(r=>r[lead.field]).reduce((a,r)=>a+(r.end-r.start),0);
  const open = rows.filter(r=>!r[lead.field]);
  const canClaim = leLevel(LE_TEAM_BY_ID.tyler, item.lang)>0;
  const nm = id=>LE_TEAM_BY_ID[id].name;
  function save(list){
    const tasks = list.map((r,k)=>({n:k+1, start:r.start, end:r.end, stage:leFirstStage(item.rtype), assignee:r.assignee||null, qc:r.qc||null, fmt:r.fmt||null, progress:0}));
    const what = list.length===1 ? 'Assigned to '+nm(list[0][lead.field])+' for '+lead.what
      : 'Split into '+list.length+' tasks: '+list.map(r=>leRange(item,r.start,r.end)+' ('+nm(r[lead.field])+')').join(', ');
    leUpdate(item, {tasks, taskSeq:list.length, history:[...(item.history||[]), {t:Date.now(), who:'tyler', what}]});
    flash&&flash(list.length===1 ? 'Assigned to '+nm(list[0][lead.field])+' · '+item.id : 'Split into '+list.length+' tasks and assigned · '+item.id);
  }
  function submit(){ setTried(true); if(ready) save(rows); }
  function takeAll(){ save([{start:0, end:total, assignee:'', qc:'', fmt:'', [lead.field]:'tyler'}]); }

  const [extra,setExtra] = React.useState(false);   // also set QC and formatting now
  const sel = (k, field, label, required)=>{
    const r = rows[k], list = cands(field, r), best = list.find(c=>c.load.state==='open'||c.load.state==='near');
    const err = tried && required && !r[field];
    return (
      <select aria-label={label+(rows.length>1?' for task '+(k+1):'')} value={r[field]} required={required} aria-invalid={err||undefined}
        onChange={e=>setRow(k,{[field]:e.target.value})}
        style={{...leSelSt, height:34, borderColor:err?'var(--destructive)':'var(--border-strong)', color:r[field]?'var(--foreground)':'var(--muted-foreground)'}}>
        <option value="">{required?'Choose…':field==='fmt'?'Same as '+steps[0].label.toLowerCase():'Assign later'}</option>
        {list.map(({m,lv,load})=><option key={m.id} value={m.id} disabled={load.state==='leave'}>
          {m.name}{m.id==='tyler'?' (me)':''} — {LE_LEVELS[lv]} · {m.leave?'on leave':LE_CAP[load.state].label.toLowerCase()}{best&&best.m.id===m.id&&required?' · best match':''}</option>)}
      </select>
    );
  };
  const rangeCell = (r,k)=>(
    <div style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',fontSize:'var(--text-sm)',whiteSpace:'nowrap'}}>
      <span>{time?leClock(r.start):r.start+1}</span><span className="muted">–</span>
      {k<rows.length-1 ? (
        <input aria-label={'Task '+(k+1)+' ends at'} key={rows.length+'-'+k+'-'+r.start} defaultValue={time?leClock(r.end):String(r.end)} inputMode={time?'text':'numeric'}
          onChange={e=>setEnd(k, time?leParseClock(e.target.value):parseInt(e.target.value,10))}
          style={{height:30,width:time?62:46,border:'1px solid var(--border-strong)',borderRadius:6,padding:'0 var(--space-1-5)',fontSize:'var(--text-sm)',fontFamily:'inherit'}}/>
      ) : <span>{time?leClock(r.end):r.end}</span>}
    </div>
  );
  const cols = canSplit ? '52px 112px minmax(0,1fr) 28px' : 'minmax(0,1fr)';
  const missingTasks = rows.map((r,k)=>!r[lead.field]?k+1:null).filter(Boolean);

  return (
    <div>
      {/* coverage on one line, with a thin bar */}
      {canSplit && (
        <div style={{marginBottom:'var(--space-3)'}}>
          <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:'var(--space-2-5)',fontSize:'var(--text-sm)'}}>
            <span><b style={{fontWeight:'var(--weight-semibold)'}}>{amount(assigned)}</b><span className="muted"> of {amount(total)} assigned</span></span>
            {open.length
              ? <span style={{fontWeight:'var(--weight-semibold)',color:'#B45309'}}>{open.map(r=>leRange(item,r.start,r.end).replace(/^Pages? |^Messages? /,'')).join(', ')} unassigned</span>
              : <span style={{fontWeight:'var(--weight-semibold)',color:'var(--success-foreground)'}}>All assigned</span>}
          </div>
          <div aria-hidden="true" style={{display:'flex',gap:'var(--space-0-5)',height:4,marginTop:'var(--space-1-5)'}}>
            {rows.map((r,k)=><span key={k} style={{flex:(r.end-r.start),borderRadius:2,background:r[lead.field]?'var(--accent)':'var(--border)'}}></span>)}
          </div>
        </div>
      )}

      {/* tasks as compact rows */}
      <div role="table" aria-label="Tasks" style={{border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
        {canSplit && (
          <div role="row" style={{display:'grid',gridTemplateColumns:cols,gap:'var(--space-2-5)',padding:'var(--space-2) var(--space-3)',background:'var(--background)',borderBottom:'1px solid var(--border)',fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--muted-foreground)'}}>
            <span role="columnheader">Task</span><span role="columnheader">{time?'Time':unit==='pages'?'Pages':'Messages'}</span><span role="columnheader">{lead.label}</span><span></span>
          </div>
        )}
        {rows.map((r,k)=>(
          <div key={k} role="row" style={{padding:'var(--space-2) var(--space-3)',borderTop:k?'1px solid var(--border)':0}}>
            <div style={{display:'grid',gridTemplateColumns:cols,gap:'var(--space-2-5)',alignItems:'center'}}>
              {canSplit && <span role="cell" style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)'}}>{k+1}</span>}
              {canSplit && <span role="cell">{rangeCell(r,k)}</span>}
              <span role="cell" style={{minWidth:0}}>{sel(k, lead.field, lead.label, true)}</span>
              {canSplit && <span role="cell">{rows.length>1 && <button className="btn btn-ghost btn-icon btn-sm" aria-label={'Remove task '+(k+1)} onClick={()=>removeTask(k)}><Icon name="x" size={14}/></button>}</span>}
            </div>
            {extra && steps.length>1 && (
              <div style={{display:'grid',gridTemplateColumns:canSplit?'174px repeat(2,minmax(0,1fr)) 28px':'repeat(2,minmax(0,1fr))',gap:'var(--space-2-5)',marginTop:'var(--space-2)',alignItems:'center'}}>
                {canSplit && <span className="muted" style={{fontSize:'var(--text-xs)',textAlign:'right'}}>Then</span>}
                {steps.slice(1).map(st=><span key={st.field} style={{minWidth:0}}>{sel(k, st.field, st.label, false)}</span>)}
              </div>
            )}
          </div>
        ))}
      </div>
      {tried && missingTasks.length>0 && <div role="alert" style={{fontSize:'var(--text-sm)',color:'var(--destructive-hover)',marginTop:'var(--space-1-5)'}}>
        {rows.length===1?'Choose a '+lead.label.toLowerCase()+'.':'Task '+missingTasks.join(', ')+(missingTasks.length===1?' needs':' need')+' a '+lead.label.toLowerCase()+'.'}</div>}
      {tried && rangeBad && <div role="alert" style={{fontSize:'var(--text-sm)',color:'var(--destructive-hover)',marginTop:'var(--space-1-5)'}}>Each task needs to end after it starts, and before the next task ends.</div>}

      <div style={{display:'flex',alignItems:'center',gap:'var(--space-3-5)',marginTop:'var(--space-2-5)',flexWrap:'wrap',fontSize:'var(--text-sm)'}}>
        {canSplit && <button className="linkish" onClick={addTask} disabled={rows[rows.length-1].end-rows[rows.length-1].start<2}
          style={{border:0,background:'transparent',padding:0,cursor:'pointer',fontFamily:'inherit',fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)'}}>+ Add a task</button>}
        {canSplit && (splitting ? (
          <span style={{display:'inline-flex',alignItems:'center',gap:'var(--space-1-5)'}}>
            <label htmlFor={'le-even-'+item.id}>Split evenly into</label>
            <select id={'le-even-'+item.id} value={parts} onChange={e=>setParts(+e.target.value)} style={{...leSelSt,width:60,height:28}}>
              {[2,3,4,5,6,8,10].filter(n=>n<=total).map(n=><option key={n} value={n}>{n}</option>)}</select>
            <button className="btn btn-sm btn-secondary" onClick={()=>splitEven(parts)}>Split</button>
            <button className="btn btn-sm btn-ghost" onClick={()=>setSplitting(false)}>Cancel</button>
          </span>
        ) : <button className="linkish" onClick={()=>setSplitting(true)} style={{border:0,background:'transparent',padding:0,cursor:'pointer',fontFamily:'inherit',fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)'}}>Split evenly…</button>)}
        {steps.length>1 && <button className="linkish" aria-pressed={extra} onClick={()=>setExtra(x=>!x)} style={{border:0,background:'transparent',padding:0,cursor:'pointer',fontFamily:'inherit',fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',marginLeft:'auto'}}>
          {extra?'Hide QC and formatting':'Also assign QC and formatting'}</button>}
      </div>

      <div style={{display:'flex',gap:'var(--space-2)',marginTop:'var(--space-4)',flexWrap:'wrap'}}>
        <button className="btn btn-primary" onClick={submit}><Icon name="user_plus" size={15}/>{rows.length===1?'Assign':'Assign '+rows.length+' tasks'}</button>
        {canClaim && <button className="btn btn-secondary" onClick={takeAll}>Assign to me</button>}
      </div>
      <p className="muted" style={{fontSize:'var(--text-xs)',margin:'var(--space-2) 0 0'}}>{LE_TEAM.filter(m=>leLevel(m,item.lang)>0).length} people on your team know {item.lang}.</p>
    </div>
  );
}

// the whole assignment area: new request → assign plan; single task → its people; split → task cards
function LeAssignment({item, items, role, flash, onBack}){
  const manager = role!=='translator';
  const single = item.tasks.length===1;
  // translators only claim, and only the whole file
  function claimWhole(){
    const total = leUnits(item).total;
    const f = leSteps(item.rtype)[0].field;
    leUpdate(item, {tasks:[{n:1, start:0, end:total, stage:leFirstStage(item.rtype), [f]:'tyler', progress:0}], taskSeq:1,
      history:[...(item.history||[]), {t:Date.now(), who:'tyler', what:'Claimed by Tyler C. for '+leSteps(item.rtype)[0].what}]});
    flash&&flash('Claimed · '+item.id);
  }
  const canClaim = leLevel(LE_TEAM_BY_ID.tyler, item.lang)>0;
  if(!item.tasks.length) return manager ? <LeAssignPlan item={item} items={items} flash={flash}/> : (
    <button className="btn btn-primary" style={{width:'100%'}} disabled={!canClaim} onClick={claimWhole}>
      <Icon name="hand" size={15}/>{canClaim?'Claim it myself':'Can’t claim — you don’t know '+item.lang}</button>
  );
  return (
    <div>
      {!single && <div style={{marginBottom:'var(--space-3)'}}><LeCoverage item={item}/></div>}
      {single && <LeTaskPeople item={item} t={item.tasks[0]} items={items} role={role} flash={flash} onBack={onBack}/>}
      {!single && (
        <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2)'}}>
          {item.tasks.slice().sort((a,b)=>a.start-b.start).map(t=>
            <LeTaskCard key={t.n} item={item} t={t} items={items} role={role} flash={flash} onBack={onBack} defaultOpen={!!leTaskNeeds(t) || t.assignee==='tyler' || item.tasks.length<=2}/>)}
        </div>
      )}
      {single && manager && item.rtype!=='interpretation' && item.tasks[0].stage!=='complete' && item.tasks[0].end-item.tasks[0].start>1 && (
        <button className="btn btn-sm btn-ghost" style={{marginTop:'var(--space-1-5)'}} onClick={()=>{
          // splitting a single task: same people on every part, then adjust
          const t = item.tasks[0]; let seq = item.taskSeq||1;
          const made = leSplitEven(item, t.start, t.end, 2).map(([s,e],k)=>k===0?{...t,start:s,end:e}:{...t,n:++seq,start:s,end:e});
          leUpdate(item, {tasks:made, taskSeq:seq, history:[...(item.history||[]), {t:Date.now(), who:'tyler', what:'Split into 2 tasks'}]});
          flash&&flash('Split into 2 tasks — change people or move the split below');
        }}><Icon name="split" size={13}/>Split this request</button>
      )}
    </div>
  );
}

// ---------- term base / glossary, inside the file viewer ----------
const LE_GLOSS = {
  Arabic:[
    {src:'الحاوية', tgt:'container', type:'Term', note:'Shipping container, not “box”.', status:'approved'},
    {src:'الرصيف', tgt:'dock (berth)', type:'Term', note:'Use “berth” when a number follows.', status:'approved'},
    {src:'شركة النور للتجارة', tgt:'Al-Nour Trading Company', type:'Name', note:'Company name — do not translate “Al-Nour”.', status:'approved'},
    {src:'مرسين', tgt:'Mersin', type:'Name', note:'Port city in Türkiye.', status:'approved'},
    {src:'الشحنة', tgt:'shipment', type:'Term', note:'', status:'proposed'}],
  French:[
    {src:'virement', tgt:'wire transfer', type:'Term', note:'Not “transfer” on its own in finance context.', status:'approved'},
    {src:'clôture', tgt:'period close', type:'Term', note:'Accounting close, not “closure”.', status:'approved'},
    {src:'service finance', tgt:'finance department', type:'Term', note:'', status:'approved'},
    {src:'filiale chypriote', tgt:'Cypriot subsidiary', type:'Term', note:'', status:'proposed'}],
  Spanish:[
    {src:'la abogada', tgt:'the lawyer (female)', type:'Term', note:'Keep the gender — it identifies the person.', status:'approved'},
    {src:'Chipre', tgt:'Cyprus', type:'Name', note:'', status:'approved'},
    {src:'renovación automática', tgt:'automatic renewal', type:'Term', note:'', status:'approved'},
    {src:'ordenante', tgt:'originator', type:'Term', note:'Banking: the party sending the payment.', status:'approved'}],
  German:[
    {src:'Geschäftsführer', tgt:'managing director', type:'Term', note:'Not “CEO”.', status:'approved'},
    {src:'Gesellschafter', tgt:'shareholder', type:'Term', note:'For a GmbH; “partner” is wrong here.', status:'approved'},
    {src:'Überweisung', tgt:'bank transfer', type:'Term', note:'', status:'approved'}],
  Russian:[
    {src:'груз', tgt:'cargo', type:'Term', note:'', status:'approved'},
    {src:'номера', tgt:'licence plates', type:'Term', note:'In vehicle context only.', status:'approved'},
    {src:'Одесса', tgt:'Odesa', type:'Name', note:'Use the Ukrainian spelling.', status:'approved'}],
  Turkish:[
    {src:'kaptan', tgt:'captain', type:'Term', note:'Ship’s master.', status:'approved'},
    {src:'navlun', tgt:'freight charge', type:'Term', note:'', status:'approved'},
    {src:'Selin', tgt:'MV Selin', type:'Name', note:'Vessel name — always prefix “MV”.', status:'approved'}],
};
const LE_GLOSS_KEY = 'imin_le2_gloss';
function LeTermPanel({item, flash}){
  const [added,setAdded] = React.useState(()=>{ try{ return JSON.parse(localStorage.getItem(LE_GLOSS_KEY)||'{}'); }catch(e){ return {}; } });
  const [q,setQ] = React.useState('');
  const [adding,setAdding] = React.useState(false);
  const [form,setForm] = React.useState({src:'', tgt:'', note:''});
  const list = [...(added[item.lang]||[]), ...(LE_GLOSS[item.lang]||[])];
  const text = (item.text||'')+' '+(item.machine||'');
  const inFile = t => text.toLowerCase().includes(t.src.toLowerCase());
  const shown = list.filter(t=>!q.trim() || (t.src+' '+t.tgt+' '+t.note).toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a,b)=>inFile(b)-inFile(a));
  function save(){
    if(!form.src.trim() || !form.tgt.trim()) return;
    const next = {...added, [item.lang]:[{src:form.src.trim(), tgt:form.tgt.trim(), type:'Term', note:form.note.trim(), status:'proposed', mine:true}, ...(added[item.lang]||[])]};
    setAdded(next); try{ localStorage.setItem(LE_GLOSS_KEY, JSON.stringify(next)); }catch(e){}
    setForm({src:'',tgt:'',note:''}); setAdding(false);
    flash&&flash('Term proposed for the '+item.lang+' term base');
  }
  const inSt = {width:'100%',height:32,borderRadius:6,border:'1px solid var(--border-strong)',padding:'0 10px',fontSize:13,fontFamily:'inherit',background:'#fff'};
  return (
    <div style={{padding:'var(--space-3) var(--space-4)'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'var(--space-2)',marginBottom:'var(--space-2-5)'}}>
        <span className="eyebrow">{item.lang} → English</span>
        <button className="linkish" onClick={()=>window.__setPage&&window.__setPage('termbase')} style={{border:0,background:'transparent',padding:0,cursor:'pointer',fontFamily:'inherit',fontSize:'var(--text-sm)'}}>Open term base</button>
      </div>
      <div style={{position:'relative',marginBottom:'var(--space-2-5)'}}>
        <Icon name="search" size={14} style={{position:'absolute',left:9,top:9,color:'var(--muted-foreground)'}}/>
        <input aria-label={'Search the '+item.lang+' term base'} value={q} onChange={e=>setQ(e.target.value)} placeholder="Search terms" style={{...inSt,paddingLeft:'var(--space-8)'}}/>
      </div>
      {adding ? (
        <div style={{border:'1px solid var(--border)',borderRadius:8,padding:'var(--space-2-5)',marginBottom:'var(--space-3)',display:'flex',flexDirection:'column',gap:'var(--space-2)',background:'var(--background)'}}>
          <label className="sr-only" htmlFor="le-tb-src">{item.lang} term</label>
          <input id="le-tb-src" autoFocus value={form.src} onChange={e=>setForm(f=>({...f,src:e.target.value}))} placeholder={item.lang+' term'} dir={TR_RTL&&TR_RTL[item.lang]?'rtl':'ltr'} style={inSt}/>
          <label className="sr-only" htmlFor="le-tb-tgt">English</label>
          <input id="le-tb-tgt" value={form.tgt} onChange={e=>setForm(f=>({...f,tgt:e.target.value}))} placeholder="English" style={inSt}/>
          <label className="sr-only" htmlFor="le-tb-note">Note</label>
          <input id="le-tb-note" value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder="Note for linguists (optional)" style={inSt}/>
          <div style={{display:'flex',justifyContent:'flex-end',gap:'var(--space-1-5)'}}>
            <button className="btn btn-sm btn-ghost" onClick={()=>setAdding(false)}>Cancel</button>
            <button className="btn btn-sm btn-primary" disabled={!form.src.trim()||!form.tgt.trim()} onClick={save}>Propose term</button>
          </div>
        </div>
      ) : <button className="btn btn-sm btn-secondary" style={{width:'100%',marginBottom:'var(--space-3)'}} onClick={()=>setAdding(true)}><Icon name="plus" size={13}/>Propose a term</button>}
      {shown.length===0 && <div className="muted" style={{fontSize:'var(--text-sm)',padding:'var(--space-2-5) 0'}}>{list.length?'No terms match.':'No '+item.lang+' terms yet.'}</div>}
      <div style={{display:'flex',flexDirection:'column'}}>
        {shown.map((t,i)=>(
          <div key={i} style={{padding:'var(--space-2-5) 0',borderTop:i?'1px solid var(--border)':0}}>
            <div style={{display:'flex',alignItems:'baseline',gap:'var(--space-1-5)',flexWrap:'wrap'}}>
              <span dir={TR_RTL&&TR_RTL[item.lang]?'rtl':'ltr'} style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)'}}>{t.src}</span>
              <span className="muted" style={{fontSize:'var(--text-xs)'}}>→</span>
              <span style={{fontSize:'var(--text-base)'}}>{t.tgt}</span>
            </div>
            {t.note && <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1)',lineHeight:1.45}}>{t.note}</div>}
            <div style={{display:'flex',gap:'var(--space-1-5)',marginTop:'var(--space-1-5)',flexWrap:'wrap'}}>
              {inFile(t) && <span className="badge" style={{background:'var(--accent-subtle)',color:'var(--accent)',height:18,fontSize:'var(--text-2xs)'}}>In this file</span>}
              <span className="badge" style={{background:'var(--secondary)',color:'var(--secondary-foreground)',height:18,fontSize:'var(--text-2xs)'}}>{t.type}</span>
              <span className="badge" style={{background:t.status==='approved'?'var(--success-subtle)':'var(--warning-subtle)',color:t.status==='approved'?'var(--success-foreground)':'var(--warning-foreground)',height:18,fontSize:'var(--text-2xs)'}}>{t.status==='approved'?'Approved':'Proposed'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// interpretation has no file: the right side shows the session
function LeSessionPanel({item, showList, setShowList}){
  const s = item.session || {};
  const when = s.when ? new Date(s.when) : null;
  const owner = item.tasks[0] && item.tasks[0].assignee;
  const row = (icon, k, v)=>(
    <div style={{display:'flex',gap:'var(--space-3-5)',padding:'var(--space-3-5) 0',borderTop:'1px solid var(--border)'}}>
      <span style={{width:34,height:34,borderRadius:9,background:'var(--secondary)',color:'var(--secondary-foreground)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={icon} size={16}/></span>
      <div><div className="muted" style={{fontSize:'var(--text-xs)'}}>{k}</div><div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-medium)',marginTop:'var(--space-0-5)'}}>{v}</div></div>
    </div>
  );
  return (
    <div style={{flex:1,minWidth:0,display:'flex',flexDirection:'column',background:'var(--background)'}}>
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-2) var(--space-3)',borderBottom:'1px solid var(--border)',background:'#fff'}}>
        <button className="btn btn-ghost btn-icon btn-sm" aria-label={showList?'Hide request details':'Show request details'} onClick={()=>setShowList(v=>!v)}><PanelIcon side="left" open={showList}/></button>
        <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)'}}>Session</span>
      </div>
      <div style={{flex:1,overflowY:'auto',padding:'var(--space-6)'}}>
        <div className="card" style={{maxWidth:560,margin:'0 auto',padding:'var(--space-5) var(--space-6)'}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',marginBottom:'var(--space-3-5)'}}>
            <LeTypeIcon rt="interpretation" size={40}/>
            <div style={{minWidth:0}}>
              <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.01em'}}>{item.title}</div>
              <div className="muted" style={{fontSize:'var(--text-sm)'}}>{leLangPair(item)}</div>
            </div>
          </div>
          {row('calendar','When', when ? when.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+' · '+when.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}) : '—')}
          {row('clock','Length', (s.duration||'—')+' minutes')}
          {row(s.mode==='Phone'?'phone':s.mode==='On-site'?'pin':'video', s.mode||'How', s.where||'Not set yet')}
          {row('users','Who will be there', s.with||'—')}
          {row('user','Interpreter', owner ? LE_TEAM_BY_ID[owner].name : <span style={{color:'var(--cat-orange)'}}>Not assigned yet</span>)}
        </div>
      </div>
    </div>
  );
}

// ---------- request detail: details + assignment on the left, file viewer on the right ----------
function LeDetail({item, items, role, onBack, flash}){
  const [showList,setShowList] = React.useState(true);
  const [showDetails,setShowDetails] = React.useState(false);
  const [tab,setTab] = React.useState('meta');
  const [holding,setHolding] = React.useState(null);   // 'on_hold' | 'cancelled'
  const [reason,setReason] = React.useState('');
  React.useEffect(()=>{ setHolding(null); },[item.id]);
  const isTranslator = role==='translator';
  const due = leDue(item);
  const log = (what)=>[...(item.history||[]), {t:Date.now(), who:'tyler', what}];
  function hold(){
    leUpdate(item, {hold:holding, heldAt:Date.now(), holdReason:reason.trim()||null, history:log(LE_HOLD[holding].label)});
    flash&&flash((holding==='cancelled'?'Cancelled':'Placed on hold')+' · moved to Archive');
    onBack();
  }
  function reopen(){ leUpdate(item, {hold:null, holdReason:null, history:log('Reopened')}); flash&&flash('Reopened · '+item.id); }

  // the file viewer from the results page, fed with this request's text
  const r = {id:item.id, title:item.title, lang:item.lang, snippet:item.text, machine:item.machine||'Machine translation unavailable for this file.',
    human:item.stage==='complete'?(item.translation||item.machine):null, who:item.who||'lena', path:['Case '+item.caseId, item.kind], time:leAgo(item.createdAt), size:leTotalLabel(item), type:'documents'};
  const reqStub = {status:item.stage==='complete'?'delivered':item.tasks.length?'in_progress':'new', due:due.label.replace('Due in ','in ')};
  // only this workspace's viewer has the Term base tab
  const leTermTabs = [{id:'terms', label:'Term base', icon:'termbase', render:()=><LeTermPanel item={item} flash={flash}/>}];

  const sec = (title, children, extra)=>(
    <section style={{padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'var(--space-2-5)',marginBottom:'var(--space-2-5)'}}><h3 className="eyebrow" style={{margin:0}}>{title}</h3>{extra}</div>
      {children}
    </section>
  );
  const row = (k,v)=><div style={{display:'flex',gap:'var(--space-3)',fontSize:'var(--text-sm)',padding:'var(--space-1) 0'}}><span className="muted" style={{width:96,flex:'none'}}>{k}</span><span style={{flex:1,color:'var(--foreground)',minWidth:0}}>{v}</span></div>;
  const stageIdx = LE_STAGE_IDX[item.stage];

  return (
    // full-height work area: request panel flush on the left, the file viewer (as on search results) on the right
    <div style={{height:'calc(100vh - var(--header-h) - 22px - 63px)',display:'flex',minHeight:420,borderTop:'1px solid var(--border)'}}>
        {showList && (
          <aside aria-label="Request details" style={{width:'clamp(460px, 46%, 660px)',flex:'none',borderRight:'1px solid var(--border)',display:'flex',flexDirection:'column',minHeight:0,background:'#fff'}}>
            <div style={{flex:1,overflowY:'auto',minHeight:0}}>
              {/* 1 · the request and its notes come first */}
              <section className="le-psec">
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'var(--space-2-5)',marginBottom:'var(--space-3)'}}>
                  <h3 className="eyebrow" style={{margin:0}}>Request {item.id}</h3>
                  <span style={{display:'inline-flex',alignItems:'center',gap:'var(--space-1-5)'}}>
                    {item.hold ? <LePill m={LE_HOLD[item.hold]}/> : <LeStatus r={item}/>}
                    {!item.hold && item.stage!=='complete' && !isTranslator && (
                      <LeMenu label="Request actions" width={220}
                        button={({props})=><button {...props} className="btn btn-ghost btn-icon btn-sm" aria-label="More actions for this request"><Icon name="dots-vertical" size={17}/></button>}
                        items={[['clock','Place on hold…',null,()=>setHolding('on_hold')], ['x','Cancel request…',null,()=>setHolding('cancelled'),true]]}/>
                    )}
                  </span>
                </div>
                {holding && (
                  <div className="le-note" style={{marginTop:0,marginBottom:'var(--space-4)',background:holding==='cancelled'?'var(--destructive-subtle)':'var(--warning-subtle)',borderColor:'transparent'}}>
                    <label htmlFor="le-reason" style={{display:'block',fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',marginBottom:'var(--space-1-5)'}}>{holding==='cancelled'?'Why cancel this request?':'Why put this on hold?'} <span className="muted" style={{fontWeight:'var(--weight-regular)'}}>(optional)</span></label>
                    <input id="le-reason" autoFocus value={reason} onChange={e=>setReason(e.target.value)} placeholder={holding==='cancelled'?'e.g. duplicate request':'e.g. waiting on cleaner audio'}
                      style={{width:'100%',height:32,borderRadius:6,border:'1px solid var(--border-strong)',padding:'0 var(--space-2-5)',fontSize:'var(--text-sm)',fontFamily:'inherit',marginBottom:'var(--space-2-5)',background:'#fff'}}/>
                    <div style={{display:'flex',justifyContent:'flex-end',gap:'var(--space-2)'}}>
                      <button className="btn btn-sm btn-secondary" onClick={()=>{setHolding(null);setReason('');}}>Keep request</button>
                      <button className={'btn btn-sm '+(holding==='cancelled'?'btn-danger':'btn-primary')} onClick={hold}>{holding==='cancelled'?'Cancel request':'Place on hold'}</button>
                    </div>
                  </div>
                )}
                <dl className="le-rows">
                  <dt>Type</dt><dd>{TR_TYPES[item.rtype].label}{item.rtype!=='interpretation'?' · '+item.kind:''}</dd>
                  <dt>Languages</dt><dd><b>{leLangPair(item)}</b></dd>
                  <dt>Team</dt><dd>{item.lang} team</dd>
                  <dt>Priority</dt><dd><span style={{display:'inline-flex',alignItems:'center',gap:'var(--space-2)',flexWrap:'wrap'}}><TrPill map={TR_PRIORITY} k={item.priority}/>
                    {item.dueAt && <span>due <b>{LE_DATE(item.dueAt)}</b> <span style={{color:due.tone}}>{due.label.replace('Due ','').replace('in ','in ')}</span></span>}</span></dd>
                  {item.rtype==='interpretation' && item.session ? (
                    <React.Fragment>
                      <dt>Session</dt><dd>{item.session.mode} · {LE_DATE(item.session.when)}, {new Date(item.session.when).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})} · {item.session.duration} min</dd>
                      <dt>Where</dt><dd>{item.session.where||'Not set yet'}</dd>
                    </React.Fragment>
                  ) : (
                    <React.Fragment><dt>Scope</dt><dd>{leUnits(item).type==='time'?'Whole file ('+leClock(leUnits(item).total)+')':'All '+leTotalLabel(item)}</dd></React.Fragment>
                  )}
                  {item.rtype!=='interpretation' && <React.Fragment><dt>Marked</dt><dd style={{color:'var(--success-foreground)'}}>Valuable</dd></React.Fragment>}
                  <dt>Case</dt><dd>{item.caseId}</dd>
                  <dt>Requested</dt><dd>{item.from} · {leAgo(item.createdAt)}</dd>
                </dl>
                {item.note && (
                  <div className="le-note">
                    <div className="muted" style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',marginBottom:'var(--space-1)'}}>Note from {item.from}</div>
                    <div style={{fontSize:'var(--text-base)',lineHeight:1.5}}>{item.note}</div>
                  </div>
                )}
                {item.hold && (
                  <div className="le-note" style={{background:LE_HOLD[item.hold].tint,borderColor:'transparent'}}>
                    <div style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',marginBottom:'var(--space-1)',color:LE_HOLD[item.hold].color}}>{LE_HOLD[item.hold].label} {leAgo(item.heldAt).toLowerCase()}</div>
                    <div style={{fontSize:'var(--text-base)',lineHeight:1.5,marginBottom:'var(--space-2-5)'}}>{item.holdReason||'No reason given.'}</div>
                    <button className="btn btn-secondary btn-sm" onClick={reopen}><Icon name="undo" size={13}/>Reopen</button>
                  </div>
                )}
              </section>

              {/* 2 · then assignment */}
              {!item.hold && item.stage!=='complete' && (
                <section className="le-psec">
                  <h3 className="eyebrow" style={{margin:'0 0 var(--space-1)'}}>{item.tasks.length ? (item.tasks.length>1?'Tasks':'Assignment') : leAssignTitle(item.rtype)}</h3>
                  {!item.tasks.length && <p className="muted" style={{fontSize:'var(--text-sm)',margin:'0 0 var(--space-3-5)',lineHeight:1.5}}>{leAssignHelp(item)}</p>}
                  {item.tasks.length===1 && (
                    <ol aria-label="Workflow stages" style={{display:'flex',listStyle:'none',margin:'var(--space-3) 0 var(--space-4)',padding:0}}>
                      {leStages(item.rtype).map((s,n,all)=>{
                        const si = all.findIndex(x=>x.id===item.stage);
                        const done=n<si, cur=n===si;
                        return (
                          <li key={s.id} aria-current={cur?'step':undefined} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:'var(--space-1-5)',position:'relative'}}>
                            {n>0 && <span aria-hidden="true" style={{position:'absolute',zIndex:0,top:10,left:'calc(-50% + 15px)',right:'calc(50% + 15px)',height:2,borderRadius:1,background:n<=si?'var(--primary)':'var(--border)'}}></span>}
                            <span style={{position:'relative',zIndex:1,boxSizing:'border-box',flex:'none',width:22,height:22,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',
                              background:done?'var(--primary)':'#fff',border:'2px solid '+(cur?'var(--accent)':done?'var(--primary)':'var(--border-strong)'),color:'#fff'}}>
                              {done ? <Icon name="check" size={12} sw={3}/> : cur ? <span style={{width:8,height:8,borderRadius:'50%',background:'var(--accent)'}}></span> : null}
                            </span>
                            <span style={{fontSize:'var(--text-xs)',fontWeight:cur?600:500,color:cur?'var(--accent)':done?'var(--foreground)':'var(--muted-foreground)'}}>{s.label}</span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  {item.tasks.length>1 && <div className="muted" style={{fontSize:'var(--text-sm)',margin:'0 0 var(--space-3)'}}>{item.tasks.length} tasks · {item.tasks.filter(t=>t.stage==='complete').length} complete</div>}
                  <LeAssignment item={item} items={items} role={role} flash={flash} onBack={onBack}/>
                </section>
              )}
              {item.stage==='complete' && item.tasks.length>0 && (
                <section className="le-psec">
                  <h3 className="eyebrow" style={{margin:'0 0 var(--space-2-5)'}}>{item.tasks.length>1?'Tasks':'Done by'}</h3>
                  <div style={{display:'flex',flexDirection:'column',gap:'var(--space-1-5)'}}>
                    {item.tasks.map(t=><div key={t.n} style={{display:'flex',alignItems:'center',gap:'var(--space-2)',fontSize:'var(--text-sm)'}}><Icon name="check_circle" size={15} style={{color:'var(--success-foreground)'}}/>{item.tasks.length>1?'Task '+t.n+' · '+leRange(item,t.start,t.end):'Whole file'}<span style={{flex:1}}></span>{(t.assignee||t.qc) && LE_TEAM_BY_ID[t.assignee||t.qc].name}</div>)}
                  </div>
                </section>
              )}

              {/* 3 · history */}
              <section className="le-psec">
                <h3 className="eyebrow" style={{margin:'0 0 var(--space-3)'}}>History</h3>
                <ol style={{listStyle:'none',margin:0,padding:0,display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>
                  {[...(item.history||[])].reverse().map((h,n)=>(
                    <li key={n} style={{display:'flex',gap:'var(--space-2-5)',fontSize:'var(--text-sm)'}}>
                      <span style={{width:7,height:7,borderRadius:'50%',background:'var(--border-strong)',marginTop:'var(--space-1-5)',flex:'none'}}></span>
                      <span style={{flex:1}}>{h.what}<span className="muted"> · {(LE_TEAM_BY_ID[h.who]||{}).name||'—'} · {leAgo(h.t)}</span></span>
                    </li>
                  ))}
                  <li style={{display:'flex',gap:'var(--space-2-5)',fontSize:'var(--text-sm)'}}>
                    <span style={{width:7,height:7,borderRadius:'50%',background:'var(--border-strong)',marginTop:'var(--space-1-5)',flex:'none'}}></span>
                    <span style={{flex:1}}>{item.rtype==='interpretation'?'Requested an interpreter':'Marked valuable and sent'} to the {item.lang} team<span className="muted"> · {item.from} · {leAgo(item.createdAt)}</span></span>
                  </li>
                </ol>
              </section>
            </div>
          </aside>
        )}
        {item.rtype==='interpretation' ? <LeSessionPanel item={item} showList={showList} setShowList={setShowList}/> : (
          <div style={{flex:1,minWidth:0,display:'flex',padding:'var(--space-3)',background:'var(--background)'}}>
            <div className="card" style={{flex:1,minWidth:0,display:'flex',flexDirection:'column',overflow:'hidden',padding:0}}>
              {/* file header, as in the search-results viewer */}
              <div style={{padding:'var(--space-3-5) var(--space-5)',borderBottom:'1px solid var(--border)'}}>
                <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',display:'flex',minWidth:0}}><LeFileName name={item.title}/></div>
                <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>Case {item.caseId} › {item.kind} · {leTotalLabel(item)}</div>
              </div>
              <div style={{flex:1,display:'flex',minHeight:0}}>
                <RxViewer r={r} q="" showList={showList} setShowList={setShowList} showDetails={showDetails} setShowDetails={setShowDetails} req={reqStub} plainOriginal/>
                {showDetails
                  ? <RxDetails r={r} q="" status="valuable" val={null} history={[]} flags={[]} fmap={{}} tab={tab} setTab={setTab} extraTabs={leTermTabs}/>
                  : <DetailsRail tab={tab} onPick={t=>{ setTab(t); setShowDetails(true); }} extraTabs={leTermTabs}/>}
              </div>
            </div>
          </div>)}
    </div>
  );
}

// a button that opens a menu — thin adapter over the shared Menu (D-029). items: [icon, label, description, fn, danger] or 'sep'
function LeMenu({button, label, items, width=260, align='right'}){
  return <Menu label={label} width={width} align={align==='right'?'end':'start'} trigger={button}
    items={items.map(it=> it==='sep' ? 'sep' : ({icon:it[0], label:it[1], description:it[2]||undefined, onSelect:it[3], danger:!!it[4]}))}/>;
}

// language tools, reachable from the workspace header
function LeToolsMenu({setPage, openTool}){
  return (
    <LeMenu label="Language tools" width={290}
      button={({props})=><button {...props} className="btn btn-secondary"><Icon name="translate" size={15}/>Language tools<Icon name="chevron_down" size={14}/></button>}
      items={[
        ['translate','Transversion','Translate your own file or digitise handwriting', ()=>openTool('transversion')],
        ['book','Term base','Shared names, terms and approved translations', ()=>setPage('termbase')],
        ['grid','All tools','Everything in the Tools catalogue', ()=>setPage('tools')],
      ]}/>
  );
}

// ---------- workspace ----------
function LE2Workspace({setPage, flash, role}){
  const items = useLeItems();
  const [openId,setOpenId] = React.useState(()=>{ const v=window.__le2Open; window.__le2Open=null; return v||null; });
  const [drawer,setDrawer] = React.useState(null);  // 'archive' | 'team'
  const [creating,setCreating] = React.useState(false);
  const [tool,setTool] = React.useState(null);   // a language tool opened from here
  const [seenAt,setSeenAt] = React.useState(()=>{ try{ return +localStorage.getItem(LE_SEEN_KEY) || Date.now()-30*H; }catch(e){ return Date.now()-30*H; } });
  React.useEffect(()=>{
    const t=()=>setDrawer('team'); window.addEventListener('le2:team',t);
    const o=()=>{ if(window.__le2Open){ setOpenId(window.__le2Open); window.__le2Open=null; } }; window.addEventListener('le2:open',o);
    // leaving the page counts as a visit
    return ()=>{ window.removeEventListener('le2:team',t); window.removeEventListener('le2:open',o); try{ localStorage.setItem(LE_SEEN_KEY, String(Date.now())); }catch(e){} };
  },[]);
  // switching between the queue and a request starts at the top, so the header is never left half under the nav
  React.useEffect(()=>{ window.scrollTo(0,0); requestAnimationFrame(()=>window.scrollTo(0,0)); },[openId]);
  function markSeen(){ const n=Date.now(); setSeenAt(n); try{ localStorage.setItem(LE_SEEN_KEY,String(n)); }catch(e){} }
  const item = openId && items.find(i=>i.id===openId);
  const archived = items.filter(i=>i.hold || i.stage==='complete').length;

  const actions = (
    <React.Fragment>
      <button className="btn btn-secondary" onClick={()=>setDrawer('archive')}><Icon name="archive" size={15}/>Archive<span className="muted" style={{fontWeight:'var(--weight-medium)'}}>{archived}</span></button>
      <LeToolsMenu setPage={setPage} openTool={setTool}/>
      <button className="btn btn-secondary" onClick={()=>setDrawer('team')}><Icon name="users" size={15}/>My team<Icon name="chevron_right" size={14}/></button>
      <button className="btn btn-primary" onClick={()=>setCreating(true)}><Icon name="plus" size={16} sw={2.2}/>New request</button>
    </React.Fragment>
  );

  return (
    <div className="rise">
      <PageHeader title="Language Exploitation" setPage={setPage} tourRoot="ws-header" tour="ws-title" tourAction="ws-action"
        crumbs={item ? [{label:'Queue', onClick:()=>setOpenId(null)}, {label:item.id}] : [{label:'Queue'}]}
        wide={!!item} action={actions}/>
      {item
        ? <LeDetail item={item} items={items} role={role} onBack={()=>setOpenId(null)} flash={flash}/>
        : <LeQueue items={items} role={role} onOpen={setOpenId} seenAt={seenAt} markSeen={markSeen} flash={flash}/>}
      {drawer==='archive' && <LeArchive items={items} onClose={()=>setDrawer(null)} onOpen={id=>{ setDrawer(null); setOpenId(id); }} flash={flash}/>}
      {drawer==='team' && <LeTeam items={items} onClose={()=>setDrawer(null)}/>}
      {tool==='transversion' && <TransversionModal onClose={()=>setTool(null)} flash={flash}/>}
      {creating && <SendToTranslatorModal source={{key:'manual:'+Date.now(), kind:'Document', title:'', caseId:'22-1187'}}
        onClose={()=>setCreating(false)} onSent={r=>{ setCreating(false); flash&&flash('Request '+r.id+' added to the queue'); }}/>}
    </div>
  );
}
function leOpenRequest(id, setPage){
  window.__le2Open = id || null;
  (setPage || window.__setPage)('le2');
  setTimeout(()=>window.dispatchEvent(new CustomEvent('le2:open')),0);
}

// dashboard panel for the Translation Manager role
function LeAssignPanel({setPage}){
  const items = useLeItems();
  const un = items.filter(i=>i.need).sort((a,b)=>LE_PRI_ORDER[a.priority]-LE_PRI_ORDER[b.priority] || (a.dueAt||9e15)-(b.dueAt||9e15));
  const open = id=>leOpenRequest(id, setPage);
  return (
    <div className="card" style={{overflow:'hidden',marginBottom:'var(--space-5)'}}>
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-3-5) var(--space-5)',borderBottom:'1px solid var(--border)'}}>
        <span style={{width:34,height:34,borderRadius:9,background:'var(--primary-tint)',color:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="translate" size={17}/></span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)'}}>Needs assignment</div>
          <div className="muted" style={{fontSize:'var(--text-sm)'}}>{un.length} request{un.length===1?'':'s'} waiting for someone to be assigned</div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={()=>open(null)}>Open queue<Icon name="arrow_right" size={14}/></button>
      </div>
      {un.slice(0,4).map(i=>{ const d=leDue(i); return (
        <div key={i.id} style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-3) var(--space-5)',borderBottom:'1px solid var(--border)'}}>
          <LeTypeIcon rt={i.rtype} size={30}/>
          <div style={{flex:1,minWidth:0}}>
            <button className="le-title" onClick={()=>open(i.id)} title={i.title}><LeFileName name={i.title} file={i.rtype!=='interpretation'}/></button>
            <div className="muted" style={{fontSize:'var(--text-xs)'}}>{i.lang} team · {leTotalLabel(i)} · from {i.from}</div>
          </div>
          <LeStatus r={i}/>
          <TrPill map={TR_PRIORITY} k={i.priority}/>
          <span style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-medium)',color:d.tone,width:90,textAlign:'right'}}>{d.label}</span>
          <button className="btn btn-sm btn-primary" onClick={()=>open(i.id)}>Assign</button>
        </div>
      ); })}
      {un.length===0 && <div className="muted" style={{padding:'var(--space-5) var(--space-5)',fontSize:'var(--text-sm)'}}>Everything is assigned.</div>}
    </div>
  );
}

// ---------- tasks on the Tasks page and in My tasks ----------
// every task someone is working on becomes a card in a "Translation" workflow
function leTaskCards(items){
  const out = [];
  items.forEach(r=>{
    if(r.hold) return;
    r.tasks.forEach(t=>{
      const who = leTaskOwner(t) || (t.stage==='complete' ? t.assignee : null);
      if(!who) return;
      const due = leDue(r), soon = r.dueAt && r.dueAt-Date.now()<D;
      const st = LE_STEP_BY_STAGE[t.stage];
      const w = ['translation','scheduled','session','notes'].includes(t.stage) ? 'work' : t.stage;
      out.push({ id:r.id+'·'+t.n, le:true, req:r.id, wf:'translation', w, g:t.stage==='complete'?'done':'in_progress',
        title:r.title+(r.tasks.length>1?' — '+leRange(r,t.start,t.end):''),
        desc:TR_TYPES[r.rtype].label+' · '+leIn(t.stage, r.rtype)+(r.tasks.length>1?' · Task '+t.n+' of '+r.tasks.length:''),
        who, pri:r.priority==='flash'?'urgent':r.priority==='priority'?'high':null, due:t.stage==='complete'?'':due.label.replace('Due in ','in '),
        tone:soon&&t.stage!=='complete'?'today':null, done:t.stage==='complete', doneDate:t.completedAt?leAgo(t.completedAt):'', mine:who==='tyler' });
    });
  });
  return out;
}
function useLeTaskCards(){ const items = useLeItems(); return React.useMemo(()=>leTaskCards(items),[items]); }
if(typeof WF!=='undefined' && !WF.translation){
  WF.translation = {label:'Language requests', icon:'ws_language', color:'var(--primary)', tint:'var(--primary-tint)',
    cols:[{id:'work',label:'Translation'},{id:'qc',label:'QC'},{id:'format',label:'Formatting'},{id:'complete',label:'Complete',tail:true}]};
  if(typeof WF_ORDER!=='undefined' && Array.isArray(WF_ORDER)) WF_ORDER.push('translation');
}

Object.assign(window, { LE2Workspace, LeAssignPanel, useLeItems, useLeTaskCards, leOpenRequest, LE_TEAM });
