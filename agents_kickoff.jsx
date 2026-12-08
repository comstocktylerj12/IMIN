// agents_kickoff.jsx — "New request" chooser + delegate-to-agent launcher

// request types — each maps to a workflow; agent-backed ones name their agent
const REQUEST_TYPES = [
  {id:'review',    label:'Document review',     sub:'First-pass responsiveness & relevance coding', icon:'inbox',       color:'var(--accent)', agent:'atlas'},
  {id:'privilege', label:'Privilege review',    sub:'Flag privilege & build the log',               icon:'shield',      color:'var(--brand-gold)', agent:'cassius'},
  {id:'clearance', label:'Clearance screen',    sub:'Screen a statement or filing for risk',        icon:'megaphone',   color:'var(--success)', agent:'vesta'},
  {id:'dataupload',label:'Data upload',       sub:'Intake forms & bring datasets into the ecosystem', icon:'database', color:'var(--primary)', agent:null, page:'upload'},
  {id:'depo',      label:'Deposition prep',     sub:'Outlines, exhibits & designations',            icon:'mic',         color:'var(--secondary-foreground)', agent:'juno'},
  {id:'research',  label:'Research question',   sub:'Ask across the matter & case law',             icon:'bulb',        color:'var(--success)', agent:'oracle'},
  {id:'language',  label:'Language / translation',sub:'Translate & adapt for a market',             icon:'translate',       color:'var(--accent)', agent:null},
  {id:'approval',  label:'Approval / sign-off', sub:'Route to a person for approval',               icon:'check_square',color:'var(--primary)', agent:null},
];

// Thin wrapper kept for existing callers — renders the shared Dialog.
function ModalShell({ onClose, width=620, label='Dialog', children }){
  return <Dialog onClose={onClose} size={width>700?'lg':width>480?'md':'sm'} label={label}>{children}</Dialog>;
}

