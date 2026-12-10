// data.jsx — sample data for IMIN
// names in the app read "First L." — the full name is kept on .full for the person card
function shortName(full){
  const parts = String(full||'').trim().split(/\s+/).filter(Boolean);
  if(parts.length<2) return parts[0]||'';
  const last = parts[parts.length-1];
  return parts[0]+' '+last[0].toUpperCase()+'.';
}
const PEOPLE = {
  tyler:  {id:'tyler',  name:'Tyler Chen',     initials:'TC', color:'var(--accent)', role:'Operations Lead',  dept:'Operations',   status:'online',  location:'San Francisco, CA', tz:'PT · UTC−7',  email:'tyler.chen@imin.team',    phone:'+1 (415) 555‑0142', joined:'Mar 2021', mgr:null,    bio:'Runs production operations and keeps the content pipeline moving end to end.'},
  maya:   {id:'maya',   name:'Maya Okafor',    initials:'MO', color:'var(--primary)', role:'Senior Editor',    dept:'Editorial',    status:'online',  location:'Brooklyn, NY',      tz:'ET · UTC−4',  email:'maya.okafor@imin.team',   phone:'+1 (917) 555‑0188', joined:'Aug 2021', mgr:'lena',  bio:'Leads long-form edits and house style across every published asset.'},
  diego:  {id:'diego',  name:'Diego Ramírez',  initials:'DR', color:'var(--primary)', role:'Motion Designer',  dept:'Creative',     status:'away',    location:'Austin, TX',        tz:'CT · UTC−5',  email:'diego.ramirez@imin.team', phone:'+1 (512) 555‑0119', joined:'Jan 2022', mgr:'lena',  bio:'Builds motion systems, title sequences and the studio’s animation language.'},
  priya:  {id:'priya',  name:'Priya Nair',     initials:'PN', color:'var(--primary)', role:'Localization Lead',dept:'Localization', status:'offline', location:'London, UK',        tz:'BST · UTC+1', email:'priya.nair@imin.team',    phone:'+44 20 7946 0312',  joined:'May 2022', mgr:'tyler', bio:'Adapts campaigns for EU markets and owns the localization QA loop.'},
  sam:    {id:'sam',    name:'Sam Whitfield',  initials:'SW', color:'var(--primary)', role:'Account Manager',  dept:'Accounts',     status:'online',  location:'Chicago, IL',       tz:'CT · UTC−5',  email:'sam.whitfield@imin.team', phone:'+1 (312) 555‑0167', joined:'Feb 2021', mgr:'tyler', bio:'Primary client liaison; manages clearance, approvals and delivery timelines.'},
  lena:   {id:'lena',   name:'Lena Brandt',    initials:'LB', color:'var(--primary)', role:'Creative Director',dept:'Creative',     status:'online',  location:'Los Angeles, CA',   tz:'PT · UTC−7',  email:'lena.brandt@imin.team',   phone:'+1 (213) 555‑0104', joined:'Nov 2020', mgr:null,    bio:'Sets the creative direction and signs off on every brand-facing deliverable.'},
  noah:   {id:'noah',   name:'Noah Kim',       initials:'NK', color:'var(--primary)', role:'Copywriter',       dept:'Editorial',    status:'away',    location:'Denver, CO',        tz:'MT · UTC−6',  email:'noah.kim@imin.team',      phone:'+1 (720) 555‑0153', joined:'Jun 2022', mgr:'maya',  bio:'Writes campaign, web and product copy with a sharp, conversational voice.'},
  aria:   {id:'aria',   name:'Aria Volkov',    initials:'AV', color:'var(--primary)', role:'QA Reviewer',      dept:'Quality',      status:'online',  location:'Toronto, CA',       tz:'ET · UTC−4',  email:'aria.volkov@imin.team',   phone:'+1 (416) 555‑0176', joined:'Sep 2022', mgr:'tyler', bio:'Final-pass QA on accessibility, accuracy and release readiness.'},
};
Object.values(PEOPLE).forEach(p=>{ if(p&&p.name){ p.full=p.full||p.name; p.name=shortName(p.full); } });

