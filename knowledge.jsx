// knowledge.jsx — Knowledge Share (D-117): know-how the team captures while reading, kept in binders that hand over.
// Items: a quote (file, file ID, page, version) + a required note + a kind, in a binder. Facts about subjects belong on their
// profile; this is for methods, patterns, sources, contacts and pitfalls. Binders have an owner and access levels
// (Can view · Can add · Can manage) for people, my team or everyone. A pinned "Start here" path is the handover.

const KS_KEY = 'imin_ks_v1';
const KS_ME = 'tyler';
const KS_KINDS = [['method','Method','How to do something'],['pattern','Pattern','Something that keeps happening'],['source','Source','Where to find something'],['contact','Contact','Who to ask'],['pitfall','Pitfall','What trips people up']];
const KS_KIND = Object.fromEntries(KS_KINDS.map(([id,l,d])=>[id,{label:l, desc:d}]));
const KS_LEVELS = [['view','Can view'],['add','Can add'],['manage','Can manage']];
const KS_RANK = {view:1, add:2, manage:3};
const KS_DAY = 864e5;

function ksSeed(){
  const now = Date.now(), H = 36e5, D = KS_DAY;
  const binders = [
    {id:'b1', name:'Cyprus money routes', desc:'How funds move through Cyprus in our cases, and how to spot it.', owner:'tyler', team:'add', everyone:null, people:{}, start:['i1','i3','i2'], createdAt:now-40*D},
    {id:'b2', name:'Reading foreign finance records', desc:'Russian, Arabic and Spanish finance documents: what the translations get wrong.', owner:'maya', team:'view', everyone:null, people:{tyler:'add'}, start:['i4'], createdAt:now-90*D},
    {id:'b3', name:'Port Said contacts', desc:'Liaison contacts and when to use them.', owner:'tyler', team:null, everyone:null, people:{}, start:[], createdAt:now-12*D},
  ];
  const items = [
    {id:'i1', binder:'b1', kind:'pattern', by:'tyler', at:now-9*D, tags:['cyprus','quarter close'], uses:[now-2*D, now-5*D, now-11*D, now-20*D],
      note:'Transfers to Cyprus go through a Limassol account and are kept from finance until after the close. Check the approval log for any transfer in the week before quarter end.',
      src:{pkgId:'PKG-0412', fileRef:'F-112', file:'مكالمة_دبي_٠٣.m4a', cite:'0:04', lens:'machine', version:'Machine', quote:'Yes, one hundred forty-two thousand five hundred euros, through the account in Cyprus.', cls:'Confidential'}},
    {id:'i2', binder:'b1', kind:'source', by:'priya', at:now-6*D, tags:['ledger','limassol'], uses:[now-3*D, now-8*D],
      note:'The March ledger is the only place the Limassol account appears with a date. Ask Priya for the April page before assuming it stopped.',
      src:{pkgId:'PKG-0412', fileRef:'F-113', file:'Бухгалтерская книга — март.docx', cite:'p. 1', lens:'machine', version:'Machine', quote:'Payment on March 14: €142,500 to an account in Limassol.', cls:'Confidential'}},
    {id:'i3', binder:'b1', kind:'method', by:'tyler', at:now-20*D, tags:['approval log'], uses:[now-1*D, now-4*D, now-15*D],
      note:'To confirm a transfer skipped approval: match the amount and date in the ledger against the approval log export, then check who posted it. Missing approver + posting before close is the signal.', src:null},
    {id:'i4', binder:'b2', kind:'pitfall', by:'maya', at:now-30*D, tags:['russian','machine translation'], uses:[now-6*D, now-25*D],
      note:'Machine translation turns «остаток» into "balance". In these ledgers it means the unpaid remainder. Always check amounts in the Human translation.', src:null},
    {id:'i5', binder:'b2', kind:'source', by:'sam', at:now-14*D, tags:['arabic','calls'], uses:[],
      note:'The Dubai call recordings name the bank only once, near the end. Search the transcript for the IBAN rather than listening through.',
      src:{pkgId:'PKG-0412', fileRef:'F-112', file:'مكالمة_دبي_٠٣.m4a', cite:'0:12', lens:'machine', version:'Machine', quote:'I will send the invoice on Friday.', cls:'Restricted', restricted:true}},
    {id:'i6', binder:'b3', kind:'contact', by:'tyler', at:now-12*D, tags:['port said'], uses:[now-10*D],
      note:'The harbour master answers on weekday mornings only, before 10:00 local. Go through the agency liaison, never the direct line.', src:null},
  ];
  return {binders, items};
}
function ksLoad(){ try{ const s = (typeof demoFresh==='function' ? demoFresh(KS_KEY) : JSON.parse(localStorage.getItem(KS_KEY)||'null')); if(s && s.binders) return s; }catch(e){}
  const s = ksSeed(); ksSave(s, true); return s; }
