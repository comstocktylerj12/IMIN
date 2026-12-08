// knowledge.jsx — Knowledge Management workspace: capture tribal knowledge into the ecosystem

const K_SOURCES = [
  {name:'Notion', sub:'Team wiki', color:'var(--foreground)', count:512, state:'synced', t:'4m ago'},
  {name:'Confluence', sub:'Ops space', color:'var(--accent)', count:1840, state:'synced', t:'1h ago'},
  {name:'OneNote', sub:'Analyst notebooks', color:'var(--secondary-foreground)', count:286, state:'syncing', t:'now'},
  {name:'Slack', sub:'#ops-floor archive', color:'var(--success)', count:9420, state:'synced', t:'12m ago'},
  {name:'SharePoint', sub:'Legacy share', color:'var(--brand-gold)', count:638, state:'review', t:'—'},
  {name:'Local notes', sub:'Desktop imports', color:'var(--primary)', count:74, state:'synced', t:'2h ago'},
];
const K_STATE = {
  synced:{label:'Synced', color:'var(--success)', dot:'var(--success)'},
  syncing:{label:'Syncing…', color:'var(--brand-gold)', dot:'var(--brand-gold)'},
  review:{label:'Needs review', color:'var(--destructive)', dot:'var(--destructive)'},
};
const K_CAPTURE = [
  {who:'maya', where:'Slack · #ops-floor', text:'Walkthrough of the northern terminal collection workaround when the primary feed drops.', kind:'Procedure'},
  {who:'sam', where:'OneNote · Sam W.', text:'Contact protocol & cadence for the regional liaison — kept only in personal notes.', kind:'Contact'},
  {who:'diego', where:'Desktop · imagery-tips.md', text:'Thermal capture calibration settings that consistently beat the defaults.', kind:'Technique'},
  {who:'priya', where:'Confluence draft', text:'Reporting-threshold edge cases the standing guidance does not cover.', kind:'Guidance'},
];
const K_ARTICLES = [
  {title:'Northern Terminal — Collection Playbook', who:'maya', tags:['collection','ports'], excerpt:'End-to-end steps for tasking, fallback feeds, and quality checks against the northern terminal.', endorse:14, updated:'Jun 4'},
  {title:'Reading the Throughput Model', who:'priya', tags:['analysis','method'], excerpt:'How to interpret the quarterly throughput model, including the assumptions that most often mislead.', endorse:9, updated:'Jun 3'},
  {title:'Liaison Cadence & Etiquette', who:'sam', tags:['liaison','contacts'], excerpt:'Who to contact, when, and the phrasing that keeps coordination channels open.', endorse:21, updated:'Jun 2'},
  {title:'Thermal Imagery — Field Calibration', who:'diego', tags:['imagery','technique'], excerpt:'Calibration presets and gotchas for thermal captures across humidity bands.', endorse:7, updated:'Jun 1'},
  {title:'Sensor Grid — Trip Triage', who:'noah', tags:['sensors','triage'], excerpt:'A fast decision tree for separating real sensor trips from environmental noise.', endorse:11, updated:'May 30'},
  {title:'Cable Drafting — House Style', who:'lena', tags:['writing','memos'], excerpt:'The conventions that get cables through clearance on the first pass.', endorse:18, updated:'May 29'},
];
const K_TAG = {color:'var(--success)', tint:'var(--success-subtle)'};

