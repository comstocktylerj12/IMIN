// search.jsx — search results page (faceted)

const RESULT_TYPES = [
  {id:'all', label:'All', n:1755},
  {id:'documents', label:'Documents', n:346, icon:'file'},
  {id:'images', label:'Images', n:259, icon:'image'},
  {id:'videos', label:'Videos', n:222, icon:'video'},
  {id:'emails', label:'Emails', n:97, icon:'mail'},
  {id:'audio', label:'Audio', n:136, icon:'audio'},
  {id:'code', label:'Code', n:323, icon:'code'},
  {id:'other', label:'Other', n:372, icon:'files'},
];
const SEARCH_FOLDERS = [
  {n:'Finance', c:'var(--success)', count:5643}, {n:'Legal', c:'var(--destructive)', count:6824},
  {n:'HR', c:'var(--secondary-foreground)', count:1779}, {n:'Engineering', c:'var(--accent)', count:1736},
  {n:'Marketing', c:'var(--brand-gold)', count:1797}, {n:'Operations', c:'var(--accent)', count:1807},
  {n:'Strategy', c:'var(--info)', count:2895}, {n:'Compliance', c:'var(--success)', count:2992},
];
const SEARCH_FILETYPES = [
  {n:'PDF', count:1284}, {n:'Word', count:842}, {n:'MP4', count:429}, {n:'PNG', count:427},
  {n:'Figma', count:412}, {n:'Keynote', count:318}, {n:'SRT', count:124}, {n:'Email', count:97},
];
const MATCH = {
  tag:    {icon:'sparkle', color:'var(--secondary-foreground)', label:'tag match'},
  sender: {icon:'mail',    color:'var(--success)', label:'sender match'},
  keyword:{icon:'search',  color:'var(--accent)', label:'keyword match in content'},
  ocr:    {icon:'eye',     color:'var(--brand-gold)', label:'OCR text match'},
  title:  {icon:'file',    color:'var(--info)', label:'title match'},
};
const TYPE_ICON = {documents:'file', images:'image', videos:'video', emails:'mail', audio:'audio', code:'code', other:'files'};
const RESULTS = [
  {id:1, type:'documents', path:['Network Share','Projects','2024','Chen'], title:'Finance Report 2024 Q3.pdf', snippet:'…proposed Q3 reforecast reduces opex by ~4.2% under the revised vendor terms agreed in production planning…', who:'tyler', time:'2h ago', size:'3.6 MB', match:'tag', tag:'contracts', alsoIn:'Unreviewed Contracts'},
  {id:2, type:'videos', path:['Google Drive','Finance','2024','Vasquez'], title:'Finance Report 2024 Q4.mov', snippet:'…total invoiced: $142,500.00 — payment due within 30 days. Reference: INV-2024-0891…', who:'maya', time:'5h ago', size:'422 MB', match:'sender'},
  {id:3, type:'images', path:['OneDrive','Projects','2025','Nair'], title:'Finance Budget Forecast FY2025.png', snippet:'…annotated budget allocation across the seven cost centers with quarterly burn projections…', who:'priya', time:'1d ago', size:'4.3 MB', dims:'3670×2904', match:'keyword'},
  {id:4, type:'documents', path:['Local Drive','Finance','Current','Nair'], title:'Finance Report 2022 Q4.docx', snippet:'…market analysis indicates strong SMB demand. Recommended pricing adjustment of 12% for Q1…', who:'priya', time:'2d ago', size:'1.0 MB', match:'ocr'},
  {id:5, type:'emails', path:['Outlook','Inbox','Finance'], title:'RE: Q3 Close — final numbers', snippet:'…attaching the reconciled ledger. Flagging two line items for legal review before we file…', who:'sam', time:'3d ago', size:'88 KB', match:'sender'},
  {id:6, type:'documents', path:['Network Share','Strategy','2024'], title:'Finance Strategy Deck.key', snippet:'…three-year revenue model assumes 18% net retention and a blended CAC payback of 11 months…', who:'lena', time:'4d ago', size:'24 MB', match:'keyword'},
  {id:7, type:'code', path:['GitHub','imin','reports'], title:'finance_export.py', snippet:'…def reconcile_ledger(entries): # normalize currency and flag variance > threshold…', who:'noah', time:'4d ago', size:'12 KB', match:'keyword'},
  {id:8, type:'images', path:['Frame.io','Brand','Finance'], title:'Q3 Earnings Infographic.png', snippet:'…OCR extracted: “Revenue up 23% YoY · Gross margin 71% · Free cash flow positive”…', who:'diego', time:'5d ago', size:'6.1 MB', dims:'2400×1600', match:'ocr'},
  {id:9, type:'audio', path:['Dropbox','Recordings','Finance'], title:'Q3 Investor Call.m4a', snippet:'…transcript: “…we expect the finance team to close the quarter ahead of guidance…”', who:'sam', time:'1w ago', size:'58 MB', match:'keyword'},
];