function ksSave(s, quiet){ try{ localStorage.setItem(KS_KEY, JSON.stringify(s)); localStorage.setItem(KS_KEY+'_at', String(Date.now())); }catch(e){}
  if(!quiet) try{ window.dispatchEvent(new CustomEvent('ks:change')); }catch(e){} }
function ksUpdate(fn){ const s = ksLoad(); fn(s); ksSave(s); return s; }
function useKs(){
  const [s,setS] = React.useState(ksLoad);
  React.useEffect(()=>{ const h=()=>setS(ksLoad()); window.addEventListener('ks:change',h); return ()=>window.removeEventListener('ks:change',h); },[]);
  return s;
}
// my access to a binder: owner manages; otherwise the highest of person, team and everyone
function ksLevel(b, who=KS_ME){
  if(b.owner===who) return 'manage';
  const ls = [b.people && b.people[who], b.team, b.everyone].filter(Boolean);
  return ls.sort((a,c)=>KS_RANK[c]-KS_RANK[a])[0] || null;
}
const ksCan = (b, need, who)=>{ const l=ksLevel(b, who); return !!l && KS_RANK[l]>=KS_RANK[need]; };
const ksName = id=>(PEOPLE[id]||{name:id}).name;
const ksFirst = id=>ksName(id).split(' ')[0];
const ksUses30 = it=>(it.uses||[]).filter(t=>Date.now()-t<30*KS_DAY).length;
function ksAgo(t){ const d=Date.now()-t; if(d<36e5) return Math.max(1,Math.round(d/6e4))+'m ago'; if(d<KS_DAY) return Math.round(d/36e5)+'h ago'; const n=Math.round(d/KS_DAY); return n===1?'yesterday':n+'d ago'; }
function ksAccessLine(b){
  const parts=[];
  if(b.everyone) parts.push('Everyone can '+b.everyone);
  if(b.team) parts.push('Team can '+b.team);
  const n=Object.keys(b.people||{}).length; if(n) parts.push(n+' '+(n===1?'person':'people'));
  return parts.length ? parts.join(' · ') : 'Only '+ksFirst(b.owner);
}
// items about a file (for the marker in the package viewer), limited to binders I can see
function ksItemsForFile(file){ const s=ksLoad(); return s.items.filter(it=>it.src && it.src.file===file && ksLevel(s.binders.find(b=>b.id===it.binder)||{})); }
function ksUse(id){ ksUpdate(s=>{ const it=s.items.find(x=>x.id===id); if(it) it.uses=[Date.now(), ...(it.uses||[])].slice(0,50); }); }
// open the source: the package, that file and version, the passage highlighted
function ksOpenSource(it){
  if(!it.src || it.src.restricted) return;
  ksUse(it.id);
  window.__pkOpenAt = {fileId:it.src.fileRef, lens:it.src.lens, quote:it.src.quote, key:'ks:'+it.id};
  typeof openTriage==='function' && openTriage('pkg:'+it.src.pkgId);
}

