// myprofile.jsx — the signed-in user's own account profile
// Distinct from PersonProfile (the CRM relationship record shown for people in Explore)

function MyInfoRow({icon, label, value, mono, copyable, flash}){
  return (
    <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-2-5) 0',borderTop:'1px solid var(--border)'}}>
      <Icon name={icon} size={15} style={{color:'var(--ink-4)',flex:'none'}}/>
      <span style={{fontSize:'var(--text-sm)',color:'var(--muted-foreground)',width:84,flex:'none'}}>{label}</span>
      <span style={{flex:1,minWidth:0,fontSize:'var(--text-sm)',color:'var(--foreground)',fontWeight:'var(--weight-medium)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',fontFamily:mono?'ui-monospace,Menlo,monospace':'inherit'}}>{value}</span>
      {copyable && <button title="Copy" onClick={()=>flash&&flash('Copied '+label.toLowerCase())} style={{border:0,background:'transparent',padding:'var(--space-0-5)',cursor:'pointer',color:'var(--ink-4)',flex:'none'}}><Icon name="link" size={13}/></button>}
    </div>
  );
}

function MyProfileStat({value, label, icon, color, onClick}){ return <StatCard value={value} label={label} icon={icon} color={color} onClick={onClick}/>; }

function MyProfile({setPage, openTask, openDevice, flash}){
  const ME = 'tyler';
  const p = PEOPLE[ME];
  const st = personStats(ME);
  const ps = PERSON_STATUS[p.status];
  const myReqs = REQUESTS.filter(r=>r.reviewer===ME || ['In Review','Submitted'].includes(r.status));
  const openReqs = myReqs.filter(r=>!['Completed','Approved','Rejected'].includes(r.status)).length;

  return (
    <div className="rise">
      {/* header band */}
      <div style={{borderBottom:'1px solid var(--border)',background:'rgba(255,255,255,.65)',backdropFilter:'blur(4px)'}}>
        <div className="page" style={{paddingTop:'var(--space-4)',paddingBottom:'var(--space-5)'}}>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',fontSize:'var(--text-sm)',color:'var(--muted-foreground)',fontWeight:'var(--weight-medium)',marginBottom:'var(--space-4)'}}>
            <span style={{cursor:'pointer'}} onClick={()=>setPage('dashboard')}>Home</span>
            <Icon name="chevron_right" size={13} style={{opacity:.6}}/>
            <span style={{color:'var(--secondary-foreground)'}}>My profile</span>
          </div>
          <div style={{display:'flex',alignItems:'flex-end',justifyContent:'space-between',gap:'var(--space-5)',flexWrap:'wrap'}}>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-5)',minWidth:0}}>
              <span style={{position:'relative',flex:'none'}}>
                <Avatar id={ME} size={72} ring={false}/>
                <span title={ps.label} style={{position:'absolute',right:1,bottom:1,width:17,height:17,borderRadius:'50%',background:ps.color,boxShadow:'0 0 0 3.5px #fff'}}></span>
              </span>
              <div style={{minWidth:0}}>
                <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',flexWrap:'wrap'}}>
                  <h1 style={{fontSize:'var(--text-xl)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.03em',margin:0,color:'var(--foreground)'}}>{p.name}</h1>
                  <span className="badge" style={{background:'var(--accent-subtle)',color:'var(--accent)',height:21,fontWeight:'var(--weight-semibold)'}}>You</span>
                </div>
                <div style={{fontSize:'var(--text-base)',color:'var(--secondary-foreground)',fontWeight:'var(--weight-medium)',marginTop:'var(--space-1-5)'}}>{p.role} · {p.dept}</div>
                <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',marginTop:'var(--space-1-5)',fontSize:'var(--text-sm)',color:'var(--muted-foreground)',flexWrap:'wrap'}}>
                  <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}><Icon name="pin_loc" size={13}/>{p.location}</span>
                  <span style={{width:3,height:3,borderRadius:'50%',background:'var(--ink-4)'}}></span>
                  <span style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}><Icon name="clock" size={13}/>{p.tz}</span>
                  <span style={{width:3,height:3,borderRadius:'50%',background:'var(--ink-4)'}}></span>
                  <span>Member since {p.joined}</span>
                </div>
              </div>
            </div>
            <div style={{display:'flex',gap:'var(--space-2-5)',flexWrap:'wrap'}}>
              <button className="btn btn-primary btn-sm" onClick={()=>flash&&flash('Editing profile…')}><Icon name="pen" size={15}/>Edit profile</button>
              <button className="btn btn-secondary btn-sm" onClick={()=>setPage('preferences')}><Icon name="settings" size={15}/>Preferences</button>
            </div>
          </div>
        </div>
      </div>

      {/* body */}
      <div className="page" style={{paddingTop:'var(--space-6)'}}>
        <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) 340px',gap:'var(--space-5)',alignItems:'start'}}>
          {/* MAIN */}
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-5)',minWidth:0}}>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'var(--space-3-5)'}}>
              <MyProfileStat value={st.active} label="Active tasks" icon="check_square" color="var(--accent)" onClick={()=>setPage('tasks')}/>
              <MyProfileStat value={openReqs} label="Open requests" icon="inbox" color="var(--brand-gold)" onClick={()=>{ const el=document.getElementById('my-requests'); el&&el.scrollIntoView({behavior:'smooth',block:'start'}); }}/>
              <MyProfileStat value={st.collections} label="Collections" icon="folder" color="var(--secondary-foreground)"/>
              <MyProfileStat value={st.devices.length} label="Devices in custody" icon="phone" color="var(--success)"/>
            </div>

            {/* my requests: the full queue */}
            <MyRequestsCard setPage={setPage}/>

            {/* my work */}
            <div className="card card-pad">
              <SectionHead icon="check_square" title="My work" sub={`${st.total} assigned · ${st.active} active`}
                action={<span className="linkish" style={{fontSize:'var(--text-sm)',cursor:'pointer'}} onClick={()=>setPage('tasks')}>View board</span>}/>
              {st.tasks.length===0 ? <div className="muted" style={{fontSize:'var(--text-sm)',padding:'var(--space-2-5) 0'}}>No active work.</div> : (
                <div style={{display:'flex',flexDirection:'column'}}>
                  {st.tasks.map((t,i)=>{ const s=STATUS[t.col]; return (
                    <div key={t.id} onClick={()=>openTask&&openTask(t.id)}
                      style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-3) var(--space-2)',margin:'0 -8px',borderTop:i?'1px solid var(--border)':0,cursor:'pointer',borderRadius:8,transition:'.12s'}}
                      onMouseEnter={e=>e.currentTarget.style.background='var(--background)'}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <PriorityFlag k={t.priority}/>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{t.file}</div>
                        <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginTop:'var(--space-1)'}}>
                          {t.tags.slice(0,2).map(tg=><Tag key={tg} k={tg} sm/>)}
                          <span className="muted" style={{fontSize:'var(--text-xs)'}}>Due {t.due}</span>
                        </div>
                      </div>
                      <span className="st" style={{background:s.tint,color:s.color}}><span className="dot" style={{background:s.color}}></span>{s.label}</span>
                    </div>
                  );})}
                </div>
              )}
            </div>
          </div>

          {/* SIDEBAR */}
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-4)'}}>
            {/* account */}
            <div className="card card-pad">
              <div className="eyebrow" style={{marginBottom:'var(--space-1-5)'}}>Account</div>
              <MyInfoRow icon="mail"    label="Email"      value={p.email} copyable flash={flash}/>
              <MyInfoRow icon="phone"   label="Phone"      value={p.phone} copyable flash={flash}/>
              <MyInfoRow icon="user"    label="Role"       value={p.role}/>
              <MyInfoRow icon="users"   label="Department" value={p.dept}/>
              <MyInfoRow icon="calendar" label="Joined"    value={p.joined}/>
              <MyInfoRow icon="shield"  label="Reports to" value={p.mgr?PEOPLE[p.mgr].name:'—'}/>
            </div>

            {/* preferences */}
            <div className="card card-pad">
              <div className="eyebrow" style={{marginBottom:'var(--space-1-5)'}}>Preferences</div>
              <MyInfoRow icon="bell"    label="Notifications" value="Email + in‑app"/>
              <MyInfoRow icon="clock"   label="Timezone"      value={p.tz}/>
              <MyInfoRow icon="globe"   label="Language"      value="English (US)"/>
              <button className="btn btn-ghost btn-sm" style={{border:'1px solid var(--border-strong)',width:'100%',marginTop:'var(--space-3)'}} onClick={()=>flash&&flash('Opening settings…')}><Icon name="settings" size={14}/>Manage settings</button>
            </div>

            {/* security */}
            <div className="card card-pad">
              <div className="eyebrow" style={{marginBottom:'var(--space-3)'}}>Security</div>
              <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',fontSize:'var(--text-sm)',color:'var(--secondary-foreground)'}}>
                <Icon name="shield_check" size={16} style={{color:'var(--success,var(--success))',flex:'none'}}/>
                <span>Two‑factor authentication is <b style={{color:'var(--foreground)'}}>on</b></span>
              </div>
              <button className="btn btn-ghost btn-sm" style={{border:'1px solid var(--border-strong)',width:'100%',marginTop:'var(--space-3)',color:'var(--destructive)'}} onClick={()=>flash&&flash('Signed out')}><Icon name="external" size={14}/>Sign out</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { MyProfile });