function SearchResults({query, setPage, onSearch}){
  const [tab,setTab]=React.useState('all');
  const [view,setView]=React.useState('list');
  const [bulk,setBulk]=React.useState(false);
  const [folders,setFolders]=React.useState([]);
  const [ftypes,setFtypes]=React.useState([]);
  const [range,setRange]=React.useState(null);
  const [filterQ,setFilterQ]=React.useState('');
  const [dismissed,setDismissed]=React.useState([]);
  const [preview,setPreview]=React.useState(null);
  const [overview,setOverview]=React.useState(false);
  const [analyzing,setAnalyzing]=React.useState(false);
  const q = query || 'finance';

  function toggleOverview(){
    if(overview){ setOverview(false); return; }
    setOverview(true); setAnalyzing(true);
    clearTimeout(window.__ovT); window.__ovT=setTimeout(()=>setAnalyzing(false), 950);
  }

  const dirty = folders.length||ftypes.length||range;
  const base = 1755;
  const count = dirty ? Math.max(28, Math.round(base * Math.pow(0.62, folders.length+ftypes.length+(range?1:0)))) : base;

  let list = RESULTS.filter(r=>!dismissed.includes(r.id));
  if(tab!=='all') list = list.filter(r=>r.type===tab);

  function toggle(arr,set,v){ set(arr.includes(v)?arr.filter(x=>x!==v):[...arr,v]); }
  function clearAll(){ setFolders([]); setFtypes([]); setRange(null); }
  function viewAll(){ clearAll(); setTab('all'); window.scrollTo({top:0,behavior:'smooth'}); }

  return (
    <div className="rise" style={{display:'flex',alignItems:'flex-start',gap:0,maxWidth:1480,margin:'0 auto'}}>
      {/* Filters sidebar */}
      <aside style={{width:280,flex:'none',borderRight:'1px solid var(--border)',background:'rgba(255,255,255,.55)',
        position:'sticky',top:'var(--header-h)',height:'calc(100vh - var(--header-h))',display:'flex',flexDirection:'column'}}>
        <div style={{padding:'var(--space-5) var(--space-5) var(--space-3-5)',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <span style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em'}}>Filters</span>
          {dirty ? <span className="linkish" style={{fontSize:'var(--text-sm)'}} onClick={clearAll}>Clear all</span> : null}
        </div>
        <div style={{padding:'0 var(--space-5) var(--space-3)'}}>
          <button className="btn btn-secondary" onClick={toggleOverview}
            style={{width:'100%', ...(overview?{background:'var(--secondary)',borderColor:'var(--secondary-foreground)',color:'var(--secondary-foreground)'}:{})}}>
            <Icon name="sparkle" size={15} style={{color:'var(--secondary-foreground)'}}/>Understand these results
          </button>
        </div>
        <div style={{padding:'0 var(--space-5) var(--space-3-5)'}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',height:34,padding:'0 var(--space-3)',border:'1px solid var(--border-strong)',background:'#fff',borderRadius:8}}>
            <Icon name="search" size={15} style={{color:'var(--muted-foreground)'}}/>
            <input value={filterQ} onChange={e=>setFilterQ(e.target.value)} placeholder="Search filters…" style={{flex:1,border:0,outline:'none',fontSize:'var(--text-sm)',fontFamily:'inherit',background:'transparent'}}/>
          </div>
        </div>

        <div style={{flex:1,overflowY:'auto',padding:'0 var(--space-5) var(--space-4)'}}>
          <FacetSection title="Date range" icon="calendar">
            <div style={{display:'flex',gap:'var(--space-2)',flexWrap:'wrap'}}>
              {['Today','7 days','30 days','90 days','This year'].map(r=>(
                <button key={r} className={'chip'+(range===r?' on':'')} onClick={()=>setRange(range===r?null:r)} style={{height:28,fontSize:'var(--text-xs)'}}>{r}</button>
              ))}
            </div>
          </FacetSection>
          <FacetSection title="Folders">
            {SEARCH_FOLDERS.filter(f=>f.n.toLowerCase().includes(filterQ.toLowerCase())).map(f=>(
              <FacetRow key={f.n} checked={folders.includes(f.n)} onClick={()=>toggle(folders,setFolders,f.n)}
                dot={f.c} label={f.n} count={f.count}/>
            ))}
          </FacetSection>
          <FacetSection title="File type">
            {SEARCH_FILETYPES.filter(f=>f.n.toLowerCase().includes(filterQ.toLowerCase())).map(f=>(
              <FacetRow key={f.n} checked={ftypes.includes(f.n)} onClick={()=>toggle(ftypes,setFtypes,f.n)}
                label={f.n} count={f.count}/>
            ))}
          </FacetSection>
        </div>

        <div style={{padding:'var(--space-3-5) var(--space-5)',borderTop:'1px solid var(--border)',background:'rgba(255,255,255,.7)'}}>
          <button className="btn btn-primary" disabled={!dirty}
            onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}
            style={{width:'100%',opacity:dirty?1:.55,pointerEvents:dirty?'auto':'none'}}>
            {dirty ? `Apply · ${count.toLocaleString()} results` : 'No changes'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{flex:1,minWidth:0,padding:'var(--space-5) var(--space-6) var(--space-24)'}}>
        {/* query bar */}
        <div style={{display:'flex',gap:'var(--space-3)',alignItems:'center',marginBottom:'var(--space-4)'}}>
          <div className="card" style={{flex:1,display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-2) var(--space-3)',boxShadow:'var(--shadow-sm)'}}>
            <Icon name="search" size={18} style={{color:'var(--muted-foreground)',flex:'none'}}/>
            <span className="badge" style={{background:'var(--primary-tint)',color:'var(--primary)',height:26,gap:'var(--space-2)',fontSize:'var(--text-sm)'}}>
              {q}<Icon name="x" size={13} style={{cursor:'pointer',opacity:.7}} onClick={()=>setPage('explore')}/>
            </span>
            <div style={{display:'flex',gap:'var(--space-0-5)',background:'#F2F5F9',padding:'var(--space-0-5)',borderRadius:7}}>
              {['AND','OR','NOT'].map((o,i)=>(
                <span key={o} style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',padding:'var(--space-1) var(--space-2)',borderRadius:5,cursor:'pointer',
                  color:i===0?'var(--primary)':'var(--muted-foreground)',background:i===0?'#fff':'transparent',boxShadow:i===0?'var(--shadow-sm)':'none'}}>{o}</span>
              ))}
            </div>
            <input placeholder="Add another term…" style={{flex:1,border:0,outline:'none',fontSize:'var(--text-base)',fontFamily:'inherit',background:'transparent'}}/>
          </div>
        </div>

        {/* type tabs */}
        <div style={{display:'flex',gap:'var(--space-1)',borderBottom:'1px solid var(--border)',marginBottom:'var(--space-3-5)',overflowX:'auto'}}>
          {RESULT_TYPES.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{border:0,background:'transparent',padding:'var(--space-2-5) var(--space-3)',cursor:'pointer',
              fontSize:'var(--text-sm)',fontWeight:tab===t.id?600:500,color:tab===t.id?'var(--accent)':'var(--muted-foreground)',position:'relative',whiteSpace:'nowrap',display:'flex',alignItems:'center',gap:'var(--space-2)'}}>
              {t.label}<span style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:tab===t.id?'var(--accent)':'var(--ink-4)'}}>{t.n.toLocaleString()}</span>
              {tab===t.id && <span style={{position:'absolute',left:8,right:8,bottom:-1,height:2,background:'var(--accent)',borderRadius:2}}></span>}
            </button>
          ))}
        </div>

        {/* toolbar */}
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',marginBottom:'var(--space-4)',flexWrap:'wrap'}}>
          <div style={{display:'flex',alignItems:'baseline',gap:'var(--space-2)'}}>
            <span style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em'}}>{count.toLocaleString()}</span>
            <span className="muted" style={{fontSize:'var(--text-sm)'}}>results</span>
          </div>
          <div style={{flex:1}}></div>
          {/* skip-faceting CTA */}
          <button className="btn btn-primary btn-sm" onClick={viewAll} title="Skip filters and browse everything">
            View all results<Icon name="arrow_right" size={14}/>
          </button>
          <div style={{width:1,height:22,background:'var(--border-strong)'}}></div>
          <button className="btn btn-secondary btn-sm">Relevance<Icon name="chevron_down" size={13}/></button>
          <SegControl iconOnly size="sm" label="Results layout" value={view} onChange={setView} options={[['list','List view','list'],['grid','Grid view','grid']]}/>
          <button className={'btn btn-sm '+(bulk?'btn-primary':'btn-secondary')} onClick={()=>setBulk(b=>!b)}><Icon name="check_square" size={14}/>Bulk</button>
          <button className="btn btn-secondary btn-sm"><Icon name="bookmark" size={14}/>Save</button>
        </div>

        {/* AI overview */}
        {overview && labActive('ai_overview') && <SearchOverview q={q} count={count} analyzing={analyzing}
          onClose={()=>setOverview(false)} onOpen={setPreview} onAsk={()=>window.__openAskAI&&window.__openAskAI()}/>}

        {/* results */}
        {view==='list' ? (
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-3)'}}>
            {list.map(r=><ResultCard key={r.id} r={r} q={q} bulk={bulk} onDismiss={()=>setDismissed(d=>[...d,r.id])} onOpen={()=>setPreview(r)}/>)}
            {!list.length && <div className="card"><EmptyState icon="search" title="No results in this category">Try another category or a broader search.</EmptyState></div>}
          </div>
        ) : (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))',gap:'var(--space-3-5)'}}>
            {list.map(r=><ResultGridCard key={r.id} r={r} onOpen={()=>setPreview(r)}/>)}
          </div>
        )}
      </main>
      {preview && <SearchPreview item={preview} q={q} onClose={()=>setPreview(null)} onDismiss={()=>{setDismissed(d=>[...d,preview.id]);setPreview(null);}}/>}
    </div>
  );
}