function KnowledgeWorkspace({setPage, flash}){
  const [capture,setCapture]=React.useState(K_CAPTURE);
  function imp(i){ setCapture(c=>c.filter((_,j)=>j!==i)); flash&&flash('Imported into the knowledge base'); }

  return (
    <div className="rise">
      <WsHeader name="Knowledge Share" setPage={setPage}
        action={<button className="btn btn-primary" onClick={()=>flash&&flash('Capture started — pick a source or write a note')}><Icon name="plus" size={16} sw={2.2}/>Capture knowledge</button>}/>
      <div className="page" style={{paddingTop:'var(--space-6)'}}>
        {/* banner */}
        <div className="card" data-tour="lang-banner" style={{padding:'var(--space-5) var(--space-6)',marginBottom:'var(--space-6)',position:'relative',overflow:'hidden'}}>
          <HeroPattern opacity={0.5}/>
          <div style={{position:'relative',zIndex:1,display:'flex',alignItems:'center',gap:'var(--space-8)',flexWrap:'wrap'}}>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-3-5)',flex:1,minWidth:260}}>
              <span style={{width:46,height:46,borderRadius:12,background:'var(--success-subtle)',color:'var(--success)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name="bulb" size={23}/></span>
              <div>
                <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',color:'var(--foreground)'}}>Bring tribal knowledge into the ecosystem</div>
                <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-0-5)'}}>Connect the places people already keep notes, then capture what only lives in their heads.</div>
              </div>
            </div>
            {[['Notes captured','142','var(--success)'],['Contributors','23','var(--accent)'],['Sources connected','8','var(--secondary-foreground)']].map(([l,v,c])=>(
              <div key={l} style={{textAlign:'center',flex:'none'}}>
                <div style={{fontSize:'var(--text-xl)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.03em',color:c}}>{v}</div>
                <div className="muted" style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-medium)'}}>{l}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) 380px',gap:'var(--space-6)',alignItems:'start'}}>
          <div style={{minWidth:0}}>
            <SectionHead title="Knowledge articles" sub="Documented know-how, endorsed by the team" icon="book"/>
            <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:'var(--space-4)',marginBottom:'var(--space-8)'}} data-tour="lang-articles">
              {K_ARTICLES.map((a,i)=>(
                <div key={i} className="card card-hover card-pad" style={{cursor:'pointer',display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}} onClick={()=>flash&&flash(`Opening “${a.title}”`)}>
                  <div style={{display:'flex',gap:'var(--space-1-5)',flexWrap:'wrap'}}>
                    {a.tags.map(t=><span key={t} className="badge" style={{background:K_TAG.tint,color:K_TAG.color,height:20}}>{t}</span>)}
                  </div>
                  <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',letterSpacing:'-.01em',lineHeight:1.3}}>{a.title}</div>
                  <div className="sec" style={{fontSize:'var(--text-sm)',lineHeight:1.5}}>{a.excerpt}</div>
                  <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',marginTop:'auto',paddingTop:'var(--space-3)',borderTop:'1px solid var(--border)'}}>
                    <Avatar id={a.who} size={22}/>
                    <span style={{fontSize:'var(--text-xs)',color:'var(--secondary-foreground)',fontWeight:'var(--weight-medium)'}}>{PEOPLE[a.who].name.split(' ')[0]}</span>
                    <span style={{width:3,height:3,borderRadius:'50%',background:'var(--ink-4)'}}></span>
                    <span className="muted" style={{fontSize:'var(--text-xs)'}}>{a.updated}</span>
                    <div style={{flex:1}}></div>
                    <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--muted-foreground)'}}><Icon name="check" size={14} sw={2.4} style={{color:'var(--success)'}}/>{a.endorse}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* right rail */}
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-5)'}}>
            <div className="card card-pad" data-tour="lang-sources">
              <SectionHead title="Connected sources" sub="Where notes already live" icon="link"/>
              <div style={{display:'flex',flexDirection:'column',gap:'var(--space-1)'}}>
                {K_SOURCES.map((s,i)=>{
                  const st=K_STATE[s.state];
                  return (
                    <div key={s.name} style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-2-5) var(--space-1-5)',borderTop:i?'1px solid var(--border)':0}}>
                      <span style={{width:32,height:32,borderRadius:8,background:s.color,color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',flex:'none',fontWeight:'var(--weight-semibold)',fontSize:'var(--text-sm)'}}>{s.name[0]}</span>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{s.name}</div>
                        <div className="muted" style={{fontSize:'var(--text-xs)'}}>{s.sub} · {s.count.toLocaleString()} items</div>
                      </div>
                      <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:st.color,flex:'none'}}>
                        <span style={{width:6,height:6,borderRadius:'50%',background:st.dot}}></span>{st.label}
                      </span>
                    </div>
                  );
                })}
              </div>
              <button className="btn btn-secondary btn-sm" style={{width:'100%',marginTop:'var(--space-3)'}} onClick={()=>flash&&flash('Connect a new source')}><Icon name="plus" size={14}/>Connect a source</button>
            </div>

            <div className="card card-pad" data-tour="lang-capture">
              <SectionHead title="Suggested to capture" sub="Knowledge stuck in one person's notes" icon="bulb"/>
              <div style={{display:'flex',flexDirection:'column',gap:'var(--space-3)'}}>
                {capture.map((c,i)=>(
                  <div key={i} style={{border:'1px solid var(--border)',borderRadius:11,padding:'var(--space-3) var(--space-3-5)',background:'var(--background)'}}>
                    <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-2)'}}>
                      <Avatar id={c.who} size={20}/>
                      <span style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{PEOPLE[c.who].name.split(' ')[0]}</span>
                      <span className="badge" style={{background:'#fff',border:'1px solid var(--border-strong)',color:'var(--muted-foreground)',height:18,fontWeight:'var(--weight-medium)'}}>{c.kind}</span>
                      <div style={{flex:1}}></div>
                      <span className="muted" style={{fontSize:'var(--text-xs)',fontFamily:'ui-monospace,Menlo,monospace'}}>{c.where}</span>
                    </div>
                    <div style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',lineHeight:1.5,marginBottom:'var(--space-2-5)'}}>{c.text}</div>
                    <div style={{display:'flex',gap:'var(--space-2)'}}>
                      <button className="btn btn-primary btn-sm" style={{flex:1}} onClick={()=>imp(i)}><Icon name="download" size={13}/>Import</button>
                      <button className="btn btn-ghost btn-sm" style={{border:'1px solid var(--border-strong)'}} onClick={()=>setCapture(cc=>cc.filter((_,j)=>j!==i))}>Dismiss</button>
                    </div>
                  </div>
                ))}
                {!capture.length && (
                  <div style={{textAlign:'center',padding:'var(--space-6) var(--space-2)'}}>
                    <span style={{width:36,height:36,borderRadius:10,background:'var(--success-subtle)',color:'var(--success)',display:'inline-flex',alignItems:'center',justifyContent:'center'}}><Icon name="check" size={18} sw={2.4}/></span>
                    <div style={{fontSize:'var(--text-sm)',color:'var(--muted-foreground)',marginTop:'var(--space-2)',fontWeight:'var(--weight-medium)'}}>All caught up — nothing waiting to capture.</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { KnowledgeWorkspace });
