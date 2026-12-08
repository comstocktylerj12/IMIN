// agents_askai.jsx — "Ask AI" right-side drawer: Chat · Agents · Activity

function AskAIDrawer({ onClose, openRun, glyph='diamond', flat=false, framing='codename' }){
  const [tabPick,setTab] = React.useState('chat');
  const fleetOn = useLab('agent_fleet');
  const tab = fleetOn ? tabPick : 'chat'; // Agents & Activity tabs belong to the AI agent fleet Lab
  const attn = fleetOn ? needsYou() : [];
  const tabs = !fleetOn ? [] : [
    ['chat','Chat','message',0],
    ['agents','Agents','cpu',attn.length],
    ['activity','Activity','pulse',0],
  ];
  function goRun(id){ onClose(); openRun && openRun(id); }

  return (
    <Dialog side="right" size={480} label="Ask AI" onClose={onClose}>
        {/* header */}
        <div style={{padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
          <FleetToken size={36}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',display:'flex',alignItems:'center',gap:'var(--space-2)'}}>AI Search
              <span className="badge" style={{background:'var(--accent-subtle)',color:'var(--accent)',height:17,fontSize:'var(--text-2xs)',letterSpacing:'.04em'}}>COPILOT</span></div>
            <div className="muted" style={{fontSize:'var(--text-xs)'}}>Scoped to <b style={{fontWeight:'var(--weight-semibold)',color:'var(--secondary-foreground)'}}>Vantage v. Meridian</b></div>
          </div>
          <button aria-label="Close" title="Close" className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><Icon name="x" size={17}/></button>
        </div>
        {/* tabs */}
        {tabs.length>0 &&
        <div style={{display:'flex',gap:'var(--space-0-5)',padding:'0 var(--space-3-5)',borderBottom:'1px solid var(--border)'}}>
          {tabs.map(([id,lb,ic,n])=>(
            <button key={id} onClick={()=>setTab(id)} className="seg-tab" style={{display:'flex',alignItems:'center',gap:'var(--space-2)',padding:'var(--space-3) var(--space-3)',marginRight:'var(--space-1)',
              fontSize:'var(--text-sm)',fontWeight:tab===id?600:500,color:tab===id?'var(--foreground)':'var(--muted-foreground)',position:'relative'}}>
              <Icon name={ic} size={15}/>{lb}
              {n>0 && <span className="badge" style={{background:'var(--cat-amber-subtle)',color:'var(--brand-gold)',height:17,fontSize:'var(--text-2xs)',padding:'0 var(--space-1-5)'}}>{n}</span>}
              {tab===id && <span style={{position:'absolute',left:6,right:6,bottom:-1,height:2,background:'var(--primary)',borderRadius:2}}></span>}
            </button>
          ))}
        </div>}
        {/* body */}
        {tab==='chat' && <AskChat fleetOn={fleetOn} delegateOn={labActive('agent_delegate')} glyph={glyph} flat={flat} framing={framing} goRun={goRun}/>}
        {tab==='agents' && <AskAgents glyph={glyph} flat={flat} framing={framing} goRun={goRun} onClose={onClose}/>}
        {tab==='activity' && <AskActivity glyph={glyph} flat={flat} framing={framing} goRun={goRun}/>}
      </Dialog>
  );
}

// ---------- Chat tab ----------
const SUGGESTED = [
  'What needs my attention today?',
  'Where are we on document review?',
  'Summarize the privilege review',
  'Draft a reply to the MSJ',
];
function aiReply(text){
  const q = text.toLowerCase();
  if(/privilege|priv\b|log/.test(q)) return {txt:'CASSIUS has 12 attorney–client privilege entries waiting for your approval on the GC separation set — 84% reviewed. Nothing has been written to the log yet.', run:'AR-318', cta:'Open CASSIUS review'};
  if(/clear|press|statement|publicity|3\.6/.test(q)) return {txt:'VESTA finished screening the MSJ press release: 5 findings, 2 high-risk (a privilege reference in ¶3 and a Rule 3.6 trial-publicity line). Ready for your clearance decision.', run:'AR-310', cta:'Open VESTA findings'};
  if(/review|coding|document|doc|hot|production/.test(q)) return {txt:'ATLAS is 62% through VANT-PROD-002 — 2,981 of 4,820 documents coded, 41 hot docs queued for your second-level review. About 24 minutes left.', run:'AR-322', cta:'Open ATLAS run'};
  if(/draft|brief|reply|motion|msj|write|argument/.test(q)) return {txt:'SOLON is drafting the MSJ argument in co-pilot mode (§ III.A & B done). I can start a reply-brief draft or continue the current section — you’ll approve each paragraph.', delegate:'solon', cta:'Delegate to SOLON'};
  if(/depo|deposition|henderson|exhibit/.test(q)) return {txt:'JUNO’s Henderson outline is paused at 30% (14 exhibits linked) — you paused it to prioritise the privilege deadline. Want me to resume it?', run:'AR-298', cta:'Open JUNO run'};
  if(/attention|today|need|waiting|urgent/.test(q)) return {txt:'Three things need you right now:\n• CASSIUS — approve 12 privilege-log entries\n• VESTA — clear the MSJ press release (2 high-risk findings)\n• ATLAS — 4 hot-doc coding conflicts on the Caldwell custodian', agents:true};
  if(/research|case law|spoliation|memo|9th/.test(q)) return {txt:'ORACLE filed a 3-page memo on 9th Circuit spoliation sanctions (9 authorities) to Knowledge 14 minutes ago. Want the summary or the full memo?', run:'AR-287', cta:'Open ORACLE memo'};
  return {txt:'I can search the matter record, draft from the file, or put an agent on it. Try asking about the privilege review, document coding, the MSJ press release, or deposition prep.'};
}

function aiReplyPlain(text){
  const q = text.toLowerCase();
  if(/privilege|priv\b|log/.test(q)) return {txt:'The privilege review on the GC separation set is 84% reviewed. 12 entries are marked attorney–client privileged and waiting for your approval before they go on the log.'};
  if(/clear|press|statement|publicity|3\.6/.test(q)) return {txt:'The MSJ press release is in Clearance with 5 open findings, 2 high-risk: a privilege reference in ¶3 and a Rule 3.6 trial-publicity line. It needs your review before release.'};
  if(/review|coding|document|doc|hot|production/.test(q)) return {txt:'VANT-PROD-002 is 62% coded — 2,981 of 4,820 documents. 41 hot documents are queued for your second-level review.'};
  if(/draft|brief|reply|motion|msj|write|argument/.test(q)) return {txt:'The MSJ argument has § III.A and § III.B drafted. I can outline a reply brief from the record, or summarise the opposition’s main points for you to respond to.'};
  if(/depo|deposition|henderson|exhibit/.test(q)) return {txt:'The Henderson deposition outline is about 30% done, with 14 exhibits linked so far. Want me to list the exhibits or the open topics?'};
  if(/attention|today|need|waiting|urgent/.test(q)) return {txt:'Three things need you today:\n• Approve 12 privilege-log entries\n• Clear the MSJ press release (2 high-risk findings)\n• Second-level review of 41 hot documents'};
  if(/research|case law|spoliation|memo|9th/.test(q)) return {txt:'There’s a 3-page memo on 9th Circuit spoliation sanctions (9 authorities) in Knowledge, filed this morning. Want the summary?'};
  return {txt:'I can search the matter record, summarise documents, and help you draft from the file. Try asking about the privilege review, document coding, the MSJ press release, or deposition prep.'};
}

function AskChat({ fleetOn, delegateOn, glyph, flat, framing, goRun }){
  const [msgs,setMsgs] = React.useState([
    {who:'ai', txt: fleetOn
      ? 'Hi Tyler — I’m Donovan, your AI copilot on Vantage v. Meridian. Ask me anything about the matter, and I can hand work to an agent when it helps.'
      : 'Hi Tyler — I’m Donovan, your AI copilot on Vantage v. Meridian. Ask me anything about the matter.'},
  ]);
  const [val,setVal] = React.useState('');
  const [thinking,setThinking] = React.useState(false);
  const bodyRef = React.useRef(null);
  React.useEffect(()=>{ const el=bodyRef.current; if(el) el.scrollTop=el.scrollHeight; },[msgs,thinking]);

  function send(text){
    const t=(text||val).trim(); if(!t) return;
    setMsgs(m=>[...m,{who:'me',txt:t}]); setVal(''); setThinking(true);
    setTimeout(()=>{
      const r = fleetOn ? aiReply(t) : aiReplyPlain(t);
      setThinking(false);
      setMsgs(m=>[...m,{who:'ai',...r}]);
    }, 650);
  }

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',minHeight:0}}>
      <div ref={bodyRef} style={{flex:1,overflowY:'auto',padding:'var(--space-5)'}}>
        <div style={{display:'flex',flexDirection:'column',gap:'var(--space-3-5)'}}>
          {msgs.map((m,i)=> m.who==='me' ? (
            <div key={i} style={{alignSelf:'flex-end',maxWidth:'85%',background:'var(--primary)',color:'#fff',padding:'var(--space-2-5) var(--space-3-5)',borderRadius:'13px 13px 4px 13px',fontSize:'var(--text-sm)',lineHeight:1.5,whiteSpace:'pre-wrap'}}>{m.txt}</div>
          ) : (
            <div key={i} style={{display:'flex',gap:'var(--space-2-5)',maxWidth:'92%'}}>
              <FleetToken size={26}/>
              <div style={{minWidth:0}}>
                <div style={{background:'var(--background)',border:'1px solid var(--border)',padding:'var(--space-2-5) var(--space-3-5)',borderRadius:'13px 13px 13px 4px',fontSize:'var(--text-sm)',lineHeight:1.55,color:'var(--secondary-foreground)',whiteSpace:'pre-wrap'}}>{m.txt}</div>
                {(m.cta) && (m.run ? fleetOn : delegateOn) &&
                  <button onClick={()=> m.run ? goRun(m.run) : (window.__openKickoff && window.__openKickoff(m.delegate))}
                    className="btn btn-secondary btn-sm" style={{marginTop:'var(--space-2)'}}>
                    {m.run ? <Icon name="arrow_right" size={13}/> : <Icon name="sparkle" size={13} style={{color:'var(--accent)'}}/>}{m.cta}</button>}
              </div>
            </div>
          ))}
          {thinking &&
            <div style={{display:'flex',gap:'var(--space-2-5)',alignItems:'center'}}>
              <FleetToken size={26}/>
              <div style={{display:'flex',gap:'var(--space-1)',padding:'var(--space-3) var(--space-3-5)',background:'var(--background)',border:'1px solid var(--border)',borderRadius:13}}>
                {[0,1,2].map(i=><span key={i} style={{width:6,height:6,borderRadius:'50%',background:'var(--ink-4)',animation:'blink 1s infinite',animationDelay:i*0.15+'s'}}></span>)}
              </div>
            </div>}
        </div>
      </div>
      {/* suggested + composer */}
      <div style={{borderTop:'1px solid var(--border)',padding:'var(--space-3) var(--space-3-5)',background:'var(--background)'}}>
        <div style={{display:'flex',gap:'var(--space-2)',flexWrap:'wrap',marginBottom:'var(--space-2-5)'}}>
          {SUGGESTED.map(s=>(
            <button key={s} onClick={()=>send(s)} className="chip" style={{height:28,fontSize:'var(--text-xs)'}}>{s}</button>
          ))}
        </div>
        <div style={{display:'flex',gap:'var(--space-2-5)',alignItems:'flex-end'}}>
          <textarea value={val} onChange={e=>setVal(e.target.value)} rows={1}
            onKeyDown={e=>{ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); send(); } }}
            placeholder={delegateOn ? 'Ask anything, or type / to delegate…' : 'Ask anything about the matter…'}
            style={{flex:1,border:'1px solid var(--border-strong)',borderRadius:10,padding:'var(--space-2-5) var(--space-3)',fontSize:'var(--text-sm)',fontFamily:'inherit',outline:'none',resize:'none',background:'#fff',lineHeight:1.45,maxHeight:120}}
            onFocus={e=>e.target.style.borderColor='var(--accent)'} onBlur={e=>e.target.style.borderColor='var(--border-strong)'}/>
          <button aria-label="Send" title="Send" className="btn btn-primary btn-icon" onClick={()=>send()}><Icon name="send" size={16}/></button>
        </div>
      </div>
    </div>
  );
}

