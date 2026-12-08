// shared.jsx — UI primitives & charts

function Logo({size=30}){
  const src=(typeof window!=='undefined' && window.__resources && window.__resources.logo) || "assets/logo-256.png";
  return <img src={src} width={size} height={size} alt="IMIN"
    style={{display:'block', filter:'drop-shadow(0 1px 2px rgba(29,53,87,.12))'}} draggable="false"/>;
}
function Brand({size=30, onClick}){
  return (
    <div onClick={onClick} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',cursor:'pointer',userSelect:'none'}}>
      <Logo size={size}/>
      <span style={{fontSize:'var(--text-lg)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.03em',color:'var(--foreground)'}}>IMIN</span>
    </div>
  );
}

// ---- people: one lookup for every avatar in the app ----
const ME_KEYS = ['tyler','self','Tyler Chen','Tyler C.'];
// extra people who only appear in one screen (full names so the card can show them)
const PEOPLE_EXTRA = {
  'J. Renner':{full:'Jonas Renner', role:'Lead Analyst'}, 'K. Osei':{full:'Kwame Osei', role:'Financial Analyst'},
  'M. Tan':{full:'Mei Tan', role:'Supervisor'}, 'M. Okafor':{full:'Maya Okafor'},
};
function hashNum(s){ let h=0; for(const c of String(s)) h=(h*31+c.charCodeAt(0))>>>0; return h; }
function slugEmail(full){ return String(full).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,'').trim().split(/\s+/).join('.')+'@imin.team'; }
// key: a person id (PEOPLE, Language Exploitation team, Tasks board, Clearance, Triage custodians) or a name
function personFor(key){
  if(!key) return null;
  const k = String(key);
  const pools = [
    typeof PEOPLE!=='undefined' && PEOPLE,
    typeof LE_TEAM_BY_ID!=='undefined' && LE_TEAM_BY_ID,
    typeof P!=='undefined' && P,
    typeof CLP!=='undefined' && CLP,
    typeof RV_PPL!=='undefined' && RV_PPL,
  ].filter(Boolean);
  let raw = null;
  for(const pool of pools){ if(pool[k] && typeof pool[k]==='object'){ raw = pool[k]; break; } }
  if(!raw) for(const pool of pools){ const hit = Object.values(pool).find(x=>x && typeof x==='object' && (x.full===k || x.name===k)); if(hit){ raw=hit; break; } }
  if(!raw && PEOPLE_EXTRA[k]) raw = {name:k, ...PEOPLE_EXTRA[k]};
  if(!raw) raw = {name:k};
  const full = raw.full || (PEOPLE_EXTRA[raw.name]||{}).full || raw.name || k;
  const me = ME_KEYS.includes(k) || ME_KEYS.includes(full);
  const initials = raw.initials || full.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const role = raw.role || raw.title || (PEOPLE_EXTRA[raw.name]||{}).role || 'Team member';
  const org = [role, raw.dept || (typeof LE_TEAM_BY_ID!=='undefined' && LE_TEAM_BY_ID[k] ? 'Language Services' : 'Investigations'), raw.location || 'New York office'].join(' · ');
  const n = hashNum(full)%90+10;
  return { key:k, full, short:shortName(full), initials, me, org,
    email: raw.email || slugEmail(full),
    phone: raw.phone || '+1 (212) 555-01'+String(n).padStart(2,'0') };
}

// grey avatar for everyone but you; hover shows the person card
function Avatar({id, size=26, ring=true}){
  const p = personFor(id) || {initials:'?', full:''};
  return (
    <span className="av" data-person={id} aria-label={p.full} style={{
      width:size, height:size, fontSize:Math.round(size*0.4),
      boxShadow: ring ? '0 0 0 2px #fff' : 'none'
    }}>{p.initials}</span>
  );
}

// tooltips (one shared tooltip for the whole app)
// Any element with a title or data-tip gets the IMIN tooltip instead of the browser's.
// title is moved to data-tip so the native one never shows; icon-only controls keep it as their aria-label.
(function setupTooltips(){
  if(window.__tips) return;
  window.__tips = true;
  let tip = null, showT = null, current = null;
  function text(el){
    const t = el.getAttribute('title');
    if(t != null){
      el.removeAttribute('title');
      if(t) el.setAttribute('data-tip', t);
      if(t && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !(el.textContent||'').trim()) el.setAttribute('aria-label', t);
    }
    return el.getAttribute('data-tip');
  }
  function target(e){
    const el = e.target && e.target.closest && e.target.closest('[title],[data-tip]');
    if(!el || el.closest('svg') && el.tagName.toLowerCase()!=='svg' || el.hasAttribute('data-person') || el.getAttribute('data-tip')==='') return null;
    return el;
  }
  function hide(){ clearTimeout(showT); if(tip){ tip.remove(); tip=null; } current=null; }
  function show(el){
    const t = text(el); if(!t || !document.contains(el)) return;
    hide(); current = el;
    tip = document.createElement('div');
    tip.className = 'tip'; tip.setAttribute('role','tooltip'); tip.id = 'imin-tip';
    tip.textContent = t;
    document.body.appendChild(tip);
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    const below = r.top - h - 10 < 4;
    tip.classList.add(below ? 'tip--below' : 'tip--above');
    const left = Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width/2 - w/2));
    tip.style.left = left + 'px';
    tip.style.top = (below ? r.bottom + 8 : r.top - h - 8) + 'px';
    tip.style.setProperty('--tip-x', (r.left + r.width/2 - left) + 'px');
    el.setAttribute('aria-describedby', 'imin-tip');
  }
  function leave(el){ if(el){ el.removeAttribute('aria-describedby'); } hide(); }
  document.addEventListener('mouseover', e=>{
    const el = target(e);
    if(!el){ return; }
    text(el);   // strip the native title before the browser can show it
    if(el===current) return;
    clearTimeout(showT);
    const d = {short:120, normal:300, long:700}[(window.IMIN_PREFS||{}).tipDelay] || 300;
    showT = setTimeout(()=>show(el), tip ? 0 : d);
  });
  document.addEventListener('mouseout', e=>{
    const el = target(e);
    if(!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
    leave(el);
  });
  document.addEventListener('focusin', e=>{ const el = target(e); if(el && e.target.matches(':focus-visible')){ clearTimeout(showT); show(el); } });
  document.addEventListener('focusout', e=>{ const el = target(e); if(el) leave(el); });
  document.addEventListener('mousedown', ()=>leave(current), true);
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') leave(current); });
  window.addEventListener('scroll', hide, true);
})();

