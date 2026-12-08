// aisearch.jsx — AI Mode: a conversational answer page with narrative text,
// inline citations and linked sources (Perplexity-style), wired from the search bar's AI Mode.

const AI_ICON = {
  documents:{icon:'file',color:'var(--accent)'}, images:{icon:'image',color:'var(--info)'}, videos:{icon:'video',color:'var(--brand-gold)'},
  emails:{icon:'mail',color:'var(--secondary-foreground)'}, audio:{icon:'audio',color:'var(--accent)'}, code:{icon:'code',color:'var(--secondary-foreground)'}, other:{icon:'files',color:'var(--muted-foreground)'},
  collection:{icon:'folder',color:'var(--accent)'}, subject:{icon:'user',color:'var(--destructive)'}, device:{icon:'phone',color:'var(--primary)'},
};
function aiKind(k){ return AI_ICON[k] || AI_ICON.other; }

// build a deterministic, source-grounded answer for a query
function buildAnswer(q, h){
  h = h || {};
  const ql = (q||'').toLowerCase();
  const folders = (typeof FOLDERS!=='undefined') ? FOLDERS : [];
  const results = (typeof RESULTS!=='undefined') ? RESULTS : [];
  const subs = (typeof SUBJECTS!=='undefined') ? SUBJECTS : [];

  const tokens = ql.split(/\W+/).filter(w=>w.length>3);
  const matchScore = (s)=> tokens.reduce((n,w)=> n + (s.toLowerCase().includes(w)?1:0), 0);

  const folderA = folders.slice().sort((a,b)=>matchScore(b.name)-matchScore(a.name))[0] || folders[0];
  const folderB = folders.filter(f=>!folderA||f.id!==folderA.id).sort((a,b)=>matchScore(b.name)-matchScore(a.name))[0] || folders[1];
  const rankedDocs = results.slice().sort((a,b)=>matchScore(b.title+' '+b.snippet)-matchScore(a.title+' '+a.snippet));
  const docA = rankedDocs[0], docB = rankedDocs[1];
  const entity = subs.find(s=> tokens.length && tokens.some(w=> (s.name+' '+s.alias+' '+s.id).toLowerCase().includes(w)) );

  const person = (id)=> (typeof PEOPLE!=='undefined' && PEOPLE[id]) ? PEOPLE[id].name : id;
  const openFolder = (f)=>()=>{ if(h.setPage){ window.__reviewFolder=f.name; h.setPage('review'); } };
  const openDoc = (d)=>()=> h.flash && h.flash('Opening '+d.title+'\u2026');
  const openEntity = (e)=>()=> h.openEntity && h.openEntity(e.id);

  const sources = [];
  const S = (o)=>{ o.n = sources.length+1; sources.push(o); return o.n; };
  const c1 = folderA && S({ kind:'collection', title:folderA.name, meta:folderA.files+' files \u00b7 '+folderA.size+' \u00b7 '+folderA.types, snippet:'Owned by '+person(folderA.owner)+' \u00b7 updated '+folderA.updated, onOpen:openFolder(folderA) });
  const c2 = folderB && S({ kind:'collection', title:folderB.name, meta:folderB.files+' files \u00b7 '+folderB.size, snippet:'Owned by '+person(folderB.owner)+' \u00b7 updated '+folderB.updated, onOpen:openFolder(folderB) });
  const c3 = docA && S({ kind:docA.type, title:docA.title, meta:(docA.path?docA.path.join(' / '):'')+' \u00b7 '+docA.size, snippet:docA.snippet.replace(/^\u2026|\u2026$/g,''), onOpen:openDoc(docA) });
  const c4 = docB && S({ kind:docB.type, title:docB.title, meta:(docB.path?docB.path.join(' / '):'')+' \u00b7 '+docB.size, snippet:docB.snippet.replace(/^\u2026|\u2026$/g,''), onOpen:openDoc(docB) });
  const c5 = entity && S({ kind:'subject', title:entity.name, meta:entity.id+' \u00b7 '+entity.risk+' risk \u00b7 '+entity.status, snippet:'Assessed role: '+entity.role+'. Known aliases: '+entity.aliases.join(', ')+'.', onOpen:openEntity(entity) });

  const contribCount = new Set(results.map(r=>r.who)).size || 6;
  const totalFiles = (folderA?folderA.files:0) + (folderB?folderB.files:0);

  const paras = [];
  if(folderA){
    paras.push([
      'Across the ingested material, the strongest matches for \u201c', {q:true}, '\u201d cluster in the ',
      {cite:c1, text:folderA.name+' collection'}, ' \u2014 ', String(folderA.files), ' files spanning ', folderA.types,
      folderB ? [', with a second concentration in ', {cite:c2, text:folderB.name}, '.'] : '.',
    ].flat());
  }
  if(docA){
    paras.push([
      'The most relevant single item is ', {cite:c3, text:docA.title}, ' \u2014 ', lc(docA.snippet.replace(/^\u2026|\u2026$/g,'')),
      docB ? [' A related record, ', {cite:c4, text:docB.title}, ', ', lc(docB.snippet.replace(/^\u2026|\u2026$/g,'')) ] : '',
    ].flat());
  }
  if(entity){
    paras.push([
      '\u201c', {q:true}, '\u201d also resolves to a tracked entity: ', {cite:c5, text:entity.name+' ('+entity.id+')'},
      ', currently ', entity.status.toLowerCase(), ' at ', entity.risk.toLowerCase(), ' risk. Open the dossier for the full intelligence workup.',
    ]);
  } else {
    paras.push([
      'Coverage spans roughly ', String(contribCount), ' contributors. Two items in these records are routed for review before they can be relied on in a finished product',
      docA ? [' \u2014 see ', {cite:c3, text:docA.title}, '.'] : '.',
    ].flat());
  }

  const findings = [];
  if(folderA&&folderB) findings.push({ text:totalFiles+' files match across the '+folderA.name+' and '+folderB.name+' collections.', cites:[c1,c2] });
  if(docA) findings.push({ text:'Highest-relevance document: '+docA.title+'.', cites:[c3] });
  findings.push(entity ? { text:'1 tracked subject matches this query \u2014 '+entity.name+' ('+entity.risk+' risk).', cites:[c5] }
                       : { text:'2 items are flagged for legal review before filing.', cites:docA?[c3]:[] });

  const related = [
    'Who contributed most to \u201c'+q+'\u201d?',
    'Show only items flagged for review',
    folderA ? 'Summarize the '+folderA.name+' collection' : 'Summarize the top matches',
    entity ? 'Open '+entity.name+'\u2019s dossier' : 'What changed in the last 7 days?',
  ];

  return { paras, findings, sources, related, count:results.length||42 };
}
function lc(s){ return s ? s.charAt(0).toLowerCase()+s.slice(1) : s; }