// ---------- Agents tab (mini mission control) ----------
function AskAgents({ glyph, flat, framing, goRun, onClose }){
  const attn = needsYou();
  const running = runsByStatus('running');
  const Row = ({r, big})=>{
    const a=AGENTS[r.agent], s=RUN_STATUS[r.status];
    return (
      <div onClick={()=>goRun(r.id)} className="card" style={{padding:'var(--space-3) var(--space-3-5)',cursor:'pointer',border:'1px solid '+(big?'#F4D79A':'var(--border)'),transition:'.13s'}}
        onMouseEnter={e=>e.currentTarget.style.boxShadow='var(--shadow)'} onMouseLeave={e=>e.currentTarget.style.boxShadow='none'}>
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',marginBottom:big?9:8}}>
          <AgentToken id={r.agent} size={30} glyph={glyph} flat={flat} live={r.status==='running'}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:a.color}}>{framing==='role'?a.role:a.code}</div>
            <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.title}</div>
          </div>
          <RunStatusPill k={r.status} sm/>
        </div>
        {r.status==='running'
          ? <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)'}}><div style={{flex:1}}><RunProgress value={r.progress} color={s.color} h={4} animated/></div><span style={{fontFamily:CMONO,fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:s.color}}>{r.metric}</span></div>
          : big && <button className="btn btn-sm" style={{width:'100%',background:s.color,color:'#fff'}}><Icon name={r.status==='ready'?'eye':'check'} size={13} sw={2.2}/>{r.status==='ready'?'Review output':'Review & approve'}</button>}
      </div>
    );
  };
  return (
    <div style={{flex:1,overflowY:'auto',padding:'var(--space-4)',display:'flex',flexDirection:'column',gap:'var(--space-5)'}}>
      <button className="btn btn-primary" style={{width:'100%'}} onClick={()=>{onClose();window.__openKickoff&&window.__openKickoff();}}>
        <Icon name="sparkle" size={16}/>Delegate to an agent</button>
      {attn.length>0 && <div>
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',margin:'0 var(--space-0-5) var(--space-2-5)'}}>
          <span style={{width:7,height:7,borderRadius:'50%',background:'var(--cat-amber)'}}></span>
          <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>Waiting on you</span>
          <span className="badge" style={{background:'var(--cat-amber-subtle)',color:'var(--brand-gold)'}}>{attn.length}</span>
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>{attn.map(r=><Row key={r.id} r={r} big/>)}</div>
      </div>}
      {running.length>0 && <div>
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',margin:'0 var(--space-0-5) var(--space-2-5)'}}>
          <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>Working now</span>
          <span className="badge" style={{background:'var(--accent-subtle)',color:'var(--accent)'}}>{running.length}</span>
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>{running.map(r=><Row key={r.id} r={r}/>)}</div>
      </div>}
      <button className="btn btn-ghost btn-sm" onClick={()=>{onClose();(window.__goAgents?window.__goAgents():window.__setPage&&window.__setPage('tasks'));}}>
        Open in Tasks · List<Icon name="arrow_right" size={14}/></button>
    </div>
  );
}