// person card on hover (one shared card for the whole app)
(function setupPersonCard(){
  if(window.__personCard) return;
  window.__personCard = true;
  let card = null, showT = null, hideT = null, current = null;
  const esc = s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ico = d=>'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
  function hide(){ clearTimeout(showT); if(card){ card.remove(); card=null; } current=null; }
  function show(el){
    const p = personFor(el.getAttribute('data-person')); if(!p) return;
    hide(); current = el;
    card = document.createElement('div');
    card.className = 'pcard'; card.setAttribute('role','tooltip');
    card.innerHTML =
      '<div class="pcard-top"><span class="pcard-av'+(p.me?' me':'')+'">'+esc(p.initials)+'</span>'+
      '<div style="min-width:0"><div class="pcard-name">'+esc(p.full)+(p.me?' <span class="pcard-you">You</span>':'')+'</div><div class="pcard-org">'+esc(p.org)+'</div></div></div>'+
      '<div class="pcard-rows">'+
        '<a class="pcard-row" href="tel:'+esc(p.phone.replace(/[^+\d]/g,''))+'">'+ico('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>')+esc(p.phone)+'</a>'+
        '<a class="pcard-row" href="mailto:'+esc(p.email)+'">'+ico('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>')+esc(p.email)+'</a>'+
      '</div>';
    document.body.appendChild(card);
    const r = el.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    const below = window.innerHeight - r.bottom > h + 12;
    card.style.top = (below ? r.bottom + 8 : r.top - h - 8) + 'px';
    card.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width/2 - w/2)) + 'px';
    card.addEventListener('mouseenter', ()=>clearTimeout(hideT));
    card.addEventListener('mouseleave', ()=>{ hideT = setTimeout(hide, 150); });
  }
  document.addEventListener('mouseover', e=>{
    const el = e.target.closest && e.target.closest('[data-person]');
    if(!el || el===current) return;
    clearTimeout(hideT); clearTimeout(showT);
    showT = setTimeout(()=>show(el), 350);
  });
  document.addEventListener('mouseout', e=>{
    const el = e.target.closest && e.target.closest('[data-person]');
    if(!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
    clearTimeout(showT);
    hideT = setTimeout(hide, 150);
  });
  window.addEventListener('scroll', hide, true);
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') hide(); });
})();
function AvatarStack({ids, size=24, max=3}){
  const shown = ids.slice(0,max), extra = ids.length-max;
  return (
    <div className="av-stack">
      {shown.map(id=> <Avatar key={id} id={id} size={size}/>)}
      {extra>0 && <span className="av" style={{width:size,height:size,background:'var(--border)',color:'var(--muted-foreground)',fontSize:Math.round(size*0.38)}}>+{extra}</span>}
    </div>
  );
}

function Tag({k, sm}){
  const t = TAGS[k]; if(!t) return null;
  return <span className="badge" style={{background:t.tint, color:t.color, fontSize:sm?10.5:11.5, height:sm?20:22}}>{t.label}</span>;
}
// ---------- Loading states (DS-021, D-031) ----------
// The prototype's data is instant, so loads are simulated: window.__simLatency ms (Tweaks: Off / 0.8s / 2.5s; default 800).
// A skeleton only appears once a load has taken 300ms (LOAD_SHOW_AFTER), so fast loads never flash.
// usePhase(key) -> 'pending' (first 300ms: layout held, nothing shown) | 'skeleton' | 'ready'. Changing key starts a new load.
const LOAD_SHOW_AFTER = 300;
function simLatency(){ const v = window.__simLatency; return typeof v === 'number' ? v : 800; }
function usePhase(key){
  const [st,setSt] = React.useState(()=>({key, phase: simLatency()>0 ? 'pending' : 'ready'}));
  let cur = st;
  if(st.key!==key){ cur = {key, phase: simLatency()>0 ? 'pending' : 'ready'}; setSt(cur); }
  React.useEffect(()=>{
    if(cur.phase==='ready') return;
    const ms = simLatency();
    const a = setTimeout(()=>setSt(x=>x.key===key && x.phase==='pending' ? {...x, phase:'skeleton'} : x), Math.min(LOAD_SHOW_AFTER, ms));
    const b = setTimeout(()=>setSt(x=>x.key===key ? {...x, phase:'ready'} : x), ms);
    return ()=>{ clearTimeout(a); clearTimeout(b); };
  },[cur.key]);
  return cur.phase;
}
// <Loading phase={usePhase(q)} skeleton={<SkeletonRows/>} label="Loading results">{content}</Loading>
function Loading({phase, skeleton, label='Loading', children}){
  if(phase==='ready') return children;
  return (
    <div aria-busy="true" className={'loading'+(phase==='pending'?' loading--wait':'')}>
      <span className="sr-only" role="status">{label}…</span>
      <div aria-hidden="true">{skeleton || <SkeletonText/>}</div>
    </div>
  );
}
function Skel({w='100%', h=12, r, style}){ return <span className="skel" style={{width:w, height:h, borderRadius:r, ...style}}></span>; }
const SKEL_W = ['100%','94%','97%','72%','88%','60%'];
function SkeletonText({lines=3, h=11, gap='var(--space-2-5)'}){
  return <div style={{display:'flex',flexDirection:'column',gap}}>{Array.from({length:lines},(_,i)=><Skel key={i} h={h} w={i===lines-1 && lines>1 ? '64%' : SKEL_W[i%SKEL_W.length]}/>)}</div>;
}
// list rows (28px tile + title + detail line), like dashboard and card list rows
function SkeletonRows({rows=5, tile=true, action=true}){
  return <div>{Array.from({length:rows},(_,i)=>(
    <div key={i} className="skel-row">
      {tile && <Skel w={28} h={28} r={8}/>}
      <span style={{flex:1,display:'flex',flexDirection:'column',gap:'var(--space-1-5)'}}><Skel w={SKEL_W[(i+3)%6]} h={11} style={{maxWidth:320}}/><Skel w="45%" h={9} style={{maxWidth:220}}/></span>
      {action && <Skel w={64} h={26} r={6}/>}
    </div>))}</div>;
}
// cards: variant 'list' (full-width result cards) or 'grid' (tiles)
function SkeletonCards({count=4, variant='list'}){
  const one = i=>(
    <div key={i} className="card" style={{padding:'var(--space-4)'}}>
      {variant==='grid' && <Skel h={90} r={8} style={{marginBottom:'var(--space-3)'}}/>}
      <div style={{display:'flex',gap:'var(--space-3)',alignItems:'center',marginBottom:'var(--space-3)'}}><Skel w={28} h={28} r={8}/><Skel w="55%" h={12}/></div>
      <SkeletonText lines={variant==='grid'?2:3} h={9} gap="var(--space-2)"/>
    </div>);
  return variant==='grid'
    ? <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(210px,1fr))',gap:'var(--space-3)'}}>{Array.from({length:count},(_,i)=>one(i))}</div>
    : <div style={{display:'flex',flexDirection:'column',gap:'var(--space-3)'}}>{Array.from({length:count},(_,i)=>one(i))}</div>;
}
// a document page
function SkeletonDoc(){
  return (
    <div className="card" style={{maxWidth:760,margin:'0 auto',padding:'var(--space-8)'}}>
      <Skel w="46%" h={18} style={{marginBottom:'var(--space-6)'}}/>
      <SkeletonText lines={5}/><div style={{height:'var(--space-6)'}}></div><SkeletonText lines={4}/><div style={{height:'var(--space-6)'}}></div><SkeletonText lines={3}/>
    </div>
  );
}
// <Spinner size={16} label="Generating"/> — for actions in progress (a button, a step), not for content areas
function Spinner({size=16, label}){
  return <span className="spinner" role={label?'status':undefined} aria-label={label} aria-hidden={label?undefined:true} style={{width:size,height:size}}></span>;
}

