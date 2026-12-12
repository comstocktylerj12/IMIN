// portfolio.jsx — "My profile" as a personal portfolio: metrics, archive of finished work,
// every notification. Role-based (the "Viewing as" role). Not live work — that's the dashboard.

// ---------- data: per role ----------
const PF_WEEKS = ['Sep 22','Sep 29','Oct 6','Oct 13','Oct 20','Oct 27','Nov 3','Nov 10','Nov 17','Nov 24','Dec 1','Dec 8'];
const PORTFOLIO = {
  investigator: {
    unit: 'items completed',
    output: [
      {value:'1,284', label:'Files reviewed', icon:'files', color:'var(--cat-blue)'},
      {value:'96', label:'Justifications written', icon:'pen', color:'var(--cat-violet)'},
      {value:'14', label:'Packages released', icon:'archive', color:'var(--cat-teal)'},
      {value:'38', label:'Folders cleared', icon:'folder', color:'var(--cat-amber)'},
    ],
    quality: [
      {value:'91%', label:'Justifications approved first time', note:'Team median 84%', good:true},
      {value:'2.1 days', label:'Average folder turnaround', note:'Team median 2.8 days', good:true},
      {value:'8', label:'Justifications returned', note:'Last 90 days', good:null},
    ],
    trend: [6,9,7,11,8,12,10,14,9,13,15,11],
    archive: [
      {id:'PKG-0398', type:'Package', title:'Meridian transfers — Q2 wires', done:'Dec 4', detail:'12 files · released to Analytics Hub', icon:'archive'},
      {id:'J-2231', type:'Justification', title:'Lyon_office_wire_instructions.eml', done:'Dec 3', detail:'Approved by Lena B. · Type A', icon:'pen'},
      {id:'F-118', type:'Folder', title:'Chen · Finance / 2024', done:'Dec 2', detail:'312 files reviewed · 9 valuable', icon:'folder'},
      {id:'J-2219', type:'Justification', title:'Board_minutes_Mar.pdf', done:'Nov 28', detail:'Approved by Diego R. · Type B', icon:'pen'},
      {id:'PKG-0391', type:'Package', title:'Helios shipping manifests', done:'Nov 26', detail:'7 files · released to Case Manager', icon:'archive'},
      {id:'F-112', type:'Folder', title:'Vasquez · Google Drive / Legal', done:'Nov 21', detail:'188 files reviewed · 4 valuable', icon:'folder'},
      {id:'J-2190', type:'Justification', title:'Cyprus_account_statement.xlsx', done:'Nov 19', detail:'Approved by Lena B. · Type A', icon:'pen'},
      {id:'PKG-0377', type:'Package', title:'Northwind contracts', done:'Nov 12', detail:'5 files · released to Analytics Hub', icon:'archive'},
    ],
  },
  ops: {
    unit: 'decisions made',
    output: [
      {value:'412', label:'Justifications decided', icon:'check_circle', color:'var(--cat-green)'},
      {value:'57', label:'Packages approved', icon:'archive', color:'var(--cat-teal)'},
      {value:'63', label:'Items returned with notes', icon:'undo', color:'var(--cat-amber)'},
      {value:'29', label:'Triage sessions led', icon:'filter', color:'var(--cat-violet)'},
    ],
    quality: [
      {value:'5.2 h', label:'Average time to decision', note:'Target under 8 h', good:true},
      {value:'13%', label:'Return rate', note:'Team median 16%', good:true},
      {value:'0', label:'Decisions reversed', note:'Last 90 days', good:true},
    ],
    trend: [28,31,26,35,30,38,33,41,36,39,44,37],
    archive: [
      {id:'PKG-0398', type:'Package approval', title:'Meridian transfers — Q2 wires', done:'Dec 4', detail:'12 files approved · from Tyler C.', icon:'archive'},
      {id:'J-2231', type:'Justification', title:'Lyon_office_wire_instructions.eml', done:'Dec 3', detail:'Approved · Type A', icon:'check_circle'},
      {id:'J-2228', type:'Justification', title:'Expense_report_Oct.pdf', done:'Dec 3', detail:'Returned · needs a source', icon:'undo'},
      {id:'T-077', type:'File Triage', title:'Vasquez collection — first pass', done:'Dec 1', detail:'240 files · 31 kept', icon:'filter'},
      {id:'PKG-0391', type:'Package approval', title:'Helios shipping manifests', done:'Nov 26', detail:'7 files approved', icon:'archive'},
      {id:'J-2190', type:'Justification', title:'Cyprus_account_statement.xlsx', done:'Nov 19', detail:'Approved · Type A', icon:'check_circle'},
    ],
  },
  translator: {
    unit: 'requests completed',
    output: [
      {value:'142', label:'Requests completed', icon:'translate', color:'var(--cat-blue)'},
      {value:'318k', label:'Words translated', icon:'file', color:'var(--cat-violet)'},
      {value:'61', label:'QC reviews', icon:'check_circle', color:'var(--cat-green)'},
      {value:'4', label:'Languages', icon:'globe', color:'var(--cat-teal)'},
    ],
    quality: [
      {value:'96%', label:'Delivered on time', note:'Team median 89%', good:true},
      {value:'1.4 days', label:'Average turnaround', note:'Team median 2.0 days', good:true},
      {value:'3', label:'Sent back for corrections', note:'Last 90 days', good:null},
    ],
    trend: [9,11,8,12,10,13,11,9,14,12,15,13],
    archive: [
      {id:'LR-4402', type:'QC review', title:'Intercepted_call_0412.m4a', done:'Dec 5', detail:'Spanish → English · transcript checked', icon:'check_circle'},
      {id:'LR-4391', type:'Translation', title:'FR/DE Launch Email Copy', done:'Dec 4', detail:'French → English · 1,240 words', icon:'translate'},
      {id:'LR-4377', type:'Transcription', title:'Voice_note_villa.ogg', done:'Dec 2', detail:'Arabic · 6 min', icon:'audio'},
      {id:'LR-4350', type:'QC review', title:'Handwritten_note_Marbella_scan.jpg', done:'Nov 27', detail:'Spanish → English', icon:'check_circle'},
      {id:'LR-4322', type:'Translation', title:'Contrato_arrendamiento.pdf', done:'Nov 22', detail:'Spanish → English · 3,980 words', icon:'translate'},
    ],
  },
  tmanager: {
    unit: 'requests closed',
    output: [
      {value:'486', label:'Requests assigned', icon:'user_plus', color:'var(--cat-blue)'},
      {value:'471', label:'Requests closed', icon:'check_circle', color:'var(--cat-green)'},
      {value:'9', label:'Linguists managed', icon:'users', color:'var(--cat-violet)'},
      {value:'11', label:'Languages covered', icon:'globe', color:'var(--cat-teal)'},
    ],
    quality: [
      {value:'92%', label:'On-time delivery (team)', note:'Target 90%', good:true},
      {value:'3.1 h', label:'Average time to assign', note:'Target under 4 h', good:true},
      {value:'4', label:'Escalations', note:'Last 90 days', good:null},
    ],
    trend: [34,38,36,41,39,44,40,46,43,45,49,47],
    archive: [
      {id:'LR-4402', type:'Closed', title:'Intercepted_call_0412.m4a', done:'Dec 5', detail:'QC by Priya N. · on time', icon:'check_circle'},
      {id:'LR-4391', type:'Closed', title:'FR/DE Launch Email Copy', done:'Dec 4', detail:'Translated by Priya N. · on time', icon:'check_circle'},
      {id:'LR-4385', type:'Escalation', title:'Pashto audio — no linguist available', done:'Dec 3', detail:'Resolved via partner agency', icon:'flag'},
      {id:'LR-4377', type:'Closed', title:'Voice_note_villa.ogg', done:'Dec 2', detail:'Transcribed by Noah K. · 1 day late', icon:'check_circle'},
    ],
  },
};
// every notification, newest first (the bell shows only the latest five)
const PF_NOTIFS = [
  ...ACTIVITY.map((a,i)=>({...a, day:i<4?'Today':'Yesterday'})),
  {who:'lena', verb:'approved your package', what:'PKG-0398 · Meridian transfers', kind:'approval', t:'Dec 4', day:'Earlier'},
  {who:'diego', verb:'returned', what:'Expense_report_Oct.pdf — needs a source', kind:'status', t:'Dec 3', day:'Earlier'},
  {who:'priya', verb:'completed your language request', what:'FR/DE Launch Email Copy', kind:'request', t:'Dec 4', day:'Earlier'},
  {who:'sam', verb:'mentioned you in', what:'Northwind clearance notes', kind:'comment', t:'Dec 2', day:'Earlier'},
  {who:'aria', verb:'shared', what:'Helios shipping manifests with you', kind:'attach', t:'Nov 28', day:'Earlier'},
];