// ---------- Capture (from the package viewer's text popup) ----------
function KsCaptureDialog({src, onClose, flash}){
  const s = useKs();
  const canAdd = s.binders.filter(b=>ksCan(b,'add'));
  const last = (()=>{ try{ return localStorage.getItem('imin_ks_last')||''; }catch(e){ return ''; } })();
  const [binder,setBinder] = React.useState(canAdd.some(b=>b.id===last) ? last : (canAdd[0]||{}).id || 'new');
  const [newName,setNewName] = React.useState('');
  const [note,setNote] = React.useState('');
  const [kind,setKind] = React.useState('pattern');
  const [tags,setTags] = React.useState('');
  const [tried,setTried] = React.useState(false);
  const ok = note.trim() && (binder!=='new' || newName.trim());
  function save(e){ e && e.preventDefault(); setTried(true); if(!ok) return;
    let bid = binder;
    ksUpdate(st=>{
      if(binder==='new'){ bid='b'+Date.now().toString(36); st.binders.push({id:bid, name:newName.trim(), desc:'', owner:KS_ME, team:'add', everyone:null, people:{}, start:[], createdAt:Date.now()}); }
      st.items.unshift({id:'i'+Date.now().toString(36), binder:bid, kind, by:KS_ME, at:Date.now(), note:note.trim(), uses:[],
        tags:tags.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean), src});
    });
    try{ localStorage.setItem('imin_ks_last', bid); }catch(x){}
    const name = binder==='new' ? newName.trim() : (s.binders.find(b=>b.id===bid)||{}).name;
    flash && flash('Added to '+name+' in Knowledge Share');
    onClose();
  }
  return (
    <Dialog onClose={onClose} size="md" labelledBy="ks-cap-title" dirty={!!note.trim()}>
      <form onSubmit={save}>
        <div className="dlg-head"><div><div id="ks-cap-title" className="dlg-title">Add to Knowledge Share</div>
          <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-0-5)'}}>Share know-how your team can reuse. Facts about a person or company belong on their profile.</div></div>
          <button type="button" className="btn btn-ghost btn-icon" aria-label="Close" onClick={onClose}><Icon name="x" size={17}/></button></div>
        <div style={{padding:'var(--space-4) var(--space-5)',display:'flex',flexDirection:'column',gap:'var(--space-4)'}}>
          <KsQuote src={src}/>
          <div>
            <label htmlFor="ks-note" className="field-label">Note <span className="muted">(required)</span></label>
            <textarea id="ks-note" className="tr-input tr-input--area" rows={4} value={note} onChange={e=>setNote(e.target.value)} autoFocus
              placeholder="Why this matters and how to use it, e.g. what to check next time you see this"
              aria-invalid={tried && !note.trim()} aria-describedby={tried && !note.trim() ? 'ks-note-err' : undefined}/>
            {tried && !note.trim() && <div id="ks-note-err" role="alert" style={{fontSize:'var(--text-xs)',color:'var(--destructive-hover)',marginTop:'var(--space-1)'}}>Add a note. The note is what makes the quote reusable.</div>}
          </div>
          <div>
            <div id="ks-kind-l" className="field-label">Kind</div>
            <ListSelect id="ks-kind" value={kind} onChange={setKind} label="Kind" search={false} describedBy="ks-kind-l"
              options={KS_KINDS.map(([id,l,d])=>({value:id, label:l, sub:d}))}/>
          </div>
          <div>
            <div id="ks-binder-l" className="field-label">Binder</div>
            <ListSelect id="ks-binder" value={binder} onChange={setBinder} label="Binder" search={canAdd.length>6} describedBy="ks-binder-l"
              options={[...canAdd.map(b=>({value:b.id, label:b.name, sub:ksAccessLine(b)})), {value:'new', label:'New binder…', sub:'Your team can add; you manage it'}]}/>
            {binder==='new' && <input className="tr-input" style={{marginTop:'var(--space-2)'}} aria-label="New binder name" placeholder="Binder name, e.g. Cyprus money routes"
              value={newName} onChange={e=>setNewName(e.target.value)}/>}
          </div>
          <div>
            <label htmlFor="ks-tags" className="field-label">Tags <span className="muted">(optional, comma-separated)</span></label>
            <input id="ks-tags" className="tr-input" value={tags} onChange={e=>setTags(e.target.value)} placeholder="cyprus, quarter close"/>
          </div>
        </div>
        <div className="dlg-foot"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary"><Icon name="plus" size={15}/>Add to binder</button></div>
      </form>
    </Dialog>
  );
}
// the quote as it appears on an item: classification band, the words, and the source (file · file ID · page · version)
function KsQuote({src, onOpen}){
  if(!src) return null;
  const rank = typeof pkClsRank==='function' ? pkClsRank(src.cls||'Unclassified') : 0;
  return (
    <figure className="ks-quote">
      <div className={'ks-quote__cls pk-clsbar--'+rank}>{src.cls||'Unclassified'}</div>
      {src.restricted
        ? <blockquote className="ks-quote__text ks-quote__text--locked"><Icon name="lock" size={14}/>Source restricted. You can read the note, but not the quoted passage.</blockquote>
        : <blockquote className="ks-quote__text">“{src.quote}”</blockquote>}
      <figcaption className="ks-quote__src">
        {onOpen && !src.restricted
          ? <button type="button" className="linkish ks-quote__open" onClick={onOpen} title="Open the file at this passage"><Icon name="file" size={12}/>{src.file}</button>
          : <span className="ks-quote__open"><Icon name="file" size={12}/>{src.file}</span>}
        <FileUid name={src.file}/><span>· {src.cite}{src.version ? ' · '+src.version : ''}</span>
      </figcaption>
    </figure>
  );
}
// the marker in the package viewer's file row: "2 team notes"
function KsFileMarker({file}){
  const s = useKs();
  const list = s.items.filter(it=>it.src && it.src.file===file && ksLevel(s.binders.find(b=>b.id===it.binder)||{}));
  if(!list.length) return null;
  return (
    <Menu label="Team notes on this file" width={340} align="end"
      header={<div className="eyebrow" style={{padding:'var(--space-2-5) var(--space-3-5) var(--space-1-5)'}}>Team notes on this file</div>}
      trigger={({props})=><button type="button" className="btn btn-ghost btn-sm ks-marker" {...props} title="Knowledge Share notes about this file"><Icon name="bulb" size={14}/>{list.length} team note{list.length===1?'':'s'}</button>}
      items={[...list.map(it=>{ const b=s.binders.find(x=>x.id===it.binder);
          return {icon:'bulb', label:KS_KIND[it.kind].label+' · '+b.name, description:it.note.length>110?it.note.slice(0,110)+'…':it.note,
            onSelect:()=>{ ksUse(it.id); if(it.src && !it.src.restricted){ window.__pkHot={fileId:it.src.fileRef, lens:it.src.lens, quote:it.src.quote, key:'ks:'+it.id};
              window.dispatchEvent(new CustomEvent('pk:showquote',{detail:window.__pkHot})); window.dispatchEvent(new CustomEvent('pk:hoverquote',{detail:window.__pkHot})); } }}; }),
        {icon:'arrow_right', label:'Open Knowledge Share', onSelect:()=>{ window.__ksOpen = list[0].binder; window.__setPage && window.__setPage('knowledge'); }}]}/>
  );
}

