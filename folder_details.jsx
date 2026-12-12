// folder_details.jsx — full breakdown of a folder, in a drawer that slides in from the left over the whole app.
// Sections: header · AI file summary + review breakdown · file topics · folder composition · folder metrics.

const FD_TOPICS = ['Finance','Q3 close','Invoices','Vendor contracts','Budget forecast','Board materials','Compliance','Payroll','Tax filings',
  'Mergers & acquisitions','Litigation hold','Privilege','Wire transfers','Offshore accounts','Procurement','Audit findings','Revenue recognition',
  'Expense reports','Legal review','Executive comms','Data retention','Cyprus routing','Helios Holdings','Arbitration','Pricing strategy'];
const FD_COMPOSITION = [
  {id:'documents', label:'Documents', icon:'file', color:'var(--accent)'},
  {id:'videos', label:'Videos', icon:'video', color:'var(--brand-gold)'},
  {id:'audio', label:'Audio', icon:'audio', color:'var(--purple)'},
  {id:'images', label:'Images', icon:'image', color:'var(--info)'},
  {id:'emails', label:'Emails', icon:'mail', color:'var(--success-foreground)'},
  {id:'chats', label:'Chats', icon:'comment', color:'var(--cat-pink)'},
  {id:'system', label:'System files', icon:'settings', color:'var(--secondary-foreground)'},
  {id:'code', label:'Code files', icon:'code', color:'var(--primary)'},
  {id:'other', label:'Other files', icon:'files', color:'var(--neutral-400)'},
];
const FD_REVIEW = [
  {id:'valuable', label:'Valuable', color:'var(--success-foreground)'},
  {id:'not', label:'No value', color:'var(--destructive-hover)'},
  {id:'unprocessed', label:'Unprocessed', color:'var(--neutral-400)'},
  {id:'blocked', label:'Blocked', color:'var(--brand-gold)'},
];

// split n into parts by weights, keeping the total exact
function fdSplit(n, weights){
  const sum = weights.reduce((a,b)=>a+b,0);
  const raw = weights.map(w=>n*w/sum), out = raw.map(Math.floor);
  let left = n - out.reduce((a,b)=>a+b,0);
  raw.map((r,i)=>[r-Math.floor(r),i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{ if(left>0){ out[i]++; left--; } });
  return out;
}
function fdData(f){
  const h = hashStr(f.name), rnd = k => ((h>>> (k%24)) % 97 + 3); // deterministic per folder
  const n = f.files;
  const review = fdSplit(n, [3+rnd(1)%6, 2+rnd(2)%5, 8+rnd(3)%9, 1+rnd(4)%2]);
  const comp = fdSplit(n, FD_COMPOSITION.map((c,i)=>i===0?30+rnd(i)%20:1+rnd(i+5)%14));
  const topics = FD_TOPICS.map((t,i)=>({t, n:Math.max(1, Math.round(n*(0.08+((rnd(i+7)*37)%90)/100)*(i<3?1.1:0.7)))})).map(x=>({...x,n:Math.min(n,x.n)})).sort((a,b)=>b.n-a.n);
  return {review, comp, topics};
}

function FdDonut({parts, colors, size=150, stroke=22, center, sub}){
  const total = parts.reduce((a,b)=>a+b,0) || 1, r=(size-stroke)/2, c=2*Math.PI*r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={sub+': '+center}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--secondary)" strokeWidth={stroke}/>
      {parts.map((p,i)=>{ const len=c*p/total, el=(
        <circle key={i} cx={size/2} cy={size/2} r={r} fill="none" stroke={colors[i]} strokeWidth={stroke}
          strokeDasharray={`${Math.max(0,len-2)} ${c}`} strokeDashoffset={-acc} transform={`rotate(-90 ${size/2} ${size/2})`}/>); acc+=len; return el; })}
      <text x="50%" y="47%" textAnchor="middle" style={{fontSize:'var(--text-xl)',fontWeight:'var(--weight-semibold)',fill:'var(--foreground)'}}>{center}</text>
      <text x="50%" y="62%" textAnchor="middle" style={{fontSize:'var(--text-xs)',fill:'var(--muted-foreground)'}}>{sub}</text>
    </svg>
  );
}