// ---------- pieces ----------
function PfTrend({data, weeks, unit}){
  const max = Math.max(...data), W = 560, H = 120, bw = W/data.length;
  const total = data.reduce((a,b)=>a+b,0);
  return (
    <figure style={{margin:0}}>
      <svg viewBox={`0 0 ${W} ${H+22}`} width="100%" role="img" aria-label={`Weekly ${unit}, last 12 weeks: ${total} in total, highest ${max} in a week`} style={{display:'block'}}>
        {[0.5,1].map(f=><line key={f} x1="0" x2={W} y1={H-H*f*0.92} y2={H-H*f*0.92} stroke="var(--border)" strokeDasharray="3 4"/>)}
        <line x1="0" x2={W} y1={H} y2={H} stroke="var(--border-strong)"/>
        {data.map((v,i)=>{ const h=Math.max(2,(v/max)*H*0.92), last=i===data.length-1; return (
          <g key={i}>
            <rect x={i*bw+bw*0.2} y={H-h} width={bw*0.6} height={h} rx="3" fill={last?'var(--accent)':'var(--cat-blue-subtle)'} stroke={last?'none':'var(--cat-blue)'} strokeOpacity=".35"><title>{weeks[i]}: {v}</title></rect>
            {(i%3===0||last) && <text x={i*bw+bw/2} y={H+15} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)" fontFamily="inherit">{weeks[i]}</text>}
          </g>);})}
      </svg>
      <figcaption className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1-5)'}}>{total} {unit} in 12 weeks · this week {data[data.length-1]}</figcaption>
    </figure>
  );
}
function PfQuality({q}){
  return (
    <div style={{padding:'var(--space-3-5) var(--space-4)',border:'1px solid var(--border)',borderRadius:'var(--radius-lg)',background:'#fff'}}>
      <div style={{fontSize:'var(--text-lg)',fontWeight:'var(--weight-semibold)',letterSpacing:'var(--tracking-display)',fontVariantNumeric:'tabular-nums'}}>{q.value}</div>
      <div style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',fontWeight:'var(--weight-medium)',marginTop:'var(--space-1)'}}>{q.label}</div>
      <div style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1)',color:q.good?'var(--success-foreground)':'var(--muted-foreground)',display:'flex',alignItems:'center',gap:'var(--space-1)'}}>
        {q.good && <Icon name="check" size={12}/>}{q.note}</div>
    </div>
  );
}
function PfArchive({items, flash}){
  const types = ['All', ...Array.from(new Set(items.map(i=>i.type)))];
  const [type,setType] = React.useState('All');
  const [q,setQ] = React.useState('');
  const list = items.filter(i=>(type==='All'||i.type===type) && (!q.trim() || (i.title+' '+i.id+' '+i.detail).toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <div>
      <div style={{display:'flex',gap:'var(--space-2-5)',alignItems:'center',flexWrap:'wrap',marginBottom:'var(--space-3)'}}>
        <div style={{position:'relative',flex:'1 1 220px',maxWidth:320}}>
          <Icon name="search" size={15} style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'var(--muted-foreground)'}}/>
          <input className="tb-in" aria-label="Search finished work" placeholder="Search finished work" value={q} onChange={e=>setQ(e.target.value)} style={{height:34,paddingLeft:'var(--space-8)',fontSize:'var(--text-sm)'}}/>
        </div>
        <SegControl size="sm" label="Type" value={type} onChange={setType} options={types.map(t=>[t,t,null,t==='All'?items.length:items.filter(i=>i.type===t).length])}/>
      </div>
      {list.length===0 ? <EmptyState icon="archive" title="Nothing matches">Try another type or search term.</EmptyState> : (
        <table className="tbl">
          <thead><tr><th>Item</th><th>Type</th><th>Finished</th><th style={{width:40}}><span className="sr-only">Open</span></th></tr></thead>
          <tbody>
            {list.map(i=>(
              <tr key={i.id+i.type}>
                <td><span style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)'}}>
                  <span style={{width:28,height:28,borderRadius:8,background:'var(--secondary)',color:'var(--secondary-foreground)',display:'inline-flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={i.icon} size={15}/></span>
                  <span style={{minWidth:0}}><span style={{display:'block',color:'var(--foreground)',fontWeight:'var(--weight-medium)'}}>{i.title}</span>
                    <span className="muted" style={{fontSize:'var(--text-xs)'}}>{i.id} · {i.detail}</span></span></span></td>
                <td><span className="attr">{i.type}</span></td>
                <td style={{whiteSpace:'nowrap'}}>{i.done}</td>
                <td><button className="btn btn-ghost btn-icon btn-sm" aria-label={'Open '+i.title+' (read-only)'} title="Open (read-only)" onClick={()=>flash&&flash('Opening '+i.id+' read-only')}><Icon name="arrow_right" size={15}/></button></td>
              </tr>))}
          </tbody>
        </table>)}
    </div>
  );
}
function PfNotifications(){
  const [filter,setFilter] = React.useState('all');
  const kinds = {all:'All', mention:'Mentions', approval:'Approvals', request:'Requests'};
  const match = n=> filter==='all' || (filter==='mention' ? n.kind==='comment' : n.kind===filter);
  const list = PF_NOTIFS.filter(match);
  const days = ['Today','Yesterday','Earlier'].filter(d=>list.some(n=>n.day===d));
  return (
    <div>
      <div style={{marginBottom:'var(--space-3)'}}><SegControl size="sm" label="Show" value={filter} onChange={setFilter} options={Object.entries(kinds).map(([k,l])=>[k,l])}/></div>
      {!list.length ? <EmptyState icon="bell" title="No notifications of this kind"/> : days.map(d=>(
        <div key={d}>
          <div className="eyebrow" style={{margin:'var(--space-3) 0 var(--space-1)'}}>{d}</div>
          {list.filter(n=>n.day===d).map((a,i)=>{ const k=ACT_KIND[a.kind]||ACT_KIND.status; return (
            <div key={i} style={{display:'flex',gap:'var(--space-3)',padding:'var(--space-2-5) 0',borderTop:i?'1px solid var(--border)':0}}>
              <span style={{width:30,height:30,borderRadius:8,background:'var(--secondary)',color:'var(--secondary-foreground)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={k.icon} size={15}/></span>
              <span style={{flex:1,fontSize:'var(--text-sm)',lineHeight:1.45,color:'var(--secondary-foreground)'}}>
                <b style={{color:'var(--foreground)',fontWeight:'var(--weight-semibold)'}}>{PEOPLE[a.who].name}</b> {a.verb} <b style={{color:'var(--foreground)',fontWeight:'var(--weight-medium)'}}>{a.what}</b>
                <span className="muted" style={{display:'block',fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>{/^\d/.test(a.t)?a.t+' ago':a.t}</span>
              </span>
            </div>);})}
        </div>))}
    </div>
  );
}

Object.assign(window, { PORTFOLIO, PF_WEEKS, PF_NOTIFS, PfTrend, PfQuality, PfArchive, PfNotifications });
