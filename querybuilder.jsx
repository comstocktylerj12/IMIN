// querybuilder.jsx — Query Builder dialog (Explore search panel "Query builder", search results "Builder")
// Three ways in: Build (conditions + groups), Import (paste a boolean / field:value query), Build with AI (describe it).
// Output: a field:value query string. Search runs it; Save as subscription adds it to Subscriptions.

// ---------- fields ----------
const QB_TYPES   = ['PDF','Word','Excel','PowerPoint','Email','Chat','Image','Audio','Video','Text','Archive'];
const QB_SOURCES = ['Network share','SharePoint','Google Drive','OneDrive','Email server','Device extraction','Uploaded'];
const QB_LANGS   = ['English','Spanish','French','German','Arabic','Russian','Turkish','Chinese'];
const QB_STATUS  = ['Unreviewed','Valuable','No value','Blocked','Flagged','In a package'];
const QB_TAGS    = ['Draft','Approved','Privileged','Hot document','Q4','Board'];
const QB_ENTITIES= ['Meridian Holdings','Vantage GmbH','Aurelia SA','Banco Atlántico','Ricardo Hale','MV Selin'];
const qbPeople = ()=> (typeof PEOPLE!=='undefined' ? Object.values(PEOPLE).map(p=>p.name) : []).concat(['Ricardo Hale','Lena Brandt']);

const QB_FIELDS = [
  {id:'content', label:'Content',       icon:'text',         group:'Text',       sub:'Words, phrases, nearby terms', kind:'text',
    ops:[['contains','contains any of'],['phrase','has exact phrase'],['near','has words near each other'],['excludes','does not contain']]},
  {id:'type',    label:'File type',     icon:'file',         group:'File facts', sub:'PDF, Word, Email…',   kind:'enum', options:QB_TYPES},
  {id:'source',  label:'Source',        icon:'database',     group:'File facts', sub:'Share, drive, device…', kind:'enum', options:QB_SOURCES},
  {id:'date',    label:'Date modified', icon:'calendar',     group:'File facts', sub:'Before, after, between', kind:'date',
    ops:[['after','is after'],['before','is before'],['between','is between']]},
  {id:'size',    label:'Size',          icon:'ruler',        group:'File facts', sub:'Larger or smaller than', kind:'size',
    ops:[['gt','is larger than'],['lt','is smaller than']]},
  {id:'lang',    label:'Language',      icon:'globe',        group:'File facts', sub:'Detected language', kind:'enum', options:QB_LANGS},
  {id:'author',  label:'Author / custodian', icon:'user',    group:'People & entities', sub:'Who created or held it', kind:'enum', options:qbPeople},
  {id:'from',    label:'Sender',        icon:'user',         group:'People & entities', sub:'Emails and chats', kind:'enum', options:qbPeople},
  {id:'to',      label:'Recipient',     icon:'user',         group:'People & entities', sub:'Emails and chats', kind:'enum', options:qbPeople},
  {id:'entity',  label:'Mentions entity', icon:'target',     group:'People & entities', sub:'Person or organisation named', kind:'enum', options:QB_ENTITIES,
    ops:[['is','mentions any of'],['not','mentions none of']]},
  {id:'status',  label:'Review status', icon:'check_square', group:'Review',     sub:'Valuable, unreviewed…', kind:'enum', options:QB_STATUS},
  {id:'tag',     label:'Tag',           icon:'tag',          group:'Review',     sub:'Draft, privileged…', kind:'enum', options:QB_TAGS},
];
const QB_ENUM_OPS = [['is','is any of'],['not','is none of']];
const qbField = (id)=>QB_FIELDS.find(f=>f.id===id);
const qbOps = (f)=>f.ops || QB_ENUM_OPS;
const qbOpts = (f)=>typeof f.options==='function' ? f.options() : (f.options||[]);
let __qbSeq = 0;
const qbId = ()=>'q'+(++__qbSeq);
function qbNewCond(field){
  const f=qbField(field);
  const op=qbOps(f)[0][0];
  const value = f.kind==='enum' ? [] : f.kind==='date' ? {from:'',to:''} : f.kind==='size' ? {n:'',unit:'MB'} : op==='near' ? {a:'',b:'',n:5} : '';
  return {id:qbId(), field, op, value};
}
const qbEmpty = ()=>({id:qbId(), match:'all', items:[]});

