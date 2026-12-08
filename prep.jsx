// prep.jsx — Prep workspace: draft memos & assessments from templates

const P_SERIF = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
const P_MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const PREP_TEMPLATES = [
  {id:'intel', name:'Intelligence Memo', icon:'file', color:'var(--accent)', tint:'var(--accent-subtle)', sections:['Bottom line','Background','Assessment','Outlook'], desc:'Standard finished-intelligence format'},
  {id:'decision', name:'Decision Memo', icon:'check_square', color:'var(--secondary-foreground)', tint:'var(--secondary)', sections:['Issue','Options','Recommendation','Decision'], desc:'For a specific approve/disapprove call'},
  {id:'talking', name:'Talking Points', icon:'message', color:'var(--success)', tint:'var(--success-subtle)', sections:['Purpose','Points','Anticipated Q&A'], desc:'Bullet points for a briefing or call'},
  {id:'assess', name:'Assessment', icon:'chart', color:'var(--brand-gold)', tint:'var(--warning-subtle)', sections:['Key judgments','Evidence','Confidence','Gaps'], desc:'Analytic assessment with confidence'},
];
const PREP_DRAFTS = [
  {id:'D-118', title:'Eastern Sector — Activity Trend', tmpl:'intel', cls:'CUI', status:'coord', progress:72, edited:'4m ago', words:640, collab:['maya','noah']},
  {id:'D-114', title:'Reallocation Follow-on — 30 Day', tmpl:'decision', cls:'S', status:'draft', progress:45, edited:'1h ago', words:310, collab:['sam']},
  {id:'D-109', title:'Coastal Sensor Coverage Gaps', tmpl:'assess', cls:'CUI', status:'released', progress:88, edited:'3h ago', words:910, collab:['priya','diego']},
  {id:'D-103', title:'Weekly Sync — Coordination Points', tmpl:'talking', cls:'U', status:'prep', progress:30, edited:'yesterday', words:180, collab:['tyler']},
];
const P_CLS = {U:{label:'UNCLASSIFIED',color:'var(--success)'}, CUI:{label:'CUI',color:'var(--accent)'}, S:{label:'SECRET // NOFORN',color:'var(--destructive)'}};
const P_STATUS = {
  prep:     {label:'In prep',  color:'var(--secondary-foreground)', tint:'var(--secondary)'},
  draft:    {label:'In draft', color:'var(--accent)', tint:'var(--accent-subtle)'},
  coord:    {label:'In coord', color:'var(--brand-gold)', tint:'var(--warning-subtle)'},
  released: {label:'Released',  color:'var(--success)', tint:'var(--success-subtle)'},
};

const P_SCOPES = [{ id: 'me', label: 'Assigned to me' }, { id: 'team', label: 'My team' }, { id: 'all', label: 'All' }];