function FdSection({title, badge, children, right}){
  return (
    <section className="card card-pad" style={{boxShadow:'var(--shadow-sm)'}}>
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-3)'}}>
        <h3 style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',margin:0,letterSpacing:'-.01em'}}>{title}</h3>
        {badge}
        <div style={{flex:1}}></div>{right}
      </div>
      {children}
    </section>
  );
}

// the breakdown for one folder — or a bucket rolled up (bucketCount = how many folders it holds)
function FolderBreakdown({f, onTopic, onSearch, bucketCount}){
  const {review, comp, topics} = fdData(f);
  const [allTopics,setAllTopics] = React.useState(false);
  // D-111: topics and file types toggle on; a button in each card's heading searches with everything picked (topics + types)
  const [pickT,setPickT] = React.useState([]);
  const [pickC,setPickC] = React.useState([]);
  React.useEffect(()=>{ setAllTopics(false); setPickT([]); setPickC([]); },[f.id]);
  const tog = (arr,set,v)=>set(arr.includes(v)?arr.filter(x=>x!==v):[...arr,v]);
  const go = ()=>onSearch ? onSearch({topics:pickT, types:pickC.map(id=>FD_COMPOSITION.find(c=>c.id===id).label)}) : onTopic && onTopic(pickT[0]);
  const plural = (n,w)=>n+' '+w+(n===1?'':'s');
  const also = (n,w)=>n ? ' Also uses the '+plural(n,w)+' picked in the other card.' : '';
  const searchBtn = (n, what, other, otherW)=>(
    <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}>
      <button type="button" className="btn btn-ghost btn-sm" onClick={()=>what==='topic'?setPickT([]):setPickC([])}>Clear</button>
      <button type="button" className="btn btn-primary btn-sm" onClick={go} title={'Search this folder for files with '+(what==='topic'?'any of these topics':'these file types')+'.'+also(other, otherW)}>
        <Icon name="search" size={14}/>Search {plural(n, what==='topic'?'topic':'type')}{other?' + '+other:''}</button>
    </span>);
  if(!f.files) return (
    <div className="card card-pad" style={{textAlign:'center',padding:'var(--space-10) var(--space-5)'}}>
      <Icon name="folder" size={30} style={{color:'var(--muted-foreground)'}}/>
      <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',marginTop:'var(--space-2)'}}>This folder is empty</div>
      <p className="muted" style={{fontSize:'var(--text-sm)',margin:'var(--space-1-5) auto 0',maxWidth:340}}>Files will appear here once they’re uploaded or added from another folder.</p>
    </div>);
  const owner = (PEOPLE[f.owner]||{}).name || 'Unassigned';
  const valuablePct = Math.round(review[0]/f.files*100);
  const h = hashStr(f.name);
  const metrics = [
    {label:'Total size', value:f.size, sub:f.types},
    {label:'Custodians', value:String((bucketCount||1)+2+h%6), sub:'Owner: '+owner},
    {label:'Date range', value:'Jan 2023 – '+f.updated, sub:'Oldest → newest file'},
    {label:'Languages', value:String(1+h%4), sub:(h%3+(bucketCount?2:0))+' files need translation'},
    {label:'Duplicates', value:String(Math.round(f.files*.11)), sub:'Near-identical files'},
    {label:'Reviewed this week', value:String(Math.round(f.files*.34)), sub:'+'+(2+h%7)+' vs last week'},
    {label:'Avg. review time', value:(4+h%5)+'.'+(h%9)+' min', sub:'Per file'},
    {label:'Flagged', value:String(Math.round(f.files*.18)), sub:'Bookmark, Possible, Follow up'},
    {label:'Last activity', value:f.updated, sub:'by '+owner.split(' ')[0]},
  ];
  return (
    <div style={{display:'flex',flexDirection:'column',gap:'var(--space-4)'}}>
      <div className="fd-2col" style={{display:'grid',gridTemplateColumns:'minmax(0,1.25fr) minmax(0,1fr)',gap:'var(--space-4)'}}>
        <FdSection title={bucketCount?'Bucket summary':'File summary'} badge={<span className="attr attr--sm">AI generated</span>}>
          <p style={{fontSize:'var(--text-base)',lineHeight:1.65,margin:0,color:'var(--foreground)'}}>
            <b>{f.name}</b> holds {f.files} files{bucketCount?<React.Fragment> across <b>{bucketCount} folders</b></React.Fragment>:''}, mostly <b>{FD_COMPOSITION[comp.indexOf(Math.max(...comp))].label.toLowerCase()}</b>{bucketCount?'':' owned by '+owner}. The set centres on <b>{topics[0].t.toLowerCase()}</b> and <b>{topics[1].t.toLowerCase()}</b>, with recurring references to <b>{topics[2].t.toLowerCase()}</b>. {valuablePct}% of files are marked valuable so far, and {review[2]} are still waiting for review.
          </p>
          <p className="muted" style={{fontSize:'var(--text-xs)',margin:'var(--space-2-5) 0 0'}}>Summaries can be wrong — check the files before relying on them.</p>
        </FdSection>
        <FdSection title="Review breakdown">
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-4)'}}>
            <FdDonut parts={review} colors={FD_REVIEW.map(x=>x.color)} center={valuablePct+'%'} sub="valuable"/>
            <ul style={{listStyle:'none',margin:0,padding:0,display:'flex',flexDirection:'column',gap:'var(--space-2)',flex:1,minWidth:0}}>
              {FD_REVIEW.map((x,i)=>(
                <li key={x.id} style={{display:'flex',alignItems:'center',gap:'var(--space-2)',fontSize:'var(--text-sm)'}}>
                  <span aria-hidden="true" style={{width:10,height:10,borderRadius:3,background:x.color,flex:'none'}}></span>
                  <span style={{flex:1,color:'var(--secondary-foreground)'}}>{x.label}</span>
                  <b style={{fontWeight:'var(--weight-semibold)',fontVariantNumeric:'tabular-nums'}}>{review[i]}</b>
                </li>
              ))}
            </ul>
          </div>
        </FdSection>
      </div>

      <FdSection title="File topics" right={pickT.length ? searchBtn(pickT.length,'topic',pickC.length,'file type') : <span className="muted" style={{fontSize:'var(--text-xs)'}}>{topics.length} topics · pick any to search</span>}>
        <div role="group" aria-label="Topics to search for" style={{display:'flex',flexWrap:'wrap',gap:'var(--space-2)'}}>
          {(allTopics?topics:topics.slice(0,20)).map(x=>(
            <button key={x.t} type="button" className="chip" aria-pressed={pickT.includes(x.t)} onClick={()=>tog(pickT,setPickT,x.t)}
              title={(pickT.includes(x.t)?'Remove ':'Add ')+x.t+' ('+x.n+' files)'}>
              {x.t}<span className="fd-chip-n">{x.n}</span>
            </button>
          ))}
          {topics.length>20 && <button className="linkish" onClick={()=>setAllTopics(v=>!v)} style={{border:0,background:'transparent',fontSize:'var(--text-sm)',fontFamily:'inherit',padding:'0 var(--space-1-5)'}}>{allTopics?'Show fewer':'Show all '+topics.length}</button>}
        </div>
      </FdSection>

      <FdSection title="Folder composition" right={pickC.length ? searchBtn(pickC.length,'type',pickT.length,'topic') : <span className="muted" style={{fontSize:'var(--text-xs)'}}>{f.files} files · pick any to search</span>}>
        <div role="img" aria-label="Composition by file type" style={{display:'flex',height:12,borderRadius:6,overflow:'hidden',background:'var(--secondary)',marginBottom:'var(--space-3-5)'}}>
          {comp.map((v,i)=>v>0 && <span key={i} style={{width:(v/f.files*100)+'%',background:FD_COMPOSITION[i].color}}></span>)}
        </div>
        <div className="fd-3col" role="group" aria-label="File types to search for" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:'var(--space-2-5)'}}>
          {FD_COMPOSITION.map((c,i)=>(
            <button key={c.id} type="button" className="fd-kind" aria-pressed={pickC.includes(c.id)} disabled={!comp[i]} onClick={()=>tog(pickC,setPickC,c.id)}
              title={comp[i] ? (pickC.includes(c.id)?'Remove ':'Add ')+c.label.toLowerCase()+' ('+comp[i]+' files)' : 'No '+c.label.toLowerCase()+' in this folder'}>
              <span style={{width:30,height:30,borderRadius:8,background:withAlpha(c.color,'18'),color:c.color,display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={c.icon} size={15}/></span>
              <span style={{flex:1,minWidth:0}}>
                <span style={{display:'block',fontSize:'var(--text-sm)',color:'var(--secondary-foreground)'}}>{c.label}</span>
                <span style={{display:'block',fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{comp[i]} <span className="muted" style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-medium)'}}>{Math.round(comp[i]/f.files*100)}%</span></span>
              </span>
              {pickC.includes(c.id) && <Icon name="check" size={15} style={{color:'var(--accent)',flex:'none'}}/>}
            </button>
          ))}
        </div>
      </FdSection>

      <FdSection title={bucketCount?'Bucket metrics':'Folder metrics'}>
        <div className="fd-3col" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:'var(--space-2-5)'}}>
          {metrics.map(m=>(
            <div key={m.label} style={{padding:'var(--space-3) var(--space-3-5)',borderRadius:9,background:'var(--background)',border:'1px solid var(--border)'}}>
              <div style={{fontSize:'var(--text-xs)',color:'var(--secondary-foreground)'}}>{m.label}</div>
              <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',marginTop:'var(--space-1)',color:'var(--foreground)'}}>{m.value}</div>
              <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>{m.sub}</div>
            </div>
          ))}
        </div>
      </FdSection>
    </div>
  );
}