function FacetSection({title, icon, children}){
  const [open,setOpen]=React.useState(true);
  return (
    <div style={{borderTop:'1px solid var(--border)',padding:'var(--space-3-5) 0 var(--space-1)'}}>
      <button onClick={()=>setOpen(o=>!o)} style={{display:'flex',alignItems:'center',justifyContent:'space-between',width:'100%',border:0,background:'transparent',cursor:'pointer',padding:0,marginBottom:open?12:0}}>
        <span style={{display:'flex',alignItems:'center',gap:'var(--space-2)',fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--muted-foreground)'}}>
          {icon && <Icon name={icon} size={13}/>}{title}
        </span>
        <Icon name="chevron_down" size={15} style={{color:'var(--ink-4)',transform:open?'none':'rotate(-90deg)',transition:'.15s'}}/>
      </button>
      {open && <div style={{display:'flex',flexDirection:'column',gap:'var(--space-0-5)',paddingBottom:'var(--space-2)'}}>{children}</div>}
    </div>
  );
}
function FacetRow({checked, onClick, dot, label, count}){
  return (
    <button onClick={onClick} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',width:'100%',border:0,background:'transparent',cursor:'pointer',
      padding:'var(--space-1-5) var(--space-2)',borderRadius:7,textAlign:'left',transition:'.12s'}}
      onMouseEnter={e=>e.currentTarget.style.background='var(--secondary)'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
      <span style={{width:16,height:16,borderRadius:5,border:'1.5px solid',borderColor:checked?'var(--primary)':'var(--border-strong)',background:checked?'var(--primary)':'#fff',
        display:'flex',alignItems:'center',justifyContent:'center',flex:'none',transition:'.12s'}}>{checked && <Icon name="check" size={11} sw={3} style={{color:'#fff'}}/>}</span>
      {dot && <span style={{width:8,height:8,borderRadius:'50%',background:dot,flex:'none'}}></span>}
      <span style={{flex:1,fontSize:'var(--text-sm)',color:'var(--foreground)',fontWeight:'var(--weight-medium)'}}>{label}</span>
      <span className="muted" style={{fontSize:'var(--text-xs)',fontVariantNumeric:'tabular-nums'}}>{count.toLocaleString()}</span>
    </button>
  );
}