// ---------- EmptyState (DS-031, §4.11) ----------
// <EmptyState icon="inbox" title="Nothing assigned here right now" action={<button…/>}>Optional one-line explanation.</EmptyState>
// size "md" (default): icon, title, text, action, centred, for a card body or page area.
// size "sm": one muted line, for a short list inside a card. Says what's empty and, if possible, what to do next.
function EmptyState({icon, title, children, action, size='md'}){
  if(size==='sm') return <div className="empty empty--sm" role="status">{title}{children ? <> {children}</> : null}</div>;
  return (
    <div className="empty" role="status">
      {icon && <span className="empty__icon" aria-hidden="true"><Icon name={icon} size={20}/></span>}
      {title && <div className="empty__title">{title}</div>}
      {children && <div className="empty__text">{children}</div>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}

// ---------- StatusPill: the one status / label pill (DS-016) ----------
// <StatusPill k="open"/> reads STATUS; pass map={MY_MAP} for another domain, or m={{label,color,tint}} directly.
// variant "dot" (default): .st pill with a leading dot — the status of a thing.
// variant "label": compact .badge — tags, types, short states. ring adds a tinted outline. sm = compact.
function StatusPill({k, map, m, label, variant='dot', sm, ring, title, children, style}){
  const s = m || (map || (typeof STATUS!=='undefined' ? STATUS : {}))[k]; if(!s) return null;
  const color = s.color || s.fg, tint = s.tint || s.bg, text = children || label || s.label;
  const outline = (ring || s.ring) ? {boxShadow:'inset 0 0 0 1px '+withAlpha(color,'55')} : null;
  if(variant==='label') return <span className={'badge pill-label'+(sm?' pill--sm':'')} title={title} style={{background:tint, color, ...outline, ...style}}>{text}</span>;
  return <span className={'st'+(sm?' pill--sm':'')} title={title} style={{background:tint, color, ...outline, ...style}}><span className="dot" style={{background:color}}></span>{text}</span>;
}

// ---------- StatCard: one number with a label (DS-016) ----------
// <StatCard value="12" label="Open tasks" icon="check" color="var(--cat-blue)" onClick? valueColor? size="md"|"sm"/>
// With an icon: tile + value side by side. Without: stacked, larger value. Clickable cards render as <button>.
function StatCard({value, label, icon, color, valueColor, onClick, size='md', title}){
  const c = color || 'var(--accent)';
  const body = icon ? (
    <React.Fragment>
      <span className="stat__tile" style={{background:withAlpha(c,'1a'), color:c}}><Icon name={icon} size={size==='sm'?17:19}/></span>
      <span className="stat__text"><span className="stat__value" style={valueColor?{color:valueColor}:null}>{value}</span><span className="stat__label">{label}</span></span>
    </React.Fragment>
  ) : (
    <span className="stat__text"><span className="stat__value stat__value--lg" style={{color:valueColor||color||undefined}}>{value}</span><span className="stat__label">{label}</span></span>
  );
  const cls = 'card stat'+(size==='sm'?' stat--sm':'')+(icon?'':' stat--stack')+(onClick?' stat--click':'');
  return onClick ? <button type="button" className={cls} onClick={onClick} title={title}>{body}</button> : <div className={cls} title={title}>{body}</div>;
}

// ---------- DropZone: drag, drop, paste or browse for files (DS-016) ----------
// <DropZone onFiles={fl=>…} accept=".pdf,.docx" multiple title="Drag a file here" browse="browse" hint="PDF · up to 25 MB"
//   layout="stack"|"row"|"hero" icon="upload" invalid onPaste={e=>…} label="Upload a file">{thumbnails, errors…}</DropZone>
// stack/row: the whole zone is one keyboard button. hero: a large panel with its own "Browse files" button.
function DropZone({onFiles, accept, multiple, title='Drag a file here', between=' or ', browse='browse', hint, layout='stack', icon='upload',
                   invalid, onPaste, label, dropTitle='Drop to upload', children}){
  const input = React.useRef(null);
  const depth = React.useRef(0);
  const [over,setOver] = React.useState(false);
  const pick = ()=> input.current && input.current.click();
  const hero = layout==='hero';
  const handlers = {
    onDragEnter:e=>{ e.preventDefault(); depth.current++; setOver(true); },
    onDragOver:e=>{ e.preventDefault(); },
    onDragLeave:()=>{ if(--depth.current<=0){ depth.current=0; setOver(false); } },
    onDrop:e=>{ e.preventDefault(); depth.current=0; setOver(false); onFiles && onFiles(e.dataTransfer.files); },
    onPaste,
  };
  const button = hero ? {} : {role:'button', tabIndex:0, 'aria-label':label || (title+between+browse),
    onClick:e=>{ if(!e.target.closest('.dropzone__extra')) pick(); },
    onKeyDown:e=>{ if(e.target===e.currentTarget && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); pick(); } }};
  const tile = <span className="dropzone__tile" aria-hidden="true"><Icon name={icon} size={hero?24:18}/></span>;
  return (
    <div className={'dropzone dropzone--'+layout+(over?' dropzone--on':'')+(invalid?' dropzone--invalid':'')} {...handlers} {...button}>
      {hero ? (
        <React.Fragment>
          {tile}
          <div className="dropzone__title">{over ? dropTitle : title}</div>
          <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-1)'}}>or</div>
          <button type="button" className="btn btn-secondary" style={{marginTop:'var(--space-2-5)'}} onClick={pick}><Icon name="folder" size={15}/>Browse files</button>
          {hint && <div className="dropzone__hint">{hint}</div>}
        </React.Fragment>
      ) : (
        <div className="dropzone__msg">
          {tile}
          <span className="dropzone__copy">
            <span className="dropzone__title"><b>{over ? dropTitle : title}</b>{!over && <React.Fragment>{between}<span className="dropzone__browse">{browse}</span></React.Fragment>}</span>
            {hint && <span className="dropzone__hint">{hint}</span>}
          </span>
        </div>
      )}
      {children && <div className="dropzone__extra">{children}</div>}
      <input ref={input} type="file" hidden accept={accept} multiple={multiple} onChange={e=>{ onFiles && onFiles(e.target.files); e.target.value=''; }}/>
    </div>
  );
}
function PriorityFlag({k}){
  const p = PRIORITY[k]; if(!p) return null;
  return <span title={p.label+' priority'} style={{display:'inline-flex'}}><Icon name="flame" size={14} sw={2} style={{color:p.color}}/></span>;
}