// ---------- query text ----------
const qbQuote = (v)=>/[\s:()"]/.test(v) ? '"'+v.replace(/"/g,'')+'"' : v;
function qbCondText(c){
  const f=qbField(c.field); if(!f) return '';
  const v=c.value;
  if(f.kind==='enum'){
    if(!v.length) return '';
    const key=f.id==='entity'?'mentions':f.id;
    const body = v.length>1 ? '('+v.map(x=>key+':'+qbQuote(x)).join(' OR ')+')' : key+':'+qbQuote(v[0]);
    return c.op==='not' ? 'NOT '+body : body;
  }
  if(f.kind==='text'){
    if(c.op==='near') return v.a&&v.b ? `${qbQuote(v.a)} NEAR/${v.n||5} ${qbQuote(v.b)}` : '';
    const s=String(v).trim(); if(!s) return '';
    if(c.op==='phrase') return '"'+s.replace(/"/g,'')+'"';
    const words=(s.match(/"[^"]+"|[^\s,]+/g)||[]).map(w=>/^".*"$/.test(w)?w:qbQuote(w));
    const body = words.length>1 ? '('+words.join(' OR ')+')' : words[0];
    return c.op==='excludes' ? 'NOT '+body : body;
  }
  if(f.kind==='date'){
    if(c.op==='between') return v.from&&v.to ? `modified:${v.from}..${v.to}` : '';
    const d=c.op==='after'?v.from:v.to; return d ? `modified:${c.op==='after'?'>':'<'}${d}` : '';
  }
  if(f.kind==='size') return v.n ? `size:${c.op==='gt'?'>':'<'}${v.n}${v.unit}` : '';
  return '';
}
function qbText(node, top=true){
  const parts=node.items.map(it=>it.items ? qbText(it,false) : qbCondText(it)).filter(Boolean);
  if(!parts.length) return '';
  const j=parts.join(node.match==='all'?' AND ':' OR ');
  return (!top && parts.length>1) ? '('+j+')' : j;
}
const qbCount = (node)=>node.items.reduce((a,it)=>a+(it.items?qbCount(it):(qbCondText(it)?1:0)),0);
function qbEstimate(q, n){
  if(!n) return 14000;
  let h=0; for(const ch of q) h=(h*31+ch.charCodeAt(0))>>>0;
  return Math.max(0, Math.round(14000/Math.pow(3.2, n) * (0.6 + (h%80)/100)));
}

// ---------- import parser: AND / OR / NOT, ( ), "phrases", field:value ----------
const QB_KEYS = {type:'type',filetype:'type',kind:'type',source:'source',lang:'lang',language:'lang',author:'author',custodian:'author',
  from:'from',sender:'from',to:'to',recipient:'to',mentions:'entity',entity:'entity',status:'status',tag:'tag',topic:'tag',content:'content',
  size:'size',modified:'date',date:'date'};
function qbMatchOption(f, raw){
  const v=raw.replace(/^"|"$/g,''); const o=qbOpts(f).find(x=>x.toLowerCase()===v.toLowerCase() || x.toLowerCase().startsWith(v.toLowerCase()));
  return o || v;
}
function qbParse(input){
  const toks=[]; const re=/\s*("(?:[^"]*)"|\(|\)|[^\s()"]+(?:"[^"]*")?)/g; let m;
  while((m=re.exec(input))) if(m[1]) toks.push(m[1]);
  let i=0; const unknown=[];
  function atom(){
    const t=toks[i++]; if(t==null) return null;
    if(t==='('){ const g=expr(); if(toks[i]===')') i++; return g; }
    if(/^NOT$/i.test(t)){ const a=atom(); if(!a) return null; return negate(a); }
    const fv=/^([A-Za-z]+):(.+)$/.exec(t);
    if(fv && QB_KEYS[fv[1].toLowerCase()]){
      const f=qbField(QB_KEYS[fv[1].toLowerCase()]); const c=qbNewCond(f.id); let v=fv[2];
      if(f.kind==='enum') c.value=[qbMatchOption(f,v)];
      else if(f.kind==='size'){ const s=/^([<>])?(\d+(?:\.\d+)?)(KB|MB|GB)?$/i.exec(v); if(s){ c.op=s[1]==='<'?'lt':'gt'; c.value={n:s[2],unit:(s[3]||'MB').toUpperCase()}; } }
      else if(f.kind==='date'){ const b=/^(.+)\.\.(.+)$/.exec(v); if(b){ c.op='between'; c.value={from:b[1],to:b[2]}; } else if(v[0]==='<'){ c.op='before'; c.value={from:'',to:v.slice(1)}; } else { c.op='after'; c.value={from:v.replace(/^>/,''),to:''}; } }
      else { c.op=/^"/.test(v)?'phrase':'contains'; c.value=v.replace(/^"|"$/g,''); }
      return c;
    }
    if(fv) unknown.push(t);
    const c=qbNewCond('content');
    if(/^".*"$/.test(t)){ c.op='phrase'; c.value=t.slice(1,-1); } else c.value=t;
    return c;
  }
  function negate(n){
    if(n.items){ n.items=n.items.map(negate); n.match=n.match==='all'?'any':'all'; return n; }
    const f=qbField(n.field);
    if(f.kind==='enum') n.op = n.op==='not'?'is':'not';
    else if(f.kind==='text'){
      if(n.op==='phrase'){ n.op='excludes'; n.value='"'+n.value+'"'; }
      else n.op = n.op==='excludes'?'contains':'excludes';
    }
    return n;
  }
  // precedence: OR binds loosest; AND (written or implied by a space / NOT) binds tighter
  function expr(){
    const terms=[]; let cur=[];
    while(i<toks.length && toks[i]!==')'){
      if(/^AND$/i.test(toks[i])){ i++; continue; }
      if(/^OR$/i.test(toks[i])){ i++; terms.push(cur); cur=[]; continue; }
      const a=atom(); if(a) cur.push(a);
    }
    terms.push(cur);
    const ands=terms.filter(t=>t.length).map(t=> t.length===1 ? t[0] : {id:qbId(), match:'all', items:t});
    if(ands.length===1 && ands[0].items) return ands[0];
    return {id:qbId(), match: ands.length>1 ? 'any' : 'all', items:ands};
  }
  let root=expr();
  if(!root.items){ root={id:qbId(), match:'all', items:[root]}; }
  return {root, unknown};
}

// ---------- AI (prototype heuristic: stands in for the model) ----------
function qbFromDescription(text){
  const t=' '+text.toLowerCase()+' ';
  const items=[]; let rest=text;
  const excl=/\b(?:but not|excluding|except|without|not about)\s+("([^"]+)"|'([^']+)'|([\w-]+(?:\s[\w-]+)?))/i.exec(text);
  if(excl){ const c=qbNewCond('content'); c.op='excludes'; const ph=(excl[2]||excl[3]||excl[4]).trim(); c.value=/\s/.test(ph)?'"'+ph+'"':ph; items.push(c); rest=rest.replace(excl[0],' '); }
  const typeMap=[['email','Email'],['pdf','PDF'],['spreadsheet','Excel'],['excel','Excel'],['word doc','Word'],['document','Word'],['image','Image'],['photo','Image'],['video','Video'],['audio','Audio'],['chat','Chat'],['presentation','PowerPoint']];
  const types=[...new Set(typeMap.filter(([k])=>t.includes(k)).map(([,v])=>v))];
  if(types.length){ const c=qbNewCond('type'); c.value=types; items.push(c); }
  const yr=/\b(?:in|during|from)\s+(20\d\d)\b/i.exec(text); const since=/\b(?:since|after)\s+(20\d\d)\b/i.exec(text);
  if(yr){ const c=qbNewCond('date'); c.op='between'; c.value={from:yr[1]+'-01-01',to:yr[1]+'-12-31'}; items.push(c); }
  else if(since){ const c=qbNewCond('date'); c.op='after'; c.value={from:since[1]+'-01-01',to:''}; items.push(c); }
  const ppl=qbPeople().filter(n=>t.includes(n.toLowerCase().split(' ')[0].toLowerCase()+' ') || t.includes(n.toLowerCase()));
  if(ppl.length){ const c=qbNewCond(/\bfrom\b/.test(t)?'from':'author'); c.value=[...new Set(ppl)]; items.push(c); }
  const st=QB_STATUS.filter(s=>t.includes(s.toLowerCase())); if(st.length){ const c=qbNewCond('status'); c.value=st; items.push(c); }
  const ents=QB_ENTITIES.filter(e=>t.includes(e.toLowerCase().split(' ')[0])); if(ents.length){ const c=qbNewCond('entity'); c.value=ents; items.push(c); }
  const q=/"([^"]+)"/.exec(rest);
  const about=/\b(?:about|mention(?:s|ing)?|talk(?:s|ing)? about|regarding|on)\s+([\w-]+(?:\s[\w-]+)?)/i.exec(rest);
  if(q && !(excl && (excl[2]===q[1]))){ const c=qbNewCond('content'); c.op='phrase'; c.value=q[1]; items.unshift(c); }
  else if(about){ const c=qbNewCond('content'); c.value=about[1].replace(/\b(but|and|or|not|from|in)\b.*$/i,'').trim(); if(c.value) items.unshift(c); }
  return items;
}