function FolderDetailsDrawer({folder:f, fav, onToggleFav, onClose, onBrowse, onTopic, onSearch}){
  const bucket = !!f.bucket;
  const [sel,setSel] = React.useState('overview');          // bucket: 'overview' or a child folder id
  const closeRef = React.useRef(), bodyRef = React.useRef();
  React.useEffect(()=>{ closeRef.current && closeRef.current.focus(); },[]);   // Dialog handles Escape + focus return
  React.useEffect(()=>{ if(bodyRef.current) bodyRef.current.scrollTop=0; },[sel]);
  const shown = !bucket || sel==='overview' ? f : f.children.find(c=>c.id===sel);
  const tabBtn = (id, label, sub, icon)=>{
    const on = sel===id;
    return (
      <button key={id} role="tab" aria-selected={on} aria-controls="fd-panel" onClick={()=>setSel(id)}
        style={{display:'flex',alignItems:'flex-start',gap:'var(--space-2-5)',width:'100%',textAlign:'left',padding:'var(--space-2-5) var(--space-2-5)',borderRadius:8,border:0,cursor:'pointer',fontFamily:'inherit',
          background:on?'#fff':'transparent',boxShadow:on?'var(--shadow-sm)':'none',outline:on?'1px solid var(--border)':'none'}}
        onMouseEnter={e=>{ if(!on) e.currentTarget.style.background='rgba(255,255,255,.6)'; }} onMouseLeave={e=>{ if(!on) e.currentTarget.style.background='transparent'; }}>
        <Icon name={icon} size={15} style={{color:on?'var(--accent)':'var(--muted-foreground)',flex:'none',marginTop:1}}/>
        <span style={{minWidth:0,flex:1}}>
          <span style={{display:'block',fontSize:'var(--text-sm)',fontWeight:on?600:500,color:on?'var(--accent)':'var(--foreground)',lineHeight:1.35}}>{label}</span>
          <span className="muted" style={{display:'block',fontSize:'var(--text-xs)',marginTop:1}}>{sub}</span>
        </span>
      </button>
    );
  };
  return (
    <Dialog side="right" size={bucket?1000:760} labelledBy="fd-title" panelStyle={{background:'var(--background)'}} onClose={onClose}>
        <header className="fd-header" style={{background:'#fff',borderBottom:'1px solid var(--border)',padding:'var(--space-4) var(--space-5) var(--space-4) var(--space-6)',display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
          <FavStar on={fav} onToggle={onToggleFav} size={20}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',minWidth:0}}>
              <h2 id="fd-title" style={{fontSize:'var(--text-lg)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',margin:0,color:'var(--foreground)',lineHeight:1.25,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{f.name}</h2>
              {bucket && <BucketBadge/>}
            </div>
            <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-0-5)'}}>Updated {f.updated} · {bucket?f.children.length+' folders · ':''}{f.files} files · {f.size}</div>
          </div>
          <button className="btn btn-primary" onClick={()=>onBrowse(bucket && sel!=='overview' ? shown.name : f.name)}><Icon name="folder" size={16}/>{bucket && sel!=='overview' ? 'Browse this folder' : 'Browse files'}</button>
          <button ref={closeRef} className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close folder details" title="Close"><Icon name="x" size={18}/></button>
        </header>

        <div className="fd-body" style={{flex:1,minHeight:0,display:'flex'}}>
          {bucket && (
            <nav className="fd-nav" aria-label="Folders in this bucket" style={{width:236,flex:'none',borderRight:'1px solid var(--border)',padding:'var(--space-3-5) var(--space-2-5)',overflowY:'auto',background:'var(--secondary)'}}>
              <div role="tablist" aria-orientation="vertical" style={{display:'flex',flexDirection:'column',gap:'var(--space-0-5)'}}>
                {tabBtn('overview','Overview','Whole bucket · '+f.files+' files','layers')}
                <div className="eyebrow" style={{padding:'var(--space-3) var(--space-2-5) var(--space-1)'}}>Folders · {f.children.length}</div>
                {f.children.map(c=>tabBtn(c.id, c.name, c.files+' files · '+c.size, 'folder'))}
              </div>
            </nav>
          )}
          <div ref={bodyRef} id="fd-panel" className="fd-panel" role={bucket?'tabpanel':undefined} style={{flex:1,minWidth:0,minHeight:0,overflowY:'auto',padding:'var(--space-5) var(--space-6) var(--space-8)'}}>
            {bucket && sel!=='overview' && (
              <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-3-5)'}}>
                <Icon name="folder" size={17} style={{color:'var(--muted-foreground)'}}/>
                <span style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.01em'}}>{shown.name}</span>
                <span className="muted" style={{fontSize:'var(--text-sm)'}}>· Updated {shown.updated}</span>
              </div>
            )}
            <FolderBreakdown f={shown} onTopic={t=>onTopic && onTopic(t, bucket && sel!=='overview' ? shown.name : f.name)}
              onSearch={onSearch ? (q=>onSearch(q, bucket && sel!=='overview' ? shown.name : f.name)) : null} bucketCount={bucket && sel==='overview' ? f.children.length : 0}/>
          </div>
        </div>
      </Dialog>
  );
}

Object.assign(window, { FolderDetailsDrawer, FolderBreakdown });