// ---------- charts ----------
function smoothPath(pts){
  if(pts.length<2) return '';
  let d=`M ${pts[0][0]},${pts[0][1]}`;
  for(let i=0;i<pts.length-1;i++){
    const [x0,y0]=pts[i], [x1,y1]=pts[i+1];
    const cx=(x0+x1)/2;
    d+=` C ${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}
function Sparkline({data, color='var(--accent)', w=92, h=30, fill=true}){
  const min=Math.min(...data), max=Math.max(...data), pad=3;
  const rng=(max-min)||1;
  const pts=data.map((v,i)=>[pad+i*(w-pad*2)/(data.length-1), h-pad-(v-min)/rng*(h-pad*2)]);
  const line=smoothPath(pts);
  const gid='sg'+String(color).replace(/[^a-z0-9]/gi,'')+w;
  return (
    <svg width={w} height={h} style={{display:'block',overflow:'visible'}}>
      {fill && <><defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={color} stopOpacity="0.18"/><stop offset="1" stopColor={color} stopOpacity="0"/>
      </linearGradient></defs>
      <path d={`${line} L ${pts[pts.length-1][0]},${h} L ${pts[0][0]},${h} Z`} fill={`url(#${gid})`}/></>}
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      <circle cx={pts[pts.length-1][0]} cy={pts[pts.length-1][1]} r="2.6" fill={color}/>
    </svg>
  );
}

function AreaChart({series, labels, color='var(--accent)', h=220}){
  const w=640; const padL=8, padR=8, padT=14, padB=26;
  const max=Math.max(...series.flat())*1.12;
  const iw=w-padL-padR, ih=h-padT-padB;
  const toPts=(arr)=>arr.map((v,i)=>[padL+i*iw/(arr.length-1), padT+ih-(v/max)*ih]);
  const colors=Array.isArray(color)?color:[color];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" style={{display:'block',overflow:'visible'}}>
      {[0,.25,.5,.75,1].map((g,i)=>(
        <line key={i} x1={padL} x2={w-padR} y1={padT+g*ih} y2={padT+g*ih} stroke="var(--secondary)" strokeWidth="1"/>
      ))}
      {series.map((arr,si)=>{
        const pts=toPts(arr), line=smoothPath(pts), c=colors[si%colors.length];
        const gid='ac'+si+c.replace('#','');
        return (<g key={si}>
          <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c} stopOpacity={si===0?0.16:0.08}/><stop offset="1" stopColor={c} stopOpacity="0"/>
          </linearGradient></defs>
          <path d={`${line} L ${pts[pts.length-1][0]},${padT+ih} L ${pts[0][0]},${padT+ih} Z`} fill={`url(#${gid})`}/>
          <path d={line} fill="none" stroke={c} strokeWidth="2.4" strokeLinecap="round"/>
          {pts.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="2.4" fill="#fff" stroke={c} strokeWidth="1.8"/>)}
        </g>);
      })}
      {labels && labels.map((l,i)=>(
        <text key={i} x={padL+i*iw/(labels.length-1)} y={h-7} fontSize="10.5" fill="var(--muted-foreground)"
          textAnchor={i===0?'start':i===labels.length-1?'end':'middle'} fontWeight="500">{l}</text>
      ))}
    </svg>
  );
}

function BarChart({data, labels, color='var(--accent)', h=200, max:mx}){
  const w=560, padB=26, padT=10, gap=14;
  const max=mx||Math.max(...data)*1.15;
  const ih=h-padB-padT, bw=(w-gap*(data.length-1))/data.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" style={{display:'block'}}>
      {data.map((v,i)=>{
        const bh=(v/max)*ih, x=i*(bw+gap), y=padT+ih-bh;
        const c=Array.isArray(color)?color[i%color.length]:color;
        return (<g key={i}>
          <rect x={x} y={y} width={bw} height={bh} rx="5" fill={c} opacity="0.92"/>
          {labels && <text x={x+bw/2} y={h-8} fontSize="10.5" fill="var(--muted-foreground)" textAnchor="middle" fontWeight="500">{labels[i]}</text>}
        </g>);
      })}
    </svg>
  );
}

function Donut({value, size=120, stroke=13, color='var(--accent)', track='var(--secondary)', label, sub}){
  const r=(size-stroke)/2, c=2*Math.PI*r, off=c*(1-value/100);
  return (
    <div style={{position:'relative',width:size,height:size}}>
      <svg width={size} height={size} style={{transform:'rotate(-90deg)'}}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={track} strokeWidth={stroke}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off}
          style={{transition:'stroke-dashoffset 1s cubic-bezier(.2,.8,.3,1)'}}/>
      </svg>
      <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}}>
        <span style={{fontSize:size*0.24,fontWeight:'var(--weight-semibold)',color:'var(--foreground)',letterSpacing:'-.02em'}}>{label}</span>
        {sub && <span style={{fontSize:'var(--text-xs)',color:'var(--muted-foreground)',fontWeight:'var(--weight-medium)'}}>{sub}</span>}
      </div>
    </div>
  );
}

function TrendBadge({delta, dir, good, bad, neutral}){
  const positive = dir==='up';
  let color = 'var(--muted-foreground)';
  if(!neutral){ color = (good ? 'var(--success)' : bad ? 'var(--destructive)' : (positive?'var(--success)':'var(--destructive)')); }
  else { color = positive ? 'var(--success)' : 'var(--destructive)'; }
  return (
    <span className="badge" style={{background:'transparent', color, padding:0, gap:'var(--space-1)', fontSize:'var(--text-xs)', fontWeight:'var(--weight-semibold)'}}>
      <Icon name={positive?'arrow_up':'arrow_down'} size={13} sw={2.4}/>{Math.abs(delta)}
    </span>
  );
}