// ---------- Workspace ----------
function KnowledgeWorkspace({setPage, flash}){
  const s = useKs();
  const [open,setOpen] = React.useState(()=>{ const v=window.__ksOpen; window.__ksOpen=null; return v||null; });
  const [newOpen,setNewOpen] = React.useState(false);
  const visible = s.binders.filter(b=>ksLevel(b));
  const binder = open && visible.find(b=>b.id===open);
  if(binder) return <KsBinder s={s} b={binder} onBack={()=>setOpen(null)} setPage={setPage} flash={flash}/>;
  const items = s.items.filter(it=>visible.some(b=>b.id===it.binder));
  const used30 = items.reduce((n,it)=>n+ksUses30(it),0);
  const top = [...items].sort((a,c)=>ksUses30(c)-ksUses30(a)).filter(it=>ksUses30(it)>0).slice(0,3);
  const mine = visible.filter(b=>b.owner===KS_ME);
  return (
    <div className="rise">
      <WsHeader name="Knowledge Share" setPage={setPage}
        action={<button className="btn btn-primary" onClick={()=>setNewOpen(true)}><Icon name="plus" size={16} sw={2.2}/>New binder</button>}/>
      <div className="page" style={{paddingTop:'var(--space-6)'}}>
        <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) 340px',gap:'var(--space-6)',alignItems:'start'}}>
          <div style={{minWidth:0}}>
            <SectionHead title="Binders" sub="Know-how from you and your team, grouped by topic or case" icon="book"/>
            {visible.length ? <div className="ks-binders">
              {visible.map(b=>{ const n=s.items.filter(it=>it.binder===b.id).length; const u=s.items.filter(it=>it.binder===b.id).reduce((m,it)=>m+ksUses30(it),0);
                return (
                <button key={b.id} type="button" className="card card-hover ks-bcard" onClick={()=>setOpen(b.id)}>
                  <span className="ks-bcard__name">{b.name}</span>
                  {b.desc && <span className="ks-bcard__desc">{b.desc}</span>}
                  <span className="ks-bcard__meta"><Avatar id={b.owner} size={20}/>{b.owner===KS_ME?'You':ksFirst(b.owner)} · {n} item{n===1?'':'s'}{b.start.length?' · Start here: '+b.start.length:''}</span>
                  <span className="ks-bcard__foot"><span>{ksAccessLine(b)}</span><span>{u} use{u===1?'':'s'} in 30 days</span></span>
                </button>); })}
            </div> : <EmptyState icon="book" title="No binders yet">Highlight text in a package and choose Add to Knowledge Share, or start a binder here.</EmptyState>}
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-5)'}}>
            <div className="card card-pad">
              <SectionHead title="Reuse" sub="How much the team leans on it"/>
              <div style={{display:'flex',alignItems:'baseline',gap:'var(--space-2)'}}><span style={{fontSize:'var(--text-xl)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.03em'}}>{used30}</span><span className="muted" style={{fontSize:'var(--text-sm)'}}>uses in the last 30 days, across {items.length} items</span></div>
              {top.length>0 && <><div className="eyebrow" style={{margin:'var(--space-4) 0 var(--space-2)'}}>Most used</div>
                <ol className="ks-top">{top.map(it=>{ const b=s.binders.find(x=>x.id===it.binder); return (
                  <li key={it.id}><button type="button" className="linkish" onClick={()=>setOpen(it.binder)} style={{textAlign:'left'}}>{it.note.length>80?it.note.slice(0,80)+'…':it.note}</button>
                    <div className="muted" style={{fontSize:'var(--text-xs)'}}>{KS_KIND[it.kind].label} · {b.name} · {ksUses30(it)} uses</div></li>); })}</ol></>}
            </div>
            <div className="card card-pad">
              <SectionHead title="Handover" sub="What someone taking over would read first"/>
              {mine.length ? mine.map(b=>(
                <div key={b.id} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-2) 0',borderTop:'1px solid var(--border)'}}>
                  <Icon name={b.start.length?'check_circle':'alert'} size={15} style={{color:b.start.length?'var(--success)':'var(--cat-orange)',flex:'none'}}/>
                  <span style={{flex:1,minWidth:0,fontSize:'var(--text-sm)'}}>{b.name}<span className="muted" style={{display:'block',fontSize:'var(--text-xs)'}}>{b.start.length ? b.start.length+' items in Start here' : 'No Start here path yet'}</span></span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={()=>setOpen(b.id)}>{b.start.length?'Review':'Set up'}</button>
                </div>)) : <div className="muted" style={{fontSize:'var(--text-sm)'}}>You don't own any binders.</div>}
            </div>
          </div>
        </div>
      </div>
      {newOpen && <KsBinderDialog onClose={()=>setNewOpen(false)} onSaved={id=>{ setNewOpen(false); setOpen(id); }} flash={flash}/>}
    </div>
  );
}
function KsBinderDialog({b, onClose, onSaved, flash}){
  const [name,setName] = React.useState(b ? b.name : '');
  const [desc,setDesc] = React.useState(b ? b.desc : '');
  function save(e){ e.preventDefault(); if(!name.trim()) return; let id = b ? b.id : 'b'+Date.now().toString(36);
    ksUpdate(st=>{ if(b){ const x=st.binders.find(z=>z.id===b.id); x.name=name.trim(); x.desc=desc.trim(); }
      else st.binders.push({id, name:name.trim(), desc:desc.trim(), owner:KS_ME, team:'add', everyone:null, people:{}, start:[], createdAt:Date.now()}); });
    flash && flash(b ? 'Binder updated' : 'Binder created. Your team can add; you manage it'); onSaved && onSaved(id); }
  return (
    <Dialog onClose={onClose} size="sm" labelledBy="ks-b-title">
      <form onSubmit={save}>
        <div className="dlg-head"><div id="ks-b-title" className="dlg-title">{b ? 'Edit binder' : 'New binder'}</div>
          <button type="button" className="btn btn-ghost btn-icon" aria-label="Close" onClick={onClose}><Icon name="x" size={17}/></button></div>
        <div style={{padding:'var(--space-4) var(--space-5)',display:'flex',flexDirection:'column',gap:'var(--space-4)'}}>
          <div><label htmlFor="ks-bn" className="field-label">Name</label><input id="ks-bn" className="tr-input" value={name} onChange={e=>setName(e.target.value)} autoFocus placeholder="e.g. Cyprus money routes"/></div>
          <div><label htmlFor="ks-bd" className="field-label">What it covers <span className="muted">(optional)</span></label><textarea id="ks-bd" className="tr-input tr-input--area" rows={2} value={desc} onChange={e=>setDesc(e.target.value)}/></div>
          {!b && <div className="muted" style={{fontSize:'var(--text-xs)'}}>Your team can add to it and you manage it. You can change access afterwards.</div>}
        </div>
        <div className="dlg-foot"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={!name.trim()}>{b ? 'Save' : 'Create binder'}</button></div>
      </form>
    </Dialog>
  );
}
// access: owner + levels for my team, everyone and named people; hand over moves ownership
function KsAccessDialog({b, onClose, flash}){
  const [team,setTeam] = React.useState(b.team||'none');
  const [every,setEvery] = React.useState(b.everyone||'none');
  const [people,setPeople] = React.useState({...(b.people||{})});
  const [owner,setOwner] = React.useState(b.owner);
  const [addWho,setAddWho] = React.useState('');
  const lv = [['none','No access'], ...KS_LEVELS];
  const others = Object.keys(PEOPLE).filter(id=>id!==owner && !people[id]);
  function save(){ ksUpdate(st=>{ const x=st.binders.find(z=>z.id===b.id); x.team=team==='none'?null:team; x.everyone=every==='none'?null:every;
      const pp={...people}; if(owner!==b.owner){ delete pp[owner]; pp[b.owner]='manage'; } x.people=pp; x.owner=owner; });
    flash && flash(owner!==b.owner ? 'Handed over to '+ksName(owner)+'. You can still manage it' : 'Access updated'); onClose(); }
  const row = (label, sub, value, set, opts=lv, extra)=>(
    <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-2-5) 0',borderTop:'1px solid var(--border)'}}>
      <span style={{flex:1,minWidth:0,fontSize:'var(--text-sm)'}}>{label}{sub && <span className="muted" style={{display:'block',fontSize:'var(--text-xs)'}}>{sub}</span>}</span>
      <div style={{width:170}}><ListSelect value={value} onChange={set} label={'Access for '+label} search={false} options={opts.map(([v,l])=>({value:v, label:l}))}/></div>{extra}
    </div>);
  return (
    <Dialog onClose={onClose} size="md" labelledBy="ks-acc-title">
      <div className="dlg-head"><div><div id="ks-acc-title" className="dlg-title">Access to {b.name}</div>
        <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-0-5)'}}>Can view reads · Can add also adds items and comments · Can manage also edits, orders Start here and changes access</div></div>
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Close" onClick={onClose}><Icon name="x" size={17}/></button></div>
      <div style={{padding:'var(--space-3) var(--space-5) var(--space-4)'}}>
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-2-5) 0'}}>
          <Avatar id={owner} size={26}/><span style={{flex:1,fontSize:'var(--text-sm)'}}>{ksName(owner)}{owner===KS_ME?' (you)':''}<span className="muted" style={{display:'block',fontSize:'var(--text-xs)'}}>Owner · answers for this binder</span></span>
          <div style={{width:210}}><ListSelect value={owner} onChange={setOwner} label="Owner" search options={Object.keys(PEOPLE).map(id=>({value:id, label:ksName(id), sub:PEOPLE[id].role}))}
            renderTrigger={()=> <span style={{fontSize:'var(--text-sm)'}}>Hand over to…</span>}/></div>
        </div>
        {owner!==b.owner && <div role="status" className="ks-handover-note">{ksName(owner)} becomes the owner when you save. You keep Can manage.</div>}
        {row('My team', 'Everyone on your team', team, setTeam)}
        {row('Everyone', 'Anyone in the organization', every, setEvery)}
        {Object.keys(people).filter(id=>id!==owner).map(id=>row(ksName(id), PEOPLE[id] && PEOPLE[id].role, people[id], v=>setPeople(p=>({...p, [id]:v})), KS_LEVELS,
          <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={'Remove '+ksName(id)} onClick={()=>setPeople(p=>{ const n={...p}; delete n[id]; return n; })}><Icon name="x" size={14}/></button>))}
        <div style={{display:'flex',gap:'var(--space-2)',marginTop:'var(--space-3)'}}>
          <div style={{flex:1}}><ListSelect value={addWho} onChange={setAddWho} label="Add a person" search placeholder="Add a person…" options={others.map(id=>({value:id, label:ksName(id), sub:PEOPLE[id].role}))}/></div>
          <button type="button" className="btn btn-secondary" disabled={!addWho} onClick={()=>{ setPeople(p=>({...p, [addWho]:'view'})); setAddWho(''); }}>Add</button>
        </div>
      </div>
      <div className="dlg-foot"><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></div>
    </Dialog>
  );
}
function KsItem({it, s, b, canManage, pinned, onPin, onMove, flash}){
  const mineOrManage = canManage || it.by===KS_ME;
  return (
    <article className="card ks-item">
      <div className="ks-item__head">
        <span className="attr">{KS_KIND[it.kind].label}</span>
        <span className="muted" style={{fontSize:'var(--text-xs)'}}><Avatar id={it.by} size={18}/> {it.by===KS_ME?'You':ksFirst(it.by)} · {ksAgo(it.at)}{ksUses30(it)?' · '+ksUses30(it)+' uses in 30 days':''}</span>
        <span style={{flex:1}}></span>
        {onMove && <><button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Move up" onClick={()=>onMove(-1)}><Icon name="chevron_up" size={14}/></button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Move down" onClick={()=>onMove(1)}><Icon name="chevron_down" size={14}/></button></>}
        {canManage && <button type="button" className="btn btn-ghost btn-sm" onClick={onPin} aria-pressed={pinned}><Icon name={pinned?'x':'pin'} size={13}/>{pinned?'Unpin':'Pin to Start here'}</button>}
        {mineOrManage && <Menu label="Item actions" width={200} align="end" trigger={({props})=><button type="button" className="btn btn-ghost btn-icon btn-sm" {...props} aria-label="More"><Icon name="dots-vertical" size={15}/></button>}
          items={[{icon:'trash', label:'Remove from binder', danger:true, onSelect:()=>{ ksUpdate(st=>{ st.items=st.items.filter(x=>x.id!==it.id); st.binders.forEach(x=>x.start=x.start.filter(z=>z!==it.id)); }); flash && flash('Item removed'); }}]}/>}
      </div>
      <p className="ks-item__note">{it.note}</p>
      <KsQuote src={it.src} onOpen={()=>ksOpenSource(it)}/>
      {(it.tags||[]).length>0 && <div style={{display:'flex',gap:'var(--space-1-5)',flexWrap:'wrap',marginTop:'var(--space-2-5)'}}>{it.tags.map(t=><span key={t} className="attr attr--sm">{t}</span>)}</div>}
    </article>
  );
}
function KsBinder({s, b, onBack, setPage, flash}){
  const level = ksLevel(b), canManage = level==='manage', canAdd = ksCan(b,'add');
  const [q,setQ] = React.useState('');
  const [filt,setFilt] = React.useState({});
  const [edit,setEdit] = React.useState(false);
  const [access,setAccess] = React.useState(false);
  const all = s.items.filter(it=>it.binder===b.id);
  const start = b.start.map(id=>all.find(it=>it.id===id)).filter(Boolean);
  const has = k=>(filt[k]||[]).length;
  const rest = all.filter(it=>!b.start.includes(it.id)).filter(it=>(!has('kinds')||filt.kinds.includes(it.kind)) && (!has('people')||filt.people.includes(it.by)) && (!has('tags')||(it.tags||[]).some(t=>filt.tags.includes(t)))
    && (!q.trim() || (it.note+' '+(it.src?it.src.quote+' '+it.src.file+' '+fileUid(it.src.file):'')+' '+(it.tags||[]).join(' ')).toLowerCase().includes(q.trim().toLowerCase())));
  const tally = fn=>{ const m={}; all.forEach(it=>[].concat(fn(it)).forEach(v=>{ m[v]=(m[v]||0)+1; })); return m; };
  const km=tally(it=>it.kind), pm=tally(it=>it.by), tm=tally(it=>it.tags||[]);
  const groups=[{key:'kinds',title:'Kind',options:KS_KINDS.filter(([id])=>km[id]).map(([id,l])=>[id,l,km[id]])},
    {key:'people',title:'Added by',options:Object.keys(pm).map(id=>[id,ksName(id),pm[id]])},
    {key:'tags',title:'Tag',options:Object.keys(tm).sort().map(t=>[t,t,tm[t]])}];
  const pin = id=>ksUpdate(st=>{ const x=st.binders.find(z=>z.id===b.id); x.start = x.start.includes(id) ? x.start.filter(z=>z!==id) : [...x.start, id]; });
  const move = (id,d)=>ksUpdate(st=>{ const x=st.binders.find(z=>z.id===b.id); const i=x.start.indexOf(id), j=i+d; if(j<0||j>=x.start.length) return; [x.start[i],x.start[j]]=[x.start[j],x.start[i]]; });
  return (
    <div className="rise">
      <PageHeader setPage={setPage} lead={<button className="btn btn-ghost btn-icon" aria-label="Back to Knowledge Share" title="Back to Knowledge Share" onClick={onBack}><Icon name="arrow_left" size={18}/></button>}
        crumbs={[{label:'Knowledge Share', onClick:onBack},{label:'Binder'}]} title={b.name}
        action={<span style={{display:'flex',gap:'var(--space-2)'}}>
          {canManage && <button className="btn btn-secondary" onClick={()=>setEdit(true)}><Icon name="pen" size={15}/>Edit</button>}
          {canManage && <button className="btn btn-secondary" onClick={()=>setAccess(true)}><Icon name="users" size={15}/>Access</button>}
        </span>}/>
      <div className="page" style={{paddingTop:'var(--space-5)'}}>
        <div className="ks-binderhead">
          {b.desc && <p style={{margin:0,fontSize:'var(--text-base)',color:'var(--secondary-foreground)'}}>{b.desc}</p>}
          <div className="muted" style={{fontSize:'var(--text-sm)',display:'flex',alignItems:'center',gap:'var(--space-2)',flexWrap:'wrap'}}>
            <Avatar id={b.owner} size={20}/>Owner {b.owner===KS_ME?'you':ksName(b.owner)} · {ksAccessLine(b)} · You {KS_LEVELS.find(l=>l[0]===level)[1].toLowerCase()}</div>
          {canAdd && <div className="muted" style={{fontSize:'var(--text-xs)'}}>To add an item, highlight text in a package and choose Add to Knowledge Share.</div>}
        </div>
        <section aria-labelledby="ks-start" style={{marginTop:'var(--space-6)'}}>
          <SectionHead title={<span id="ks-start">Start here</span>} sub={canManage ? 'The path someone new should read first. Pin items and put them in order.' : 'Read these first'}/>
          {start.length ? <ol className="ks-start">{start.map((it,i)=><li key={it.id}><span className="ks-start__n" aria-hidden="true">{i+1}</span>
              <KsItem it={it} s={s} b={b} canManage={canManage} pinned onPin={()=>pin(it.id)} onMove={canManage ? d=>move(it.id,d) : null} flash={flash}/></li>)}</ol>
            : <div className="ks-empty">{canManage ? 'Nothing pinned yet. Pin the items a successor should read first.' : 'The owner hasn’t pinned a Start here path yet.'}</div>}
        </section>
        <section aria-label="All items" style={{marginTop:'var(--space-8)'}}>
          <QueueToolbar search={{value:q, onChange:setQ, placeholder:'Search notes, quotes, file IDs', label:'Search this binder'}}>
            <h2 className="card-title" style={{margin:0}}>All items <span className="muted" style={{fontWeight:'var(--weight-medium)'}}>{all.length - start.length}</span></h2>
            <FilterPopover title="Filter items" groups={groups} value={filt} onChange={setFilt}/>
          </QueueToolbar>
          {rest.length ? <div style={{display:'flex',flexDirection:'column',gap:'var(--space-3)'}}>{rest.map(it=><KsItem key={it.id} it={it} s={s} b={b} canManage={canManage} pinned={false} onPin={()=>pin(it.id)} flash={flash}/>)}</div>
            : <div className="ks-empty">{all.length ? 'No items match.' : 'No items yet.'}</div>}
        </section>
      </div>
      {edit && <KsBinderDialog b={b} onClose={()=>setEdit(false)} onSaved={()=>setEdit(false)} flash={flash}/>}
      {access && <KsAccessDialog b={b} onClose={()=>setAccess(false)} flash={flash}/>}
    </div>
  );
}

Object.assign(window, { KnowledgeWorkspace, KsCaptureDialog, KsFileMarker, ksItemsForFile });
