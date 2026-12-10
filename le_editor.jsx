// le_editor.jsx — one linguist's task: preview → accept → segment editor → QC review (D-058)
// Opened from the LE queue (Preview, Continue, Review) with window.__leWork(requestId, taskN).
// Documents and email: paragraph segments by page. Audio, video and voice notes: ~8-second cues with a player.
// Each segment carries its own machine translation and a confidence score; "Copy" puts it in the target box.
// (Planned: a setting that auto-fills targets when confidence is 85% or higher.)

const LE_SEG_BANK = {
  Spanish:[['Condiciones de pago','Payment terms'],['El pago vence a los treinta días de la fecha de la factura.','Payment is due thirty days from the invoice date.'],
    ['Los pagos atrasados estarán sujetos al tipo de interés especificado en la Sección 7.','Late payments will be subject to the interest rate specified in Section 7.'],
    ['El comité revisó los riesgos identificados en la auditoría.','The committee reviewed the risks identified in the audit.'],
    ['La transferencia se realizará a la cuenta de Helios en Chipre.','The transfer will be made to the Helios account in Cyprus.'],
    ['Cada parte cumplirá sus obligaciones de buena fe.','Each party shall perform its obligations in good faith.']],
  French:[['Conditions générales','General terms'],['Le virement trimestriel sera effectué vendredi.','The quarterly transfer will be made on Friday.'],
    ['Merci de confirmer le montant avant 17 heures.','Please confirm the amount before 5 p.m.'],
    ['Le bureau de Lyon a validé les instructions de virement.','The Lyon office approved the wire instructions.'],
    ['Aucune copie signée n’a été conservée.','No signed copy was kept.'],['Le conseil se réunira le 14 décembre.','The board will meet on 14 December.']],
  German:[['Allgemeine Bedingungen','General conditions'],['Die Zahlung ist innerhalb von dreißig Tagen fällig.','Payment is due within thirty days.'],
    ['Der Geschäftsführer hat die Überweisung genehmigt.','The managing director approved the transfer.'],
    ['Bitte rufen Sie mich vor Freitag zurück.','Please call me back before Friday.'],
    ['Die Gesellschaft wurde 2019 im Handelsregister eingetragen.','The company was entered in the commercial register in 2019.'],['Die Unterlagen liegen in Frankfurt.','The documents are in Frankfurt.']],
  Arabic:[['تعليمات الدفع','Payment instructions'],['سيصل الشحن إلى بورسعيد يوم الخميس.','The shipment will arrive in Port Said on Thursday.'],
    ['لا تذكر اسم الشركة على الهاتف.','Don’t mention the company name on the phone.'],['الدفعة الثانية جاهزة.','The second payment is ready.'],
    ['تواصل مع الوسيط بعد الظهر.','Contact the broker in the afternoon.'],['المستندات عند المحامي.','The documents are with the lawyer.']],
  Russian:[['Устав компании','Company charter'],['Акционеры утвердили изменения в уставе.','The shareholders approved the changes to the charter.'],
    ['Совет директоров состоит из трёх человек.','The board of directors has three members.'],['Перевод был отправлен из Кипра.','The transfer was sent from Cyprus.'],
    ['Документы подписаны в Москве.','The documents were signed in Moscow.'],['Срок полномочий — пять лет.','The term of office is five years.']],
  Turkish:[['Sesli not','Voice note'],['Kargo yarın limana varacak.','The cargo will arrive at the port tomorrow.'],
    ['Parayı ikinci hesaba gönder.','Send the money to the second account.'],['Gümrükte sorun çıkmasın.','Make sure there’s no trouble at customs.'],
    ['Akşam seni ararım.','I’ll call you in the evening.'],['Belgeleri Demir’e ver.','Give the documents to Demir.']],
};
const LE_MEDIA_KINDS = ['Audio','Video','Voice note'];
// image regions: where each piece of text sits on the picture (percent boxes)
const LE_REGIONS = [{label:'Title', box:[8,6,84,12]},{label:'Header', box:[8,22,60,8]},{label:'Sign', box:[56,38,36,22]},{label:'Caption', box:[8,66,52,10]},{label:'Footer note', box:[8,84,84,8]}];
const LE_AUTOFILL_AT = 85;   // auto-fill confidence threshold (D-061)
const LE_AUTOFILL_KEY = 'imin_le_autofill';
const LE_RTL = {Arabic:true};
const leHash = s=>{ let h=0; for(const c of String(s)) h=(h*31+c.charCodeAt(0))|0; return Math.abs(h); };
const leClockShort = s=>{ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };

// the task's segments: made once, then kept on the task
function leMakeSegs(item, t){
  const bank = LE_SEG_BANK[item.lang] || LE_SEG_BANK.Spanish;
  const media = LE_MEDIA_KINDS.includes(item.kind);
  const unitType = leUnits(item).type;
  const out = [];
  if(unitType==='regions'){
    for(let k=t.start||0; k<Math.min(t.end||5, LE_REGIONS.length); k++){ const p = bank[k%bank.length];
      out.push({id:'r'+k, region:LE_REGIONS[k].label, box:LE_REGIONS[k].box, src:p[0], mt:p[1], conf:62+leHash(item.id+t.n+k)%36, target:'', status:'todo'}); }
    return out;
  }
  if(unitType==='messages'){
    const first = t.start||0, last = Math.min(t.end||1, first+30);
    for(let m=first, k=0; m<last; m++, k++){ const p = bank[(k+1)%bank.length];
      out.push({id:'m'+k, msg:m+1, src:p[0], mt:p[1], conf:62+leHash(item.id+t.n+k)%36, target:'', status:'todo'}); }
    return out;
  }
  if(media){
    const step = 8, start = t.start||0, end = Math.min(t.end||60, start+step*30);
    for(let s=start, k=0; s<end; s+=step, k++){ const p = bank[k%bank.length];
      out.push({id:'c'+k, at:s, to:Math.min(end,s+step), page:null, src:p[0], mt:p[1], conf:62+leHash(item.id+t.n+k)%36, target:'', status:'todo'}); }
  } else {
    const first = (t.start||0)+1, last = Math.min(t.end||1, first+9);
    let k=0;
    for(let pg=first; pg<=last; pg++) for(let j=0;j<3;j++,k++){ const p = bank[(k + (pg===first&&j===0?0:1))%bank.length];
      out.push({id:'s'+k, page:pg, heading:j===0 && pg===first, src:p[0], mt:p[1], conf:62+leHash(item.id+t.n+k)%36, target:'', status:'todo'}); }
  }
  return out;
}
const leSegWords = s=>(s.trim()?s.trim().split(/\s+/).length:0);
// fill empty to-do segments the machine is sure about (marked so turning auto-fill off can undo it)
function leAutofill(list){ return list.map(s=>s.status==='todo' && !s.target && s.conf>=LE_AUTOFILL_AT ? {...s, target:s.mt, status:'draft', auto:true} : s); }
function leUnfill(list){ return list.map(s=>s.auto && s.status==='draft' && s.target===s.mt ? {...s, target:'', status:'todo', auto:false} : s); }
// word-level diff: what the translator changed from the machine translation
function leDiff(a, b){
  const x = a.split(/(\s+)/).filter(Boolean), y = b.split(/(\s+)/).filter(Boolean);
  const m = x.length, n = y.length, L = Array.from({length:m+1},()=>new Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--) for(let j=n-1;j>=0;j--) L[i][j] = x[i]===y[j] ? L[i+1][j+1]+1 : Math.max(L[i+1][j], L[i][j+1]);
  const out = []; let i=0, j=0;
  while(i<m && j<n){ if(x[i]===y[j]){ out.push(['=',x[i]]); i++; j++; } else if(L[i+1][j]>=L[i][j+1]) out.push(['-',x[i++]]); else out.push(['+',y[j++]]); }
  while(i<m) out.push(['-',x[i++]]); while(j<n) out.push(['+',y[j++]]);
  return out;
}
function LeDiff({mt, target}){
  if(!target.trim()) return <span className="muted">Not translated yet.</span>;
  if(target.trim()===mt.trim()) return <span className="muted">Same as the machine translation.</span>;
  return <span>{leDiff(mt, target).map(([op, w], k)=> op==='=' ? w : /^\s+$/.test(w) ? null : op==='+' ? <ins key={k} className="lew-ins">{w}</ins> : <del key={k} className="lew-del">{w}</del>)}</span>;
}