// Subtle geometric hero pattern from logo's diamond shape language
function HeroPattern({opacity=1}){
  return (
    <div className="hero-pattern" style={{opacity}}>
      <svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{position:'absolute',inset:0}}>
        <defs>
          <pattern id="diamonds" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
            <path d="M32 12 C 40 24, 40 24, 52 32 C 40 40, 40 40, 32 52 C 24 40, 24 40, 12 32 C 24 24, 24 24, 32 12 Z"
              fill="none" stroke="var(--accent)" strokeWidth="1" opacity="0.05"/>
          </pattern>
          <radialGradient id="heroFade" cx="50%" cy="0%" r="90%">
            <stop offset="0" stopColor="#fff" stopOpacity="0"/>
            <stop offset="1" stopColor="#F4F7FC" stopOpacity="0.9"/>
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#diamonds)"/>
        <rect width="100%" height="100%" fill="url(#heroFade)"/>
      </svg>
    </div>
  );
}

// section header
// ---------- colour helpers ----------
// withAlpha(colour, 'hh'): a translucent version of a colour token or hex. Hex keeps the old '#rrggbb'+'hh' form;
// tokens (var(--x)) use color-mix so they stay live. Use this instead of string-concatenating alpha onto colours.
function withAlpha(c, a){
  if(!c) return c;
  if(/^#[0-9a-f]{6}$/i.test(c)) return c + a;
  const pct = Math.round(parseInt(a,16)/255*1000)/10;
  return `color-mix(in srgb, ${c} ${pct}%, transparent)`;
}
// resolveColor('var(--accent)') -> '#0073E6' — only for places CSS variables can't reach (SVG data URLs).
function resolveColor(c){
  const m = /^var\(\s*(--[\w-]+)/.exec(c||''); if(!m) return c;
  const v = getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim();
  return v ? resolveColor(v) : c;
}

// ---------- Keep popovers on screen (D-028) ----------
// Every dropdown, menu, popover and hover card (.pop, [role=menu], [role=listbox], [data-keep-in-view]) is nudged
// back inside the viewport with an 8px margin: shifted sideways first, then capped in width/height (scrolls) if still too big.
// Uses the CSS `translate` property so it never fights the .pop entrance animation (which uses transform).
(function setupKeepInView(){
  if(window.__keepInView) return; window.__keepInView = true;
  const SEL = '.pop, [role=menu], [role=listbox], [data-keep-in-view]';
  const M = 8;
  function clamp(el){
    if(!el.isConnected) return;
    if(el.classList.contains('dlg')) return;
    const cs = getComputedStyle(el);
    if(cs.position!=='absolute' && cs.position!=='fixed') return;
    el.style.translate = '';
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    if(el.offsetWidth > vw - 2*M){ el.style.maxWidth = (vw - 2*M)+'px'; }
    let r = el.getBoundingClientRect(), dx = 0, dy = 0;
    if(r.right > vw - M) dx = (vw - M) - r.right;
    if(r.left + dx < M) dx = M - r.left;
    if(r.bottom > vh - M){
      const room = vh - M - r.top;
      if(room >= 160){ el.style.maxHeight = room+'px'; el.style.overflowY = 'auto'; }
      else { dy = Math.max(M - r.top, (vh - M) - r.bottom); }
    }
    if(dx || dy) el.style.translate = dx+'px '+dy+'px';
  }
  const live = new Set();
  const ro = window.ResizeObserver ? new ResizeObserver(es=>es.forEach(e=>{ if(e.target.isConnected) clamp(e.target); else { ro.unobserve(e.target); live.delete(e.target); } })) : null;
  function scan(node){
    if(node.nodeType!==1) return;
    const list = node.matches(SEL) ? [node] : [];
    node.querySelectorAll && list.push(...node.querySelectorAll(SEL));
    list.forEach(el=>{ if(live.has(el)) return; live.add(el); ro && ro.observe(el); requestAnimationFrame(()=>clamp(el)); });
  }
  const start = ()=>{
    new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(scan))).observe(document.body,{childList:true,subtree:true});
    let t; window.addEventListener('resize',()=>{ clearTimeout(t); t=setTimeout(()=>live.forEach(el=>el.isConnected?clamp(el):live.delete(el)),60); });
  };
  document.body ? start() : document.addEventListener('DOMContentLoaded', start);
})();