// ---- the "what do you need?" chooser ----
function NewRequestModal({ onClose, onDelegate, onTeamRequest, glyph='diamond', flat=false, framing='codename' }){
  const [sel,setSel] = React.useState(null);
  const delegateOn = labActive('agent_delegate');
  const pick = REQUEST_TYPES.find(t=>t.id===sel);
  const chosen = pick && !delegateOn ? {...pick, agent:null} : pick; // no agent hand-off unless the Lab is on
  return (
    <ModalShell onClose={onClose} width={640} label="New request">
      <div style={{padding:'var(--space-5) var(--space-6)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
          <span style={{width:32,height:32,borderRadius:9,background:'var(--primary-tint)',color:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="plus" size={18} sw={2.2}/></span>
          <div>
            <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em'}}>New request</div>
            <div className="muted" style={{fontSize:'var(--text-xs)'}}>{delegateOn?'What do you need? Hand it to your team — or to an agent.':'What do you need? Hand it to your team.'}</div>
          </div>
        </div>
        <button aria-label="Close" title="Close" className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><Icon name="x" size={17}/></button>
      </div>

      <div style={{padding:'var(--space-5) var(--space-6)'}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--space-3)'}}>
          {REQUEST_TYPES.map(t=>{
            const on = sel===t.id;
            return (
              <button key={t.id} onClick={()=>setSel(t.id)} style={{display:'flex',alignItems:'flex-start',gap:'var(--space-3)',padding:'var(--space-3-5) var(--space-3-5)',textAlign:'left',
                border:'1.5px solid '+(on?t.color:'var(--border)'),borderRadius:12,background:on?withAlpha(t.color,'0d'):'#fff',cursor:'pointer',transition:'.14s',position:'relative'}}
                onMouseEnter={e=>{if(!on)e.currentTarget.style.borderColor='var(--border-strong)';}}
                onMouseLeave={e=>{if(!on)e.currentTarget.style.borderColor='var(--border)';}}>
                <span style={{width:36,height:36,borderRadius:9,background:'var(--secondary)',color:'var(--secondary-foreground)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={t.icon} size={18}/></span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}>{t.label}</div>
                  <div className="muted" style={{fontSize:'var(--text-xs)',lineHeight:1.4,marginTop:'var(--space-0-5)'}}>{t.sub}</div>
                </div>
                {on && <span style={{position:'absolute',top:11,right:11,width:18,height:18,borderRadius:'50%',background:t.color,display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="check" size={12} sw={3} style={{color:'#fff'}}/></span>}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{padding:'var(--space-3-5) var(--space-6)',borderTop:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'var(--space-2-5)',background:'var(--background)'}}>
        {chosen && chosen.agent
          ? <span style={{fontSize:'var(--text-xs)',color:'var(--secondary-foreground)',display:'flex',alignItems:'center',gap:'var(--space-2)'}}>
              <Icon name="sparkle" size={14} style={{color:chosen.color}}/>{AGENTS[chosen.agent].code} can take this now, or assign it to a teammate.
            </span>
          : <span className="muted" style={{fontSize:'var(--text-xs)'}}>{chosen?(chosen.page?'Opens the '+chosen.label+' workspace.':'This request routes to a teammate.'):'Choose a request type to continue.'}</span>}
        <div style={{flex:1}}></div>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        {chosen && chosen.page &&
          <button className="btn btn-primary" onClick={()=>{onClose(); window.__setPage&&window.__setPage(chosen.page);}}>Open {chosen.label}<Icon name="arrow_right" size={15}/></button>}
        {chosen && !chosen.agent && !chosen.page &&
          <button className="btn btn-primary" onClick={()=>onTeamRequest(chosen)}>Continue<Icon name="arrow_right" size={15}/></button>}
        {chosen && chosen.agent && <>
          <button className="btn btn-secondary" onClick={()=>onTeamRequest(chosen)}><Icon name="user" size={15}/>Assign to team</button>
          <button className="btn btn-primary" onClick={()=>onDelegate(chosen.agent, chosen)}>
            <Icon name="sparkle" size={15}/>Delegate to {AGENTS[chosen.agent].code}
          </button>
        </>}
      </div>
    </ModalShell>
  );
}

// ---- delegate-to-agent launcher ----
const SCOPE_SOURCES = {
  atlas:[['VANT-PROD-002 production','4,820 docs · 6 custodians'],['Caldwell custodian set','2,140 docs'],['Full review universe','38,402 docs']],
  cassius:[['GC separation memo set','248 docs'],['VANT-PROD-002 production','4,820 docs'],['Flagged-for-privilege queue','61 docs']],
  vesta:[['Draft press release','MSJ filing'],['Media statement — depositions','1 doc'],['Upload a statement','—']],
  solon:[['Motion for Summary Judgment','brief shell + record'],['Reply brief','from template'],['New memo','blank']],
  juno:[['Henderson deposition','custodial file + chronology'],['Caldwell deposition','designations'],['New witness','—']],
  oracle:[['Vantage v. Meridian record','full matter'],['Case law only','9th Cir.'],['Knowledge base','142 docs']],
};

function KickoffModal({ onClose, agentId, prefill, launch, glyph='diamond', flat=false, framing='codename' }){
  const [aid,setAid] = React.useState(agentId || 'atlas');
  const a = AGENTS[aid];
  const [instr,setInstr] = React.useState('');
  const [src,setSrc] = React.useState(0);
  const [mode,setMode] = React.useState(a.autonomyDefault);
  const sources = SCOPE_SOURCES[aid]||SCOPE_SOURCES.atlas;
  React.useEffect(()=>{ setMode(AGENTS[aid].autonomyDefault); setSrc(0); },[aid]);

  const PLACE={atlas:'e.g. Code VANT-PROD-002 for responsiveness; flag anything touching the separation terms as hot.',
    cassius:'e.g. Review the GC separation memos for attorney–client privilege and draft log entries.',
    vesta:'e.g. Screen this press release for Rule 3.6 and privilege issues before we release it.',
    solon:'e.g. Draft the argument section establishing no genuine dispute on the separation terms.',
    juno:'e.g. Build a cross outline for Henderson and tie exhibits to the chronology.',
    oracle:'e.g. What is the 9th Circuit standard for spoliation sanctions after the FRCP 37(e) amendments?'};

  return (
    <ModalShell onClose={onClose} width={760} label="Start an agent">
      <div style={{display:'grid',gridTemplateColumns:'232px 1fr'}}>
        {/* left: agent picker */}
        <div style={{borderRight:'1px solid var(--border)',background:'var(--background)',padding:'var(--space-4) var(--space-3-5)',display:'flex',flexDirection:'column',gap:'var(--space-1-5)'}}>
          <div className="eyebrow" style={{padding:'var(--space-0-5) var(--space-1-5) var(--space-2)'}}>Pick an agent</div>
          {AGENT_ORDER.map(id=>{
            const ag=AGENTS[id], on=id===aid;
            return (
              <button key={id} onClick={()=>setAid(id)} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-2) var(--space-2-5)',borderRadius:10,border:'1px solid '+(on?withAlpha(ag.color,'55'):'transparent'),
                background:on?'#fff':'transparent',cursor:'pointer',textAlign:'left',boxShadow:on?'var(--shadow-sm)':'none',transition:'.12s'}}
                onMouseEnter={e=>{if(!on)e.currentTarget.style.background='#fff';}} onMouseLeave={e=>{if(!on)e.currentTarget.style.background='transparent';}}>
                <AgentToken id={id} size={32} glyph={glyph} flat={flat}/>
                <div style={{minWidth:0}}>
                  <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap'}}>{framing==='role'?ag.role:ag.code}</div>
                  <div className="muted" style={{fontSize:'var(--text-xs)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:150}}>{ag.role}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* right: config */}
        <div style={{display:'flex',flexDirection:'column',minWidth:0}}>
          <div style={{padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
            <AgentToken id={aid} size={40} glyph={glyph} flat={flat}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',color:'var(--foreground)'}}>Delegate to {a.code}</div>
              <div className="muted" style={{fontSize:'var(--text-xs)'}}>{a.skill}</div>
            </div>
            <button aria-label="Close" title="Close" className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><Icon name="x" size={17}/></button>
          </div>

          <div style={{padding:'var(--space-5) var(--space-5)',display:'flex',flexDirection:'column',gap:'var(--space-4)',maxHeight:'56vh',overflowY:'auto'}}>
            <div>
              <label className="field-label">What should {a.code} do?</label>
              <textarea autoFocus value={instr} onChange={e=>setInstr(e.target.value)} placeholder={PLACE[aid]} rows={3}
                style={{width:'100%',border:'1px solid var(--border-strong)',borderRadius:10,padding:'var(--space-2-5) var(--space-3)',fontSize:'var(--text-sm)',fontFamily:'inherit',outline:'none',resize:'vertical',lineHeight:1.5}}
                onFocus={e=>e.target.style.borderColor=a.color} onBlur={e=>e.target.style.borderColor='var(--border-strong)'}/>
            </div>

            <div>
              <label className="field-label">Scope — what it works on</label>
              <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2)'}}>
                {sources.map((sc,i)=>(
                  <button key={i} onClick={()=>setSrc(i)} style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-2-5) var(--space-3)',borderRadius:10,
                    border:'1.5px solid '+(src===i?a.color:'var(--border)'),background:src===i?withAlpha(a.tint,'66'):'#fff',cursor:'pointer',textAlign:'left',transition:'.13s'}}>
                    <span style={{width:18,height:18,borderRadius:'50%',border:'2px solid '+(src===i?a.color:'var(--border-strong)'),flex:'none',display:'flex',alignItems:'center',justifyContent:'center'}}>
                      {src===i && <span style={{width:8,height:8,borderRadius:'50%',background:a.color}}></span>}</span>
                    <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',flex:1}}>{sc[0]}</span>
                    <span className="muted" style={{fontSize:'var(--text-xs)',fontFamily:"ui-monospace,Menlo,monospace"}}>{sc[1]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label">Autonomy</label>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'var(--space-2)'}}>
                {Object.entries(AUTONOMY).map(([k,m])=>{
                  const on=mode===k;
                  return (
                    <button key={k} onClick={()=>setMode(k)} style={{padding:'var(--space-3) var(--space-3)',borderRadius:11,border:'1.5px solid '+(on?m.color:'var(--border)'),
                      background:on?withAlpha(m.color,'10'):'#fff',cursor:'pointer',textAlign:'left',transition:'.13s'}}>
                      <Icon name={m.icon} size={17} style={{color:on?m.color:'var(--muted-foreground)'}}/>
                      <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:on?m.color:'var(--foreground)',marginTop:'var(--space-1-5)'}}>{m.label}</div>
                      <div className="muted" style={{fontSize:'var(--text-xs)',lineHeight:1.35,marginTop:'var(--space-0-5)'}}>{m.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{display:'flex',alignItems:'flex-start',gap:'var(--space-2-5)',padding:'var(--space-3) var(--space-3-5)',borderRadius:10,background:'var(--cat-green-subtle)',border:'1px solid #CDEBDD'}}>
              <Icon name="shield_check" size={16} sw={2} style={{color:'var(--success)',flex:'none',marginTop:1}}/>
              <span style={{fontSize:'var(--text-xs)',color:'var(--cat-green)',lineHeight:1.45}}>Scoped to <b>Vantage v. Meridian</b>. {a.code} can read & draft but <b>cannot file, serve, or send externally</b>. Every action is logged to the audit trail.</span>
            </div>
          </div>

          <div style={{padding:'var(--space-3-5) var(--space-5)',borderTop:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',gap:'var(--space-2-5)',background:'var(--background)'}}>
            <AutonomyChip mode={mode}/>
            <div style={{display:'flex',gap:'var(--space-2-5)'}}>
              <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" onClick={()=>launch(aid,mode)} style={{background:a.color}}>
                <Icon name="sparkle" size={16}/>Launch {a.code}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

Object.assign(window, { NewRequestModal, KickoffModal, REQUEST_TYPES });