// ---------- UI pieces ----------
function QbChips({items, field}){
  return <span style={{display:'inline-flex',flexWrap:'wrap',gap:'var(--space-1)'}}>{items.map(v=><span key={v} className="badge" style={{background:'var(--accent-subtle)',color:'var(--accent)',height:20}}>{v}</span>)}</span>;
}
function QbCondSummary({c}){
  const f=qbField(c.field); const op=(qbOps(f).find(o=>o[0]===c.op)||[])[1];
  const t=qbCondText(c);
  return (
    <span style={{display:'inline-flex',alignItems:'center',gap:'var(--space-1-5)',flexWrap:'wrap',fontSize:'var(--text-sm)'}}>
      <span className="badge" style={{background:'var(--secondary)',color:'var(--secondary-foreground)',height:22,gap:'var(--space-1-5)'}}><Icon name={f.icon} size={12}/>{f.label}</span>
      <span className="muted">{op}</span>
      <code style={{fontFamily:'var(--font-mono)',fontSize:'var(--text-xs)',color:'var(--foreground)',background:'var(--background)',border:'1px solid var(--border)',borderRadius:6,padding:'1px var(--space-1-5)'}}>{t.replace(/^NOT\s+/,'')||'—'}</code>
    </span>
  );
}
function QbTreePreview({node, depth=0}){
  return (
    <div style={{display:'flex',flexDirection:'column',gap:'var(--space-1-5)',paddingLeft:depth?12:0,borderLeft:depth?'2px solid var(--border)':0}}>
      {node.items.map((it,i)=>(
        <div key={it.id} style={{display:'flex',alignItems:'flex-start',gap:'var(--space-2)'}}>
          <span style={{width:34,flex:'none',fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--muted-foreground)',paddingTop:'var(--space-1)'}}>{i===0?'':node.match==='all'?'AND':'OR'}</span>
          {it.items ? <QbTreePreview node={it} depth={depth+1}/> : <QbCondSummary c={it}/>}
        </div>
      ))}
    </div>
  );
}

function QbValue({c, f, set}){
  const v=c.value, lab=f.label;
  const inp = {className:'tb-in', style:{height:34}};
  if(f.kind==='enum'){
    const left=qbOpts(f).filter(o=>!v.includes(o));
    return (
      <div style={{flex:1,minWidth:180,display:'flex',alignItems:'center',flexWrap:'wrap',gap:'var(--space-1-5)',minHeight:34,padding:'var(--space-1) var(--space-1-5)',border:'1px solid var(--border-strong)',borderRadius:8,background:'#fff'}}>
        {v.map(x=>(
          <span key={x} className="badge" style={{background:'var(--accent-subtle)',color:'var(--accent)',height:24,gap:'var(--space-1)',paddingRight:'var(--space-1)'}}>{x}
            <button aria-label={'Remove '+x} title={'Remove '+x} onClick={()=>set({value:v.filter(y=>y!==x)})}
              style={{border:0,background:'transparent',color:'inherit',cursor:'pointer',display:'flex',padding:'var(--space-0-5)',borderRadius:4}}><Icon name="x" size={11} sw={2.4}/></button></span>
        ))}
        {left.length>0 && <select aria-label={'Add '+lab.toLowerCase()} value="" onChange={e=>e.target.value&&set({value:[...v,e.target.value]})}
          style={{flex:1,minWidth:110,height:26,border:0,outline:'none',background:'transparent',font:'inherit',fontSize:'var(--text-sm)',color:'var(--muted-foreground)',cursor:'pointer'}}>
          <option value="">{v.length?'Add another…':'Choose '+lab.toLowerCase()+'…'}</option>
          {left.map(o=><option key={o} value={o}>{o}</option>)}
        </select>}
      </div>
    );
  }
  if(f.kind==='text' && c.op==='near') return (
    <div style={{flex:1,display:'flex',alignItems:'center',gap:'var(--space-1-5)',minWidth:220}}>
      <input {...inp} aria-label="First word" placeholder="word" value={v.a||''} onChange={e=>set({value:{...v,a:e.target.value}})}/>
      <span className="muted" style={{fontSize:'var(--text-sm)',whiteSpace:'nowrap'}}>within</span>
      <input {...inp} type="number" min={1} max={50} aria-label="Words apart" value={v.n||5} onChange={e=>set({value:{...v,n:e.target.value}})} style={{height:34,width:64}}/>
      <span className="muted" style={{fontSize:'var(--text-sm)',whiteSpace:'nowrap'}}>words of</span>
      <input {...inp} aria-label="Second word" placeholder="word" value={v.b||''} onChange={e=>set({value:{...v,b:e.target.value}})}/>
    </div>
  );
  if(f.kind==='text') return <input {...inp} style={{height:34,flex:1,minWidth:180}} aria-label={lab+' value'} placeholder={c.op==='phrase'?'exact words in order':'words, or "a phrase" in quotes'}
    value={typeof v==='string'?v:''} onChange={e=>set({value:e.target.value})}/>;
  if(f.kind==='date') return (
    <div style={{flex:1,display:'flex',alignItems:'center',gap:'var(--space-1-5)',minWidth:180}}>
      {c.op!=='before' && <input {...inp} type="date" aria-label="From date" value={v.from||''} onChange={e=>set({value:{...v,from:e.target.value}})}/>}
      {c.op==='between' && <span className="muted" style={{fontSize:'var(--text-sm)'}}>and</span>}
      {c.op!=='after' && <input {...inp} type="date" aria-label="To date" value={v.to||''} onChange={e=>set({value:{...v,to:e.target.value}})}/>}
    </div>
  );
  if(f.kind==='size') return (
    <div style={{flex:1,display:'flex',alignItems:'center',gap:'var(--space-1-5)',minWidth:180}}>
      <input {...inp} type="number" min={0} aria-label="Size" value={v.n||''} onChange={e=>set({value:{...v,n:e.target.value}})} style={{height:34,width:110}}/>
      <select {...inp} aria-label="Unit" value={v.unit} onChange={e=>set({value:{...v,unit:e.target.value}})} style={{height:34,width:80}}>
        {['KB','MB','GB'].map(u=><option key={u}>{u}</option>)}</select>
    </div>
  );
  return null;
}

function QbRow({c, first, match, onChange, onRemove}){
  const f=qbField(c.field);
  const set=(patch)=>onChange({...c,...patch});
  const neg = ['not','excludes'].includes(c.op);
  return (
    <div className="qb-row" role="group" aria-label={f.label+' condition'}>
      <span className="qb-conj" aria-hidden={first}>{first?'Where':match==='all'?'AND':'OR'}</span>
      <select className="tb-in" aria-label="Field" value={c.field} onChange={e=>onChange(qbNewCond(e.target.value))} style={{height:34,width:160,flex:'none'}}>
        {['Text','File facts','People & entities','Review'].map(g=>(
          <optgroup key={g} label={g}>{QB_FIELDS.filter(x=>x.group===g).map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</optgroup>
        ))}
      </select>
      <select className="tb-in" aria-label="Condition" value={c.op} onChange={e=>{
          const op=e.target.value; const toNear = op==='near', fromNear = c.op==='near';
          set({op, value: toNear ? {a:'',b:'',n:5} : fromNear ? '' : c.value});
        }}
        style={{height:34,width:172,flex:'none',color:neg?'var(--destructive)':undefined}}>
        {qbOps(f).map(([k,l])=><option key={k} value={k}>{l}</option>)}
      </select>
      <QbValue c={c} f={f} set={set}/>
      <button className="btn btn-ghost btn-icon btn-sm" aria-label={'Remove '+f.label+' condition'} title="Remove condition" onClick={onRemove}><Icon name="x" size={15}/></button>
    </div>
  );
}

function QbMatch({value, onChange, label}){
  return <SegControl size="sm" label={label} value={value} onChange={onChange} options={[['all','All'],['any','Any']]}/>;
}

function QbGroup({g, onChange, onRemove, depth}){
  const upd=(items)=>onChange({...g, items});
  return (
    <div className="qb-group">
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-2)'}}>
        <span style={{fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',fontWeight:'var(--weight-medium)'}}>Group · match</span>
        <QbMatch value={g.match} onChange={(m)=>onChange({...g,match:m})} label="Group match"/>
        <span className="muted" style={{fontSize:'var(--text-sm)'}}>of these</span>
        <div style={{flex:1}}></div>
        <button className="btn btn-ghost btn-sm" onClick={onRemove}><Icon name="trash" size={14}/>Remove group</button>
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2)'}}>
        {g.items.map((c,i)=> c.items ? (
          <div key={c.id} style={{display:'flex',gap:'var(--space-2)'}}>
            <span className="qb-conj" style={{paddingTop:'var(--space-2-5)'}}>{i===0?'Where':g.match==='all'?'AND':'OR'}</span>
            <div style={{flex:1,minWidth:0}}><QbGroup g={c} depth={(depth||0)+1} onChange={(ng)=>upd(g.items.map(x=>x.id===c.id?ng:x))} onRemove={()=>upd(g.items.filter(x=>x.id!==c.id))}/></div>
          </div>
        ) : (
          <QbRow key={c.id} c={c} first={i===0} match={g.match}
            onChange={(n)=>upd(g.items.map(x=>x.id===c.id?n:x))} onRemove={()=>upd(g.items.filter(x=>x.id!==c.id))}/>
        ))}
        <button className="qb-add" onClick={()=>upd([...g.items, qbNewCond('content')])}><Icon name="plus" size={14}/>Add condition to group</button>
      </div>
    </div>
  );
}

// ---------- the dialog ----------
function QueryBuilderModal({onClose, onSearch, initial}){
  const [mode,setMode]=React.useState('build');
  const [root,setRoot]=React.useState(()=>initial ? qbParse(initial).root : qbEmpty());
  const [imp,setImp]=React.useState('');
  const [parsed,setParsed]=React.useState(null);
  const [desc,setDesc]=React.useState('');
  const [ai,setAi]=React.useState(null);
  const [aiBusy,setAiBusy]=React.useState(false);
  const [saving,setSaving]=React.useState(false);
  const [subName,setSubName]=React.useState('');
  const [cadence,setCadence]=React.useState('Daily');
  const q=qbText(root), n=qbCount(root), est=qbEstimate(q,n);
  const flash=(m,t)=>window.__flash&&window.__flash(m,t);

  const addField=(id)=>{ setRoot(r=>({...r,items:[...r.items,qbNewCond(id)]})); setMode('build'); };
  const usedCount=(id)=>{ let k=0; const walk=(nd)=>nd.items.forEach(it=>it.items?walk(it):(it.field===id&&k++)); walk(root); return k; };
  function loadSaved(s){
    const p=qbParse(s.query); setRoot(p.root); setMode('build');
    flash('Loaded “'+s.name+'” — edit it or search', 'info');
  }
  function doParse(){ const p=qbParse(imp); setParsed(p); }
  function doImport(){ if(!parsed) return; setRoot(r=>({...r, items:[...r.items, ...(parsed.root.items.length>1 && parsed.root.match!==r.match ? [{...parsed.root,id:qbId()}] : parsed.root.items)]})); setParsed(null); setImp(''); setMode('build'); flash('Query imported into the builder','success'); }
  function doAi(){ if(!desc.trim()) return; setAiBusy(true); setAi(null); setTimeout(()=>{ setAi(qbFromDescription(desc)); setAiBusy(false); }, 700); }
  function addAi(){ setRoot(r=>({...r, items:[...r.items, ...ai]})); setAi(null); setDesc(''); setMode('build'); }
  function search(){ if(!n) return; onSearch && onSearch(q); onClose(); }
  function saveSub(){
    if(!subName.trim() || !n) return;
    if(typeof SUB_SEARCHES!=='undefined') SUB_SEARCHES.unshift({id:'sub'+Date.now(), name:subName.trim(), query:q, cadence, last:'just now', owner:'tyler', scope:['All content'], total:est, results:[]});
    flash('Subscription “'+subName.trim()+'” saved · '+cadence.toLowerCase()+' alerts','success'); setSaving(false); setSubName('');
  }
  const saved = typeof SUB_SEARCHES!=='undefined' ? SUB_SEARCHES.slice(0,5) : [];
  const groups=['Text','File facts','People & entities','Review'];

  return (
    <Dialog onClose={onClose} size="lg" labelledBy="qb-title" describedBy="qb-sub" dirty={n>0||!!imp||!!desc} panelStyle={{height:'min(760px, 88vh)'}}>
      {/* header */}
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)',flex:'none'}}>
        <span style={{width:36,height:36,borderRadius:10,background:'var(--primary)',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name="filter" size={18}/></span>
        <div style={{flex:1,minWidth:0}}>
          <h2 id="qb-title" className="t-display" style={{fontSize:'var(--text-lg)',lineHeight:'var(--leading-lg)',margin:0}}>Query builder</h2>
          <p id="qb-sub" className="muted" style={{margin:0,fontSize:'var(--text-sm)'}}>Combine conditions to find exactly the files you need.</p>
        </div>
        <SegControl size="sm" label="How to build" value={mode} onChange={setMode}
          options={[['build','Build','filter'],['import','Import','download'],['ai','Describe it','sparkle']]}/>
        <button className="btn btn-ghost btn-icon btn-sm" aria-label="Close" title="Close" onClick={onClose}><Icon name="x" size={17}/></button>
      </div>

      {/* body */}
      <div style={{flex:1,minHeight:0,display:'flex'}}>
        {/* left: fields + saved */}
        <aside aria-label="Add a condition" className="qb-side">
          {groups.map(g=>(
            <div key={g} style={{marginBottom:'var(--space-2-5)'}}>
              <div className="eyebrow" style={{padding:'var(--space-1) var(--space-2-5) var(--space-1)'}}>{g}</div>
              {QB_FIELDS.filter(f=>f.group===g).map(f=>{
                const k=usedCount(f.id);
                return (
                  <button key={f.id} className={'qb-field'+(k?' qb-field--on':'')} onClick={()=>addField(f.id)} aria-label={'Add '+f.label+' condition'+(k?' ('+k+' in query)':'')}>
                    <span className="qb-field__ic"><Icon name={f.icon} size={15}/></span>
                    <span style={{flex:1,minWidth:0}}>
                      <span style={{display:'block',fontWeight:'var(--weight-medium)',color:'var(--foreground)'}}>{f.label}</span>
                      <span className="muted" style={{display:'block',fontSize:'var(--text-xs)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{f.sub}</span>
                    </span>
                    {k ? <span className="badge" style={{background:'var(--accent)',color:'#fff',height:18,minWidth:18,justifyContent:'center',padding:'0 var(--space-1-5)'}}>{k}</span> : <Icon name="plus" size={14} style={{color:'var(--muted-foreground)'}}/>}
                  </button>
                );
              })}
            </div>
          ))}
          {saved.length>0 && <div>
            <div className="eyebrow" style={{padding:'var(--space-1) var(--space-2-5)'}}>Saved searches</div>
            {saved.map(s=>(
              <button key={s.id} className="qb-field" onClick={()=>loadSaved(s)} title={s.query}>
                <span className="qb-field__ic"><Icon name="bookmark" size={15}/></span>
                <span style={{flex:1,minWidth:0}}>
                  <span style={{display:'block',fontWeight:'var(--weight-medium)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{s.name}</span>
                  <code className="muted" style={{display:'block',fontSize:'var(--text-xs)',fontFamily:'var(--font-mono)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{s.query}</code>
                </span>
                <Icon name="chevron_right" size={14} style={{color:'var(--muted-foreground)'}}/>
              </button>
            ))}
          </div>}
        </aside>

        {/* right: mode content */}
        <div style={{flex:1,minWidth:0,overflowY:'auto',padding:'var(--space-5) var(--space-5)'}}>
          {mode==='build' && (root.items.length===0 ? (
            <div style={{height:'100%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',textAlign:'center',gap:'var(--space-2)',padding:'var(--space-5)'}}>
              <span style={{width:48,height:48,borderRadius:12,background:'var(--secondary)',color:'var(--muted-foreground)',display:'flex',alignItems:'center',justifyContent:'center'}}><Icon name="filter" size={22}/></span>
              <div className="t-display" style={{fontSize:'var(--text-md)'}}>No conditions yet</div>
              <p className="muted" style={{margin:0,fontSize:'var(--text-sm)',maxWidth:360}}>Pick a field on the left, add a condition, or start from a saved search. You can also paste a query or describe what you need.</p>
              <div style={{display:'flex',gap:'var(--space-2)',marginTop:'var(--space-1-5)'}}>
                <button className="btn btn-secondary btn-sm" onClick={()=>addField('content')}><Icon name="plus" size={14}/>Add condition</button>
                <button className="btn btn-secondary btn-sm" onClick={()=>setMode('ai')}><Icon name="sparkle" size={14}/>Describe it</button>
              </div>
            </div>
          ) : (
            <div style={{display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>
              <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)'}}>
                <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',color:'var(--secondary-foreground)'}}>Find files that match</span>
                <QbMatch value={root.match} onChange={(m)=>setRoot(r=>({...r,match:m}))} label="Match"/>
                <span className="muted" style={{fontSize:'var(--text-sm)'}}>of the following</span>
              </div>
              {root.items.map((it,i)=> it.items ? (
                <div key={it.id} style={{display:'flex',gap:'var(--space-2)'}}>
                  <span className="qb-conj" style={{paddingTop:'var(--space-2-5)'}}>{i===0?'Where':root.match==='all'?'AND':'OR'}</span>
                  <div style={{flex:1,minWidth:0}}>
                    <QbGroup g={it} onChange={(ng)=>setRoot(r=>({...r,items:r.items.map(x=>x.id===it.id?ng:x)}))} onRemove={()=>setRoot(r=>({...r,items:r.items.filter(x=>x.id!==it.id)}))}/>
                  </div>
                </div>
              ) : (
                <QbRow key={it.id} c={it} first={i===0} match={root.match}
                  onChange={(nc)=>setRoot(r=>({...r,items:r.items.map(x=>x.id===it.id?nc:x)}))}
                  onRemove={()=>setRoot(r=>({...r,items:r.items.filter(x=>x.id!==it.id)}))}/>
              ))}
              <div style={{display:'flex',gap:'var(--space-2)',paddingLeft:'var(--space-12)'}}>
                <button className="qb-add" onClick={()=>addField('content')}><Icon name="plus" size={14}/>Add condition</button>
                <button className="qb-add" onClick={()=>setRoot(r=>({...r,items:[...r.items,{id:qbId(),match:r.match==='all'?'any':'all',items:[qbNewCond('content')]}]}))}><Icon name="layers" size={14}/>Add group</button>
              </div>
            </div>
          ))}

          {mode==='import' && (
            <div style={{maxWidth:640,margin:'0 auto',display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>
              <label htmlFor="qb-imp" style={{fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>Paste a query from another tool</label>
              <textarea id="qb-imp" className="tb-in" rows={6} value={imp} onChange={e=>{setImp(e.target.value); setParsed(null);}}
                placeholder={'(finance AND budget) OR "Q4 report" NOT draft\nauthor:chen AND type:pdf AND NOT status:blocked'}
                style={{fontFamily:'var(--font-mono)',fontSize:'var(--text-sm)',minHeight:130,padding:'var(--space-2-5) var(--space-3)',height:'auto'}} aria-describedby="qb-imp-h"/>
              <div id="qb-imp-h" className="muted" style={{fontSize:'var(--text-sm)'}}>Understands AND, OR, NOT, parentheses, "quoted phrases" and field:value pairs (type, source, author, from, to, mentions, status, tag, lang, size, modified). Anything else becomes a keyword.</div>
              <div><button className="btn btn-secondary" disabled={!imp.trim()} onClick={doParse}><Icon name="check" size={15}/>Check query</button></div>
              {parsed && (
                <div className="card" style={{padding:'var(--space-3-5)',borderColor:'var(--border-strong)'}}>
                  <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-2-5)'}}>
                    <Icon name="check_circle" size={16} style={{color:'var(--success)'}}/>
                    <b style={{fontWeight:'var(--weight-semibold)'}}>{qbCount(parsed.root)} condition{qbCount(parsed.root)===1?'':'s'} found</b>
                    {parsed.unknown.length>0 && <span className="muted" style={{fontSize:'var(--text-sm)'}}>· {parsed.unknown.length} unknown field{parsed.unknown.length>1?'s':''} kept as keywords</span>}
                  </div>
                  <QbTreePreview node={parsed.root}/>
                  <div style={{display:'flex',justifyContent:'flex-end',marginTop:'var(--space-3)'}}>
                    <button className="btn btn-primary btn-sm" onClick={doImport}>Add to builder<Icon name="arrow_right" size={14}/></button>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode==='ai' && (
            <div style={{maxWidth:640,margin:'0 auto',display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>
              <label htmlFor="qb-ai" style={{fontWeight:'var(--weight-semibold)',color:'var(--foreground)',display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}><Icon name="sparkle" size={15}/>Describe what you're looking for</label>
              <div style={{display:'flex',gap:'var(--space-2)'}}>
                <input id="qb-ai" className="tb-in" style={{height:38,flex:1}} value={desc} onChange={e=>setDesc(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doAi()}
                  placeholder={'e.g. Emails from Maya in 2024 about tanks, but not "tank tops"'}/>
                <button className="btn btn-primary" disabled={!desc.trim()||aiBusy} onClick={doAi}><Icon name="sparkle" size={15}/>{aiBusy?'Drafting…':'Draft conditions'}</button>
              </div>
              <div className="muted" style={{fontSize:'var(--text-sm)'}}>AI drafts the conditions; you review them before they're added.</div>
              <div aria-live="polite">
                {ai && (ai.length ? (
                  <div className="card" style={{padding:'var(--space-3-5)',borderColor:'var(--border-strong)'}}>
                    <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginBottom:'var(--space-2-5)'}}>
                      <Icon name="sparkle" size={15} style={{color:'var(--accent)'}}/><b style={{fontWeight:'var(--weight-semibold)'}}>Draft · {ai.length} condition{ai.length>1?'s':''}</b>
                      <span className="muted" style={{fontSize:'var(--text-sm)'}}>— check before adding</span>
                    </div>
                    <QbTreePreview node={{match:'all',items:ai}}/>
                    <div style={{display:'flex',justifyContent:'flex-end',gap:'var(--space-2)',marginTop:'var(--space-3)'}}>
                      <button className="btn btn-ghost btn-sm" onClick={()=>setAi(null)}>Discard</button>
                      <button className="btn btn-primary btn-sm" onClick={addAi}>Add to builder<Icon name="arrow_right" size={14}/></button>
                    </div>
                  </div>
                ) : <div className="card" style={{padding:'var(--space-3-5)',fontSize:'var(--text-sm)'}}>I couldn't turn that into conditions. Try naming a topic, file type, person or date.</div>)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* save as subscription */}
      {saving && (
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-2-5) var(--space-5)',borderTop:'1px solid var(--border)',background:'var(--accent-subtle)',flex:'none',flexWrap:'wrap'}}>
          <Icon name="bell" size={16} style={{color:'var(--accent)'}}/>
          <label htmlFor="qb-sub-name" style={{fontWeight:'var(--weight-medium)',fontSize:'var(--text-sm)'}}>Subscription name</label>
          <input id="qb-sub-name" data-autofocus className="tb-in" style={{height:32,width:240}} value={subName} onChange={e=>setSubName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&saveSub()} placeholder="e.g. Helios transfers"/>
          <SegControl size="sm" label="Alert cadence" value={cadence} onChange={setCadence} options={[['Realtime','Realtime'],['Daily','Daily'],['Weekly','Weekly']]}/>
          <div style={{flex:1}}></div>
          <button className="btn btn-ghost btn-sm" onClick={()=>setSaving(false)}>Cancel</button>
          <button className="btn btn-primary btn-sm" disabled={!subName.trim()} onClick={saveSub}>Save subscription</button>
        </div>
      )}

      {/* footer */}
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-3) var(--space-5)',borderTop:'1px solid var(--border)',background:'var(--background)',flex:'none'}}>
        <div style={{flex:1,minWidth:0,display:'flex',alignItems:'center',gap:'var(--space-1-5)'}}>
          <code title={q} style={{flex:1,minWidth:0,fontFamily:'var(--font-mono)',fontSize:'var(--text-sm)',color:q?'var(--primary)':'var(--muted-foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{q||'Your query appears here'}</code>
          {q && <button className="btn btn-ghost btn-icon btn-sm" aria-label="Copy query" title="Copy query" onClick={()=>{ try{ navigator.clipboard.writeText(q); }catch(e){} flash('Query copied','success'); }}><Icon name="copy" size={14}/></button>}
        </div>
        <div className="tnum" aria-live="polite" style={{textAlign:'right',lineHeight:1.15,flex:'none'}}>
          <div style={{fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{n?'≈ '+est.toLocaleString():'14,000'}</div>
          <div className="muted" style={{fontSize:'var(--text-xs)'}}>{n?'matching files':'files in scope'}</div>
        </div>
        {n>0 && <button className="btn btn-ghost btn-sm" onClick={()=>setRoot(qbEmpty())}>Clear</button>}
        <button className="btn btn-secondary" disabled={!n} onClick={()=>setSaving(s=>!s)}><Icon name="bell" size={15}/>Save as subscription</button>
        <button className="btn btn-primary" disabled={!n} onClick={search}><Icon name="search" size={15}/>Search</button>
      </div>
    </Dialog>
  );
}

Object.assign(window, { QueryBuilderModal, qbParse, qbText, qbFromDescription });