// ---------- Menu: the one dropdown menu (DESIGN_SYSTEM.md §4.21, D-029) ----------
// <Menu label="Row options" width={220} align="end" trigger={({props,open})=><button {...props} className="btn …">…</button>}
//   items={[ {icon,label,description,meta,onSelect,danger,disabled,keepOpen},
//            {type:'radio', label, checked, onSelect}, {type:'checkbox', label, checked, onSelect},
//            {group:'Sort by'}, 'sep' ]} header={node} footer={node|(close)=>node}/>
// Portaled, fixed, flips above when there's no room below. Full ARIA menu keyboard: ↑ ↓ Home End, type-ahead,
// Enter/Space, Escape (focus back to the trigger), Tab closes. Checkbox items keep the menu open.
function Menu({label, items, trigger, width=240, align='end', header, footer, onOpenChange}){
  const [open,setOpen] = React.useState(false);
  const [pos,setPos] = React.useState(null);
  const btn = React.useRef(null), pop = React.useRef(null), listRef = React.useRef(null);
  const focusAt = React.useRef('first'), typed = React.useRef({s:'',t:0});
  const id = React.useMemo(()=>'menu-'+Math.random().toString(36).slice(2,8),[]);
  const list = (items||[]).filter(Boolean);
  const change = v=>{ setOpen(v); onOpenChange && onOpenChange(v); };
  function place(){
    const b = btn.current; if(!b) return;
    const r = b.getBoundingClientRect(), h = pop.current ? pop.current.offsetHeight : 0;
    const below = window.innerHeight - r.bottom, up = h && below < h + 14 && r.top > below;
    setPos({top: up ? Math.max(8, r.top - 6 - h) : r.bottom + 6,
      ...(align==='end' ? {right: document.documentElement.clientWidth - r.right} : {left: r.left})});
  }
  function show(at){ focusAt.current = at || 'first'; change(true); }
  function hide(refocus){ change(false); setPos(null); if(refocus && btn.current) btn.current.focus({preventScroll:true}); }
  const els = ()=> listRef.current ? [...listRef.current.querySelectorAll('[role^=menuitem]:not([aria-disabled=true])')] : [];
  React.useLayoutEffect(()=>{ if(open) place(); },[open]);
  React.useEffect(()=>{
    if(!open || !pos) return;
    const all = els(); if(!all.length) return;
    if(pop.current.contains(document.activeElement)) return;
    const checked = all.find(e=>e.getAttribute('aria-checked')==='true' && e.getAttribute('role')==='menuitemradio');
    (focusAt.current==='last' ? all[all.length-1] : checked || all[0]).focus({preventScroll:true});
  },[open, pos]);
  React.useEffect(()=>{
    if(!open) return;
    const down = e=>{ if(!pop.current?.contains(e.target) && !btn.current?.contains(e.target)) hide(false); };
    const scroll = e=>{ if(!pop.current?.contains(e.target)) hide(false); };
    document.addEventListener('mousedown', down); window.addEventListener('resize', place); window.addEventListener('scroll', scroll, true);
    return ()=>{ document.removeEventListener('mousedown', down); window.removeEventListener('resize', place); window.removeEventListener('scroll', scroll, true); };
  },[open]);
  function onKey(e){
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); hide(true); return; }
    const onItem = e.target.getAttribute && /^menuitem/.test(e.target.getAttribute('role')||'');
    if(!onItem) return;
    const all = els(), n = all.indexOf(document.activeElement);
    const go = i=>{ e.preventDefault(); all[(i+all.length)%all.length] && all[(i+all.length)%all.length].focus(); };
    if(e.key==='ArrowDown') return go(n+1);
    if(e.key==='ArrowUp') return go(n-1);
    if(e.key==='Home') return go(0);
    if(e.key==='End') return go(all.length-1);
    if(e.key==='Tab'){ hide(true); return; }
    if(e.key.length===1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey){
      const now = Date.now(), t = typed.current;
      t.s = (now - t.t > 600 ? '' : t.s) + e.key.toLowerCase(); t.t = now;
      const order = [...all.slice(n+1), ...all.slice(0, n+1)];
      const hit = order.find(x=>(x.querySelector('.menu__label')||x).textContent.trim().toLowerCase().startsWith(t.s));
      if(hit){ e.preventDefault(); hit.focus(); }
    }
  }
  function select(it){
    if(it.disabled) return;
    if(it.type==='checkbox' || it.keepOpen){ it.onSelect && it.onSelect(); return; }
    hide(true); it.onSelect && it.onSelect();
  }
  // split into sections at separators / group labels
  const sections = []; let cur = {items:[]};
  list.forEach(it=>{
    if(it==='sep' || (it && it.sep)){ if(cur.items.length || cur.group) sections.push(cur); cur = {items:[], sep:true}; }
    else if(it && it.group){ if(cur.items.length || cur.group) sections.push(cur); cur = {items:[], group:it.group, sep:cur.sep || sections.length>0}; }
    else cur.items.push(it);
  });
  if(cur.items.length) sections.push(cur);
  const item = (it,i)=>{
    const choice = it.type==='radio' || it.type==='checkbox';
    return (
      <button key={i} type="button" tabIndex={-1} role={it.type==='radio'?'menuitemradio':it.type==='checkbox'?'menuitemcheckbox':'menuitem'}
        aria-checked={choice ? !!it.checked : undefined} aria-disabled={it.disabled || undefined}
        className={'menu__item'+(it.danger?' menu__item--danger':'')+(choice&&it.checked?' is-checked':'')+(it.description?' menu__item--desc':'')}
        onClick={()=>select(it)} onMouseMove={e=>{ if(document.activeElement!==e.currentTarget && !it.disabled) e.currentTarget.focus({preventScroll:true}); }}>
        {it.icon && <span className="menu__icon"><Icon name={it.icon} size={16} style={it.iconColor?{color:it.iconColor}:null}/></span>}
        <span className="menu__text"><span className="menu__label">{it.label}</span>{it.description && <span className="menu__desc">{it.description}</span>}</span>
        {it.meta!=null && <span className="menu__meta">{it.meta}</span>}
        {choice && <span className="menu__check" aria-hidden="true">{it.checked && <Icon name="check" size={14} sw={2.4}/>}</span>}
      </button>
    );
  };
  const props = {ref:btn, 'aria-haspopup':'menu', 'aria-expanded':open, 'aria-controls':open?id:undefined,
    onClick:()=> open ? hide(false) : show('first'),
    onKeyDown:e=>{ if(e.key==='ArrowDown'){ e.preventDefault(); show('first'); } else if(e.key==='ArrowUp'){ e.preventDefault(); show('last'); } }};
  return (
    <React.Fragment>
      {trigger({props, open})}
      {open && ReactDOM.createPortal(
        <div ref={pop} className="pop menu" onKeyDown={onKey}
          style={{width, ...(pos || {top:-9999, left:-9999}), visibility:pos?'visible':'hidden'}}>
          {header && <div className="menu__header">{header}</div>}
          <div ref={listRef} id={id} role="menu" aria-label={label}>
            {sections.map((sec,si)=>(
              <React.Fragment key={si}>
                {sec.sep && si>0 && <div role="separator" className="menu__sep"></div>}
                {sec.group ? (
                  <div role="group" aria-labelledby={id+'-g'+si}>
                    <div id={id+'-g'+si} className="menu__group">{sec.group}</div>
                    {sec.items.map(item)}
                  </div>
                ) : sec.items.map(item)}
              </React.Fragment>
            ))}
          </div>
          {footer && <div className="menu__footer">{typeof footer==='function' ? footer(()=>hide(true)) : footer}</div>}
        </div>, document.body)}
    </React.Fragment>
  );
}