// render a run of segments (strings, {q}, {cite,text})
function Segments({ segs, q, onCite }){
  return segs.map((s,i)=>{
    if(typeof s === 'string') return <React.Fragment key={i}>{s}</React.Fragment>;
    if(s.q) return <b key={i} style={{color:'var(--foreground)',fontWeight:'var(--weight-semibold)'}}>{q}</b>;
    if(s.cite) return <React.Fragment key={i}><b style={{color:'var(--foreground)',fontWeight:'var(--weight-semibold)'}}>{s.text}</b><CiteChip n={s.cite} onClick={()=>onCite&&onCite(s.cite)}/></React.Fragment>;
    return null;
  });
}
function CiteChip({ n, onClick }){
  return (
    <button onClick={onClick} title={'Source '+n} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',minWidth:16,height:16,padding:'0 var(--space-1)',
      margin:'0 var(--space-0-5)',verticalAlign:'top',borderRadius:5,border:'1px solid var(--border-strong)',background:'var(--background)',color:'var(--accent)',
      fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',fontFamily:'ui-monospace,Menlo,monospace',cursor:'pointer',lineHeight:1,transform:'translateY(1px)'}}>{n}</button>
  );
}

function AIMessage({ q, first, ctx }){
  const ans = React.useMemo(()=>buildAnswer(q, ctx), [q]);
  const [analyzing,setAnalyzing]=React.useState(!!first ? true : true);
  const [hl,setHl]=React.useState(null);
  React.useEffect(()=>{ const t=setTimeout(()=>setAnalyzing(false), 850); return ()=>clearTimeout(t); },[]);
  function onCite(n){ setHl(n); clearTimeout(window.__aiHl); window.__aiHl=setTimeout(()=>setHl(null), 1600); }

  return (
    <div style={{marginBottom:'var(--space-8)'}}>
      {/* question */}
      <div style={{display:'flex',alignItems:'flex-start',gap:'var(--space-3)',marginBottom:'var(--space-5)'}}>
        <span className="av" style={{width:30,height:30,background:(typeof PEOPLE!=='undefined'?PEOPLE.tyler.color:'var(--accent)'),fontSize:12,flex:'none'}}>TC</span>
        <h1 style={{fontSize:'var(--text-xl)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',color:'var(--foreground)',margin:0,lineHeight:1.3,paddingTop:'var(--space-0-5)'}}>{q}</h1>
      </div>

      {/* answer */}
      <div style={{display:'flex',gap:'var(--space-3)'}}>
        <span style={{width:30,height:30,flex:'none',borderRadius:9,background:'var(--logo-grad,linear-gradient(135deg,var(--accent),var(--purple),#E0648F))',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 2px 8px rgba(115,100,194,.3)'}}><Icon name="sparkle" size={16} style={{color:'#fff'}}/></span>
        <div style={{flex:1,minWidth:0}}>
          {analyzing ? (
            <div style={{display:'flex',flexDirection:'column',gap:'var(--space-3)',paddingTop:'var(--space-1-5)'}}>
              <div style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',fontWeight:'var(--weight-semibold)',display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-0-5)'}}>
                <Icon name="sparkle" size={14}/><span role="status" style={{animation:'blink 1.1s ease-in-out infinite'}}>Reading the top matches…</span>
              </div>
              <SkeletonText lines={3}/>
            </div>
          ) : (
            <React.Fragment>
              <div style={{fontSize:'var(--text-md)',lineHeight:1.72,color:'var(--secondary-foreground)',textWrap:'pretty'}}>
                {ans.paras.map((p,i)=>(
                  <p key={i} style={{margin:i?'14px 0 0':0}}><Segments segs={p} q={q} onCite={onCite}/></p>
                ))}
              </div>

              {/* key findings */}
              <div style={{marginTop:'var(--space-5)',border:'1px solid var(--border)',borderRadius:12,padding:'var(--space-4) var(--space-4)',background:'var(--background)'}}>
                <div className="eyebrow" style={{marginBottom:'var(--space-3)'}}>Key findings</div>
                <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>
                  {ans.findings.map((f,i)=>(
                    <div key={i} style={{display:'flex',gap:'var(--space-2-5)',fontSize:'var(--text-base)',color:'var(--secondary-foreground)',lineHeight:1.5}}>
                      <span style={{width:6,height:6,borderRadius:'50%',background:'var(--accent)',flex:'none',marginTop:'var(--space-2)'}}></span>
                      <span>{f.text}{f.cites.map(n=><CiteChip key={n} n={n} onClick={()=>onCite(n)}/>)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* sources */}
              <div style={{marginTop:'var(--space-6)'}}>
                <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-3)'}}>
                  <span className="eyebrow">Sources</span>
                  <span className="badge" style={{background:'var(--background)',color:'var(--muted-foreground)',border:'1px solid var(--border)',height:19,fontSize:'var(--text-2xs)'}}>{ans.sources.length}</span>
                  <span style={{flex:1,height:1,background:'var(--border)'}}></span>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--space-2-5)'}}>
                  {ans.sources.map(s=>{ const k=aiKind(s.kind), on=hl===s.n; return (
                    <button key={s.n} onClick={s.onOpen} style={{display:'flex',gap:'var(--space-3)',alignItems:'flex-start',textAlign:'left',border:'1px solid '+(on?'var(--accent)':'var(--border)'),
                      background:on?'var(--accent-subtle)':'#fff',borderRadius:11,padding:'var(--space-3) var(--space-3-5)',cursor:'pointer',transition:'.15s',boxShadow:on?'0 0 0 1px var(--accent)':'none'}}
                      onMouseEnter={e=>{ if(!on){e.currentTarget.style.borderColor='var(--border-strong)';e.currentTarget.style.background='var(--background)';} }}
                      onMouseLeave={e=>{ if(!on){e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.background='#fff';} }}>
                      <span style={{width:28,height:28,flex:'none',borderRadius:8,background:withAlpha(k.color,'18'),color:k.color,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:'var(--weight-semibold)',position:'relative'}}>
                        <Icon name={k.icon} size={14}/>
                        <span style={{position:'absolute',top:-6,left:-6,width:16,height:16,borderRadius:5,background:'var(--foreground)',color:'#fff',fontSize:9,fontFamily:'ui-monospace,Menlo,monospace',display:'flex',alignItems:'center',justifyContent:'center'}}>{s.n}</span>
                      </span>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{s.title}</div>
                        <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{s.meta}</div>
                        <div style={{fontSize:'var(--text-xs)',color:'var(--muted-foreground)',marginTop:'var(--space-1-5)',lineHeight:1.4,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{s.snippet}</div>
                      </div>
                      <Icon name="arrow_right" size={14} style={{color:'var(--ink-4)',flex:'none'}}/>
                    </button>
                  );})}
                </div>
              </div>

              {/* related */}
              <div style={{marginTop:'var(--space-6)'}}>
                <div className="eyebrow" style={{marginBottom:'var(--space-2-5)'}}>Related</div>
                <div style={{display:'flex',flexDirection:'column',gap:1}}>
                  {ans.related.map((r,i)=>(
                    <button key={i} onClick={()=>ctx.ask&&ctx.ask(r)} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',width:'100%',textAlign:'left',border:0,borderTop:'1px solid var(--border)',
                      background:'transparent',padding:'var(--space-3) var(--space-1-5)',cursor:'pointer',fontSize:'var(--text-base)',color:'var(--foreground)',fontWeight:'var(--weight-medium)',transition:'.12s'}}
                      onMouseEnter={e=>e.currentTarget.style.background='var(--background)'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <Icon name="plus" size={15} sw={2} style={{color:'var(--accent)',flex:'none'}}/>
                      <span style={{flex:1}}>{r}</span>
                      <Icon name="arrow_right" size={15} style={{color:'var(--ink-4)',flex:'none'}}/>
                    </button>
                  ))}
                </div>
              </div>

              <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-5)',display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}>
                <Icon name="sparkle" size={12} style={{color:'var(--secondary-foreground)'}}/>Synthesized from the top {ans.count.toLocaleString()} matches · AI can be imprecise — verify against the cited sources.
              </div>
            </React.Fragment>
          )}
        </div>
      </div>
    </div>
  );
}

function AISearchPage({ query, setPage, onSearch, openEntity, flash }){
  const [msgs,setMsgs] = React.useState(()=> query ? [query] : []);
  const [draft,setDraft] = React.useState('');
  const endRef = React.useRef(null);

  React.useEffect(()=>{ setMsgs(query ? [query] : []); }, [query]);

  function ask(text){
    const t=(text||'').trim(); if(!t) return;
    setMsgs(m=>[...m, t]); setDraft('');
    setTimeout(()=>{ endRef.current && (endRef.current.scrollTop = endRef.current.scrollHeight); }, 60);
  }
  const ctx = { setPage, openEntity, flash, ask };

  return (
    <div className="rise">
      {/* header */}
      <div style={{borderBottom:'1px solid var(--border)',background:'rgba(255,255,255,.65)',backdropFilter:'blur(4px)'}}>
        <div className="page" style={{paddingTop:'var(--space-3-5)',paddingBottom:'var(--space-3-5)',maxWidth:900}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
            <button onClick={()=>setPage('explore')} className="btn btn-secondary btn-sm"><Icon name="chevron_left" size={15} sw={2.2}/>Explore</button>
            <span style={{width:1,height:22,background:'var(--border-strong)'}}></span>
            <span style={{display:'inline-flex',alignItems:'center',gap:'var(--space-2)',fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>
              <span style={{width:26,height:26,borderRadius:8,background:'var(--logo-grad,linear-gradient(135deg,var(--accent),var(--purple),#E0648F))',display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="sparkle" size={14} style={{color:'#fff'}}/></span>
              AI Answers
            </span>
            <span className="badge" style={{background:'var(--secondary)',color:'var(--secondary-foreground)',height:18,fontSize:'var(--text-2xs)',fontWeight:'var(--weight-semibold)',letterSpacing:'.04em'}}>BETA</span>
            <div style={{flex:1}}></div>
            <button onClick={()=>onSearch&&onSearch(query)} className="btn btn-ghost btn-sm" style={{border:'1px solid var(--border-strong)'}}><Icon name="list" size={14}/>View as results</button>
          </div>
        </div>
      </div>

      {/* thread */}
      <div className="page" style={{paddingTop:'var(--space-8)',paddingBottom:150,maxWidth:900}}>
        {msgs.length===0 ? (
          <div style={{textAlign:'center',padding:'var(--space-16) var(--space-5)'}}>
            <span style={{width:52,height:52,borderRadius:14,background:'var(--logo-grad,linear-gradient(135deg,var(--accent),var(--purple),#E0648F))',display:'inline-flex',alignItems:'center',justifyContent:'center'}}><Icon name="sparkle" size={26} style={{color:'#fff'}}/></span>
            <div style={{fontSize:'var(--text-lg)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',marginTop:'var(--space-3-5)'}}>Ask anything about your content</div>
            <div className="muted" style={{fontSize:'var(--text-base)',marginTop:'var(--space-1-5)',maxWidth:420,marginLeft:'auto',marginRight:'auto',lineHeight:1.5}}>Get a synthesized answer with citations and links back to the files, exhibits and subjects it drew from.</div>
          </div>
        ) : msgs.map((m,i)=>(
          <AIMessage key={i+'|'+m} q={m} first={i===msgs.length-1} ctx={ctx}/>
        ))}
      </div>

      {/* composer */}
      <div style={{position:'fixed',left:0,right:0,bottom:0,zIndex:50,padding:'0 0 var(--space-6)',pointerEvents:'none'}}>
        <div className="page" style={{maxWidth:900,paddingBottom:0}}>
          <div className="card" style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-3) var(--space-3-5)',boxShadow:'var(--shadow-lg)',borderRadius:14,pointerEvents:'auto',background:'#fff'}}>
            <Icon name="sparkle" size={19} style={{color:'var(--secondary-foreground)',flex:'none'}}/>
            <input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>e.key==='Enter'&&ask(draft)}
              placeholder="Ask a follow-up…" style={{flex:1,border:0,outline:'none',fontSize:'var(--text-md)',fontFamily:'inherit',background:'transparent',color:'var(--foreground)'}}/>
            <button aria-label="Ask" title="Ask" className="btn btn-primary btn-icon" onClick={()=>ask(draft)} disabled={!draft.trim()} style={draft.trim()?{}:{opacity:.5,pointerEvents:'none'}}><Icon name="arrow_right" size={17} sw={2.2}/></button>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { AISearchPage, buildAnswer });
