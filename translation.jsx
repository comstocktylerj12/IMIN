// translation.jsx — investigator → translator hand-off.
// Investigators send foreign-language material to the translation queue; the Translator role
// works the queue and delivers translations back to the source record.
// Requests persist in localStorage ('imin_translations') so the flow can be demoed across roles.

const TR_PRIORITY = {
  routine:  {label:'Routine',  color:'var(--secondary-foreground)', tint:'var(--secondary)', turnaround:'72 hours', due:'Mon 15 JUN'},
  priority: {label:'Priority', color:'var(--warning-foreground)', tint:'var(--warning-subtle)', turnaround:'24 hours', due:'Tomorrow 09:00'},
  flash:    {label:'Flash',    color:'var(--destructive)', tint:'var(--destructive-subtle)', turnaround:'4 hours',  due:'Today 14:00'},
};
const TR_STATUS = {
  new:         {label:'New',            color:'var(--accent)', tint:'var(--accent-subtle)'},
  in_progress: {label:'In progress',    color:'var(--warning-foreground)', tint:'var(--warning-subtle)'},
  delivered:   {label:'Delivered',      color:'var(--success)', tint:'var(--success-subtle)'},
};
const TR_LANGS = ['Arabic','French','German','Russian','Spanish','Turkish'];
const TR_RTL = {Arabic:true};

// requests other investigators already sent — so the translator queue isn't empty
const TR_SEED = [
  {id:'TR-1042', status:'new', lang:'Arabic', kind:'Voice note', title:'Voice note — Marseille ferry contact',
    from:'K. Osei', subj:'SBJ-6603-K', caseId:'21-0934', priority:'flash', requested:'Today 08:14', due:TR_PRIORITY.flash.due,
    text:'سنكون في الميناء يوم الخميس. لا تتصل بالرقم القديم، استخدم الرقم السويسري فقط.',
    note:'Any dates, places or phone numbers. Speaker is believed to be the ferry contact.'},
  {id:'TR-1039', status:'in_progress', lang:'Russian', kind:'Document', title:'Handwritten ledger page — Warehouse 7',
    from:'J. Renner', subj:'SBJ-1144-R', caseId:'22-1187', priority:'priority', requested:'Yesterday 16:40', due:TR_PRIORITY.priority.due,
    text:'Партия 14 — оплачено наличными. Остаток отправить через Кипр до конца месяца.',
    note:'Amounts and the name of any company or bank.',
    draft:'Batch 14 — paid in cash. Send the balance through Cyprus by the end of the month.'},
  {id:'TR-1031', status:'delivered', lang:'Spanish', kind:'SMS', title:'SMS to Villa Aurelia caretaker',
    from:'K. Osei', subj:'SBJ-7781-M', caseId:'22-1187', priority:'routine', requested:'08 JUN 10:02', due:'Delivered 09 JUN',
    text:'La villa está lista. Las llaves están con la abogada, no con el guardia.',
    note:'',
    translation:'The villa is ready. The keys are with the lawyer (female), not with the guard.',
    translatorNote:'“la abogada” is feminine — likely refers to Helena Marsh.', translator:'Tyler C.'},
];

function trLoad(){
  try{
    const saved = JSON.parse(localStorage.getItem('imin_translations')||'null');
    if(Array.isArray(saved)) return saved;
  }catch(e){}
  return TR_SEED.map(r=>({...r}));
}
function trSave(list){
  try{ localStorage.setItem('imin_translations', JSON.stringify(list)); }catch(e){}
  try{ window.dispatchEvent(new CustomEvent('translations:change')); }catch(e){}
}
function trAll(){ return trLoad(); }
function trForSource(sourceKey){ return trLoad().find(r=>r.source===sourceKey) || null; }
function trAdd(req){
  const list = trLoad();
  const n = 1000 + list.length + 43;
  const r = {id:'TR-'+n, status:'new', requested:'Just now', from:'Tyler C.', createdAt:Date.now(), ...req};
  trSave([r, ...list]);
  return r;
}
function trUpdate(id, patch){ trSave(trLoad().map(r=>r.id===id?{...r, ...patch}:r)); }
function useTranslations(){
  const [list,setList] = React.useState(trLoad);
  React.useEffect(()=>{
    const h=()=>setList(trLoad());
    window.addEventListener('translations:change',h); window.addEventListener('storage',h);
    return ()=>{ window.removeEventListener('translations:change',h); window.removeEventListener('storage',h); };
  },[]);
  return list;
}

