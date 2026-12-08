// drawer.jsx — task detail right drawer

function TaskDrawer({task, onClose, moveTask}){
  const [tab,setTab]=React.useState('Activity');
  if(!task) return null;
  const tabs=['Activity','Comments','History','Attachments'];

  return (
    <Dialog side="right" size={540} label={'Task '+task.id} onClose={onClose}>
        {/* header */}
        <div style={{padding:'var(--space-5) var(--space-6) var(--space-4)',borderBottom:'1px solid var(--border)'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'var(--space-3-5)'}}>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)'}}>
              <span className="badge" style={{background:'#F2F5F9',color:'var(--muted-foreground)'}}>{task.id}</span>
              <span className="muted" style={{fontSize:'var(--text-xs)'}}>{task.workspace} workspace</span>
            </div>
            <div style={{display:'flex',gap:'var(--space-1)'}}>
              <button className="btn btn-ghost btn-icon btn-sm" title="Copy link" aria-label="Copy link to task" onClick={()=>{ try{navigator.clipboard.writeText(location.href.split('#')[0]+'#'+task.id);}catch(e){} window.__flash&&window.__flash('Link copied · '+task.id); }}><Icon name="link" size={16}/></button>
              <Menu label="Task actions" width={220} trigger={({props})=><button {...props} className="btn btn-ghost btn-icon btn-sm" aria-label="More task actions" title="More"><Icon name="dots-vertical" size={16}/></button>}
                items={[{icon:'copy',label:'Duplicate task',onSelect:()=>window.__flash&&window.__flash('Task duplicated')},
                  {icon:'folder',label:'Move to workspace…',onSelect:()=>window.__flash&&window.__flash('Choose a workspace…')},
                  {icon:'bell',label:'Watch task',onSelect:()=>window.__flash&&window.__flash('You’ll be notified about changes')},
                  'sep',{icon:'trash',label:'Delete task',danger:true,onSelect:()=>{ window.__flash&&window.__flash('Task deleted'); onClose(); }}]}/>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} title="Close" aria-label="Close"><Icon name="x" size={17}/></button>
            </div>
          </div>
          <div style={{display:'flex',alignItems:'flex-start',gap:'var(--space-3)'}}>
            <span style={{width:38,height:38,borderRadius:10,background:STATUS[task.col].tint,color:STATUS[task.col].color,display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name="file" size={19}/></span>
            <h2 style={{fontSize:'var(--text-lg)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',margin:0,color:'var(--foreground)',lineHeight:1.25}}>{task.file}</h2>
          </div>
        </div>

        <div style={{flex:1,overflowY:'auto'}}>
          {/* overview meta */}
          <div style={{padding:'var(--space-5) var(--space-6)',borderBottom:'1px solid var(--border)'}}>
            <Meta label="Status">
              <select value={task.col} onChange={e=>moveTask(task.id,e.target.value)} style={{appearance:'none',border:'1px solid var(--border-strong)',borderRadius:7,
                padding:'var(--space-1-5) var(--space-8) var(--space-1-5) var(--space-2-5)',fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',color:STATUS[task.col].color,background:`${STATUS[task.col].tint} url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%238C94A3' stroke-width='2'%3E%3Cpath d='M3 4.5l3 3 3-3'/%3E%3C/svg%3E") no-repeat right 9px center`,cursor:'pointer',fontFamily:'inherit'}}>
                {COLUMNS.map(c=><option key={c.id} value={c.id}>{STATUS[c.id].label}</option>)}
              </select>
            </Meta>
            <Meta label="Due date"><span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',whiteSpace:'nowrap',color:['Jun 4','Jun 5'].includes(task.due)?'var(--destructive)':'var(--foreground)',display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}><Icon name="calendar" size={14}/>{task.due}, 2026</span></Meta>
            <Meta label="Priority"><span className="badge" style={{background:withAlpha(PRIORITY[task.priority].color,'1a'),color:PRIORITY[task.priority].color}}><Icon name="flame" size={12} sw={2}/>{PRIORITY[task.priority].label}</span></Meta>
            <Meta label="Assignees">
              <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)'}}>
                {task.assignees.map(a=><div key={a} style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}><Avatar id={a} size={24}/><span style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)'}}>{PEOPLE[a].name}</span></div>)}
              </div>
            </Meta>
            <Meta label="Tags" top>
              <div style={{display:'flex',gap:'var(--space-1-5)',flexWrap:'wrap'}}>{task.tags.map(t=><Tag key={t} k={t}/>)}</div>
            </Meta>
            {task.desc && <div style={{marginTop:'var(--space-3-5)',fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',lineHeight:1.55}}>{task.desc}</div>}
          </div>

          {/* tabs */}
          <div style={{display:'flex',gap:'var(--space-0-5)',padding:'0 var(--space-6)',borderBottom:'1px solid var(--border)',position:'sticky',top:0,background:'#fff',zIndex:1}}>
            {tabs.map(t=>(
              <button key={t} onClick={()=>setTab(t)} style={{border:0,background:'transparent',padding:'var(--space-3-5) var(--space-1)',marginRight:'var(--space-4)',fontSize:'var(--text-sm)',
                fontWeight:tab===t?600:500,color:tab===t?'var(--foreground)':'var(--muted-foreground)',cursor:'pointer',position:'relative'}}>
                {t}
                {tab===t && <span style={{position:'absolute',left:0,right:0,bottom:-1,height:2,background:'var(--primary)',borderRadius:2}}></span>}
              </button>
            ))}
          </div>

          <div style={{padding:'var(--space-5) var(--space-6) var(--space-8)'}}>
            {tab==='Activity' && <DrawerActivity task={task}/>}
            {tab==='Comments' && <DrawerComments task={task}/>}
            {tab==='History' && <DrawerHistory/>}
            {tab==='Attachments' && <DrawerAttachments task={task}/>}
            <RelatedWork/>
          </div>
        </div>

        {/* comment composer */}
        <div style={{padding:'var(--space-3) var(--space-6)',borderTop:'1px solid var(--border)',display:'flex',gap:'var(--space-2-5)',alignItems:'center',background:'var(--background)'}}>
          <Avatar id="tyler" size={28}/>
          <input placeholder="Write a comment…" style={{flex:1,height:36,border:'1px solid var(--border-strong)',borderRadius:8,padding:'0 var(--space-3)',fontSize:'var(--text-sm)',fontFamily:'inherit',outline:'none',background:'#fff'}}/>
          <button aria-label="Send" title="Send" className="btn btn-primary btn-icon"><Icon name="send" size={16}/></button>
        </div>
      </Dialog>
  );
}

function Meta({label, children, top}){
  return (
    <div style={{display:'flex',alignItems:top?'flex-start':'center',gap:'var(--space-3)',padding:'var(--space-1-5) 0'}}>
      <span style={{width:84,flex:'none',fontSize:'var(--text-xs)',fontWeight:'var(--weight-medium)',color:'var(--muted-foreground)',paddingTop:top?3:0}}>{label}</span>
      <div>{children}</div>
    </div>
  );
}

function DrawerActivity({task}){
  const acts=[
    {who:'diego',verb:'moved this to',what:STATUS[task.col].label,t:'34m',kind:'status'},
    {who:'maya',verb:'attached',what:task.attachments+' files',t:'2h',kind:'attach'},
    {who:'lena',verb:'changed priority to',what:PRIORITY[task.priority].label,t:'5h',kind:'comment'},
    {who:'tyler',verb:'created this task',what:'',t:'2d',kind:'assign'},
  ];
  return (
    <div style={{position:'relative',marginBottom:'var(--space-6)'}}>
      <div style={{position:'absolute',left:13,top:8,bottom:8,width:2,background:'var(--border)'}}></div>
      {acts.map((a,i)=>{
        const k=ACT_KIND[a.kind];
        return (
          <div key={i} style={{display:'flex',gap:'var(--space-3)',padding:'var(--space-2) 0',position:'relative'}}>
            <span style={{width:28,height:28,borderRadius:8,background:k.tint,color:k.color,display:'flex',alignItems:'center',justifyContent:'center',flex:'none',zIndex:1,boxShadow:'0 0 0 3px #fff'}}><Icon name={k.icon} size={14}/></span>
            <div style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',paddingTop:'var(--space-1-5)',lineHeight:1.4}}>
              <b style={{color:'var(--foreground)'}}>{PEOPLE[a.who].name.split(' ')[0]}</b> {a.verb} {a.what&&<b style={{color:'var(--foreground)',fontWeight:'var(--weight-medium)'}}>{a.what}</b>} <span className="muted">· {a.t} ago</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
function DrawerComments({task}){
  const cs=[
    {who:'lena',t:'2h',txt:'Looks great — just tighten the lower-third timing on the hero shot and we’re good to ship.'},
    {who:'diego',t:'1h',txt:'On it. New cut uploading now, should land in ~20 min.'},
  ];
  return (
    <div style={{display:'flex',flexDirection:'column',gap:'var(--space-4)',marginBottom:'var(--space-6)'}}>
      {cs.map((c,i)=>(
        <div key={i} style={{display:'flex',gap:'var(--space-3)'}}>
          <Avatar id={c.who} size={30}/>
          <div style={{flex:1}}>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-1)'}}>
              <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{PEOPLE[c.who].name}</span>
              <span className="muted" style={{fontSize:'var(--text-xs)'}}>{c.t} ago</span>
            </div>
            <div style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',lineHeight:1.55,background:'var(--background)',border:'1px solid var(--border)',borderRadius:10,padding:'var(--space-2-5) var(--space-3-5)'}}>{c.txt}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
function DrawerHistory(){
  const h=[
    {t:'Today 09:14',txt:'Status changed Backlog → In Progress',who:'Diego'},
    {t:'Yesterday 16:40',txt:'Due date moved Jun 8 → Jun 6',who:'Tyler'},
    {t:'Yesterday 11:02',txt:'Assignee added: Lena B.',who:'Tyler'},
    {t:'Jun 3 14:20',txt:'Priority set to Urgent',who:'Lena'},
    {t:'Jun 3 09:00',txt:'Task created',who:'Tyler'},
  ];
  return (
    <div style={{marginBottom:'var(--space-6)'}}>
      {h.map((x,i)=>(
        <div key={i} style={{display:'flex',gap:'var(--space-3)',padding:'var(--space-2-5) 0',borderBottom:i<h.length-1?'1px solid var(--border)':'0'}}>
          <span style={{width:118,flex:'none',fontSize:'var(--text-xs)',color:'var(--muted-foreground)',fontWeight:'var(--weight-medium)'}}>{x.t}</span>
          <span style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)'}}>{x.txt} <span className="muted">· {x.who}</span></span>
        </div>
      ))}
    </div>
  );
}
function DrawerAttachments({task}){
  const files=[
    {n:'hero-cut-v4.mp4',s:'248 MB',c:'var(--secondary-foreground)'},
    {n:'color-grade-ref.png',s:'4.2 MB',c:'var(--accent)'},
    {n:'brief-final.pdf',s:'820 KB',c:'var(--destructive)'},
  ].slice(0, Math.max(1,Math.min(3,task.attachments||1)));
  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--space-2-5)',marginBottom:'var(--space-6)'}}>
      {files.map((f,i)=>(
        <div key={i} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-3) var(--space-3)',border:'1px solid var(--border)',borderRadius:10,cursor:'pointer'}}>
          <span style={{width:32,height:32,borderRadius:8,background:withAlpha(f.c,'1a'),color:f.c,display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name="file" size={16}/></span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{f.n}</div>
            <div className="muted" style={{fontSize:'var(--text-xs)'}}>{f.s}</div>
          </div>
          <Icon name="download" size={15} style={{color:'var(--ink-4)'}}/>
        </div>
      ))}
    </div>
  );
}
function RelatedWork(){
  return (
    <div>
      <div className="eyebrow" style={{marginBottom:'var(--space-2-5)'}}>Related work</div>
      <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2)'}}>
        {[['R-84','Q3 Hero Cut — Legal Review','Review','var(--accent)'],['R-90','Style Guide — Final Approval','Approval','var(--secondary-foreground)']].map(([id,n,ty,c])=>(
          <div key={id} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-2-5) var(--space-3)',border:'1px solid var(--border)',borderRadius:10,cursor:'pointer'}}>
            <span style={{width:7,height:7,borderRadius:'50%',background:c}}></span>
            <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',color:'var(--foreground)',flex:1}}>{n}</span>
            <span className="badge" style={{background:'#F2F5F9',color:'var(--muted-foreground)'}}>{ty}</span>
            <Icon name="external" size={14} style={{color:'var(--ink-4)'}}/>
          </div>
        ))}
      </div>
    </div>
  );
}

Object.assign(window, { TaskDrawer });