// ---------- Popover: a small non-modal panel anchored to a button (D-033) ----------
// For a few quick fields inside a dialog or page (Share), where a second modal would stack.
// <Popover label="Share" width={360} trigger={({props,open})=><button {...props}>…</button>}>{close => …}</Popover>
// Portaled at --z-popover, opens under the button (flips above), focus moves in, Escape closes and returns focus,
// clicking outside closes. role="dialog" without aria-modal: the page behind stays usable.
function Popover({label, trigger, width=340, align='end', children}){
  const [open,setOpen] = React.useState(false);
  const [pos,setPos] = React.useState(null);
  const btn = React.useRef(null), pop = React.useRef(null);
  function place(){
    const b = btn.current; if(!b) return;
    const r = b.getBoundingClientRect(), h = pop.current ? pop.current.offsetHeight : 0;
    const below = window.innerHeight - r.bottom, up = h && below < h + 14 && r.top > below;
    setPos({top: up ? Math.max(8, r.top - 6 - h) : r.bottom + 6,
      ...(align==='end' ? {right: document.documentElement.clientWidth - r.right} : {left: r.left})});
  }
  function hide(refocus){ setOpen(false); setPos(null); if(refocus && btn.current) btn.current.focus({preventScroll:true}); }
  React.useLayoutEffect(()=>{ if(open) place(); },[open]);
  React.useEffect(()=>{
    if(!open || !pos || !pop.current || pop.current.contains(document.activeElement)) return;
    const el = pop.current.querySelector('[data-autofocus]') || pop.current.querySelector(DLG_FOCUSABLE);
    el && el.focus({preventScroll:true});
  },[open, pos]);
  React.useEffect(()=>{
    if(!open) return;
    const down = e=>{ if(!pop.current?.contains(e.target) && !btn.current?.contains(e.target)) hide(false); };
    document.addEventListener('mousedown', down); window.addEventListener('resize', place);
    return ()=>{ document.removeEventListener('mousedown', down); window.removeEventListener('resize', place); };
  },[open]);
  const props = {ref:btn, 'aria-haspopup':'dialog', 'aria-expanded':open, onClick:()=> open ? hide(false) : setOpen(true)};
  return (
    <React.Fragment>
      {trigger({props, open})}
      {open && ReactDOM.createPortal(
        <div ref={pop} role="dialog" aria-label={label} className="pop popover"
          onKeyDown={e=>{
            if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); hide(true); return; }
            if(e.key==='Tab'){ const f=[...pop.current.querySelectorAll(DLG_FOCUSABLE)]; if(!f.length) return;
              if(e.shiftKey && document.activeElement===f[0]){ e.preventDefault(); f[f.length-1].focus(); }
              else if(!e.shiftKey && document.activeElement===f[f.length-1]){ e.preventDefault(); f[0].focus(); } } }}
          style={{width, ...(pos || {top:-9999, left:-9999}), visibility:pos?'visible':'hidden'}}>
          {children(()=>hide(true))}
        </div>, document.body)}
    </React.Fragment>
  );
}