function TrPill({map, k}){ return <StatusPill k={k} map={map} variant="label"/>; }
function TrLang({lang}){
  return <span className="badge" style={{background:'var(--primary-tint)',color:'var(--primary)',height:20,fontSize:'var(--text-2xs)',fontWeight:'var(--weight-semibold)',gap:'var(--space-1)'}}>
    <Icon name="translate" size={12}/>{lang} → English</span>;
}
function TrText({lang, children, style}){
  return <p dir={TR_RTL[lang]?'rtl':'ltr'} lang={{Arabic:'ar',French:'fr',German:'de',Russian:'ru',Spanish:'es',Turkish:'tr'}[lang]}
    style={{margin:0,fontSize:'var(--text-base)',lineHeight:1.65,color:'var(--foreground)',whiteSpace:'pre-wrap',textAlign:TR_RTL[lang]?'right':'left',...style}}>{children}</p>;
}

// ---------- investigator: send to translator ----------
// the four kinds of language request
const TR_TYPES = {
  translation:   {label:'Translation',    icon:'translate',    color:'var(--primary)', tint:'var(--primary-tint)', desc:'Text or a transcript into English'},
  transcription: {label:'Transcription',  icon:'mic',          color:'var(--cat-teal)', tint:'var(--cat-teal-subtle)', desc:'Audio or video written out'},
  qc:            {label:'QC Review',      icon:'check_circle', color:'var(--warning-foreground)', tint:'var(--warning-subtle)', desc:'Check an existing translation'},
  interpretation:{label:'Interpretation', icon:'users',        color:'var(--cat-orange)', tint:'var(--cat-orange-subtle)', desc:'A live session with an interpreter'},
};
const TR_MEDIA = ['Audio','Video','Voice note'];
// descriptions when a machine translation already exists (Transversion)
const TR_MT_DESC = {qc:'A linguist checks the machine translation is correct', translation:'A linguist translates it from scratch'};
const TR_MT_DESC_MEDIA = {qc:'A linguist checks the machine transcript and translation', transcription:'A linguist writes out the recording in full', translation:'A linguist translates the recording from scratch'};