function ResultCard({r, q, bulk, onDismiss, onOpen}){
  const m=MATCH[r.match];
  return (
    <div className="card card-hover" style={{padding:'var(--space-4) var(--space-5)'}}>
      <div style={{display:'flex',gap:'var(--space-3-5)'}}>
        {bulk && <span style={{width:18,height:18,borderRadius:5,border:'1.5px solid var(--border-strong)',flex:'none',marginTop:'var(--space-0-5)'}}></span>}
        <span onClick={onOpen} style={{width:44,height:44,borderRadius:10,background:'var(--background)',border:'1px solid var(--border)',color:'var(--muted-foreground)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none',cursor:'pointer'}}>
          <Icon name={TYPE_ICON[r.type]||'file'} size={20}/></span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',fontSize:'var(--text-xs)',color:'var(--ink-4)',fontWeight:'var(--weight-medium)',marginBottom:'var(--space-1)'}}>
            {r.path.map((p,i)=>(<React.Fragment key={i}>{i>0 && <Icon name="chevron_right" size={11} style={{opacity:.6}}/>}<span>{p}</span></React.Fragment>))}
          </div>
          <div className="rtitle" onClick={onOpen} style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',letterSpacing:'-.01em',display:'inline-block'}}>{hl(r.title,q)}</div>
          <div className="sec" style={{fontSize:'var(--text-sm)',margin:'var(--space-1-5) 0 var(--space-2-5)',lineHeight:1.5}}>{hl(r.snippet,q)}</div>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',fontSize:'var(--text-xs)',color:'var(--muted-foreground)',flexWrap:'wrap'}}>
            <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}><Avatar id={r.who} size={18}/>{PEOPLE[r.who]?PEOPLE[r.who].name.split(' ')[0]:'—'}</span>
            <span style={{width:3,height:3,borderRadius:'50%',background:'var(--ink-4)'}}></span>{r.time}
            <span style={{width:3,height:3,borderRadius:'50%',background:'var(--ink-4)'}}></span>{r.size}
            {r.dims && <><span style={{width:3,height:3,borderRadius:'50%',background:'var(--ink-4)'}}></span>{r.dims}</>}
            <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',color:m.color,fontWeight:'var(--weight-medium)',whiteSpace:'nowrap'}}><Icon name={m.icon} size={13}/>{m.label}{r.tag?`: ${r.tag}`:''}</span>
          </div>
        </div>
        <div style={{display:'flex',alignItems:'flex-start',gap:'var(--space-1)',flex:'none',opacity:.85}}>
          <button className="btn btn-ghost btn-icon btn-sm" title="Accept"><Icon name="check" size={15}/></button>
          <button className="btn btn-ghost btn-icon btn-sm" title="Dismiss" onClick={onDismiss}><Icon name="x" size={15}/></button>
          <button className="btn btn-ghost btn-icon btn-sm" title="Flag"><Icon name="flag" size={15}/></button>
        </div>
      </div>
    </div>
  );
}
function ResultGridCard({r, onOpen}){
  const m=MATCH[r.match];
  return (
    <div className="card card-hover" onClick={onOpen} style={{padding:'var(--space-3-5)',display:'flex',flexDirection:'column',gap:'var(--space-2-5)',cursor:'pointer'}}>
      <div style={{height:100,borderRadius:9,background:'var(--background)',border:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--ink-4)'}}>
        <Icon name={TYPE_ICON[r.type]||'file'} size={30}/></div>
      <div style={{fontSize:'var(--text-xs)',color:'var(--ink-4)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.path.join(' › ')}</div>
      <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.title}</div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',fontSize:'var(--text-xs)',color:'var(--muted-foreground)'}}>
        <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',color:m.color,fontWeight:'var(--weight-medium)'}}><Icon name={m.icon} size={12}/>{m.label.split(' ')[0]}</span>
        <span>{r.size}</span>
      </div>
    </div>
  );
}
function hl(text, q){
  if(!q) return text;
  const i=text.toLowerCase().indexOf(q.toLowerCase());
  if(i<0) return text;
  return <>{text.slice(0,i)}<mark style={{background:'rgba(45,178,243,.2)',color:'inherit',borderRadius:3,padding:'0 var(--space-0-5)'}}>{text.slice(i,i+q.length)}</mark>{text.slice(i+q.length)}</>;
}

function SearchPreview({item, q, onClose, onDismiss}){
  const m=MATCH[item.match];
  return (
    <Dialog side="right" size={540} label={item.title} onClose={onClose}>
        <div style={{padding:'var(--space-4) var(--space-6)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',fontSize:'var(--text-xs)',color:'var(--ink-4)',fontWeight:'var(--weight-medium)',minWidth:0}}>
            {item.path.map((p,i)=>(<React.Fragment key={i}>{i>0 && <Icon name="chevron_right" size={11} style={{opacity:.6,flex:'none'}}/>}<span style={{whiteSpace:'nowrap'}}>{p}</span></React.Fragment>))}
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} title="Close" style={{flex:'none'}}><Icon name="x" size={17}/></button>
        </div>
        <div style={{flex:1,overflowY:'auto'}}>
          <div style={{padding:'var(--space-6) var(--space-6) var(--space-5)'}}>
            {item.type==='documents' ? <RxDocViewer compact r={{id:'s'+item.id, title:item.title}} paras={[item.snippet]}/> :
            <div style={{height:200,borderRadius:12,background:'var(--background)',border:'1px solid var(--border)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'var(--space-2-5)',color:'var(--ink-4)'}}>
              <Icon name={TYPE_ICON[item.type]||'file'} size={44}/>
              <span style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-medium)'}}>{item.dims||item.size} · {item.type}</span>
            </div>}
            <h2 style={{fontSize:'var(--text-lg)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',margin:'var(--space-5) 0 0',color:'var(--foreground)',lineHeight:1.3}}>{hl(item.title,q)}</h2>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',fontSize:'var(--text-sm)',color:'var(--muted-foreground)',margin:'var(--space-2-5) 0 0',flexWrap:'wrap'}}>
              <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}><Avatar id={item.who} size={20}/>{PEOPLE[item.who]?PEOPLE[item.who].name:'—'}</span>
              <span style={{width:3,height:3,borderRadius:'50%',background:'var(--ink-4)'}}></span>{item.time}
              <span style={{width:3,height:3,borderRadius:'50%',background:'var(--ink-4)'}}></span>{item.size}
            </div>
            <div style={{display:'inline-flex',alignItems:'center',gap:'var(--space-1-5)',marginTop:'var(--space-3)',padding:'var(--space-1-5) var(--space-2-5)',borderRadius:8,background:withAlpha(m.color,'14'),color:m.color,fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)'}}>
              <Icon name={m.icon} size={14}/>{m.label}{item.tag?`: ${item.tag}`:''}
            </div>
          </div>
          <div style={{padding:'0 var(--space-6) var(--space-6)'}}>
            <div className="eyebrow" style={{marginBottom:'var(--space-2)'}}>Matched excerpt</div>
            <div style={{fontSize:'var(--text-base)',lineHeight:1.65,color:'var(--secondary-foreground)',background:'var(--background)',border:'1px solid var(--border)',borderRadius:10,padding:'var(--space-3-5) var(--space-4)'}}>{hl(item.snippet,q)}</div>
            <div className="eyebrow" style={{margin:'var(--space-5) 0 var(--space-2-5)'}}>Details</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--space-2-5) var(--space-4)'}}>
              {[['Location',item.path.join(' / ')],['Type',item.type],['Size',item.size],['Dimensions',item.dims||'—'],['Owner',PEOPLE[item.who]?PEOPLE[item.who].name:'—'],['Modified',item.time]].map(([k,v])=>(
                <div key={k}><div className="muted" style={{fontSize:'var(--text-xs)',marginBottom:'var(--space-0-5)'}}>{k}</div><div style={{fontSize:'var(--text-sm)',color:'var(--foreground)',fontWeight:'var(--weight-medium)',wordBreak:'break-word'}}>{v}</div></div>
              ))}
            </div>
          </div>
        </div>
        <div style={{padding:'var(--space-3-5) var(--space-6)',borderTop:'1px solid var(--border)',display:'flex',gap:'var(--space-2-5)',background:'var(--background)'}}>
          <button className="btn btn-primary" style={{flex:1}}><Icon name="external" size={15}/>View File</button>
          <button className="btn btn-secondary btn-icon" title="Accept"><Icon name="check" size={16}/></button>
          <button className="btn btn-secondary btn-icon" title="Dismiss" onClick={onDismiss}><Icon name="x" size={16}/></button>
          <button className="btn btn-secondary btn-icon" title="Flag"><Icon name="flag" size={16}/></button>
        </div>
      </Dialog>
  );
}

// ---- AI overview of the result set ----
const OV_THEMES = [
  {label:'Quarterly close & reporting', prop:.366, color:'var(--accent)', note:'Q3/Q4 reforecasts, ledgers & close packets'},
  {label:'Budget & forecasting',        prop:.238, color:'var(--info)', note:'FY budget models, burn & pricing analysis'},
  {label:'Invoices & payments',         prop:.163, color:'var(--brand-gold)', note:'AP/AR records, terms & reconciliations'},
  {label:'Investor & earnings comms',   prop:.143, color:'var(--secondary-foreground)', note:'Call transcripts, decks & infographics'},
  {label:'Compliance & legal flags',    prop:.090, color:'var(--destructive)', note:'Items routed for review before filing'},
];
const OV_NOTABLE = [1, 5, 6]; // result ids

function OvBar({color, pct}){
  return (
    <div style={{height:5,borderRadius:3,background:'var(--border)',overflow:'hidden',flex:1}}>
      <div style={{width:pct+'%',height:'100%',background:color,borderRadius:3,transition:'width .5s cubic-bezier(.2,.8,.3,1)'}}></div>
    </div>
  );
}
function OvShimmer({w}){
  return (
    <div style={{position:'relative',overflow:'hidden',height:11,width:w,borderRadius:5,background:'var(--background)'}}>
      <div className="prog-sheen"></div>
    </div>
  );
}

function SearchOverview({q, count, analyzing, onClose, onOpen, onAsk}){
  const themes = OV_THEMES.map(t=>({...t, n: Math.max(1, Math.round(count*t.prop))}));
  const max = themes[0].n;
  const notable = OV_NOTABLE.map(id=>RESULTS.find(r=>r.id===id)).filter(Boolean);

  return (
    <div className="card" style={{padding:0,overflow:'hidden',marginBottom:'var(--space-4)',border:'1px solid var(--secondary-foreground)',
      boxShadow:'0 6px 24px rgba(138,99,196,.13)',position:'relative'}}>
      <div style={{position:'absolute',left:0,top:0,bottom:0,width:3,background:'var(--logo-grad)'}}></div>

      {/* header */}
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-4) var(--space-5) var(--space-3-5)',borderBottom:'1px solid var(--border)'}}>
        <span style={{width:34,height:34,borderRadius:9,background:'var(--logo-grad)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none',
          boxShadow:'0 2px 8px rgba(138,99,196,.3)'}}>
          <Icon name="sparkle" size={18} style={{color:'#fff'}}/>
        </span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)'}}>
            <span style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.01em',color:'var(--foreground)'}}>AI overview</span>
            <span className="badge" style={{background:'var(--secondary)',color:'var(--secondary-foreground)',height:18,fontSize:'var(--text-2xs)',fontWeight:'var(--weight-semibold)',letterSpacing:'.04em'}}>BETA</span>
          </div>
          <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:1}}>
            {analyzing ? <span style={{animation:'blink 1.1s ease-in-out infinite'}}>Reading the top matches…</span>
              : <>Synthesized across <b style={{color:'var(--secondary-foreground)',fontWeight:'var(--weight-semibold)'}}>{count.toLocaleString()}</b> results for &ldquo;{q}&rdquo;</>}
          </div>
        </div>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} title="Hide overview" style={{flex:'none'}}><Icon name="x" size={16}/></button>
      </div>

      {analyzing ? (
        <div style={{padding:'var(--space-5)',display:'flex',flexDirection:'column',gap:'var(--space-3)'}}>
          <OvShimmer w="92%"/><OvShimmer w="98%"/><OvShimmer w="74%"/>
          <div style={{display:'flex',gap:'var(--space-2)',marginTop:'var(--space-1-5)'}}><OvShimmer w={120}/><OvShimmer w={92}/><OvShimmer w={138}/></div>
        </div>
      ) : (
        <div style={{padding:'var(--space-4) var(--space-5) var(--space-4)'}}>
          {/* summary */}
          <p style={{fontSize:'var(--text-base)',lineHeight:1.6,color:'var(--secondary-foreground)',margin:0,textWrap:'pretty'}}>
            Most material clusters around <b style={{color:'var(--foreground)',fontWeight:'var(--weight-semibold)'}}>quarterly financial reporting and forecasting</b>. The
            strongest matches are Q3/Q4 close documents and budget models; a reconciled ledger and two flagged line items are routed for
            <b style={{color:'var(--foreground)',fontWeight:'var(--weight-semibold)'}}> legal review before filing</b>. Coverage spans 7 file types and 6 contributors,
            concentrated in the <b style={{color:'var(--foreground)',fontWeight:'var(--weight-semibold)'}}>Finance</b> and <b style={{color:'var(--foreground)',fontWeight:'var(--weight-semibold)'}}>Strategy</b> folders.
          </p>

          {/* themes */}
          <div className="eyebrow" style={{margin:'var(--space-5) 0 var(--space-3)'}}>Key themes</div>
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-3)'}}>
            {themes.map(t=>(
              <div key={t.label} style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
                <span style={{width:8,height:8,borderRadius:'50%',background:t.color,flex:'none'}}></span>
                <div style={{width:208,flex:'none',minWidth:0}}>
                  <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{t.label}</div>
                  <div className="muted" style={{fontSize:'var(--text-xs)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{t.note}</div>
                </div>
                <OvBar color={t.color} pct={Math.round(t.n/max*100)}/>
                <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--secondary-foreground)',width:48,textAlign:'right',flex:'none',fontVariantNumeric:'tabular-nums'}}>{t.n.toLocaleString()}</span>
              </div>
            ))}
          </div>

          {/* needs attention */}
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',marginTop:'var(--space-4)',padding:'var(--space-2-5) var(--space-3-5)',borderRadius:9,
            background:'var(--warning-subtle)',border:'1px solid #F4D9B8'}}>
            <Icon name="flag" size={15} style={{color:'var(--cat-orange)',flex:'none'}}/>
            <span style={{fontSize:'var(--text-sm)',color:'#9A3412',fontWeight:'var(--weight-medium)',lineHeight:1.4}}>
              <b style={{fontWeight:'var(--weight-semibold)'}}>2 items</b> flag line items for legal review before the quarter can be filed.
            </span>
          </div>

          {/* notable */}
          <div className="eyebrow" style={{margin:'var(--space-5) 0 var(--space-2-5)'}}>Notable in these results</div>
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-0-5)'}}>
            {notable.map(r=>{
              const m=MATCH[r.match];
              return (
                <button key={r.id} onClick={()=>onOpen&&onOpen(r)} style={{display:'flex',alignItems:'center',gap:'var(--space-3)',width:'100%',textAlign:'left',
                  border:0,background:'transparent',borderRadius:9,padding:'var(--space-2-5) var(--space-2)',cursor:'pointer',transition:'.12s'}}
                  onMouseEnter={e=>e.currentTarget.style.background='var(--secondary)'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <span style={{width:30,height:30,borderRadius:8,background:'var(--background)',border:'1px solid var(--border)',color:'var(--muted-foreground)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={TYPE_ICON[r.type]||'file'} size={15}/></span>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.title}</div>
                    <div className="muted" style={{fontSize:'var(--text-xs)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.snippet.replace(/^…|…$/g,'')}</div>
                  </div>
                  <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',color:m.color,fontWeight:'var(--weight-semibold)',fontSize:'var(--text-xs)',flex:'none',whiteSpace:'nowrap'}}><Icon name={m.icon} size={12}/>{m.label.split(' ')[0]}</span>
                  <Icon name="chevron_right" size={15} style={{color:'var(--ink-4)',flex:'none'}}/>
                </button>
              );
            })}
          </div>

          {/* footer */}
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',marginTop:'var(--space-4)',paddingTop:'var(--space-3-5)',borderTop:'1px solid var(--border)',flexWrap:'wrap'}}>
            <span className="muted" style={{fontSize:'var(--text-xs)',display:'flex',alignItems:'center',gap:'var(--space-1-5)',flex:1,minWidth:160}}>
              <Icon name="sparkle" size={12} style={{color:'var(--secondary-foreground)'}}/>Synthesized from the top 50 matches · AI can be imprecise
            </span>
            <button className="btn btn-secondary btn-sm" onClick={onAsk}><Icon name="sparkle" size={13} style={{color:'var(--secondary-foreground)'}}/>Ask a follow-up</button>
          </div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { SearchResults });