// ---------- Activity tab (audit trail) ----------
const AI_AUDIT = [
  {agent:'cassius', icon:'shield', txt:'Drafted 12 privilege-log entries — holding for approval', t:'3m ago', tone:'var(--brand-gold)'},
  {agent:'atlas',   icon:'target', txt:'Coded 2,981 / 4,820 docs · flagged 41 hot for review', t:'8m ago', tone:'var(--accent)'},
  {who:'tyler',     icon:'check',  txt:'You approved 8 privilege entries from CASSIUS', t:'22m ago', tone:'var(--success)'},
  {agent:'vesta',   icon:'megaphone', txt:'Finished screening the MSJ press release — 5 findings', t:'1h ago', tone:'var(--success)'},
  {agent:'oracle',  icon:'bulb',   txt:'Filed spoliation research memo to Knowledge', t:'1h ago', tone:'var(--success)'},
  {who:'tyler',     icon:'sparkle',txt:'You delegated “Henderson outline” to JUNO', t:'3h ago', tone:'var(--secondary-foreground)'},
  {agent:'solon',   icon:'pen',    txt:'Drafted § III.A — accepted by A. Okafor', t:'4h ago', tone:'var(--cat-red)'},
];
function AskActivity({ glyph, flat, framing, goRun }){
  return (
    <div style={{flex:1,overflowY:'auto',padding:'var(--space-4) var(--space-5)'}}>
      <div style={{fontSize:'var(--text-xs)',color:'var(--muted-foreground)',fontWeight:'var(--weight-medium)',marginBottom:'var(--space-3-5)',display:'flex',alignItems:'center',gap:'var(--space-2)'}}>
        <Icon name="lock" size={13}/>Every AI & agent action on this matter is logged here.
      </div>
      <div style={{position:'relative'}}>
        <div style={{position:'absolute',left:15,top:8,bottom:8,width:2,background:'var(--border)'}}></div>
        {AI_AUDIT.map((e,i)=>(
          <div key={i} style={{display:'flex',gap:'var(--space-3-5)',padding:'var(--space-2-5) 0',position:'relative'}}>
            <span style={{flex:'none',zIndex:1}}>
              {e.agent ? <AgentToken id={e.agent} size={32} glyph={glyph} flat={flat}/> :
                <span style={{width:32,height:32,borderRadius:9,background:withAlpha(e.tone,'18'),color:e.tone,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 0 0 3px #fff'}}><Icon name={e.icon} size={15}/></span>}
            </span>
            <div style={{flex:1,minWidth:0,paddingTop:'var(--space-1)'}}>
              <div style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',lineHeight:1.5}}>
                {e.agent && <b style={{color:AGENTS[e.agent].color,fontWeight:'var(--weight-semibold)'}}>{framing==='role'?AGENTS[e.agent].role:AGENTS[e.agent].code} </b>}
                {e.txt}
              </div>
              <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>{e.t}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

Object.assign(window, { AskAIDrawer });