const PL = Object.values(PEOPLE);
const PERSON_STATUS = {
  online:  {label:'Online',  color:'var(--success)'},
  away:    {label:'Away',    color:'var(--brand-gold)'},
  offline: {label:'Offline', color:'var(--muted-foreground)'},
};

// ---- CRM layer: each person is a tracked working relationship ----
const REL_STATUS = {
  active:   {label:'Active',      color:'var(--success-foreground)', tint:'var(--success-subtle)'},
  renewal:  {label:'Renewal due', color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  prospect: {label:'Prospect',    color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  lapsed:   {label:'Lapsed',      color:'var(--secondary-foreground)', tint:'var(--secondary)'},
};
const _CRM = {
  tyler: {relType:'Staff',      company:'IMIN — Operations', rel:'active',  owner:null,    value:null,      contractEnd:null,         since:'2021', lastMet:'Jun 5', next:'Jun 8',  meetings:18},
  maya:  {relType:'Contractor', company:'Okafor Editorial',  rel:'renewal', owner:'sam',   value:'$96k/yr', contractEnd:'2026-06-30', since:'2021', lastMet:'Jun 2', next:'Jun 9',  meetings:31},
  diego: {relType:'Freelance',  company:'Ramírez Motion',    rel:'active',  owner:'lena',  value:'$72k/yr', contractEnd:'2026-12-15', since:'2022', lastMet:'May 28',next:'Jun 11', meetings:24},
  priya: {relType:'Agency',     company:'Nair Localization', rel:'active',  owner:'tyler', value:'£40k/yr', contractEnd:'2026-09-01', since:'2022', lastMet:'May 20',next:'Jun 14', meetings:16},
  sam:   {relType:'Staff',      company:'IMIN — Accounts',   rel:'active',  owner:null,    value:null,      contractEnd:null,         since:'2021', lastMet:'Jun 4', next:'Jun 8',  meetings:22},
  lena:  {relType:'Staff',      company:'IMIN — Creative',   rel:'active',  owner:null,    value:null,      contractEnd:null,         since:'2020', lastMet:'Jun 3', next:'Jun 10', meetings:29},
  noah:  {relType:'Freelance',  company:'Kim Copywriting',   rel:'renewal', owner:'maya',  value:'$60k/yr', contractEnd:'2026-06-20', since:'2022', lastMet:'May 30',next:'Jun 12', meetings:14},
  aria:  {relType:'Vendor',     company:'Volkov QA Labs',    rel:'active',  owner:'tyler', value:'$54k/yr', contractEnd:'2026-11-01', since:'2022', lastMet:'May 26',next:'Jun 16', meetings:11},
};
Object.keys(_CRM).forEach(k=>Object.assign(PEOPLE[k], _CRM[k]));
// "today" anchor for the prototype is Jun 6, 2026
function daysUntil(iso){ if(!iso) return null; return Math.round((new Date(iso) - new Date('2026-06-06'))/86400000); }

const TAGS = {
  campaign:{label:'Campaign', color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  video:   {label:'Video',    color:'var(--secondary-foreground)', tint:'var(--secondary)'},
  social:  {label:'Social',   color:'var(--info-fg)', tint:'var(--info-subtle)'},
  brand:   {label:'Brand',    color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  web:     {label:'Web',      color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  print:   {label:'Print',    color:'var(--success-foreground)', tint:'var(--success-subtle)'},
  legal:   {label:'Legal',    color:'var(--destructive-hover)', tint:'var(--destructive-subtle)'},
  loc:     {label:'Localize', color:'var(--success-foreground)', tint:'var(--success-subtle)'},
};

const STATUS = {
  backlog:    {label:'Backlog',     color:'var(--secondary-foreground)', tint:'var(--secondary)'},
  in_progress:{label:'In Progress', color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  review:     {label:'In Review',   color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  complete:   {label:'Complete',    color:'var(--success-foreground)', tint:'var(--success-subtle)'},
};
const PRIORITY = {
  urgent:{label:'Urgent', color:'var(--destructive)'},
  high:  {label:'High',   color:'var(--brand-gold)'},
  med:   {label:'Medium', color:'var(--accent)'},
  low:   {label:'Low',    color:'var(--muted-foreground)'},
};

const COLUMNS = [
  {id:'backlog', label:'Backlog'},
  {id:'in_progress', label:'In Progress'},
  {id:'review', label:'Review'},
  {id:'complete', label:'Complete'},
];

// due dates relative to "today" June 5 2026
function mk(id, file, col, due, tags, who, pri, opts={}){
  return {id, file, col, due, tags, assignees:who, priority:pri,
    comments:opts.c||0, attachments:opts.a||0, workspace:opts.ws||'Content',
    desc:opts.desc||'', updates:opts.updates||0, ...opts};
}
const TASKS = [
  mk('T-204','Q3 Brand Campaign — Hero Cut.mp4','in_progress','Jun 6',['campaign','video'],['diego','lena'],'urgent',{c:8,a:3,desc:'Final hero edit for the Q3 launch. Color grade approved; awaiting motion title pass.'}),
  mk('T-198','Acme Rebrand — Style Guide.pdf','review','Jun 5',['brand','print'],['lena','maya'],'high',{c:4,a:2,desc:'Full visual identity guidelines. Needs creative director sign-off before client delivery.'}),
  mk('T-211','Spring Social — Reel Pack (12).zip','in_progress','Jun 9',['social','video'],['noah','diego'],'med',{c:2,a:12,desc:'Twelve short-form reels for the spring push across IG + TikTok.'}),
  mk('T-187','Landing Page — Pricing Refresh','review','Jun 4',['web'],['noah'],'high',{c:6,a:1,desc:'Copy + layout refresh for the pricing page experiment.'}),
  mk('T-220','FR/DE Localization — Launch Email','backlog','Jun 12',['loc','campaign'],['priya'],'med',{c:1,a:0,desc:'Translate and adapt the launch email for French and German markets.'}),
  mk('T-176','Investor Deck — Visual Polish','complete','Jun 2',['brand','print'],['lena','sam'],'med',{c:11,a:5,desc:'Series B narrative deck refinement.'}),
  mk('T-215','Trademark Clearance — “Northwind”','backlog','Jun 14',['legal'],['sam'],'high',{c:0,a:1,ws:'Requests',desc:'Clearance check for the proposed product name ahead of filing.'}),
  mk('T-201','Homepage Hero — Variant Test','in_progress','Jun 8',['web','campaign'],['noah','priya'],'low',{c:3,a:2,desc:'A/B variant of homepage hero messaging.'}),
  mk('T-193','Podcast Series — Cover Art','review','Jun 7',['brand','social'],['diego'],'med',{c:5,a:4,desc:'Cover art system for the new 8-episode series.'}),
  mk('T-184','Annual Report — Infographics','complete','Jun 1',['print','brand'],['maya','aria'],'low',{c:9,a:6,desc:'Data visualizations for the FY annual report.'}),
  mk('T-222','Accessibility Audit — Web App','backlog','Jun 16',['web','legal'],['aria'],'med',{c:0,a:0,desc:'WCAG 2.2 AA audit pass on the marketing site.'}),
  mk('T-209','Holiday Teaser — Storyboard','in_progress','Jun 10',['video','campaign'],['lena','diego'],'high',{c:2,a:3,desc:'Storyboard for the 30s holiday teaser spot.'}),
  mk('T-167','Press Kit — Photography Set','complete','May 30',['brand'],['sam','maya'],'low',{c:7,a:18,desc:'Curated press photography and bios.'}),
  mk('T-218','Newsletter Template — Modular','backlog','Jun 18',['web','social'],['noah'],'low',{c:0,a:0,desc:'Reusable modular newsletter system in the ESP.'}),
];

const REQUESTS = [
  {id:'R-88', name:'“Northwind” Name Clearance',  type:'Clearance', submitted:'Jun 3', status:'In Review', reviewer:'sam',   due:'Jun 9'},
  {id:'R-91', name:'FR/DE Launch Email Copy',      type:'Language',  submitted:'Jun 4', status:'Submitted', reviewer:'priya', due:'Jun 12'},
  {id:'R-84', name:'Q3 Hero Cut — Legal Review',   type:'Review',    submitted:'Jun 2', status:'In Review', reviewer:'aria',  due:'Jun 6'},
  {id:'R-90', name:'Style Guide — Final Approval',  type:'Approval',  submitted:'Jun 3', status:'Approved',  reviewer:'lena',  due:'Jun 5'},
  {id:'R-79', name:'Pricing Page Copy — Sign-off',  type:'Approval',  submitted:'May 31',status:'Completed', reviewer:'tyler', due:'Jun 2'},
  {id:'R-92', name:'Reel Pack — Music Licensing',  type:'Clearance', submitted:'Jun 4', status:'Submitted', reviewer:'sam',   due:'Jun 13'},
  {id:'R-77', name:'Investor Deck — Disclaimer',    type:'Language',  submitted:'May 29',status:'Rejected',  reviewer:'aria',  due:'Jun 1'},
];
const REQ_STATUS = {
  'Submitted':{color:'var(--muted-foreground)', tint:'var(--secondary)'},
  'In Review':{color:'var(--brand-gold)', tint:'var(--warning-subtle)'},
  'Approved': {color:'var(--success)', tint:'var(--success-subtle)'},
  'Rejected': {color:'var(--destructive)', tint:'var(--destructive-subtle)'},
  'Completed':{color:'var(--accent)', tint:'var(--accent-subtle)'},
};
const REQ_TYPE = {
  'Language': 'var(--success)','Review':'var(--accent)','Approval':'var(--secondary-foreground)','Clearance':'var(--brand-gold)'
};

const ACTIVITY = [
  {who:'lena',  verb:'approved', what:'Style Guide — Final Approval', kind:'approval', t:'12m'},
  {who:'diego', verb:'moved',    what:'Q3 Brand Campaign — Hero Cut to In Progress', kind:'status', t:'34m'},
  {who:'aria',  verb:'completed review on', what:'Annual Report — Infographics', kind:'review', t:'1h'},
  {who:'noah',  verb:'commented on', what:'Landing Page — Pricing Refresh', kind:'comment', t:'2h'},
  {who:'sam',   verb:'assigned',  what:'Trademark Clearance — “Northwind” to you', kind:'assign', t:'3h'},
  {who:'maya',  verb:'attached 2 files to', what:'Acme Rebrand — Style Guide', kind:'attach', t:'4h'},
  {who:'priya', verb:'submitted', what:'FR/DE Launch Email Copy request', kind:'request', t:'5h'},
];
const ACT_KIND = {
  approval:{icon:'check', color:'var(--success)', tint:'var(--success-subtle)'},
  status:  {icon:'columns', color:'var(--accent)', tint:'var(--accent-subtle)'},
  review:  {icon:'eye', color:'var(--brand-gold)', tint:'var(--warning-subtle)'},
  comment: {icon:'comment', color:'var(--secondary-foreground)', tint:'var(--secondary)'},
  assign:  {icon:'user', color:'var(--info)', tint:'var(--info-subtle)'},
  attach:  {icon:'paperclip', color:'var(--accent)', tint:'var(--accent-subtle)'},
  request: {icon:'inbox', color:'var(--success)', tint:'var(--success-subtle)'},
};

const KPIS = [
  {label:'Open Tasks',       value:42, delta:+6,  dir:'up',   neutral:true,  accent:'var(--accent)', spark:[28,30,29,33,31,36,38,40,42]},
  {label:'Overdue',          value:5,  delta:-2,  dir:'down', good:true,     accent:'var(--destructive)', spark:[9,8,8,7,7,6,6,5,5]},
  {label:'Completed (wk)',   value:38, delta:+12, dir:'up',   good:true,     accent:'var(--success)', spark:[18,22,21,26,28,30,33,35,38]},
  {label:'Active Projects',  value:14, delta:+1,  dir:'up',   neutral:true,  accent:'var(--secondary-foreground)', spark:[11,12,12,13,12,13,13,14,14]},
  {label:'Awaiting Approval',value:7,  delta:+3,  dir:'up',   bad:true,      accent:'var(--brand-gold)', spark:[3,4,3,5,4,6,5,6,7]},
];

const WORKLOAD = [
  {who:'diego', load:96}, {who:'lena', load:88}, {who:'noah', load:72},
  {who:'maya', load:64}, {who:'priya', load:55}, {who:'aria', load:43}, {who:'sam', load:38},
];

const WORKSPACES = [
  {id:'clearance', name:'Clearance', icon:'ws_clearance', color:'var(--success)', tint:'var(--success-subtle)', active:4,  today:2, desc:'Screen & clear public statements before release'},
  {id:'memos',     name:'Memos',     icon:'ws_memos',     color:'var(--secondary-foreground)', tint:'var(--secondary)', active:11, today:4, desc:'Review, concur & pass memos up the chain'},
  {id:'briefings', name:'Briefing Books', icon:'ws_briefings', color:'var(--brand-gold)', tint:'var(--warning-subtle)', active:6,  today:2, desc:'Build & collate briefing books'},
  {id:'le2',       name:'Language Exploitation', icon:'ws_language', color:'var(--primary)', tint:'var(--primary-tint)', active:9, today:3, desc:'Assign translation requests to linguists who know the language'},
  {id:'knowledge', name:'Knowledge Share', icon:'ws_knowledge', color:'var(--success)', tint:'var(--success-subtle)', active:142, today:9, desc:'Turn what your team knows into shared knowledge'},
  {id:'upload',    name:'Data Upload', icon:'ws_upload', color:'var(--primary)', tint:'var(--primary-tint)', active:5,  today:1, desc:'Intake forms & bring datasets into the ecosystem'},
  {id:'teams',     name:'Teams',     icon:'ws_teams',     color:'var(--info)', tint:'var(--info-subtle)', active:8,  today:2, desc:'People, capacity, availability & leave'},
  {id:'requests',  name:'Requests',  icon:'ws_requests',     color:'var(--accent)', tint:'var(--accent-subtle)', active:12, today:4, desc:'Language, review, approval & clearance'},
  {id:'review',    name:'File Triage', icon:'ws_triage',       color:'var(--success)', tint:'var(--success-subtle)', active:9,  today:3, desc:'Justify valuable files and build packages'},
];
// Content browse/search lives under Explore (top nav), not as a workspace
const CONTENT_WS = {id:'content', name:'Content', icon:'ws_content', color:'var(--accent)', tint:'var(--accent-subtle)', active:38, today:6, desc:'Production tasks, files & content workflows'};

// calendar events for June 2026 (day -> events)
const CAL_EVENTS = {
  4:[{t:'Pricing copy due', tag:'web'}],
  5:[{t:'Style guide sign-off', tag:'brand'},{t:'Hero legal review', tag:'legal'}],
  6:[{t:'Q3 Hero Cut due', tag:'video'}],
  7:[{t:'Podcast cover art', tag:'brand'}],
  8:[{t:'Hero variant test', tag:'web'}],
  9:[{t:'Reel pack delivery', tag:'social'},{t:'Name clearance', tag:'legal'}],
  10:[{t:'Holiday storyboard', tag:'video'}],
  11:[{t:'Diego — PTO', tag:'leave'}],
  12:[{t:'FR/DE email', tag:'loc'},{t:'Diego — PTO', tag:'leave'}],
  14:[{t:'Trademark clearance', tag:'legal'}],
  16:[{t:'A11y audit', tag:'web'}],
  18:[{t:'Newsletter template', tag:'social'}],
  19:[{t:'Maya — PTO', tag:'leave'}],
  23:[{t:'Q3 Campaign launch', tag:'campaign'}],
};

// Content workspace — collections / folders
// buckets hold several folders; files/size roll up from their folders
const BUCKET_VANTAGE = [
  {id:'b1-1', name:'Custodian — R. Hale (CFO)', updated:'Jun 5', files:86, size:'1.4 GB', types:'MSG, XLSX, PDF', owner:'lena'},
  {id:'b1-2', name:'Custodian — M. Okafor (Controller)', updated:'Jun 5', files:64, size:'920 MB', types:'MSG, DOCX', owner:'lena'},
  {id:'b1-3', name:'Finance shared drive', updated:'Jun 4', files:112, size:'3.1 GB', types:'XLSX, PDF, PPTX', owner:'priya'},
  {id:'b1-4', name:'Board portal exports', updated:'Jun 3', files:27, size:'640 MB', types:'PDF, KEY', owner:'sam'},
  {id:'b1-5', name:'Slack — #finance-close', updated:'Jun 2', files:41, size:'18 MB', types:'JSON, PNG', owner:'noah'},
];
const BUCKET_HELIOS = [
  {id:'b2-1', name:'Helios — signed contracts', updated:'Jun 6', files:38, size:'410 MB', types:'PDF, DOCX', owner:'diego'},
  {id:'b2-2', name:'Helios — wire records', updated:'Jun 6', files:52, size:'96 MB', types:'XLSX, CSV, PDF', owner:'maya'},
  {id:'b2-3', name:'Cyprus bank correspondence', updated:'Jun 4', files:23, size:'61 MB', types:'MSG, PDF', owner:'maya'},
  {id:'b2-4', name:'Madrid office — Spanish docs', updated:'Jun 1', files:19, size:'240 MB', types:'PDF, DOCX', owner:'diego'},
];
const sumFiles = list => list.reduce((a,f)=>a+f.files,0);
const FOLDERS = [
  {id:'bk1', name:'Vantage v. Meridian — Production 2', bucket:true, children:BUCKET_VANTAGE, updated:'Jun 5', files:sumFiles(BUCKET_VANTAGE), size:'6.1 GB', types:'MSG, XLSX, PDF', color:'var(--primary)', fav:true, owner:'lena'},
  {id:'bk2', name:'Helios Holdings', bucket:true, children:BUCKET_HELIOS, updated:'Jun 6', files:sumFiles(BUCKET_HELIOS), size:'807 MB', types:'PDF, XLSX, MSG', color:'var(--brand-gold)', fav:false, owner:'maya'},
  {id:'f0', name:'Discovery requests — pending upload', updated:'Jun 6', files:0, size:'0 B', types:'—', color:'var(--neutral-400)', fav:false, owner:'sam'},
  {id:'f1', name:'Q3 Brand Campaign', updated:'Jun 5', files:42, size:'3.8 GB', types:'MP4, AE, PDF', color:'var(--accent)', fav:true,  owner:'lena'},
  {id:'f2', name:'Acme Rebrand', updated:'Jun 4', files:28, size:'1.2 GB', types:'AI, PDF, PNG', color:'var(--brand-gold)', fav:true,  owner:'maya'},
  {id:'f3', name:'Spring Social Pack', updated:'Jun 3', files:64, size:'2.1 GB', types:'MP4, JPG', color:'var(--info)', fav:false, owner:'diego'},
  {id:'f4', name:'Investor Materials', updated:'Jun 2', files:16, size:'240 MB', types:'KEY, PDF', color:'var(--primary)', fav:false, owner:'sam'},
  {id:'f5', name:'Press Kit', updated:'May 30', files:38, size:'4.6 GB', types:'JPG, RAW', color:'var(--success)', fav:true,  owner:'maya'},
  {id:'f6', name:'Web Refresh', updated:'Jun 4', files:22, size:'180 MB', types:'Figma, PNG', color:'var(--accent)', fav:false, owner:'noah'},
  {id:'f7', name:'Holiday Teaser', updated:'Jun 6', files:12, size:'1.9 GB', types:'MP4, AE', color:'var(--secondary-foreground)', fav:false, owner:'diego'},
  {id:'f8', name:'Localization Hub', updated:'Jun 1', files:31, size:'96 MB', types:'DOCX, SRT', color:'var(--success)', fav:false, owner:'priya'},
];
// Devices — phones, laptops, drives & media ingested into the ecosystem
const DEVICE_TYPE = {
  phone:   {label:'Phone',   icon:'phone'},
  laptop:  {label:'Laptop',  icon:'laptop'},
  tablet:  {label:'Tablet',  icon:'tablet'},
  drive:   {label:'Drive',   icon:'harddrive'},
  desktop: {label:'Desktop', icon:'desktop'},
  camera:  {label:'Camera',  icon:'image'},
};
const DEVICE_STATUS = {
  extracted: {label:'Extracted',  color:'var(--success-foreground)', tint:'var(--success-subtle)'},
  processing:{label:'Processing',  color:'var(--accent-hover)', tint:'var(--accent-subtle)'},
  review:    {label:'Needs Review',color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  locked:    {label:'Locked',      color:'var(--destructive-hover)', tint:'var(--destructive-subtle)'},
};
const DEVICES = [
  {id:'d1', name:'iPhone 15 Pro',      type:'phone',  ev:'EV‑2041', imei:'35 693803 561928 4', status:'extracted',  files:4820,  size:'182 GB', cap:'256 GB', used:71, os:'iOS 18.2',          custodian:'sam',   acquired:'Jun 2', last:'4m ago',  loc:'Field Office — Austin', encrypted:true,  serial:'F2LXK9PQ7M', color:'var(--accent)', apps:48, model:'A3102 · Space Black'},
  {id:'d2', name:'MacBook Pro 16"',    type:'laptop', ev:'EV‑2038', imei:'35 209410 447120 9', status:'processing', files:38402, size:'441 GB', cap:'1 TB',   used:43, os:'macOS 15.3 Sequoia', custodian:'diego', acquired:'Jun 4', last:'12m ago', loc:'Studio NAS Intake',     encrypted:true,  serial:'C02XR4HJ1WF', color:'var(--secondary-foreground)', apps:122, model:'M3 Max · 36 GB'},
  {id:'d3', name:'Galaxy S24 Ultra',   type:'phone',  ev:'EV‑2044', imei:'35 304511 902233 6', status:'locked',     files:0,     size:'—',      cap:'512 GB', used:0,  os:'Android 14',         custodian:'priya', acquired:'Jun 5', last:'1h ago',  loc:'Evidence Locker B',     encrypted:true,  serial:'RZ8W21A3PKD', color:'var(--destructive)', apps:0,  model:'SM‑S928 · Titanium'},
  {id:'d4', name:'SanDisk Ultra USB',  type:'drive',  ev:'EV‑2031', imei:'35 921708 118840 2', status:'extracted',  files:1204,  size:'71 GB',  cap:'256 GB', used:28, os:'exFAT',              custodian:'maya',  acquired:'May 30',last:'2h ago',  loc:'Shared Drive Intake',   encrypted:false, serial:'SDX256‑88B2', color:'var(--success)', apps:0,  model:'256 GB · 3.2 Gen 1'},
  {id:'d5', name:'iPad Air (5th gen)', type:'tablet', ev:'EV‑2029', imei:'35 156209 774301 5', status:'extracted',  files:2611,  size:'96 GB',  cap:'128 GB', used:75, os:'iPadOS 17.6',        custodian:'noah',  acquired:'May 28',last:'5h ago',  loc:'Field Office — Denver', encrypted:true,  serial:'DMPVH2K4Q1', color:'var(--accent)', apps:36, model:'A2589 · Wi‑Fi'},
  {id:'d6', name:'Dell Latitude 7440', type:'laptop', ev:'EV‑2025', imei:'35 481207 660199 3', status:'review',     files:51203, size:'612 GB', cap:'1 TB',   used:60, os:'Windows 11 Pro',     custodian:'aria',  acquired:'May 26',last:'1d ago',  loc:'Studio NAS Intake',     encrypted:false, serial:'7K2LMN0093', color:'var(--brand-gold)', apps:204, model:'i7‑1365U · 32 GB'},
  {id:'d7', name:'Seagate Backup HDD', type:'drive',  ev:'EV‑2018', imei:'35 819004 233077 8', status:'extracted',  files:18950, size:'1.8 TB', cap:'4 TB',   used:46, os:'NTFS',               custodian:'lena',  acquired:'May 22',last:'2d ago',  loc:'On‑prem Archive',       encrypted:true,  serial:'NA9F3KX7TT', color:'var(--primary)', apps:0,  model:'4 TB · USB 3.0'},
  {id:'d8', name:'Pixel 8 Pro',        type:'phone',  ev:'EV‑2012', imei:'35 397706 401882 1', status:'extracted',  files:3344,  size:'108 GB', cap:'128 GB', used:84, os:'Android 14',         custodian:'tyler', acquired:'May 20',last:'3d ago',  loc:'Field Office — SF',     encrypted:true,  serial:'GP8P2024XQ', color:'var(--info)', apps:41, model:'GA04..  · Obsidian'},
];

// Topics — thematic lens over content, devices & people
const TOPICS = [
  {id:'t_q3',     name:'Q3 Brand Launch',    desc:'Campaign assets, hero cuts & launch communications',  color:'var(--accent)', icon:'megaphone', items:86,  collections:['f1','f4'],      devices:['d2'],            people:['lena','diego','noah','sam'], updated:'Jun 5', trend:'up'},
  {id:'t_mar',    name:'Maritime Logistics', desc:'Port activity, shipping lanes & convoy intelligence', color:'var(--success)', icon:'globe',     items:412, collections:[],              devices:['d1','d3','d8'],  people:['tyler','sam'],               updated:'Jun 5', trend:'up'},
  {id:'t_field',  name:'Field Operations',   desc:'On‑site captures, seized devices & field reports',    color:'var(--brand-gold)', icon:'pin_loc',   items:218, collections:['f5'],          devices:['d1','d6','d8'],  people:['tyler','aria'],              updated:'Jun 4', trend:'up'},
  {id:'t_social', name:'Social Campaigns',   desc:'Reels, short‑form video & social posts',              color:'var(--info)', icon:'image',     items:64,  collections:['f3'],          devices:['d5'],            people:['diego','noah'],              updated:'Jun 3', trend:'flat'},
  {id:'t_legal',  name:'Legal & Clearance',  desc:'Trademark, licensing & approval sign‑off',            color:'var(--destructive)', icon:'shield',    items:24,  collections:[],              devices:[],                people:['sam','aria'],                updated:'Jun 3', trend:'up'},
  {id:'t_loc',    name:'Localization (EU)',  desc:'FR/DE adaptation & regional quality assurance',       color:'var(--success)', icon:'globe',     items:31,  collections:['f8'],          devices:[],                people:['priya','noah'],              updated:'Jun 1', trend:'flat'},
  {id:'t_img',    name:'Product Imagery',    desc:'Press kit, photography & raw capture sets',           color:'var(--secondary-foreground)', icon:'image',     items:102, collections:['f5','f2'],      devices:['d4'],            people:['maya','diego'],              updated:'May 30',trend:'flat'},
  {id:'t_inv',    name:'Investor Relations', desc:'Decks, financial narrative & board materials',        color:'var(--primary)', icon:'chart',     items:16,  collections:['f4'],          devices:[],                people:['sam','lena'],                updated:'Jun 2', trend:'up'},
];

// derived per-person stats from tasks / folders / workload
function personStats(id){
  const tasks = TASKS.filter(t=>t.assignees.includes(id));
  const active = tasks.filter(t=>t.col!=='complete').length;
  const owned = FOLDERS.filter(f=>f.owner===id);
  const files = owned.reduce((s,f)=>s+f.files,0);
  const devices = DEVICES.filter(d=>d.custodian===id);
  const wl = WORKLOAD.find(w=>w.who===id);
  return {tasks, active, total:tasks.length, owned, files, collections:owned.length,
    devices, load: wl?wl.load:null};
}

Object.assign(window, {
  PEOPLE, PL, PERSON_STATUS, REL_STATUS, daysUntil, TAGS, STATUS, PRIORITY, COLUMNS, TASKS, REQUESTS, REQ_STATUS, REQ_TYPE,
  ACTIVITY, ACT_KIND, KPIS, WORKLOAD, WORKSPACES, CONTENT_WS, CAL_EVENTS, FOLDERS,
  DEVICES, DEVICE_TYPE, DEVICE_STATUS, personStats, TOPICS
});