function PrepWorkspace({setPage, flash}){
  const [editing,setEditing]=React.useState(null); // {draft} or {tmpl}
  function openDraft(d){ setEditing({draft:d, tmpl:PREP_TEMPLATES.find(t=>t.id===d.tmpl)}); }
  function newDraft(t){ setEditing({draft:null, tmpl:t}); }

  if(editing) return <PrepEditor cfg={editing} onBack={()=>setEditing(null)} setPage={setPage} flash={flash}/>;

  const columns=[
    {label:'Draft', render:d=>{const t=PREP_TEMPLATES.find(x=>x.id===d.tmpl);
      return <QTitle icon={t.icon} color={t.color} tint={t.tint} title={d.title} sub={t.name+' · '+d.id}/>;}},
    {label:'Class.', width:120, render:d=>{const c=P_CLS[d.cls];
      return <span style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:c.color}}>{c.label}</span>;}},
    {label:'Status', width:128, render:d=>{const s=P_STATUS[d.status];
      return <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:s.color,background:s.tint,padding:'var(--space-1-5) var(--space-3)',borderRadius:999,whiteSpace:'nowrap'}}>{s.label}</span>;}},
    {label:'Collaborators', width:118, render:d=><AvatarStack ids={d.collab} size={24} max={3}/>},
    {label:'Edited', width:96, align:'right', render:d=><span style={{fontSize:'var(--text-xs)',color:'var(--ink-4)'}}>{d.edited}</span>},
  ];

  return (
    <div className="rise">
      <WsHeader name="Prep" setPage={setPage}
        action={<button className="btn btn-primary" onClick={()=>newDraft(PREP_TEMPLATES[0])}><Icon name="plus" size={16} sw={2.2}/>New draft</button>}/>
      <WorkQueue
        blurb="Draft memos and assessments from proven templates — the structure and boilerplate come pre-filled, so you focus on substance from the first keystroke."
        scopes={P_SCOPES} scopeOf={d=>d.collab.includes('tyler')?'me':'team'} rows={PREP_DRAFTS} columns={columns}
        onOpen={id=>openDraft(PREP_DRAFTS.find(d=>d.id===id))} emptyLabel="No drafts in this view."/>

      <div className="page" style={{paddingTop:0,paddingBottom:'var(--space-16)',maxWidth:1240}}>
        <SectionHead title="Start something new" sub="Structured formats that route cleanly into Memos" icon="plus"/>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'var(--space-4)'}}>
          {PREP_TEMPLATES.map(t=>(
            <button key={t.id} onClick={()=>newDraft(t)} className="card card-hover" style={{padding:'var(--space-4) var(--space-4)',textAlign:'left',cursor:'pointer',border:'1px solid var(--border)',display:'flex',flexDirection:'column',gap:'var(--space-3)'}}>
              <span style={{width:40,height:40,borderRadius:11,background:t.tint,color:t.color,display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name={t.icon} size={20}/></span>
              <div>
                <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{t.name}</div>
                <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1)',lineHeight:1.4}}>{t.desc}</div>
              </div>
              <div style={{display:'flex',gap:'var(--space-1-5)',flexWrap:'wrap',marginTop:'var(--space-0-5)'}}>
                {t.sections.map(s=><span key={s} className="badge" style={{background:'var(--background)',color:'var(--muted-foreground)',border:'1px solid var(--border)',height:20,fontWeight:'var(--weight-medium)'}}>{s}</span>)}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const ASSIST=[
  {label:'Draft the bottom line', icon:'sparkle', ins:'\n\nBOTTOM LINE: We assess with moderate confidence that activity in the sector reflects a deliberate shift rather than seasonal variation.\n'},
  {label:'Insert a source line', icon:'paperclip', ins:'\n[Source: field report FR-2291, imagery pass IMG-0473 — corroborating]\n'},
  {label:'Suggest a confidence note', icon:'shield', ins:'\nConfidence is moderate, constrained by gaps in recent reporting.\n'},
  {label:'Tighten this paragraph', icon:'pen', flash:'Tightened — removed 2 hedges and 14 words'},
];

const EV_KIND = {
  documents:{icon:'file',color:'var(--accent)'}, document:{icon:'file',color:'var(--accent)'}, doc:{icon:'file',color:'var(--accent)'},
  images:{icon:'image',color:'var(--info)'}, image:{icon:'image',color:'var(--info)'},
  videos:{icon:'video',color:'var(--brand-gold)'}, video:{icon:'video',color:'var(--brand-gold)'},
  emails:{icon:'mail',color:'var(--secondary-foreground)'}, email:{icon:'mail',color:'var(--secondary-foreground)'},
  audio:{icon:'audio',color:'var(--accent)'}, code:{icon:'code',color:'var(--secondary-foreground)'},
  other:{icon:'files',color:'var(--muted-foreground)'}, exhibit:{icon:'files',color:'var(--cat-teal)'},
  collection:{icon:'folder',color:'var(--accent)'}, device:{icon:'phone',color:'var(--primary)'}, subject:{icon:'user',color:'var(--destructive)'},
};
function buildEvidencePool(){
  const out=[];
  if(typeof RESULTS!=='undefined') RESULTS.forEach(r=>out.push({id:'file-'+r.id, kind:r.type, cat:'Files & documents', title:r.title, meta:((r.path?r.path.join(' / '):'')+(r.size?' · '+r.size:''))}));
  if(typeof DOSSIERS!=='undefined' && DOSSIERS['SBJ-4471-K']) DOSSIERS['SBJ-4471-K'].evidence.forEach(e=>out.push({id:'ex-'+e.exhibit, kind:'exhibit', cat:'Evidence exhibits', title:e.title, meta:e.exhibit+' · '+e.kind+' · '+e.custody}));
  if(typeof SUBJECTS!=='undefined') SUBJECTS.forEach(s=>out.push({id:'sbj-'+s.id, kind:'subject', cat:'Subjects & entities', title:s.name, meta:s.id+' · '+s.risk+' · '+s.status}));
  if(typeof DEVICES!=='undefined') DEVICES.forEach(d=>out.push({id:'dev-'+d.id, kind:'device', cat:'Devices', title:d.name, meta:(d.imei||d.ev)+' · '+(DEVICE_TYPE[d.type]?DEVICE_TYPE[d.type].label:d.type)}));
  if(typeof FOLDERS!=='undefined') FOLDERS.forEach(f=>out.push({id:'col-'+f.id, kind:'collection', cat:'Collections', title:f.name, meta:f.files+' files · '+f.size}));
  return out;
}
function EvidencePicker({existing, onAdd, onClose}){
  const [q,setQ]=React.useState('');
  const pool=React.useMemo(buildEvidencePool,[]);
  const ql=q.trim().toLowerCase();
  const filtered=pool.filter(p=>!ql||(p.title+' '+p.meta).toLowerCase().includes(ql));
  const cats=[]; filtered.forEach(p=>{ if(!cats.includes(p.cat)) cats.push(p.cat); });
  return (
    <Dialog onClose={onClose} size="md" label="Attach evidence" panelStyle={{maxHeight:'84vh'}}>
        <div style={{padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'var(--space-3)',flex:'none'}}>
          <span style={{width:32,height:32,borderRadius:9,background:'var(--accent-subtle)',color:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="paperclip" size={16}/></span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em'}}>Attach evidence</div>
            <div className="muted" style={{fontSize:'var(--text-xs)'}}>Add supporting material from across your workspace</div>
          </div>
          <button aria-label="Close" title="Close" className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><Icon name="x" size={17}/></button>
        </div>
        <div style={{padding:'var(--space-3) var(--space-5)',borderBottom:'1px solid var(--border)',flex:'none'}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',height:38,padding:'0 var(--space-3)',border:'1px solid var(--border-strong)',borderRadius:9,background:'#fff'}}>
            <Icon name="search" size={15} style={{color:'var(--muted-foreground)'}}/>
            <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Search files, exhibits, subjects, devices…" style={{flex:1,border:0,outline:'none',fontSize:'var(--text-base)',fontFamily:'inherit',background:'transparent'}}/>
          </div>
        </div>
        <div style={{overflowY:'auto',padding:'var(--space-1) var(--space-3) var(--space-3-5)'}}>
          {cats.length===0 && <div className="muted" style={{padding:'var(--space-8)',textAlign:'center',fontSize:'var(--text-sm)'}}>No matches.</div>}
          {cats.map(cat=>(
            <div key={cat}>
              <div className="eyebrow" style={{padding:'var(--space-3-5) var(--space-2) var(--space-2)'}}>{cat}</div>
              {filtered.filter(p=>p.cat===cat).map(p=>{ const k=EV_KIND[p.kind]||EV_KIND.other, added=existing.includes(p.id); return (
                <button key={p.id} disabled={added} onClick={()=>onAdd(p)} style={{display:'flex',alignItems:'center',gap:'var(--space-3)',width:'100%',padding:'var(--space-2-5) var(--space-2)',border:0,background:'transparent',borderRadius:9,textAlign:'left',cursor:added?'default':'pointer',opacity:added?.6:1}}
                  onMouseEnter={e=>{if(!added)e.currentTarget.style.background='var(--background)';}} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <span style={{width:32,height:32,flex:'none',borderRadius:8,background:withAlpha(k.color,'18'),color:k.color,display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name={k.icon} size={15}/></span>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{p.title}</div>
                    <div className="muted" style={{fontSize:'var(--text-xs)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{p.meta}</div>
                  </div>
                  {added ? <Icon name="check" size={16} sw={2.4} style={{color:'var(--success)',flex:'none'}}/> : <Icon name="plus" size={16} sw={2.2} style={{color:'var(--ink-4)',flex:'none'}}/>}
                </button>
              );})}
            </div>
          ))}
        </div>
        <div style={{padding:'var(--space-3) var(--space-5)',borderTop:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--background)',flex:'none'}}>
          <span className="muted" style={{fontSize:'var(--text-xs)'}}>{existing.length} attached</span>
          <button className="btn btn-primary btn-sm" onClick={onClose}>Done</button>
        </div>
      </Dialog>
  );
}

function PrepEditor({cfg, onBack, setPage, flash}){
  const t=cfg.tmpl, d=cfg.draft;
  const [title,setTitle]=React.useState(d?d.title:'Untitled '+t.name);
  const [cls,setCls]=React.useState(d?d.cls:'CUI');
  const [active,setActive]=React.useState(0);
  const [body,setBody]=React.useState(()=>t.sections.map(()=> ''));
  const taRef=React.useRef(null);
  const [evidence,setEvidence]=React.useState([]);
  const [pick,setPick]=React.useState(false);
  function addEvidence(item){ setEvidence(ev=>ev.find(x=>x.id===item.id)?ev:[...ev,item]); }
  function removeEvidence(id){ setEvidence(ev=>ev.filter(x=>x.id!==id)); }
  function citeEvidence(item){ setBody(b=>b.map((x,i)=>i===active?(x+(x&&!x.endsWith('\n')?'\n':'')+'[Evidence: '+item.title+' — '+item.meta+']\n'):x)); flash&&flash('Evidence cited in “'+t.sections[active]+'”'); }

  function setSec(v){ setBody(b=>b.map((x,i)=>i===active?v:x)); }
  function assist(a){
    if(a.flash){ flash&&flash(a.flash); return; }
    setBody(b=>b.map((x,i)=>i===active?(x+a.ins):x));
    flash&&flash('Inserted suggestion');
  }
  const clsC=P_CLS[cls];

  return (
    <div className="rise">
      <div style={{position:'sticky',top:'var(--header-h)',zIndex:40,background:'rgba(255,255,255,.85)',backdropFilter:'blur(10px)',borderBottom:'1px solid var(--border)'}}>
        <div className="page" style={{padding:'var(--space-3) var(--space-8)',display:'flex',alignItems:'center',gap:'var(--space-3-5)'}}>
          <button onClick={onBack} className="btn btn-secondary btn-sm"><Icon name="chevron_left" size={15} sw={2.2}/>Prep</button>
          <span style={{width:1,height:24,background:'var(--border-strong)'}}></span>
          <span style={{width:28,height:28,borderRadius:8,background:t.tint,color:t.color,display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={t.icon} size={15}/></span>
          <div style={{minWidth:0,flex:1}}>
            <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{title}</div>
            <div className="muted" style={{fontSize:'var(--text-xs)'}}>{t.name} · Draft</div>
          </div>
          <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',fontSize:'var(--text-xs)',color:'var(--muted-foreground)',fontWeight:'var(--weight-medium)'}}><span style={{width:6,height:6,borderRadius:'50%',background:'var(--success)'}}></span>Auto-saved</span>
          <button className="btn btn-secondary btn-sm" onClick={()=>flash&&flash('Saved to drafts')}><Icon name="check" size={14}/>Save</button>
          <button className="btn btn-primary btn-sm" onClick={()=>{flash&&flash('Submitted to Memos for review');setPage('memos');}}><Icon name="send" size={14}/>Submit to review</button>
        </div>
      </div>

      <div className="page" style={{paddingTop:'var(--space-6)',display:'grid',gridTemplateColumns:'190px minmax(0,1fr) 280px',gap:'var(--space-6)',alignItems:'start',maxWidth:1280}}>
        {/* outline */}
        <div style={{position:'sticky',top:'calc(var(--header-h) + 16px)'}}>
          <div className="eyebrow" style={{marginBottom:'var(--space-2-5)'}}>Sections</div>
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-1)'}}>
            {t.sections.map((s,i)=>(
              <button key={s} onClick={()=>setActive(i)} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',border:0,background:active===i?'var(--accent-subtle)':'transparent',
                color:active===i?'var(--accent)':'var(--secondary-foreground)',padding:'var(--space-2-5) var(--space-3)',borderRadius:8,cursor:'pointer',textAlign:'left',fontSize:'var(--text-sm)',fontWeight:active===i?600:500,transition:'.12s'}}>
                <span style={{width:20,height:20,borderRadius:6,background:active===i?'var(--accent)':'var(--border)',color:active===i?'#fff':'var(--muted-foreground)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:'var(--weight-semibold)',flex:'none'}}>{i+1}</span>
                <span style={{flex:1}}>{s}</span>
                {body[i].trim() && <Icon name="check" size={13} sw={2.6} style={{color:'var(--success)'}}/>}
              </button>
            ))}
          </div>

          {/* attached evidence */}
          <div style={{marginTop:'var(--space-6)',borderTop:'1px solid var(--border)',paddingTop:'var(--space-4)'}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'var(--space-2-5)'}}>
              <span className="eyebrow">Evidence{evidence.length?' · '+evidence.length:''}</span>
              <button onClick={()=>setPick(true)} title="Attach evidence" style={{width:26,height:26,flex:'none',border:'1px solid var(--border-strong)',background:'#fff',borderRadius:7,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--secondary-foreground)'}}><Icon name="plus" size={14} sw={2.4}/></button>
            </div>
            {evidence.length===0 ?
              <button onClick={()=>setPick(true)} style={{width:'100%',border:'1.5px dashed var(--border-strong)',background:'var(--background)',borderRadius:10,padding:'var(--space-4) var(--space-3)',cursor:'pointer',textAlign:'center',display:'flex',flexDirection:'column',alignItems:'center',gap:'var(--space-2)',transition:'.12s'}}
                onMouseEnter={e=>e.currentTarget.style.borderColor='var(--accent)'} onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border-strong)'}>
                <span style={{width:30,height:30,borderRadius:9,background:'var(--accent-subtle)',color:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="paperclip" size={16}/></span>
                <span style={{fontSize:'var(--text-xs)',color:'var(--muted-foreground)',lineHeight:1.45}}>Attach files, exhibits, subjects or devices you’ve found as supporting evidence.</span>
              </button>
            :
              <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2)'}}>
                {evidence.map(ev=>{ const k=EV_KIND[ev.kind]||EV_KIND.other; return (
                  <div key={ev.id} style={{display:'flex',alignItems:'flex-start',gap:'var(--space-2-5)',border:'1px solid var(--border)',borderRadius:9,padding:'var(--space-2-5) var(--space-2-5)',background:'#fff'}}>
                    <span style={{width:26,height:26,flex:'none',borderRadius:7,background:withAlpha(k.color,'18'),color:k.color,display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name={k.icon} size={14}/></span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{ev.title}</div>
                      <div className="muted" style={{fontSize:'var(--text-xs)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{ev.meta}</div>
                      <button onClick={()=>citeEvidence(ev)} style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1-5)',display:'inline-flex',alignItems:'center',gap:'var(--space-1)',background:'none',border:0,padding:0,cursor:'pointer',color:'var(--link)',fontWeight:'var(--weight-semibold)'}}><Icon name="paperclip" size={11}/>Cite in section</button>
                    </div>
                    <button onClick={()=>removeEvidence(ev.id)} title="Remove" style={{border:0,background:'transparent',cursor:'pointer',color:'var(--ink-4)',padding:'var(--space-0-5)',flex:'none'}}><Icon name="x" size={14}/></button>
                  </div>
                );})}
                <button onClick={()=>setPick(true)} className="btn btn-secondary btn-sm" style={{marginTop:'var(--space-0-5)',justifyContent:'center'}}><Icon name="plus" size={13}/>Attach more</button>
              </div>
            }
          </div>
          {pick && <EvidencePicker existing={evidence.map(e=>e.id)} onAdd={addEvidence} onClose={()=>setPick(false)}/>}
        </div>

        {/* editor */}
        <div className="card" style={{padding:0,overflow:'hidden',minHeight:560}}>
          <div style={{background:clsC.color,color:'#fff',textAlign:'center',fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',letterSpacing:'.12em',padding:'var(--space-1-5)'}}>{clsC.label}</div>
          <div style={{padding:'var(--space-8) var(--space-12) var(--space-10)'}}>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-3-5)'}}>
              {Object.keys(P_CLS).map(k=>(
                <button key={k} onClick={()=>setCls(k)} className={'chip'+(cls===k?' on':'')} style={{height:26,fontSize:'var(--text-xs)'}}>{k}</button>
              ))}
              <div style={{flex:1}}></div>
              <span className="muted" style={{fontSize:'var(--text-xs)',fontFamily:P_MONO}}>{(body.join(' ').trim().split(/\s+/).filter(Boolean).length)} words</span>
            </div>
            <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Memo title"
              style={{width:'100%',border:0,outline:'none',fontFamily:P_SERIF,fontSize:'var(--text-xl)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.015em',color:'var(--foreground)',background:'transparent',marginBottom:'var(--space-1-5)'}}/>
            <div style={{height:1,background:'var(--border)',margin:'var(--space-2-5) 0 var(--space-6)'}}></div>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',marginBottom:'var(--space-3)'}}>
              <span style={{fontFamily:P_MONO,fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:t.color}}>{active+1}. {t.sections[active]}</span>
            </div>
            <textarea ref={taRef} value={body[active]} onChange={e=>setSec(e.target.value)} autoFocus
              placeholder={`Write the “${t.sections[active]}” section…`}
              style={{width:'100%',minHeight:300,border:0,outline:'none',resize:'vertical',fontFamily:P_SERIF,fontSize:'var(--text-md)',lineHeight:1.72,color:'#2A2C30',background:'transparent'}}/>
          </div>
        </div>

        {/* assist */}
        <div style={{position:'sticky',top:'calc(var(--header-h) + 16px)',display:'flex',flexDirection:'column',gap:'var(--space-3-5)'}}>
          <div className="card card-pad">
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-3)'}}>
              <span style={{width:26,height:26,borderRadius:8,background:'var(--secondary)',color:'var(--secondary-foreground)',display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="sparkle" size={15}/></span>
              <span style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>Drafting assist</span>
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2)'}}>
              {ASSIST.map(a=>(
                <button key={a.label} onClick={()=>assist(a)} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',border:'1px solid var(--border)',background:'#fff',
                  padding:'var(--space-2-5) var(--space-3)',borderRadius:9,cursor:'pointer',textAlign:'left',transition:'.12s'}}
                  onMouseEnter={e=>{e.currentTarget.style.borderColor='var(--secondary-foreground)';e.currentTarget.style.background='var(--secondary)';}}
                  onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.background='#fff';}}>
                  <Icon name={a.icon} size={15} style={{color:'var(--secondary-foreground)',flex:'none'}}/>
                  <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',color:'var(--secondary-foreground)'}}>{a.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="card card-pad" style={{background:'var(--background)'}}>
            <div className="eyebrow" style={{marginBottom:'var(--space-2)'}}>Pre-flight checks</div>
            {[['Classification set',true],['All sections filled',body.every(b=>b.trim())],['Evidence attached',evidence.length>0],['Sourcing present',body.join('').includes('Source')||body.join('').includes('Evidence')]].map(([l,ok])=>(
              <div key={l} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-1-5) 0',fontSize:'var(--text-sm)',color:'var(--secondary-foreground)'}}>
                <span style={{width:18,height:18,borderRadius:'50%',background:ok?'var(--success-subtle)':'var(--secondary)',color:ok?'var(--success)':'var(--ink-4)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={ok?'check':'x'} size={11} sw={3}/></span>
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { PrepWorkspace });