function LeTaskWork({item, n, role, onBack, flash, backLabel}){
  const backTo = backLabel || 'Back to queue';
  const t = item.tasks.find(x=>x.n===n);
  const media = LE_MEDIA_KINDS.includes(item.kind);
  const ut = leUnits(item).type;
  const image = ut==='regions', msgs = ut==='messages';
  const unit = media ? 'cue' : image ? 'region' : msgs ? 'message' : 'segment';
  const segFail = item.segFail && t && !t.segOk && !t.free;
  const free = t && t.free;
  const translatorView = role==='translator';
  const mineToTranslate = t && t.assignee===LE_ME && t.stage==='translation';
  const preview = t && mineToTranslate && !t.started && !(t.progress>0);   // anyone accepting their own task previews first
  const canReview = t && t.stage==='qc' && (!translatorView || t.qc===LE_ME);
  const [autofill,setAutofillState] = React.useState(()=>{ try{ return localStorage.getItem(LE_AUTOFILL_KEY)!=='0'; }catch(e){ return true; } });
  const [segs,setSegs] = React.useState(()=>{ if(!t) return []; if(t.segs) return t.segs;
    let base = leMakeSegs(item, t);
    // a task that already had progress before segments were stored: its earlier share counts as confirmed
    const k = Math.round(base.length*(t.progress||0)/100); base = base.map((s,i)=>i<k ? {...s, target:s.mt, status:'confirmed'} : s);
    return autofill ? leAutofill(base) : base; });
  const [commenting,setCommenting] = React.useState(false);
  const [comment,setComment] = React.useState('');
  const [freeText,setFreeText] = React.useState(()=> t && t.freeText || '');
  const [active,setActive] = React.useState(0);
  const [filter,setFilter] = React.useState('all');
  const [side,setSide] = React.useState(true);
  const [sideTab,setSideTab] = React.useState('terms');
  const [srcTab,setSrcTab] = React.useState('original');
  const [reviewEdit,setReviewEdit] = React.useState(false);
  const [returning,setReturning] = React.useState(false);
  const [retNote,setRetNote] = React.useState('');
  const [stopping,setStopping] = React.useState(false);
  const [stopWhy,setStopWhy] = React.useState('');
  const [playing,setPlaying] = React.useState(false);
  const canEdit = (mineToTranslate && !preview) || (canReview && reviewEdit);
  const canComment = (mineToTranslate && !preview) || canReview;
  function setAutofill(on){ setAutofillState(on); try{ localStorage.setItem(LE_AUTOFILL_KEY, on?'1':'0'); }catch(e){}
    if(mineToTranslate){ setSegs(ss=>{ const nx = on ? leAutofill(ss) : leUnfill(ss); persist(nx); return nx; }); } }
  function bulk(kind){
    setSegs(ss=>{ let c=0; const nx = ss.map(s=>{
      if(kind==='copy' && s.status==='todo' && !s.target){ c++; return {...s, target:s.mt, status:'draft'}; }
      if(kind==='confirm' && s.status==='draft' && s.target.trim()){ c++; return {...s, status:'confirmed'}; }
      return s; });
      persist(nx); flash && flash(c ? (kind==='copy' ? 'Copied the machine translation into '+c+' '+unit+(c===1?'':'s') : 'Confirmed '+c+' draft'+(c===1?'':'s')) : 'Nothing to change'); return nx; });
  }
  function addComment(i){ const txt = comment.trim(); if(!txt) return; change(i, {comments:[...(segs[i].comments||[]), {by:LE_ME, text:txt, t:Date.now()}]}); setComment(''); }
  const dirty = React.useRef(false), saveT = React.useRef(null);
  const segsRef = React.useRef(segs), itemRef = React.useRef(item);   // the latest, for saves that run after a render
  segsRef.current = segs; itemRef.current = item;
  const listRef = React.useRef(null);

  // save to the task (debounced) — progress is the share confirmed
  function persist(next){
    dirty.current = true; clearTimeout(saveT.current);
    saveT.current = setTimeout(()=>flush(next), 500);
  }
  function flush(next){
    if(!dirty.current) return; dirty.current=false;
    const list = next || segsRef.current, done = list.filter(s=>s.status==='confirmed').length;
    leTaskUpdate(itemRef.current, n, {segs:list, progress:Math.round(done/list.length*100)}, null);
  }
  React.useEffect(()=>()=>{ clearTimeout(saveT.current); if(dirty.current) flush(); },[]);
  // the QC reviewer opening the review counts as starting it (My team: Assigned → In work)
  React.useEffect(()=>{ if(t && t.stage==='qc' && t.qc===LE_ME && !t.qcStarted) leTaskUpdate(item, n, {qcStarted:true}, null); },[]);
  function change(i, patch){ setSegs(ss=>{ const nx = ss.map((s,k)=>k===i?{...s,...patch}:s); persist(nx); return nx; }); }
  function setTarget(i, v){ change(i, {target:v, status: v.trim() ? 'draft' : 'todo'}); }
  function confirm(i){ if(!segs[i] || !segs[i].target.trim()) return; change(i, {status:'confirmed'}); go(i+1); }
  function go(i){ const max = segs.length-1; setActive(Math.max(0, Math.min(max, i))); setCommenting(false); setComment(''); }
  React.useEffect(()=>{ const el = listRef.current && listRef.current.querySelector('[data-active="1"]'); el && el.scrollIntoView({block:'nearest', behavior:'smooth'}); },[active]);

  if(!t) return <div className="page" style={{paddingTop:'var(--space-8)'}}><div className="card"><EmptyState icon="file" title="This task isn’t here any more"
    action={<button className="btn btn-secondary" onClick={onBack}><Icon name="chevron_left" size={15}/>{backTo}</button>}/></div></div>;

  const done = segs.filter(s=>s.status==='confirmed').length, drafts = segs.filter(s=>s.status==='draft').length, todo = segs.length-done-drafts;
  const shown = segs.map((s,i)=>[s,i]).filter(([s])=>filter==='all' || s.status===filter);
  const terms = (typeof LE_GLOSS!=='undefined' && LE_GLOSS[item.lang]) || [];
  const termsIn = src=>terms.filter(x=>src.toLowerCase().includes(x.src.toLowerCase()));
  const scope = leRange(item, t.start, t.end);
  const multi = item.tasks.length>1;
  const qcName = t.qc && LE_TEAM_BY_ID[t.qc] ? LE_TEAM_BY_ID[t.qc].name : null;
  const assigneeName = t.assignee && LE_TEAM_BY_ID[t.assignee] ? LE_TEAM_BY_ID[t.assignee].name : '—';
  const due = leDue(item);
  const log = what=>[...(item.history||[]), {t:Date.now(), who:LE_ME, what}];
  const needFmt = item.formatting!=='none';

  function retrySeg(){ const tries = (t.segTries||0)+1;
    if(tries<2){ leTaskUpdate(item, n, {segTries:tries}, null); flash&&flash('Still couldn’t split it. Try once more, or translate without segments.'); }
    else { leTaskUpdate(item, n, {segTries:tries, segOk:true}, 'Segmented on retry'); flash&&flash('Split into '+segs.length+' '+unit+'s'); } }
  function goFree(on){ leTaskUpdate(item, n, {free:on, freeText}, on?'Switched to translating without segments':null); }
  function saveFree(v){ setFreeText(v); clearTimeout(saveT.current); saveT.current=setTimeout(()=>leTaskUpdate(itemRef.current, n, {freeText:v, progress:v.trim()?50:0}, null), 500); }
  function accept(){ leTaskUpdate(item, n, {started:true, startedAt:Date.now(), segs}, (multi?'Task '+n+' ':'')+'accepted by '+assigneeName); flash&&flash('Started · your clock is running'); }
  function submitQC(){ flush(segs); leTaskUpdate(item, n, {stage:'qc', segs, progress:100, qcNote:null, submittedAt:Date.now()}, (multi?'Task '+n+' ':'')+'submitted for QC'); flash&&flash('Sent to QC'); onBack(); }
  function approve(){
    const next = needFmt ? 'format' : 'complete';
    leTaskUpdate(item, n, {stage:next, segs, ...(next==='complete'?{completedAt:Date.now()}:{})}, (multi?'Task '+n+' ':'')+'passed QC'+(needFmt?' · to formatting':' · complete'));
    flash&&flash(needFmt?'Approved · sent to formatting':'Approved · complete'); onBack();
  }
  function sendBack(){
    leTaskUpdate(item, n, {stage:'translation', qcNote:{text:retNote.trim(), by:LE_ME, at:Date.now()}, segs}, (multi?'Task '+n+' ':'')+'returned to the translator');
    setReturning(false); flash&&flash('Returned to '+assigneeName); onBack();
  }
  function stop(){ leUpdate(item, {hold:'stopped', heldAt:Date.now(), heldBy:LE_ME, holdReason:stopWhy.trim(), history:log('Stopped · '+stopWhy.trim())}); setStopping(false); flash&&flash('Work stopped · moved to Archive'); onBack(); }

  // keyboard: ⌘/Ctrl+Enter confirms, Alt+↑/↓ moves
  function keys(e){
    if((e.metaKey||e.ctrlKey) && e.key==='Enter'){ e.preventDefault(); if(canEdit) confirm(active); }
    else if(e.altKey && e.key==='ArrowDown'){ e.preventDefault(); go(active+1); }
    else if(e.altKey && e.key==='ArrowUp'){ e.preventDefault(); go(active-1); }
  }

  const header = (
    <div className="tg-jhead">
      <button className="btn btn-secondary btn-icon" aria-label={backTo} title={backTo} onClick={()=>{ flush(); onBack(); }}><Icon name="arrow_left" size={17}/></button>
      <div style={{minWidth:0,flex:1}}>
        <nav aria-label="Breadcrumb"><ol className="tg-crumbs">
          <li><button className="crumb" onClick={()=>{ flush(); onBack(); }}>Language Exploitation</button></li><Icon name="chevron_right" size={12}/>
          <li><span>{item.id}</span></li>{multi && <><Icon name="chevron_right" size={12}/><li aria-current="page" style={{color:'var(--foreground)',fontWeight:'var(--weight-medium)'}}>Task {n} · {scope}</li></>}
        </ol></nav>
        <h1 className="t-display t-page" style={{margin:'var(--space-1) 0 0',display:'flex',minWidth:0}}><LeFileName name={item.title}/></h1>
      </div>
      <LeTaskStatus t={t}/>
      {preview && <button className="btn btn-primary" onClick={accept}><Icon name="check" size={15}/>Accept and start</button>}
      {mineToTranslate && !preview && !segFail && (free
        ? <button className="btn btn-primary" disabled={!freeText.trim()} onClick={()=>{ leTaskUpdate(item, n, {stage:'qc', freeText, progress:100, qcNote:null, submittedAt:Date.now()}, (multi?'Task '+n+' ':'')+'submitted for QC'); flash&&flash('Sent to QC'); onBack(); }}><Icon name="send" size={15}/>Submit for QC</button>
        : <button className="btn btn-primary" aria-disabled={done<segs.length||undefined}
        title={done<segs.length ? (segs.length-done)+' '+unit+(segs.length-done===1?'':'s')+' still to confirm' : 'Send this task to QC'}
        onClick={()=>{ if(done<segs.length){ setFilter('all'); go(segs.findIndex(s=>s.status!=='confirmed')); return; } submitQC(); }}><Icon name="send" size={15}/>Submit for QC</button>)}
      {canReview && <React.Fragment>
        <button className="btn btn-secondary" onClick={()=>setReturning(true)}><Icon name="undo" size={15}/>Return to translator</button>
        <button className="btn btn-primary" onClick={approve}><Icon name="check" size={15}/>Approve QC</button>
      </React.Fragment>}
      {!translatorView && ['translation','qc','format'].includes(t.stage) && (t.started || t.stage!=='translation') &&
        <Menu label="More task actions" width={220} align="end" trigger={({props})=><button {...props} className="btn btn-ghost btn-icon" aria-label="More task actions"><Icon name="dots-vertical" size={16}/></button>}
          items={[{icon:'x', label:'Stop work…', danger:true, onSelect:()=>setStopping(true)}]}/>}
    </div>
  );

  // ---- preview: look first, then accept ----
  if(preview){
    const rx = {id:item.id, title:item.title, lang:item.lang, snippet:item.text, machine:item.machine||'Machine translation unavailable for this file.', human:null, who:item.who||'lena',
      path:['Case '+item.caseId, item.kind], time:leAgo(item.createdAt), size:leTotalLabel(item), type:'documents'};
    return (
      <div className="lew">
        {header}
        <div className="lew-preview">
          <aside className="lew-preview__left">
            <div className="lew-callout">
              <div className="lew-callout__eyebrow">Assigned to you · not started</div>
              <div className="lew-callout__title">{scope}</div>
              <div className="muted" style={{fontSize:'var(--text-xs)'}}>{segs.length} {unit}s · due {due.label.replace('Due ','').toLowerCase()}</div>
              {item.note && <div className="lew-note"><div className="lew-note__who">Note from {item.from}</div>{item.note}</div>}
              <div className="muted" style={{fontSize:'var(--text-sm)',lineHeight:1.5}}>Look through the file and the request first. The work, and your clock, starts when you accept.</div>
            </div>
            <LeTaskFacts item={item} t={t} scope={scope}/>
          </aside>
          <section className="lew-preview__file card">
            <div className="rpage__fhead"><div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',display:'flex',minWidth:0}}><LeFileName name={item.title}/></div>
              <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-0-5)'}}>Case {item.caseId} › {item.kind} · {leTotalLabel(item)}</div></div>
            <div style={{flex:1,display:'flex',minHeight:0}}><RxViewer key={rx.id} r={rx} q="" showDetails={false} setShowDetails={()=>{}} req={{status:'in_progress'}} plainOriginal noHuman/></div>
          </section>
        </div>
      </div>
    );
  }

  // ---- the editor ----
  const a = segs[active];
  const statusLine = t.stage==='qc' ? (canReview ? (reviewEdit ? 'Editing in QC. Your changes are saved to the task.' : 'In QC. Read through it, then approve or return it with a note.') : 'In QC with '+(qcName||'a reviewer')+'.')
    : t.stage==='format' ? 'Passed QC. Formatting is the last step.' : t.stage==='complete' ? 'Complete. This translation is delivered.'
    : !mineToTranslate ? 'With '+assigneeName+'. You’re viewing it.' : null;
  return (
    <div className="lew" onKeyDown={keys}>
      {header}
      {statusLine && <div className="lew-status" role="status"><Icon name="info" size={15}/>{statusLine}
        {canReview && <button className="btn btn-ghost" style={{marginLeft:'auto'}} onClick={()=>setReviewEdit(v=>!v)}><Icon name={reviewEdit?'eye':'pen'} size={14}/>{reviewEdit?'Stop editing':'Edit'}</button>}</div>}
      {t.qcNote && t.stage==='translation' && <div className="lew-feedback" role="status"><Icon name="undo" size={15}/><div><b>QC feedback from {(LE_TEAM_BY_ID[t.qcNote.by]||{name:'the reviewer'}).name}:</b> {t.qcNote.text}</div></div>}
      <div className={'lew-grid'+(side?'':' lew-grid--noside')}>
        {/* source */}
        <section className="lew-src" aria-label="Source">
          <div className="lew-bar">
            <SegControl size="sm" label="Source view" value={srcTab} onChange={setSrcTab} options={[['original','Original · '+item.lang],['machine','Machine translation']]}/>
            <span className="muted" style={{fontSize:'var(--text-xs)',marginLeft:'auto'}}>{scope}</span>
          </div>
          <div className="lew-src__body">
            {image ? (
              <div className="lew-image">
                <div className="lew-image__frame" role="img" aria-label={item.title}>
                  {segs.map((s,i)=><button key={s.id} className={'lew-region lew-region--'+s.status+(i===active?' is-on':'')}
                    style={{left:s.box[0]+'%', top:s.box[1]+'%', width:s.box[2]+'%', height:s.box[3]+'%'}} onClick={()=>go(i)} aria-label={s.region+', '+s.status}>
                    <span className="lew-region__tag">{s.region}</span></button>)}
                </div>
                {a && <div className="lew-caption" dir={srcTab==='original' && LE_RTL[item.lang]?'rtl':'ltr'}>{srcTab==='original'?a.src:a.mt}</div>}
              </div>
            ) : media ? (
              <div className="lew-media">
                <div className="lew-player">
                  <button className="btn btn-primary btn-icon" aria-label={playing?'Pause cue':'Play cue'} onClick={()=>setPlaying(p=>!p)} style={{borderRadius:'50%'}}><Icon name={playing?'pause':'play'} size={16}/></button>
                  <div className="lew-wave" aria-hidden="true">{Array.from({length:48},(_,i)=><span key={i} style={{height:8+((leHash(item.id+i)%28))}}/>)}</div>
                  <span className="muted" style={{fontSize:'var(--text-xs)',fontVariantNumeric:'tabular-nums'}}>{a?leClockShort(a.at)+' – '+leClockShort(a.to):''}</span>
                </div>
                {a && <div className="lew-caption" dir={srcTab==='original' && LE_RTL[item.lang]?'rtl':'ltr'}>{srcTab==='original'?a.src:a.mt}</div>}
                <div className="lew-cues" role="list" aria-label="Cues">{segs.map((s,i)=>(
                  <button key={s.id} role="listitem" className={'lew-cue lew-cue--'+s.status+(i===active?' is-on':'')} onClick={()=>go(i)} aria-label={'Cue '+(i+1)+', '+leClockShort(s.at)+', '+s.status}>{leClockShort(s.at)}</button>))}</div>
              </div>
            ) : msgs ? (
              <div className="lew-page">{segs.map((s,i)=>(
                <p key={s.id} className={'lew-para'+(i===active?' is-on':'')} dir={srcTab==='original' && LE_RTL[item.lang]?'rtl':'ltr'} onClick={()=>go(i)}>
                  <span className="lew-msgno">#{s.msg}</span> {srcTab==='original'?s.src:s.mt}</p>))}</div>
            ) : (
              [...new Set(segs.map(s=>s.page))].map(pg=>(
                <div key={pg} className="lew-page"><div className="lew-page__no">Page {pg}</div>
                  {segs.map((s,i)=>s.page===pg && (
                    <p key={s.id} className={'lew-para'+(s.heading?' lew-para--h':'')+(i===active?' is-on':'')} dir={srcTab==='original' && LE_RTL[item.lang]?'rtl':'ltr'}
                      onClick={()=>go(i)}>{srcTab==='original'?s.src:s.mt}</p>))}
                </div>))
            )}
          </div>
        </section>
        {/* workbench (or the can't-segment pane / free text) */}
        {segFail ? (
          <section className="lew-work" aria-label="Can’t segment">
            <div className="lew-fail">
              <span className="lew-fail__icon"><Icon name="alert" size={22}/></span>
              <h2>We couldn’t split this file into {unit}s</h2>
              <p className="muted">The export’s layout didn’t come through cleanly{t.segTries?' again':''}. You can try again, translate it as one block of text, or work from the original.</p>
              {mineToTranslate ? <div className="lew-fail__actions">
                <button className="btn btn-primary" onClick={retrySeg}><Icon name="sync" size={15}/>Retry segmentation</button>
                <button className="btn btn-secondary" onClick={()=>goFree(true)}><Icon name="text" size={15}/>Translate without segments</button>
                <button className="btn btn-secondary" onClick={()=>flash&&flash('Downloading '+item.title)}><Icon name="download" size={15}/>Download the original</button>
              </div> : <p className="muted">Only {assigneeName} can choose what to do.</p>}
            </div>
          </section>
        ) : free ? (
          <section className="lew-work" aria-label="Translation">
            <div className="lew-bar"><span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)'}}>Translating without segments</span>
              {mineToTranslate && <button className="btn btn-ghost" style={{marginLeft:'auto'}} onClick={()=>goFree(false)}><Icon name="sync" size={14}/>Try segmenting again</button>}</div>
            <div className="lew-list">
              <div className="tr-hint" role="note"><Icon name="info" size={16} style={{color:'var(--accent)',flex:'none',marginTop:1}}/><div>Term matching and segment-by-segment progress aren’t available in this mode.</div></div>
              <label htmlFor="lew-free" className="field-label">Translation into English</label>
              <textarea id="lew-free" className="tr-input tr-input--area" style={{minHeight:'50vh'}} value={freeText} readOnly={!canEdit} onChange={e=>saveFree(e.target.value)} placeholder="Type the whole translation here"/>
              <span className="muted" style={{fontSize:'var(--text-xs)'}}>{leSegWords(freeText)} words</span>
            </div>
          </section>
        ) : (
        <section className="lew-work" aria-label="Segments">
          <div className="lew-bar">
            <SegControl size="sm" label="Show" value={filter} onChange={setFilter}
              options={[['all','All',null,segs.length],['todo','To do',null,todo],['draft','Draft',null,drafts],['confirmed','Confirmed',null,done]]}/>
            <div className="lew-progress" title={done+' of '+segs.length+' confirmed'}>
              <span className="muted" style={{fontSize:'var(--text-xs)',whiteSpace:'nowrap'}}>{done} of {segs.length} confirmed</span>
              <span className="lew-progress__bar"><span style={{width:(done/segs.length*100)+'%'}}/></span>
            </div>
            {mineToTranslate && !preview && <label className="lew-auto" title={'Fill empty '+unit+'s from the machine translation when it’s at least '+LE_AUTOFILL_AT+'% confident. They stay drafts until you confirm.'}>
              <input type="checkbox" checked={autofill} onChange={e=>setAutofill(e.target.checked)}/>Auto-fill ≥{LE_AUTOFILL_AT}%</label>}
            {canEdit && <Menu label="Bulk actions" width={280} align="end" trigger={({props})=><button {...props} className="btn btn-ghost btn-icon" aria-label="Bulk actions" title="Bulk actions"><Icon name="dots-vertical" size={16}/></button>}
              items={[{icon:'copy', label:'Copy machine translation into empty '+unit+'s', description:todo+' to do', onSelect:()=>bulk('copy')},
                      {icon:'check', label:'Confirm all drafts', description:drafts+' draft'+(drafts===1?'':'s')+' · check them first', onSelect:()=>bulk('confirm')}]}/>}
            <button className="btn btn-ghost btn-icon" aria-label={side?'Hide side panel':'Show side panel'} title={side?'Hide side panel':'Show side panel'} aria-pressed={side} onClick={()=>setSide(v=>!v)}><Icon name="columns" size={16}/></button>
          </div>
          <div className="lew-list" ref={listRef}>
            {shown.length===0 && <EmptyState size="sm" title={'No '+(filter==='todo'?'to do':filter)+' '+unit+'s.'}/>}
            {shown.map(([s,i])=>{
              const on = i===active, st = {todo:'To do', draft:'Draft', confirmed:'Confirmed'}[s.status];
              if(!on) return (
                <button key={s.id} className={'lew-seg lew-seg--'+s.status} onClick={()=>go(i)}>
                  <span className="lew-seg__dot" aria-hidden="true"></span>
                  <span className="lew-seg__meta">{i+1} · {media?leClockShort(s.at):image?s.region:msgs?'message '+s.msg:'page '+s.page} · {st}{s.auto?' · auto-filled':''}{(s.comments||[]).length?' · '+s.comments.length+' comment'+(s.comments.length>1?'s':''):''}</span>
                  <span className="lew-seg__src" dir={LE_RTL[item.lang]?'rtl':'ltr'}>{s.src}</span>
                  {s.target && <span className="lew-seg__tgt">{s.target}</span>}
                </button>);
              const hits = termsIn(s.src);
              return (
                <div key={s.id} className="lew-seg lew-seg--active" data-active="1">
                  <div className="lew-seg__head">
                    <span className="lew-seg__pos">{media?'Cue':image?'Region':msgs?'Message':'Segment'} {i+1} of {segs.length} · {media?leClockShort(s.at)+'–'+leClockShort(s.to):image?s.region:msgs?'message '+s.msg:'page '+s.page+(s.heading?' · heading':'')}</span>
                    <span className="attr attr--sm">{st}{s.auto && s.status==='draft'?' · auto-filled':''}</span>
                    <span style={{marginLeft:'auto',display:'flex',gap:'var(--space-1)'}}>
                      <button className="btn btn-ghost btn-icon btn-sm" aria-label={'Previous '+unit} disabled={i===0} onClick={()=>go(i-1)}><Icon name="chevron_up" size={15}/></button>
                      <button className="btn btn-ghost btn-icon btn-sm" aria-label={'Next '+unit} disabled={i===segs.length-1} onClick={()=>go(i+1)}><Icon name="chevron_down" size={15}/></button></span>
                  </div>
                  <div className="lew-src-box" dir={LE_RTL[item.lang]?'rtl':'ltr'}><LeHl text={s.src} terms={hits}/></div>
                  {hits.length>0 && <div className="lew-terms"><span className="muted" style={{fontSize:'var(--text-xs)'}}>Terms</span>
                    {hits.map(h=><button key={h.src} className="chip" disabled={!canEdit} onClick={()=>setTarget(i, (s.target?s.target.replace(/\s*$/,' '):'')+h.tgt)} title={canEdit?'Insert “'+h.tgt+'”':undefined}>{h.src} → {h.tgt}</button>)}</div>}
                  <div className="lew-mt">
                    <div className="lew-mt__head"><span className="lew-mt__label">Machine translation</span>
                      <span className={'attr attr--sm'+(s.conf<75?' attr--tone':'')} style={s.conf<75?{color:'var(--warning-foreground)'}:undefined} title="How sure the machine is about this segment">{s.conf}% confidence</span>
                      {canEdit && <button className="btn btn-ghost lew-mt__copy" onClick={()=>setTarget(i, s.mt)}><Icon name="copy" size={14}/>Copy</button>}</div>
                    <div className="lew-mt__text">{s.mt}</div>
                  </div>
                  {canReview && !reviewEdit && <div className="lew-diff"><div className="lew-mt__label">Changes from the machine translation</div><LeDiff mt={s.mt} target={s.target}/></div>}
                  <label htmlFor={'lew-t-'+s.id} className="sr-only">Translation of {media?'cue':'segment'} {i+1}</label>
                  <textarea id={'lew-t-'+s.id} className="tr-input tr-input--area lew-target" rows={3} value={s.target} readOnly={!canEdit} autoFocus={canEdit}
                    onChange={e=>setTarget(i, e.target.value)} placeholder={canEdit?'Type the English, or copy the machine translation and edit it':'Not translated yet'}/>
                  {((s.comments||[]).length>0 || commenting) && <div className="lew-comments">
                    {(s.comments||[]).map((c,k)=><div key={k} className="lew-comment"><span className="lew-comment__who">{(LE_TEAM_BY_ID[c.by]||{name:c.by}).name} · {leAgo(c.t)}</span>{c.text}</div>)}
                    {commenting && canComment && <div className="lew-comment__add">
                      <input className="tr-input" autoFocus value={comment} onChange={e=>setComment(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); addComment(i); } if(e.key==='Escape') setCommenting(false); }}
                        placeholder={'Comment on this '+unit} aria-label={'Comment on this '+unit}/>
                      <button className="btn btn-secondary" disabled={!comment.trim()} onClick={()=>addComment(i)}><Icon name="send" size={15}/>Add</button></div>}
                  </div>}
                  <div className="lew-seg__foot">
                    <span className="muted" style={{fontSize:'var(--text-xs)'}}>{leSegWords(s.target)} words{canEdit?' · ⌘/Ctrl+Enter to confirm':''}</span>
                    {canComment && <button className="btn btn-ghost" onClick={()=>setCommenting(v=>!v)} aria-pressed={commenting}><Icon name="comment" size={14}/>Comment</button>}
                    {canEdit && <><button className="btn btn-ghost" style={{marginLeft:'auto'}} onClick={()=>go(i+1)}>Skip</button>
                      <button className="btn btn-primary" disabled={!s.target.trim()} onClick={()=>confirm(i)}><Icon name="check" size={15}/>{s.status==='confirmed'?'Re-confirm':'Confirm'} & next</button></>}
                  </div>
                </div>);
            })}
          </div>
        </section>)}
        {/* side panel */}
        {side && <aside className="lew-side" aria-label="Task panel">
          <div className="lew-bar"><SegControl size="sm" tabs label="Panel" value={sideTab} onChange={setSideTab}
            options={[['terms','Terms',null,terms.length],['request','Request'],['history','History',null,(item.history||[]).length]]}/></div>
          <div className="lew-side__body">
            {sideTab==='terms' && <LeTermPanel item={item} flash={flash}/>}
            {sideTab==='request' && <LeTaskFacts item={item} t={t} scope={scope}/>}
            {sideTab==='history' && ((item.history||[]).length ? <ul className="rhist">{item.history.slice().reverse().map((h,k)=><li key={k}><span>{h.what}</span><span className="muted">{leAgo(h.t)}</span></li>)}</ul>
              : <EmptyState size="sm" title="Nothing yet."/>)}
          </div>
        </aside>}
      </div>
      {returning && <Dialog onClose={()=>setReturning(false)} size="sm" labelledBy="lew-ret" dirty={!!retNote}>
        <div className="dlg-head"><div><div id="lew-ret" className="dlg-title">Return to {assigneeName}</div><div className="muted" style={{fontSize:'var(--text-sm)'}}>It goes back to translation with your note.</div></div>
          <button className="btn btn-ghost btn-icon" aria-label="Close" onClick={()=>setReturning(false)}><Icon name="x" size={17}/></button></div>
        <div style={{padding:'var(--space-4) var(--space-5)'}}><label htmlFor="lew-ret-t" className="field-label">What needs to change?</label>
          <textarea id="lew-ret-t" autoFocus rows={4} className="tr-input tr-input--area" value={retNote} onChange={e=>setRetNote(e.target.value)} placeholder="e.g. Segments 4–6 drop the amounts; keep account numbers exactly as written"/></div>
        <div className="dlg-foot"><button className="btn btn-ghost" onClick={()=>setReturning(false)}>Cancel</button>
          <button className="btn btn-primary" disabled={!retNote.trim()} onClick={sendBack}><Icon name="undo" size={15}/>Return to translator</button></div>
      </Dialog>}
      {stopping && <Dialog onClose={()=>setStopping(false)} size="sm" labelledBy="lew-stop" dirty={!!stopWhy}>
        <div className="dlg-head"><div><div id="lew-stop" className="dlg-title">Stop work on this request?</div><div className="muted" style={{fontSize:'var(--text-sm)'}}>It moves to the Archive as Stopped. The requester isn’t sent a translation.</div></div>
          <button className="btn btn-ghost btn-icon" aria-label="Close" onClick={()=>setStopping(false)}><Icon name="x" size={17}/></button></div>
        <div style={{padding:'var(--space-4) var(--space-5)'}}><label htmlFor="lew-stop-t" className="field-label">Reason</label>
          <textarea id="lew-stop-t" autoFocus rows={3} className="tr-input tr-input--area" value={stopWhy} onChange={e=>setStopWhy(e.target.value)} placeholder="e.g. The case was closed"/></div>
        <div className="dlg-foot"><button className="btn btn-ghost" onClick={()=>setStopping(false)}>Cancel</button>
          <button className="btn btn-danger" disabled={!stopWhy.trim()} onClick={stop}><Icon name="x" size={15}/>Stop work</button></div>
      </Dialog>}
    </div>
  );
}