// ---------- Dialog: the one modal shell (DESIGN_SYSTEM.md §4.10) ----------
// Sizes sm 440 · md 600 · lg 880 · full. Portal + scrim; role dialog/alertdialog + aria-modal; labelled by label or labelledBy.
// Focus moves in (first [data-autofocus] or first control), Tab is trapped, Escape closes the top dialog, focus returns on close.
// Clicking outside closes only when nothing has been typed (or dirty={false} forces it; dirty={true} blocks it).
// side="right"|"left" makes it a full-height drawer (D-026): size is its width (number or sm/md/lg), z-index --z-drawer, same focus + Escape rules.
const DIALOG_SIZES = {sm:440, md:600, lg:880};
const __dlgStack = [];
let __dlgLocks = 0;
const DLG_FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
function Dialog({onClose, size='md', side, label, labelledBy, describedBy, role='dialog', dirty, align='top', panelStyle, className='', children}){
  const panel = React.useRef(null);
  const me = React.useRef(Symbol('dlg'));
  const close = React.useRef(onClose); close.current = onClose;
  const [typed, setTyped] = React.useState(false);
  const [nudge, setNudge] = React.useState(false);
  React.useEffect(()=>{
    const prev = document.activeElement;
    __dlgStack.push(me.current);
    if(__dlgLocks++===0) document.body.style.overflow='hidden';
    const raf = requestAnimationFrame(()=>{
      const p = panel.current; if(!p || p.contains(document.activeElement)) return;
      const el = p.querySelector('[data-autofocus]') || p.querySelector(DLG_FOCUSABLE);
      (el || p).focus({preventScroll:true});
    });
    const key = e=>{
      if(__dlgStack[__dlgStack.length-1]!==me.current) return;
      if(e.key==='Escape'){
        if(document.querySelector('[role=menu],[role=listbox]:not([aria-hidden=true]),.popover')) return;   // an open menu or popover closes first
        e.preventDefault(); e.stopPropagation(); close.current && close.current(); return;
      }
      if(e.key!=='Tab' || !panel.current) return;
      if(document.activeElement && document.activeElement.closest && document.activeElement.closest('.popover,.menu')) return;   // a popover keeps its own Tab order
      const f=[...panel.current.querySelectorAll(DLG_FOCUSABLE)].filter(x=>x.offsetParent!==null || x===document.activeElement);
      if(!f.length){ e.preventDefault(); return; }
      if(e.shiftKey && (document.activeElement===f[0] || document.activeElement===panel.current)){ e.preventDefault(); f[f.length-1].focus(); }
      else if(!e.shiftKey && document.activeElement===f[f.length-1]){ e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', key, true);
    return ()=>{
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', key, true);
      const i=__dlgStack.indexOf(me.current); if(i>=0) __dlgStack.splice(i,1);
      if(--__dlgLocks===0) document.body.style.overflow='';
      if(prev && document.contains(prev) && prev.focus) setTimeout(()=>prev.focus({preventScroll:true}),0);
    };
  },[]);
  const blocked = dirty===true || (dirty!==false && typed);
  function outside(e){
    if(e.target!==e.currentTarget) return;
    if(blocked){ setNudge(true); setTimeout(()=>setNudge(false),400); return; }
    close.current && close.current();
  }
  const drawer = side==='left' || side==='right';
  const full = !drawer && size==='full';
  const cap = drawer ? 96 : 94;
  const width = full ? 'min(1400px, 96vw)' : typeof size==='number' ? `min(${size}px, ${cap}vw)` : `min(${DIALOG_SIZES[size]||600}px, ${cap}vw)`;
  const wrapCls = drawer ? ' dlg-wrap--drawer dlg-wrap--'+side : full ? ' dlg-wrap--full' : align==='center' ? ' dlg-wrap--center' : '';
  return ReactDOM.createPortal(
    <div className={'dlg-root'+(drawer?' dlg-root--drawer':'')}>
      <div className="dlg-scrim" aria-hidden="true"></div>
      <div className={'dlg-wrap'+wrapCls} onMouseDown={outside}>
        <div ref={panel} role={role} aria-modal="true" aria-label={labelledBy?undefined:label} aria-labelledby={labelledBy} aria-describedby={describedBy}
          tabIndex={-1} onInput={()=>!typed && setTyped(true)}
          className={'dlg'+(drawer?' dlg--drawer':' pop')+(full?' dlg--full':'')+(nudge?' dlg--nudge':'')+(className?' '+className:'')} style={{width,...panelStyle}}>
          {children}
        </div>
      </div>
    </div>, document.body);
}

function SectionHead({title, sub, action, icon}){
  return (
    <div style={{display:'flex',alignItems:'flex-end',justifyContent:'space-between',marginBottom:'var(--space-2-5)',gap:'var(--space-3)'}}>
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)'}}>
        {icon && <span style={{display:'inline-flex',color:'var(--muted-foreground)'}}><Icon name={icon} size={17}/></span>}
        <div>
          <h2 className="card-title" style={{margin:0}}>{title}</h2>
          {sub && <div className="muted" style={{fontSize:'var(--text-sm)',lineHeight:'var(--leading-sm)',marginTop:'var(--space-0-5)'}}>{sub}</div>}
        </div>
      </div>
      {action}
    </div>
  );
}

// ---- 56px page header (every page except the dashboard) ----
// breadcrumb (light) on top, title below. title = the area you're in (a workspace, Content Explorer, or a single page) and stays put;
// crumbs = where you are inside it. The last crumb is the current subpage (darker grey, weight 500, aria-current);
// earlier crumbs are links. Single pages with no subpages pass no crumbs.
function PageHeader({crumbs=[], title, extra, action, setPage, tour, tourRoot, tourAction, wide}){
  const go = p => { const f = setPage || window.__setPage; f && f(p); };
  return (
    <div style={{background:'rgba(255,255,255,.62)',backdropFilter:'blur(8px) saturate(1.2)',WebkitBackdropFilter:'blur(8px) saturate(1.2)',
      borderBottom:'1px solid rgba(220,227,237,.8)'}}>
      <div className={wide?undefined:'page'} data-tour={tourRoot} style={{height:62,paddingTop:0,paddingBottom:0,display:'flex',alignItems:'center',gap:'var(--space-4)',...(wide?{padding:'0 var(--space-5)'}:null)}}>
        <div data-tour={tour} style={{flex:1,minWidth:0}}>
          {crumbs.length>0 && (
            <nav aria-label="Breadcrumb" style={{marginBottom:'var(--space-0-5)'}}>
              <ol style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',margin:0,padding:0,listStyle:'none',fontSize:'var(--text-xs)',fontWeight:'var(--weight-regular)',color:'var(--muted-foreground)',lineHeight:1.3}}>
                {crumbs.map((c,i)=>{
                  const last = i===crumbs.length-1;
                  return (
                    <li key={i} style={{display:'flex',alignItems:'center',gap:'var(--space-1-5)',minWidth:0}}>
                      {i>0 && <Icon name="chevron_right" size={12} style={{opacity:.6,flex:'none'}}/>}
                      {last
                        ? <span aria-current="page" style={{color:'var(--secondary-foreground)',fontWeight:'var(--weight-medium)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{c.label}</span>
                        : (c.page||c.onClick) ? <button className="crumb" onClick={()=>c.onClick?c.onClick():go(c.page)}>{c.label}</button> : <span>{c.label}</span>}
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}
<div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',minWidth:0}}>
          <h1 className="t-display t-page" style={{margin:0,color:'var(--foreground)',
            flex:'none',maxWidth:extra?'40%':'100%',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{title}</h1>
            {extra}
          </div>
        </div>
        {action && <div data-tour={tourAction} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',flex:'none'}}>{action}</div>}
      </div>
    </div>
  );
}

// Segmented Control (DESIGN_SYSTEM 4.15): options are [id, label, icon?, count?, {agent}?]
function SegControl({ value, onChange, options, label, size, tour, iconOnly, fill, tabs, labelAt = 100 }) {
  const refs = React.useRef([]);
  const boxRef = React.useRef(null);
  const [roomy, setRoomy] = React.useState(false);
  const auto = iconOnly === 'auto';
  // auto: icons only until each option has about labelAt px, then icon + label
  React.useLayoutEffect(() => {
    if (!auto || !boxRef.current) return;
    const host = boxRef.current.parentElement;
    const check = () => setRoomy(host.clientWidth >= options.length * labelAt);
    check();
    const ro = new ResizeObserver(check); ro.observe(host);
    return () => ro.disconnect();
  }, [auto, options.length, labelAt]);
  const hide = auto ? !roomy : !!iconOnly;
  function key(e, i) {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    onChange(options[n][0]); refs.current[n] && refs.current[n].focus();
  }
  return (
    <div ref={boxRef} className={'seg-control' + (size === 'sm' ? ' seg-control--sm' : '') + (hide ? ' seg-control--icon' : '') + (fill ? ' seg-control--fill' : '')} role={tabs ? 'tablist' : 'radiogroup'} aria-label={label} data-tour={tour}>
      {options.map(([id, lb, icon, count, opt], i) => {
        const on = value === id;
        return (
          <button key={id} ref={(el) => refs.current[i] = el} role={tabs ? 'tab' : 'radio'} aria-checked={tabs ? undefined : on} aria-selected={tabs ? on : undefined} tabIndex={on ? 0 : -1}
            aria-label={hide || (opt && opt.dot) ? lb + (count ? ', ' + count : '') + (opt && opt.dot ? ', new' : '') : undefined} title={hide ? lb : undefined}
            className={'seg-control__item' + (on ? ' seg-control__item--active' : '') + (opt && opt.agent ? ' seg-control__item--agent' : '')}
            onClick={() => onChange(id)} onKeyDown={(e) => key(e, i)}>
            {icon && <Icon name={icon} size={size === 'sm' ? 13 : 15} />}{!hide && lb}
            {count != null && <span className="seg-control__count">{count}</span>}
            {opt && opt.dot && <span className="seg-control__dot" aria-hidden="true"></span>}
          </button>
        );
      })}
    </div>
  );
}
// open a workspace with one of its items already open (Tasks board cards, links)
function openInWorkspace(page, id) {
  window.__wsOpen = { page, id };
  window.__setPage && window.__setPage(page);
}
// a workspace calls this once when it mounts to pick up the item it was asked to open
function wsTake(page) {
  const o = window.__wsOpen;
  if (o && o.page === page) { window.__wsOpen = null; return o.id; }
  return null;
}
Object.assign(window, { PageHeader, SegControl, openInWorkspace, wsTake, personFor, Dialog, DIALOG_SIZES, withAlpha, resolveColor, Menu, StatusPill, StatCard, DropZone, usePhase, Loading, Skel, SkeletonText, SkeletonRows, SkeletonCards, SkeletonDoc, Spinner, LOAD_SHOW_AFTER, Popover, EmptyState });
Object.assign(window, {
  Logo, Brand, Avatar, AvatarStack, Tag, StatusPill, PriorityFlag,
  Sparkline, AreaChart, BarChart, Donut, TrendBadge, HeroPattern, SectionHead, smoothPath
});