// types: limit and order the request kinds (e.g. ['qc','translation'] from Transversion).
// source.mt: a machine translation to check — shown, and attached, when the request is a QC review.
function SendToTranslatorModal({source, onClose, onSent, types}){
  const [lang,setLang] = React.useState(source.lang||'French');
  const [priority,setPriority] = React.useState('priority');
  const [note,setNote] = React.useState('');
  const free = !source.text;               // opened from the dashboard: user pastes the text
  const [freeText,setFreeText] = React.useState('');
  const [label,setLabel] = React.useState('');
  const [file,setFile] = React.useState(null);          // a file from the user's computer
  const [pasting,setPasting] = React.useState(false);   // paste text instead of uploading
  const [tv,setTv] = React.useState(false);             // Transversion open
  const fileRef = React.useRef(null);
  const media = TR_MEDIA.includes(source.kind);
  const [rtype,setRtype] = React.useState(source.rtype || (types ? types[0] : media ? 'transcription' : 'translation'));
  const interp = rtype==='interpretation';
  // interpretation session
  const [sess,setSess] = React.useState({title:'', date:'', time:'', duration:60, mode:'Video call', where:'', with:''});
  const setS = p=>setSess(x=>({...x,...p}));
  const body = free ? freeText : source.text;
  const canSend = interp ? !!(sess.title.trim() && sess.date && sess.time)
    : free && file ? true
    : rtype==='transcription' && free ? !!label.trim()
    : !!(body||'').trim();
  function pickFile(list){
    const f = list && list[0]; if(!f) return;
    if(f.size > 250*1048576){ window.__flash && window.__flash('Files must be 250 MB or smaller'); return; }
    const ext = (f.name.split('.').pop()||'').toLowerCase();
    const kind = /^(mp3|wav|m4a|aac|ogg|flac)$/.test(ext) ? 'Audio' : /^(mp4|mov|avi|mkv|webm)$/.test(ext) ? 'Video'
      : /^(eml|msg)$/.test(ext) ? 'Email' : /^(jpe?g|png|tiff?|heic|gif)$/.test(ext) ? 'Image' : 'Document';
    setFile({name:f.name, size:f.size, kind});
    if((kind==='Audio'||kind==='Video') && rtype==='translation') setRtype('transcription');
  }
  const fmtSize = b=>b>1048576 ? (b/1048576).toFixed(1)+' MB' : Math.max(1,Math.round(b/1024))+' KB';
  const tvOpen = React.useRef(false); tvOpen.current = tv;
  function send(){
    if(!canSend) return;
    if(interp){
      const when = new Date(sess.date+'T'+sess.time).getTime();
      const r = trAdd({source:source.key, rtype, lang, kind:'Session', title:sess.title.trim(), caseId:source.caseId, text:'', note:note.trim(), priority,
        due:TR_PRIORITY[priority].due, dueAt:when, units:{type:'time', total:sess.duration*60},
        session:{when, duration:sess.duration, mode:sess.mode, where:sess.where.trim(), with:sess.with.trim()}});
      onSent && onSent(r); return;
    }
    const title = free ? (file ? file.name : label.trim() || (lang+' text — '+body.trim().split(/\s+/).slice(0,5).join(' ')+'…')) : source.title;
    const r = trAdd({source:source.key, rtype, lang, kind:free && file ? file.kind : free && rtype==='transcription' ? 'Audio' : source.kind, title, subj:source.subj, caseId:source.caseId,
      text:(body||'').trim(), mt:rtype==='qc' && source.mt ? source.mt : undefined, note:note.trim(), priority, due:TR_PRIORITY[priority].due});
    onSent && onSent(r);
  }
  const inSt = {width:'100%',height:36,borderRadius:8,border:'1px solid var(--border-strong)',padding:'0 11px',fontSize:13.5,fontFamily:'inherit',background:'#fff'};
  return (
    <Dialog onClose={onClose} size="md" role="dialog" labelledBy="tr-send-title">
      {tv && typeof TransversionModal!=='undefined' && <TransversionModal onClose={()=>setTv(false)} flash={window.__flash}/>}
        <div style={{padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
          <span style={{width:34,height:34,borderRadius:9,background:'var(--primary-tint)',color:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name="translate" size={18}/></span>
          <div style={{flex:1,minWidth:0}}>
            <div id="tr-send-title" style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em'}}>{source.file?'Create language request':free?'New request':'Request language support'}</div>
            <div className="muted" style={{fontSize:'var(--text-sm)'}}>{source.file?'Send this file to a linguist to check the machine translation or translate it.':free?'Choose the kind of help you need':source.kind+' · '+source.title}</div>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><Icon name="x" size={17}/></button>
        </div>
        <div style={{padding:'var(--space-5) var(--space-5)',display:'flex',flexDirection:'column',gap:'var(--space-4)',maxHeight:'62vh',overflowY:'auto'}}>
          <div>
            <div id="tr-type" className="field-label">Request type</div>
            <div role="radiogroup" aria-labelledby="tr-type" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'var(--space-2)'}}>
              {(types || Object.keys(TR_TYPES)).map(k=>{ const d = source.mt && (media ? TR_MT_DESC_MEDIA : TR_MT_DESC)[k]; return [k, d ? {...TR_TYPES[k], desc:d} : TR_TYPES[k]]; }).map(([k,t])=>{
                const on = rtype===k;
                // transcription only makes sense for audio and video
                const off = k==='transcription' && !free && !media;
                return (
                  <button key={k} role="radio" aria-checked={on} disabled={off} onClick={()=>setRtype(k)}
                    style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',textAlign:'left',padding:'var(--space-2-5) var(--space-3)',borderRadius:9,cursor:off?'not-allowed':'pointer',fontFamily:'inherit',opacity:off?.5:1,
                      border:'1.5px solid '+(on?'var(--accent)':'var(--border)'),background:on?'var(--accent-subtle)':'#fff'}}>
                    <span style={{width:30,height:30,borderRadius:8,background:t.tint,color:t.color,display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name={t.icon} size={16}/></span>
                    <span style={{minWidth:0}}>
                      <span style={{display:'block',fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:on?'var(--accent)':'var(--foreground)'}}>{t.label}</span>
                      <span className="muted" style={{display:'block',fontSize:'var(--text-xs)'}}>{off?'Audio and video only':t.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {interp ? (
            <React.Fragment>
              <div>
                <label htmlFor="tr-s-title" className="field-label">Session</label>
                <input id="tr-s-title" value={sess.title} onChange={e=>setS({title:e.target.value})} placeholder="e.g. Witness interview — harbour master" style={inSt}/>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'var(--space-2-5)'}}>
                <div><label htmlFor="tr-s-date" className="field-label">Date</label><input id="tr-s-date" type="date" value={sess.date} onChange={e=>setS({date:e.target.value})} style={inSt}/></div>
                <div><label htmlFor="tr-s-time" className="field-label">Start time</label><input id="tr-s-time" type="time" value={sess.time} onChange={e=>setS({time:e.target.value})} style={inSt}/></div>
                <div><label htmlFor="tr-s-dur" className="field-label">Length</label>
                  <select id="tr-s-dur" value={sess.duration} onChange={e=>setS({duration:+e.target.value})} style={inSt}>
                    {[30,45,60,90,120,180].map(m=><option key={m} value={m}>{m<60?m+' min':(m/60)+' hr'+(m>60?'s':'')}</option>)}</select></div>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 2fr',gap:'var(--space-2-5)'}}>
                <div><label htmlFor="tr-s-mode" className="field-label">How</label>
                  <select id="tr-s-mode" value={sess.mode} onChange={e=>setS({mode:e.target.value})} style={inSt}>
                    {['On-site','Phone','Video call'].map(m=><option key={m}>{m}</option>)}</select></div>
                <div><label htmlFor="tr-s-where" className="field-label">{sess.mode==='On-site'?'Address':sess.mode==='Phone'?'Number to call':'Meeting link'}</label>
                  <input id="tr-s-where" value={sess.where} onChange={e=>setS({where:e.target.value})} style={inSt}/></div>
              </div>
              <div>
                <label htmlFor="tr-s-with" className="field-label">Who will be there <span style={{fontWeight:'var(--weight-medium)',color:'var(--muted-foreground)'}}>(optional)</span></label>
                <input id="tr-s-with" value={sess.with} onChange={e=>setS({with:e.target.value})} placeholder="e.g. Kwame O. and the witness" style={inSt}/>
              </div>
            </React.Fragment>
          ) : free ? (
            <React.Fragment>
              {/* bring your own file: browse or drag and drop */}
              <div>
                <div className="field-label">File</div>
                {file ? (
                  <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-2-5) var(--space-3)',borderRadius:10,border:'1px solid var(--border-strong)',background:'#fff'}}>
                    <span style={{width:32,height:32,borderRadius:8,background:'var(--background)',border:'1px solid var(--border)',color:'var(--secondary-foreground)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}>
                      <Icon name={file.kind==='Audio'?'audio':file.kind==='Video'?'video':file.kind==='Image'?'image':file.kind==='Email'?'mail':'file'} size={16}/></span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{file.name}</div>
                      <div className="muted" style={{fontSize:'var(--text-xs)'}}>{file.kind} · {fmtSize(file.size)}</div>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={()=>fileRef.current.click()}>Replace</button>
                    <button className="btn btn-ghost btn-icon btn-sm" title="Remove file" onClick={()=>setFile(null)}><Icon name="x" size={15}/></button>
                  </div>
                ) : !pasting ? (
                  <DropZone onFiles={pickFile} label="Upload a file: drop it here or browse your computer"
                    title="Drag a file here" browse="browse your computer" hint="Documents, email, images, audio or video · up to 250 MB"/>
                ) : null}
                <input ref={fileRef} type="file" hidden onChange={e=>{ pickFile(e.target.files); e.target.value=''; }}/>
                {!file && <button className="btn btn-ghost btn-sm" style={{marginTop:'var(--space-1-5)',paddingLeft:'var(--space-1)'}} onClick={()=>setPasting(p=>!p)}>
                  <Icon name={pasting?'upload':'text'} size={14}/>{pasting?'Upload a file instead':'Paste text instead'}</button>}
              </div>
              {/* you may not need a translator */}
              {(rtype==='translation') && (
                <div style={{display:'flex',gap:'var(--space-3)',alignItems:'flex-start',padding:'var(--space-3) var(--space-3-5)',borderRadius:10,background:'var(--accent-subtle,var(--accent-subtle))',border:'1px solid #CBDDF5'}}>
                  <Icon name="transversion" size={17} style={{color:'var(--accent)',flex:'none',marginTop:1}}/>
                  <div style={{fontSize:'var(--text-sm)',lineHeight:1.5,color:'var(--secondary-foreground)'}}>
                    <b style={{color:'var(--foreground)',fontWeight:'var(--weight-semibold)'}}>Just need the gist?</b> Transversion machine-translates a file in seconds, so you may not need to wait for a translator.{' '}
                    <button className="inline-link" style={{color:'var(--link)',fontWeight:'var(--weight-semibold)'}} onClick={()=>setTv(true)}>Try Transversion</button>
                  </div>
                </div>
              )}
              {pasting && !file && <React.Fragment>
              <div>
                <label htmlFor="tr-src" className="field-label">{rtype==='qc'?'Translation to check':rtype==='transcription'?'Notes about the recording':'Text to translate'}{rtype==='transcription' && <span style={{fontWeight:'var(--weight-medium)',color:'var(--muted-foreground)'}}> (optional)</span>}</label>
                <textarea id="tr-src" value={freeText} onChange={e=>setFreeText(e.target.value)} rows={4} autoFocus
                  dir={TR_RTL[lang]?'rtl':'ltr'} placeholder="Paste or type the original text"
                  style={{width:'100%',borderRadius:8,border:'1px solid var(--border-strong)',padding:'var(--space-2-5) var(--space-3)',fontSize:'var(--text-base)',fontFamily:'inherit',resize:'vertical',lineHeight:1.55}}/>
              </div>
              <div>
                <label htmlFor="tr-label" className="field-label">{rtype==='transcription'?'File name':'What is it?'} {rtype!=='transcription' && <span style={{fontWeight:'var(--weight-medium)',color:'var(--muted-foreground)'}}>(optional)</span>}</label>
                <input id="tr-label" value={label} onChange={e=>setLabel(e.target.value)} placeholder="e.g. Seized notebook, page 3"
                  style={{width:'100%',height:36,borderRadius:8,border:'1px solid var(--border-strong)',padding:'0 var(--space-3)',fontSize:'var(--text-base)',fontFamily:'inherit'}}/>
              </div>
              </React.Fragment>}
            </React.Fragment>
          ) : (
          source.file ? (
          <div>
            <div className="field-label">File</div>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-2-5) var(--space-3)',borderRadius:8,border:'1px solid var(--border)',background:'var(--background)'}}>
              <Icon name={source.kind==='Image'?'image':source.kind==='Audio'?'audio':source.kind==='Video'?'video':'file'} size={16} style={{color:'var(--muted-foreground)',flex:'none'}}/>
              <span style={{flex:1,minWidth:0,fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{source.file.name}</span>
              <span className="muted" style={{fontSize:'var(--text-xs)',flex:'none'}}>{source.kind}{source.file.size?' · '+fmtSize(source.file.size):''}{source.mt && rtype==='qc'?(media?' · machine transcript attached':' · machine translation attached'):''}</span>
            </div>
          </div>
          ) : (
          <div>
            <div className="field-label">Original</div>
            <div style={{padding:'var(--space-3) var(--space-3-5)',borderRadius:10,background:'var(--background)',border:'1px solid var(--border)'}}>
              <TrText lang={lang}>{source.text}</TrText>
            </div>
          </div>))}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--space-3-5)'}}>
            <div>
              <label htmlFor="tr-lang" className="field-label">Source language</label>
              <select id="tr-lang" value={lang} onChange={e=>setLang(e.target.value)}
                style={{width:'100%',height:36,borderRadius:8,border:'1px solid var(--border-strong)',padding:'0 var(--space-2-5)',fontSize:'var(--text-base)',fontFamily:'inherit',background:'#fff'}}>
                {TR_LANGS.map(l=><option key={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <div className="field-label">{rtype==='transcription'?'Written in':interp?'Interpreting with':'Into'}</div>
              <div style={{height:36,display:'flex',alignItems:'center',fontSize:'var(--text-base)',color:'var(--foreground)'}}>{rtype==='transcription'?lang+' (then English on request)':'English'}</div>
            </div>
          </div>
          <div>
            <div id="tr-pri" className="field-label">Priority</div>
            <div role="radiogroup" aria-labelledby="tr-pri" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'var(--space-2)'}}>
              {Object.entries(TR_PRIORITY).map(([k,p])=>{
                const on = priority===k;
                return (
                  <button key={k} role="radio" aria-checked={on} onClick={()=>setPriority(k)}
                    style={{textAlign:'left',padding:'var(--space-2-5) var(--space-3)',borderRadius:9,cursor:'pointer',fontFamily:'inherit',
                      border:'1.5px solid '+(on?p.color:'var(--border)'),background:on?p.tint:'#fff'}}>
                    <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:on?p.color:'var(--foreground)'}}>{p.label}</div>
                    <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:1}}>Within {p.turnaround}</div>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label htmlFor="tr-note" className="field-label">{source.file?'Requestor notes':interp?'Anything the interpreter should know?':'What should the linguist look for?'} <span style={{fontWeight:'var(--weight-medium)',color:'var(--muted-foreground)'}}>(optional)</span></label>
            <textarea id="tr-note" value={note} onChange={e=>setNote(e.target.value)} rows={3}
              placeholder={source.file?'Anything the linguist should know, e.g. names, figures or what to focus on':'e.g. names, dates, places, coded language'}
              style={{width:'100%',borderRadius:8,border:'1px solid var(--border-strong)',padding:'var(--space-2-5) var(--space-3)',fontSize:'var(--text-base)',fontFamily:'inherit',resize:'vertical',lineHeight:1.5}}/>
          </div>
        </div>
        <div style={{padding:'var(--space-3-5) var(--space-5)',borderTop:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'var(--space-2-5)',background:'var(--background)'}}>
          <span className="muted" style={{fontSize:'var(--text-xs)'}}>Goes to the {lang} team{interp?'':' · due '+TR_PRIORITY[priority].due}</span>
          <div style={{flex:1}}></div>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={send} disabled={!canSend}><Icon name="send" size={15}/>Send request</button>
        </div>
      </Dialog>
  );
}

// status + result shown on the source record (e.g. an intercept row)
function TrSourceStatus({req}){
  const [open,setOpen] = React.useState(false);
  if(!req) return null;
  if(req.status!=='delivered') return (
    <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',marginTop:'var(--space-2)',flexWrap:'wrap'}}>
      <TrPill map={TR_STATUS} k={req.status}/>
      <span className="muted" style={{fontSize:'var(--text-xs)'}}>With translator · {req.id} · due {req.due}</span>
    </div>
  );
  return (
    <div style={{marginTop:'var(--space-2)'}}>
      <button onClick={()=>setOpen(o=>!o)} aria-expanded={open}
        style={{display:'inline-flex',alignItems:'center',gap:'var(--space-2)',border:0,background:'transparent',padding:0,cursor:'pointer',fontFamily:'inherit'}}>
        <TrPill map={TR_STATUS} k="delivered"/>
        <span style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--link)'}}>{open?'Hide translation':'View translation'}</span>
      </button>
      {open && (
        <div style={{marginTop:'var(--space-2)',padding:'var(--space-3) var(--space-3-5)',borderRadius:9,background:'var(--success-subtle)',border:'1px solid #BBF7D0'}}>
          <div style={{fontSize:'var(--text-sm)',lineHeight:1.55,color:'var(--foreground)'}}>{req.translation}</div>
          {req.translatorNote && <div style={{fontSize:'var(--text-xs)',color:'var(--secondary-foreground)',marginTop:'var(--space-1-5)'}}><b style={{fontWeight:'var(--weight-semibold)'}}>Translator note:</b> {req.translatorNote}</div>}
          <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1-5)'}}>Translated by {req.translator||'Translator'} · {req.id}</div>
        </div>
      )}
    </div>
  );
}

// ---------- translator: queue (dashboard) + workspace ----------
function TranslatorQueue({flash}){
  const list = useTranslations();
  const [openId,setOpenId] = React.useState(null);
  const groups = [
    {id:'new', title:'New requests', items:list.filter(r=>r.status==='new')},
    {id:'in_progress', title:'In progress', items:list.filter(r=>r.status==='in_progress')},
    {id:'delivered', title:'Delivered', items:list.filter(r=>r.status==='delivered')},
  ];
  const stats = [
    {label:'New requests', value:groups[0].items.length},
    {label:'In progress', value:groups[1].items.length},
    {label:'Flash priority', value:list.filter(r=>r.status!=='delivered'&&r.priority==='flash').length, danger:true},
    {label:'Delivered', value:groups[2].items.length},
  ];
  const cur = list.find(r=>r.id===openId);
  return (
    <div style={{display:'flex',flexDirection:'column',gap:'var(--space-5)',marginBottom:'var(--space-5)'}}>
      <div className="card card-pad">
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',marginBottom:'var(--space-4)'}}>
          <span style={{width:34,height:34,borderRadius:9,background:'var(--primary-tint)',color:'var(--primary)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name="translate" size={18}/></span>
          <div>
            <div className="card-title">Translation queue</div>
            <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:1}}>Foreign-language material sent by investigators · into English</div>
          </div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)'}}>
          {stats.map((k,i)=>(
            <div key={k.label} style={{borderLeft:i?'1px solid var(--border)':'0',padding:i?'2px 18px':'2px 18px 2px 2px'}}>
              <div style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-medium)',color:'var(--secondary-foreground)'}}>{k.label}</div>
              <div style={{fontSize:'var(--text-2xl)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.03em',lineHeight:1,marginTop:'var(--space-2)',color:k.danger&&k.value?'var(--destructive)':'var(--foreground)'}}>{k.value}</div>
            </div>
          ))}
        </div>
      </div>

      {groups.map(g=>(
        <div key={g.id} className="card" style={{padding:0,overflow:'hidden'}}>
          <div style={{padding:'var(--space-3-5) var(--space-5)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
            <span className="eyebrow">{g.title}</span>
            <span className="muted" style={{fontSize:'var(--text-xs)'}}>{g.items.length}</span>
          </div>
          {g.items.length===0 && <div className="muted" style={{padding:'var(--space-4) var(--space-5)',fontSize:'var(--text-sm)'}}>Nothing here.</div>}
          {g.items.map((r,i)=>(
            <button key={r.id} onClick={()=>setOpenId(r.id)}
              style={{display:'flex',alignItems:'center',gap:'var(--space-3-5)',width:'100%',textAlign:'left',padding:'var(--space-3-5) var(--space-5)',border:0,borderTop:i?'1px solid var(--border)':0,background:'transparent',cursor:'pointer',fontFamily:'inherit'}}
              onMouseEnter={e=>e.currentTarget.style.background='var(--background)'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
              <div style={{flex:1,minWidth:0}}>
                <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',flexWrap:'wrap'}}>
                  <span style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{r.title}</span>
                  <TrLang lang={r.lang}/>
                  {r.status!=='delivered' && <TrPill map={TR_PRIORITY} k={r.priority}/>}
                </div>
                <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1)'}}>{r.kind} · from {r.from} · Case {r.caseId} · {r.id}</div>
              </div>
              <div style={{textAlign:'right',flex:'none'}}>
                <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{r.status==='delivered'?'Delivered':'Due '+r.due}</div>
                <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>Requested {r.requested}</div>
              </div>
              <Icon name="chevron_right" size={16} style={{color:'var(--muted-foreground)',flex:'none'}}/>
            </button>
          ))}
        </div>
      ))}
      {cur && <TranslateWorkspace req={cur} onClose={()=>setOpenId(null)} flash={flash}/>}
    </div>
  );
}

function TranslateWorkspace({req, onClose, flash}){
  const [text,setText] = React.useState(req.translation||req.draft||'');
  const [tnote,setTnote] = React.useState(req.translatorNote||'');
  const done = req.status==='delivered';
  function start(){ trUpdate(req.id,{status:'in_progress'}); }
  function saveDraft(){ trUpdate(req.id,{status:'in_progress', draft:text, translatorNote:tnote}); flash&&flash('Draft saved'); }
  function deliver(){
    trUpdate(req.id,{status:'delivered', translation:text.trim(), translatorNote:tnote.trim(), translator:'Tyler C.', due:'Delivered just now'});
    flash&&flash('Translation delivered to '+req.from); onClose();
  }
  return (
    <Dialog side="right" size={980} labelledBy="tr-ws-title" onClose={onClose}>
        <div style={{padding:'var(--space-4) var(--space-5)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'var(--space-3)'}}>
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',flexWrap:'wrap'}}>
              <span id="tr-ws-title" style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em'}}>{req.title}</span>
              <TrPill map={TR_STATUS} k={req.status}/>
              {!done && <TrPill map={TR_PRIORITY} k={req.priority}/>}
            </div>
            <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>{req.id} · {req.kind} · from {req.from} · Case {req.caseId} · {done?req.due:'due '+req.due}</div>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close"><Icon name="x" size={17}/></button>
        </div>

        {req.note && (
          <div style={{margin:'var(--space-3-5) var(--space-5) 0',padding:'var(--space-2-5) var(--space-3-5)',borderRadius:9,background:'var(--accent-subtle)',fontSize:'var(--text-sm)',color:'var(--foreground)',display:'flex',gap:'var(--space-2-5)'}}>
            <Icon name="comment" size={16} style={{color:'var(--accent)',flex:'none',marginTop:1}}/>
            <span><b style={{fontWeight:'var(--weight-semibold)'}}>{req.from}:</b> {req.note}</span>
          </div>
        )}

        <div style={{flex:1,minHeight:0,display:'grid',gridTemplateColumns:'1fr 1fr',gap:'var(--space-4)',padding:'var(--space-4) var(--space-5)',overflow:'auto'}}>
          <div>
            <div className="field-label">Original · {req.lang}</div>
            <div style={{padding:'var(--space-3-5) var(--space-4)',borderRadius:10,background:'var(--background)',border:'1px solid var(--border)',minHeight:200}}>
              <TrText lang={req.lang}>{req.text}</TrText>
            </div>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-3-5)'}}>
            <div>
              <label htmlFor="tr-out" className="field-label">Translation · English</label>
              <textarea id="tr-out" value={text} onChange={e=>setText(e.target.value)} readOnly={done||req.status==='new'} rows={8}
                placeholder={req.status==='new'?'Start translating to begin…':'Type the English translation'}
                style={{width:'100%',minHeight:200,borderRadius:10,border:'1px solid var(--border-strong)',padding:'var(--space-3) var(--space-3-5)',fontSize:'var(--text-base)',lineHeight:1.65,fontFamily:'inherit',resize:'vertical',background:done?'var(--background)':'#fff'}}/>
            </div>
            <div>
              <label htmlFor="tr-tnote" className="field-label">Note for {req.from} <span style={{fontWeight:'var(--weight-medium)',color:'var(--muted-foreground)'}}>(optional)</span></label>
              <textarea id="tr-tnote" value={tnote} onChange={e=>setTnote(e.target.value)} readOnly={done} rows={2}
                placeholder="Dialect, slang, uncertain words, anything that changes the meaning"
                style={{width:'100%',borderRadius:8,border:'1px solid var(--border-strong)',padding:'var(--space-2-5) var(--space-3)',fontSize:'var(--text-base)',fontFamily:'inherit',resize:'vertical',lineHeight:1.5,background:done?'var(--background)':'#fff'}}/>
            </div>
            <button className="btn btn-ghost btn-sm" style={{alignSelf:'flex-start'}} onClick={()=>window.__setPage&&window.__setPage('termbase')}>
              <Icon name="book" size={14}/>Check the term base
            </button>
          </div>
        </div>

        <div style={{padding:'var(--space-3-5) var(--space-5)',borderTop:'1px solid var(--border)',display:'flex',alignItems:'center',gap:'var(--space-2-5)',background:'var(--background)'}}>
          {done
            ? <span className="muted" style={{fontSize:'var(--text-xs)'}}>Delivered to {req.from}. It now shows on the original record.</span>
            : <span className="muted" style={{fontSize:'var(--text-xs)'}}>Delivering sends the translation back to {req.from} and attaches it to the original record.</span>}
          <div style={{flex:1}}></div>
          {req.status==='new' && <button className="btn btn-primary" onClick={start}><Icon name="pen" size={15}/>Start translating</button>}
          {req.status==='in_progress' && <>
            <button className="btn btn-secondary" onClick={saveDraft}>Save draft</button>
            <button className="btn btn-primary" onClick={deliver} disabled={!text.trim()}><Icon name="send" size={15}/>Deliver translation</button>
          </>}
          {done && <button className="btn btn-secondary" onClick={onClose}>Close</button>}
        </div>
      </Dialog>
  );
}

Object.assign(window, { TR_TYPES, TR_PRIORITY, TR_STATUS, TR_LANGS, trAll, trForSource, trAdd, trUpdate, useTranslations,
  TrPill, TrLang, TrText, SendToTranslatorModal, TrSourceStatus, TranslatorQueue, TranslateWorkspace });