// source text with term-base matches underlined
function LeHl({text, terms}){
  if(!terms.length) return text;
  const re = new RegExp('('+terms.map(x=>x.src.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  return text.split(re).map((p,i)=> i%2 ? <mark key={i} className="lew-term">{p}</mark> : p);
}
function LeTaskFacts({item, t, scope}){
  const who = id=>id && LE_TEAM_BY_ID[id] ? LE_TEAM_BY_ID[id].name : null;
  const rows = [['Request', item.id], ['Type', (TR_TYPES[item.rtype]||{}).label+' · '+item.kind], ['Language', leLangPair(item)], ['Scope', scope], ['Due', leDue(item).label],
    ['Priority', <TrPriority k={item.priority}/>], ['Formatting', item.formatting==='none'?'No formatting':'Exact match'], item.knowledge && ['Knowledge', item.knowledge],
    ['Translator', who(t.assignee)||'—'], ['QC reviewer', who(t.qc)||'Not assigned yet'], ['Requested by', item.from]].filter(Boolean);
  return (
    <div className="lew-facts">
      <dl className="tr-review__dl">{rows.map(([k,v])=><React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>
      {item.note && <div className="lew-note"><div className="lew-note__who">Note from {item.from}</div>{item.note}</div>}
    </div>
  );
}

Object.assign(window, {LeTaskWork});
