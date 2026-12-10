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

const PROFILE_SECTIONS = [
  {id:'overview', label:'Overview', icon:'grid'},
  {id:'archive', label:'Archive', icon:'archive'},
  {id:'requests', label:'Requests', icon:'inbox'},
  {id:'notifications', label:'Notifications', icon:'bell'},
  {id:'account', label:'Account', icon:'user'},
];
// a profile section: a card with an h2 the left menu can jump to
// bare: the child card brings its own h2 (Requests)
function ProfileSection({s, sub, action, children, bare}){
  if(bare) return <section id={'pf-'+s.id} aria-label={s.label} style={{scrollMarginTop:'calc(var(--header-h, 64px) + 20px)'}}>{children}</section>;
  return (
    <section id={'pf-'+s.id} aria-labelledby={'pf-h-'+s.id} style={{scrollMarginTop:'calc(var(--header-h, 64px) + 20px)'}}>
      <div style={{display:'flex',alignItems:'flex-end',justifyContent:'space-between',gap:'var(--space-3)',marginBottom:'var(--space-3)'}}>
        <div><h2 id={'pf-h-'+s.id} tabIndex={-1} className="card-title" style={{margin:0,outline:'none'}}>{s.label}</h2>
          {sub && <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-0-5)'}}>{sub}</div>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

function MyProfile({setPage, openTask, openDevice, flash, role='investigator'}){
  const ME = 'tyler';
  const p = PEOPLE[ME];
  const st = personStats(ME);
  const ps = PERSON_STATUS[p.status];
  const myReqs = REQUESTS.filter(r=>r.reviewer===ME || ['In Review','Submitted'].includes(r.status));
  const openReqs = myReqs.filter(r=>!['Completed','Approved','Rejected'].includes(r.status)).length;
  const pf = PORTFOLIO[role] || PORTFOLIO.investigator;
  const roleLabel = ((typeof DASH_ROLES!=='undefined' ? DASH_ROLES : []).find(r=>r.id===role) || {label:'Investigator'}).label;
  const S = PROFILE_SECTIONS.reduce((o,x)=>(o[x.id]=x,o),{});
  // left menu follows the scroll (same pattern as Preferences)
  const [active,setActive] = React.useState('overview');
  const clicking = React.useRef(0);
  React.useEffect(()=>{
    const els = PROFILE_SECTIONS.map(x=>document.getElementById('pf-'+x.id)).filter(Boolean);
    const io = new IntersectionObserver(entries=>{
      if(Date.now()<clicking.current) return;
      const vis = entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);
      if(vis.length) setActive(vis[0].target.id.replace('pf-',''));
    },{rootMargin:'-130px 0px -55% 0px'});
    els.forEach(el=>io.observe(el));
    const bottom = ()=>{ if(Date.now()>=clicking.current && window.innerHeight+window.scrollY>=document.body.scrollHeight-4) setActive(PROFILE_SECTIONS[PROFILE_SECTIONS.length-1].id); };
    window.addEventListener('scroll', bottom, {passive:true});
    // "View all" on the dashboard lands on Requests
    if(window.__profileSection){ const id=window.__profileSection; window.__profileSection=null; setTimeout(()=>go(id),60); }
    return ()=>{ io.disconnect(); window.removeEventListener('scroll', bottom); };
  },[]);
  function go(id){
    setActive(id); clicking.current = Date.now()+900;
    const el = document.getElementById('pf-'+id);
    el && el.scrollIntoView({behavior:'smooth', block:'start'});
    const h = el && el.querySelector('h2'); h && h.focus({preventScroll:true});
  }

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
                  <span className="attr">You</span>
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
              <button className="btn btn-primary" onClick={()=>flash&&flash('Editing profile…')}><Icon name="pen" size={15}/>Edit profile</button>
              <button className="btn btn-secondary" onClick={()=>setPage('preferences')}><Icon name="settings" size={15}/>Preferences</button>
            </div>
          </div>
        </div>
      </div>

      {/* body: left section menu + sections (D-035) */}
      <div className="page" style={{paddingTop:'var(--space-6)',display:'grid',gridTemplateColumns:'200px minmax(0,1fr)',gap:'var(--space-8)',alignItems:'start'}}>
        <nav aria-label="Profile sections" style={{position:'sticky',top:'calc(var(--header-h, 64px) + 20px)'}}>
          <ul style={{listStyle:'none',margin:0,padding:0,display:'flex',flexDirection:'column',gap:'var(--space-0-5)'}}>
            {PROFILE_SECTIONS.map(x=>{ const on = active===x.id; return (
              <li key={x.id}><a href={'#pf-'+x.id} aria-current={on?'true':undefined} className={'pref-nav'+(on?' pref-nav--on':'')} onClick={e=>{ e.preventDefault(); go(x.id); }}>
                <Icon name={x.icon} size={16}/>{x.label}</a></li>);})}
          </ul>
          <div className="muted" style={{fontSize:'var(--text-xs)',borderTop:'1px solid var(--border)',marginTop:'var(--space-3-5)',paddingTop:'var(--space-3)',lineHeight:1.5}}>
            Showing your work as <b style={{color:'var(--secondary-foreground)'}}>{roleLabel}</b>. Switch role from your avatar menu.</div>
        </nav>

        <div style={{display:'flex',flexDirection:'column',gap:'var(--space-8)',minWidth:0,paddingBottom:'30vh'}}>
          {/* OVERVIEW */}
          <ProfileSection s={S.overview} sub={'Your output and quality as '+roleLabel+' · last 90 days'}>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:'var(--space-3)'}}>
              {pf.output.map(o=><StatCard key={o.label} value={o.value} label={o.label} icon={o.icon} color={o.color}/>)}
            </div>
            <div style={{display:'grid',gridTemplateColumns:'minmax(0,1.4fr) minmax(0,1fr)',gap:'var(--space-3)',marginTop:'var(--space-3)'}}>
              <div className="card card-pad">
                <SectionHead title="Completed per week" sub="Last 12 weeks"/>
                <PfTrend data={pf.trend} weeks={PF_WEEKS} unit={pf.unit}/>
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>
                {pf.quality.map(q=><PfQuality key={q.label} q={q}/>)}
              </div>
            </div>
            <div className="card card-pad" style={{marginTop:'var(--space-3)'}}>
              <SectionHead icon="check_square" title="My work" sub={`${st.total} assigned · ${st.active} active`}
                action={<button className="btn btn-ghost" onClick={()=>setPage('tasks')}>View board<Icon name="arrow_right" size={14}/></button>}/>
              {st.tasks.length===0 ? <EmptyState size="sm" title="No active work."/> : (
                <div style={{display:'flex',flexDirection:'column'}}>
                  {st.tasks.map((t,i)=>(
                    <div key={t.id} role="button" tabIndex={0} onClick={()=>openTask&&openTask(t.id)} onKeyDown={e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openTask&&openTask(t.id); } }}
                      className="pf-row" style={{borderTop:i?'1px solid var(--border)':0}}>
                      <PriorityFlag k={t.priority}/>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{t.file}</div>
                        <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginTop:'var(--space-1)'}}>
                          {t.tags.slice(0,2).map(tg=><Tag key={tg} k={tg} sm/>)}
                          <span className="muted" style={{fontSize:'var(--text-xs)'}}>Due {t.due}</span>
                        </div>
                      </div>
                      <StatusPill k={t.col}/>
                    </div>))}
                </div>)}
            </div>
          </ProfileSection>

          {/* ARCHIVE */}
          <ProfileSection s={S.archive} sub="Everything you've finished, newest first. Items open read-only.">
            <div className="card card-pad"><PfArchive key={role} items={pf.archive} flash={flash}/></div>
          </ProfileSection>

          {/* REQUESTS */}
          <ProfileSection s={S.requests} bare>
            <MyRequestsCard setPage={setPage}/>
          </ProfileSection>

          {/* NOTIFICATIONS */}
          <ProfileSection s={S.notifications} sub="Everything you've been notified about. The bell shows only the latest."
            action={<button className="btn btn-ghost" onClick={()=>setPage('preferences')}><Icon name="settings" size={15}/>Notification settings</button>}>
            <div className="card card-pad"><PfNotifications/></div>
          </ProfileSection>

          {/* ACCOUNT */}
          <ProfileSection s={S.account} sub="Contact details, preferences and security">
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))',gap:'var(--space-3)',alignItems:'start'}}>
              <div className="card card-pad">
                <div className="eyebrow" style={{marginBottom:'var(--space-1-5)'}}>Account</div>
                <MyInfoRow icon="mail"    label="Email"      value={p.email} copyable flash={flash}/>
                <MyInfoRow icon="phone"   label="Phone"      value={p.phone} copyable flash={flash}/>
                <MyInfoRow icon="user"    label="Role"       value={p.role}/>
                <MyInfoRow icon="users"   label="Department" value={p.dept}/>
                <MyInfoRow icon="calendar" label="Joined"    value={p.joined}/>
                <MyInfoRow icon="shield"  label="Reports to" value={p.mgr?PEOPLE[p.mgr].name:'—'}/>
              </div>
              <div className="card card-pad">
                <div className="eyebrow" style={{marginBottom:'var(--space-1-5)'}}>Preferences</div>
                <MyInfoRow icon="bell"    label="Notifications" value="Email + in‑app"/>
                <MyInfoRow icon="clock"   label="Timezone"      value={p.tz}/>
                <MyInfoRow icon="globe"   label="Language"      value="English (US)"/>
                <button className="btn btn-secondary" style={{width:'100%',marginTop:'var(--space-3)'}} onClick={()=>setPage('preferences')}><Icon name="settings" size={15}/>All preferences</button>
              </div>
              <div className="card card-pad">
                <div className="eyebrow" style={{marginBottom:'var(--space-3)'}}>Security</div>
                <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',fontSize:'var(--text-sm)',color:'var(--secondary-foreground)'}}>
                  <Icon name="shield_check" size={16} style={{color:'var(--success-foreground)',flex:'none'}}/>
                  <span>Two‑factor authentication is <b style={{color:'var(--foreground)'}}>on</b></span>
                </div>
                <button className="btn btn-secondary" style={{width:'100%',marginTop:'var(--space-3)',color:'var(--destructive)'}} onClick={()=>flash&&flash('Signed out of other sessions')}><Icon name="external" size={15}/>Sign out of other sessions</button>
              </div>
            </div>
          </ProfileSection>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { MyProfile });
