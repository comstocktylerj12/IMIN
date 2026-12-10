// transversion.jsx — Transversion tool: bring your own file, translate it (Google Translate),
// and turn handwriting into a digital document (OCR) formatted like the original.
// Prototype: conversion is simulated with realistic sample output.

const TV_LANGS = ['Arabic','Chinese (Simplified)','English','French','German','Italian','Japanese','Korean','Portuguese','Russian','Spanish','Turkish','Ukrainian'];
const TV_ACCEPT = {
  pdf:'PDF', docx:'Word', doc:'Word', txt:'Text', rtf:'Rich text',
  jpg:'Image', jpeg:'Image', png:'Image', tif:'Image', tiff:'Image', heic:'Image',
  mp3:'Audio', wav:'Audio', m4a:'Audio', ogg:'Audio', aac:'Audio', flac:'Audio',
  mp4:'Video', mov:'Video', webm:'Video', mkv:'Video', avi:'Video',
};
const TV_MAX = 25 * 1024 * 1024;           // documents and images
const TV_MAX_MEDIA = 500 * 1024 * 1024;    // audio and video
const TV_VERSIONS = {
  formatted:  {label:'Formatted document', desc:'Laid out like the original', icon:'file'},
  summary:    {label:'Summary', desc:'The key points, a few lines long', icon:'list'},
  unformatted:{label:'Unformatted text', desc:'Plain translated text, no layout', icon:'pen'},
};
function tvSize(b){ return b<1024*1024 ? Math.max(1,Math.round(b/1024))+' KB' : (b/1024/1024).toFixed(1)+' MB'; }
function tvExt(name){ const m=/\.([A-Za-z0-9]+)$/.exec(name||''); return m ? m[1].toLowerCase() : ''; }

// sample content: a handwritten note (images) or a typed contract (documents)
const TV_SAMPLES = {
  handwritten: {
    lang:'Spanish', pages:1,
    original:{date:'Marbella, 14 de octubre', greeting:'Querido Marc:', body:[
      'Las llaves de la villa están con la abogada, no con el guardia. No vuelvas a llamar al número de siempre.',
      'El segundo pago llega el viernes por la cuenta de Chipre — 98.000 €. Cuando esté, lo movemos a Helios.',
      'Quema esta nota.'], sign:'— E.'},
    formatted:{date:'Marbella, 14 October', greeting:'Dear Marc,', body:[
      'The keys to the villa are with the lawyer, not with the guard. Don’t call the usual number again.',
      'The second payment arrives on Friday through the Cyprus account — €98,000. Once it’s in, we’ll move it to Helios.',
      'Burn this note.'], sign:'— E.'},
    summary:['A note from “E.” to Marc, dated 14 October in Marbella.','Villa keys are with the lawyer; Marc should stop using the usual phone number.',
      'A second payment of €98,000 arrives Friday via a Cyprus account and will be moved to Helios.','The writer asks for the note to be destroyed.'],
    people:'Marc (the recipient), “E.” (the writer), an unnamed lawyer and a guard.',
    money:'One amount: €98,000, arriving Friday through a Cyprus account, then moved to Helios.',
  },
  document: {
    lang:'Spanish', pages:2,
    original:{title:'CONTRATO DE SERVICIOS', sub:'Entre Helios Holdings Ltd. y Aurelia Estates SL', clauses:[
      ['1. Objeto','Aurelia Estates SL prestará servicios de consultoría inmobiliaria a Helios Holdings Ltd.'],
      ['2. Pago','El pago se realizará a través de una cuenta en Chipre, en tres plazos.'],
      ['3. Renovación','Renovación automática salvo aviso con 90 días de antelación.']],
      table:[['Plazo','Fecha','Importe'],['1','15/11/2026','45.000 €'],['2','15/12/2026','98.000 €'],['3','15/01/2027','45.000 €']]},
    formatted:{title:'SERVICES AGREEMENT', sub:'Between Helios Holdings Ltd. and Aurelia Estates SL', clauses:[
      ['1. Purpose','Aurelia Estates SL will provide real-estate consulting services to Helios Holdings Ltd.'],
      ['2. Payment','Payment will be made through an account in Cyprus, in three instalments.'],
      ['3. Renewal','Renews automatically unless notice is given 90 days in advance.']],
      table:[['Instalment','Date','Amount'],['1','11/15/2026','€45,000'],['2','12/15/2026','€98,000'],['3','01/15/2027','€45,000']]},
    summary:['A services agreement between Helios Holdings Ltd. and Aurelia Estates SL for real-estate consulting.',
      'Payment goes through a Cyprus account in three instalments totalling €188,000.','The largest instalment, €98,000, is due 15 December 2026.','It renews automatically unless cancelled 90 days ahead.'],
    people:'Two companies: Helios Holdings Ltd. (the client) and Aurelia Estates SL (the provider). No individuals are named.',
    money:'Three instalments through a Cyprus account: €45,000 (15 Nov 2026), €98,000 (15 Dec 2026) and €45,000 (15 Jan 2027) — €188,000 in total.',
  },
};

// audio / video: a machine transcript with timestamps, translated line by line
TV_SAMPLES.media = {
  lang:'Spanish', duration:94,
  segments:[
    {t:0,  spk:'Speaker 1', src:'¿Me oyes? Estoy en el coche, la cobertura es mala.', en:'Can you hear me? I’m in the car, the signal is bad.'},
    {t:7,  spk:'Speaker 2', src:'Te oigo. ¿Ya hablaste con la abogada?', en:'I can hear you. Have you spoken to the lawyer yet?'},
    {t:13, spk:'Speaker 1', src:'Sí. Las llaves de la villa las tiene ella, no el guardia.', en:'Yes. She has the keys to the villa, not the guard.'},
    {t:21, spk:'Speaker 2', src:'Bien. ¿Y el segundo pago?', en:'Good. And the second payment?'},
    {t:26, spk:'Speaker 1', src:'Llega el viernes por la cuenta de Chipre. Noventa y ocho mil.', en:'It arrives Friday through the Cyprus account. Ninety-eight thousand.'},
    {t:36, spk:'Speaker 2', src:'Cuando entre, lo pasamos a Helios. No uses el número de siempre.', en:'Once it’s in, we move it to Helios. Don’t use the usual number.'},
    {t:47, spk:'Speaker 1', src:'Entendido. Te llamo desde el otro teléfono el jueves.', en:'Understood. I’ll call you from the other phone on Thursday.'},
    {t:55, spk:'Speaker 2', src:'Y borra este mensaje.', en:'And delete this message.'},
  ],
  summary:['A phone call between two speakers, about 1½ minutes long.','The villa keys are with the lawyer, not the guard.',
    'A second payment of €98,000 arrives Friday through a Cyprus account and will be moved to Helios.','Speaker 2 asks Speaker 1 to stop using the usual number and to delete the message; they plan to call from another phone on Thursday.'],
  people:'Two unnamed speakers, a lawyer (female) and a guard.',
  money:'One amount: €98,000, arriving Friday through a Cyprus account, then moved to Helios.',
};
function tvClock(sec){ sec=Math.max(0,Math.round(sec)); return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); }

// player: the real file when the browser can play it, otherwise a simulated bar for the sample
function TvPlayer({file, video, duration, time, setTime, playing, setPlaying, mediaRef}){
  const real = !!file.url;
  React.useEffect(()=>{
    if(real || !playing) return;
    const id = setInterval(()=>setTime(t=>{ if(t+1>=duration){ setPlaying(false); return duration; } return t+1; }), 1000);
    return ()=>clearInterval(id);
  },[playing, real]);
  if(real){
    const Tag = video ? 'video' : 'audio';
    return <Tag ref={mediaRef} src={file.url} controls onTimeUpdate={e=>setTime(e.currentTarget.currentTime)}
      style={{width:'100%',display:'block',borderRadius:8,background:video?'#000':undefined,maxHeight:video?260:undefined}}/>;
  }
  return (
    <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-2-5) var(--space-3)',background:'#fff',border:'1px solid var(--border)',borderRadius:10}}>
      <button className="btn btn-primary btn-icon btn-sm" aria-label={playing?'Pause':'Play'} onClick={()=>setPlaying(p=>!p)} style={{borderRadius:'50%'}}>
        {playing ? <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1" fill="currentColor"/><rect x="7" y="1.5" width="3" height="9" rx="1" fill="currentColor"/></svg>
                 : <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>}
      </button>
      <span style={{fontSize:'var(--text-xs)',fontVariantNumeric:'tabular-nums',color:'var(--secondary-foreground)',width:34}}>{tvClock(time)}</span>
      <input type="range" min={0} max={duration} value={time} onChange={e=>setTime(+e.target.value)} aria-label="Seek" style={{flex:1,accentColor:'var(--accent)'}}/>
      <span style={{fontSize:'var(--text-xs)',fontVariantNumeric:'tabular-nums',color:'var(--muted-foreground)',width:34,textAlign:'right'}}>{tvClock(duration)}</span>
    </div>
  );
}
// transcript lines; the line being played is highlighted, clicking a line jumps there
function TvTranscript({segments, field, time, onSeek, page}){
  const cur = segments.reduce((a,s,i)=> s.t<=time ? i : a, 0);
  const body = (
    <div style={{display:'flex',flexDirection:'column',gap:'var(--space-1)'}}>
      {segments.map((sg,i)=>(
        <button key={i} type="button" onClick={()=>onSeek && onSeek(sg.t)} aria-current={i===cur?'true':undefined}
          style={{display:'grid',gridTemplateColumns:'44px 1fr',gap:'var(--space-2-5)',textAlign:'left',padding:'var(--space-2) var(--space-2-5)',borderRadius:8,border:0,cursor:'pointer',fontFamily:'inherit',
            background:i===cur?'var(--accent-subtle)':'transparent'}}>
          <span style={{fontSize:'var(--text-xs)',color:i===cur?'var(--accent)':'var(--muted-foreground)',fontVariantNumeric:'tabular-nums',paddingTop:'var(--space-0-5)'}}>{tvClock(sg.t)}</span>
          <span><span style={{display:'block',fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)',color:'var(--secondary-foreground)'}}>{sg.spk}</span>
            <span style={{display:'block',fontSize:'var(--text-base)',lineHeight:1.6,color:'var(--foreground)'}}>{sg[field]}</span></span>
        </button>
      ))}
    </div>
  );
  return page ? <div className="card" style={{maxWidth:620,margin:'0 auto',padding:'var(--space-4)'}}>{body}</div> : body;
}

// ---------- share (a popover, so it doesn't stack a second modal on the tool) ----------
function TvShare({file, flash}){
  const [who,setWho] = React.useState([]);
  const [q,setQ] = React.useState('');
  const [inc,setInc] = React.useState({original:true, mt:true, summary:false});
  const [note,setNote] = React.useState('');
  const people = Object.values(PEOPLE).filter(p=>p.id!=='tyler');
  const hits = q.trim() ? people.filter(p=>!who.includes(p.id) && p.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0,5) : [];
  return (
    <Popover label="Share" width={360} align="end" trigger={({props})=><button {...props} className="btn btn-ghost btn-icon tv-rail__btn" disabled={!file}
      aria-label="Share" title={file?'Share':'Share · available once the translation is ready'}><Icon name="share-variant" size={18}/></button>}>
      {close=>(
        <div>
          <div style={{padding:'var(--space-3-5) var(--space-4) var(--space-2)'}}>
            <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)'}}>Share</div>
            <div className="muted" style={{fontSize:'var(--text-xs)'}}>{file ? file.name : ''}</div>
          </div>
          <div style={{padding:'var(--space-2) var(--space-4) var(--space-3)',display:'flex',flexDirection:'column',gap:'var(--space-3-5)'}}>
            <div>
              <label htmlFor="tv-share-who" className="field-label">People</label>
              {who.length>0 && <div style={{display:'flex',flexWrap:'wrap',gap:'var(--space-1-5)',marginBottom:'var(--space-2)'}}>
                {who.map(id=><span key={id} className="chip on">{PEOPLE[id].name}
                  <button type="button" className="chip__x" aria-label={'Remove '+PEOPLE[id].name} onClick={()=>setWho(w=>w.filter(x=>x!==id))}><Icon name="x" size={12}/></button></span>)}
              </div>}
              <input id="tv-share-who" data-autofocus className="tb-in" style={{height:34,fontSize:'var(--text-sm)'}} value={q} onChange={e=>setQ(e.target.value)} placeholder="Add a name"
                onKeyDown={e=>{ if(e.key==='Enter' && hits[0]){ e.preventDefault(); setWho(w=>[...w,hits[0].id]); setQ(''); } }}/>
              {hits.length>0 && <div role="listbox" aria-label="Matching people" style={{border:'1px solid var(--border)',borderRadius:8,marginTop:'var(--space-1)',padding:'var(--space-1)'}}>
                {hits.map(p=><button key={p.id} type="button" role="option" aria-selected="false" className="menu__item" onClick={()=>{ setWho(w=>[...w,p.id]); setQ(''); }}>
                  <Avatar id={p.id} size={22}/><span className="menu__text"><span className="menu__label">{p.name}</span></span><span className="menu__meta">{p.role}</span></button>)}
              </div>}
            </div>
            <fieldset style={{border:0,padding:0,margin:0}}>
              <legend className="field-label">Include</legend>
              {[['original','Original file'],['mt','Machine translation'],['summary','Summary']].map(([k,l])=>(
                <label key={k} style={{display:'flex',alignItems:'center',gap:'var(--space-2)',fontSize:'var(--text-sm)',padding:'var(--space-1) 0',cursor:'pointer'}}>
                  <input type="checkbox" checked={inc[k]} onChange={e=>setInc(x=>({...x,[k]:e.target.checked}))} style={{accentColor:'var(--accent)'}}/>{l}</label>))}
            </fieldset>
            <div>
              <label htmlFor="tv-share-note" className="field-label">Note <span style={{fontWeight:'var(--weight-regular)',color:'var(--muted-foreground)'}}>(optional)</span></label>
              <textarea id="tv-share-note" className="tb-in" rows={2} value={note} onChange={e=>setNote(e.target.value)} placeholder="Why you're sharing it" style={{fontSize:'var(--text-sm)',minHeight:56}}/>
            </div>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',padding:'var(--space-3) var(--space-4)',borderTop:'1px solid var(--border)',background:'var(--background)'}}>
            <button type="button" className="btn btn-ghost" onClick={()=>{ try{ navigator.clipboard.writeText(location.href.split('#')[0]+'#tv-'+encodeURIComponent(file.name)); }catch(e){} flash&&flash('Link copied'); close(); }}><Icon name="link" size={14}/>Copy link</button>
            <span style={{flex:1}}></span>
            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
            <button type="button" className="btn btn-primary" disabled={!who.length || !(inc.original||inc.mt||inc.summary)}
              onClick={()=>{ flash&&flash('Shared with '+who.map(id=>PEOPLE[id].name.split(' ')[0]).join(', ')); close(); }}><Icon name="share-variant" size={15}/>Share</button>
          </div>
        </div>
      )}
    </Popover>
  );
}

// ---------- the pages ----------
function TvPage({children, hand}){
  return (
    <div style={{background:'#fff',border:'1px solid var(--border)',borderRadius:4,boxShadow:'var(--shadow-sm)',padding:'var(--space-10) var(--space-12)',maxWidth:620,margin:'0 auto',minHeight:560,
      ...(hand?{backgroundImage:'repeating-linear-gradient(#fff 0 31px,#DCE6F2 31px 32px)',backgroundPosition:'0 52px',padding:'var(--space-12) var(--space-12) var(--space-10) var(--space-16)',
        boxShadow:'var(--shadow-sm), inset 46px 0 0 -44px #F4B4B4'}:{})}}>{children}</div>
  );
}
function TvHandwritten({d}){
  const hand = {fontFamily:"'Segoe Script','Bradley Hand','Comic Sans MS',cursive",fontSize:17,lineHeight:'32px',color:'#1E3A8A',transform:'rotate(-.3deg)'};
  return (
    <TvPage hand>
      <div style={{...hand,textAlign:'right'}}>{d.date}</div>
      <div style={hand}>{d.greeting}</div>
      {d.body.map((p,i)=><div key={i} style={{...hand,marginTop:0}}>{p}</div>)}
      <div style={{...hand,textAlign:'right'}}>{d.sign}</div>
    </TvPage>
  );
}
function TvLetter({d}){
  return (
    <TvPage>
      <div style={{textAlign:'right',fontSize:'var(--text-sm)',color:'var(--secondary-foreground)'}}>{d.date}</div>
      <p style={{fontSize:'var(--text-base)',margin:'var(--space-6) 0 var(--space-3)'}}>{d.greeting}</p>
      {d.body.map((p,i)=><p key={i} style={{fontSize:'var(--text-base)',lineHeight:1.7,margin:'0 0 var(--space-3)'}}>{p}</p>)}
      <p style={{fontSize:'var(--text-base)',textAlign:'right',marginTop:'var(--space-5)'}}>{d.sign}</p>
    </TvPage>
  );
}
function TvContract({d}){
  return (
    <TvPage>
      <div style={{textAlign:'center',fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'.06em'}}>{d.title}</div>
      <div style={{textAlign:'center',fontSize:'var(--text-sm)',color:'var(--secondary-foreground)',margin:'var(--space-1) 0 var(--space-6)'}}>{d.sub}</div>
      {d.clauses.map(([h,t])=>(<div key={h} style={{marginBottom:'var(--space-3-5)'}}><div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)'}}>{h}</div><div style={{fontSize:'var(--text-base)',lineHeight:1.65,marginTop:'var(--space-0-5)'}}>{t}</div></div>))}
      <table style={{width:'100%',borderCollapse:'collapse',marginTop:'var(--space-4)',fontSize:'var(--text-sm)'}}>
        <thead><tr>{d.table[0].map(h=><th key={h} style={{textAlign:'left',padding:'var(--space-2) var(--space-2-5)',borderBottom:'1.5px solid var(--foreground)',fontWeight:'var(--weight-semibold)'}}>{h}</th>)}</tr></thead>
        <tbody>{d.table.slice(1).map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j} style={{padding:'var(--space-2) var(--space-2-5)',borderBottom:'1px solid var(--border)'}}>{c}</td>)}</tr>)}</tbody>
      </table>
    </TvPage>
  );
}
// plain text: the translation as continuous text, no layout
function TvPlain({sample, kind}){
  const d = sample.formatted;
  const paras = kind==='media' ? [sample.segments.map(x=>x.en).join(' ')]
    : kind==='handwritten' ? [d.date, d.greeting, ...d.body, d.sign]
    : [d.title, d.sub, ...d.clauses.map(([h,t])=>h+'. '+t), d.table.slice(1).map(r=>d.table[0].map((h,i)=>h+' '+r[i]).join(', ')).join('; ')+'.'];
  return (
    <div className="card" style={{maxWidth:620,margin:'0 auto',padding:'var(--space-6) var(--space-8)'}}>
      {paras.map((l,i)=><p key={i} style={{fontSize:'var(--text-base)',lineHeight:1.7,margin:i?'var(--space-3) 0 0':0,color:'var(--foreground)'}}>{l}</p>)}
    </div>
  );
}
// summary: key points, then who is in it and the amounts
function TvSummary({sample}){
  const sec = (title, body)=>(
    <div style={{marginTop:'var(--space-5)'}}>
      <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',marginBottom:'var(--space-1-5)'}}>{title}</div>
      <p style={{margin:0,fontSize:'var(--text-base)',lineHeight:1.6,color:'var(--secondary-foreground)'}}>{body}</p>
    </div>);
  return (
    <div className="card" style={{maxWidth:620,margin:'0 auto',padding:'var(--space-6) var(--space-8)'}}>
      <div style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)',color:'var(--foreground)',marginBottom:'var(--space-2)'}}>Key points</div>
      <ul style={{margin:0,paddingLeft:'var(--space-5)',display:'flex',flexDirection:'column',gap:'var(--space-2)'}}>
        {sample.summary.map((s,i)=><li key={i} style={{fontSize:'var(--text-base)',lineHeight:1.6,color:'var(--secondary-foreground)'}}>{s}</li>)}
      </ul>
      {sample.people && sec('People and organisations', sample.people)}
      {sample.money && sec('Amounts and dates', sample.money)}
    </div>
  );
}

// plain text of a sample (for language requests): every string in it, in order
function tvText(d){ const out=[]; (function walk(x){ if(typeof x==='string') out.push(x); else if(Array.isArray(x)) x.forEach(walk); else if(x && typeof x==='object') Object.values(x).forEach(walk); })(d); return out.join('\n'); }

// ---------- Ask Donovan, docked inside the tool ----------
function TvDonovan({file, sample, version, to, onClose}){
  const [msgs,setMsgs] = React.useState([{who:'ai', txt:'I’ve read the '+to+' version of '+file.name+'. Ask me anything about it.'}]);
  const [draft,setDraft] = React.useState('');
  const [typing,setTyping] = React.useState(false);
  const listRef = React.useRef(null);
  React.useEffect(()=>{ const el=listRef.current; if(el) el.scrollTop=el.scrollHeight; },[msgs,typing]);
  const sugg = ['Summarise this document','Who is mentioned?','Are there any amounts or dates?'];
  function answer(q){
    q=q.toLowerCase();
    if(/summar|about|gist/.test(q)) return sample.summary.join(' ');
    if(/who|people|name|mention/.test(q)) return sample.people;
    if(/amount|money|pay|date|when|€|\$/.test(q)) return sample.money;
    if(/accura|trust|check/.test(q)) return 'This is a machine translation. Names, figures and dates carry over exactly, but have a linguist check wording before it goes into a report.';
    return 'I can answer questions about what this document says — who is in it, amounts and dates, or a summary.';
  }
  function ask(t){
    t=(t||'').trim(); if(!t) return;
    setMsgs(m=>[...m,{who:'me',txt:t}]); setDraft(''); setTyping(true);
    setTimeout(()=>{ setTyping(false); setMsgs(m=>[...m,{who:'ai',txt:answer(t)}]); },650);
  }
  const asked = msgs.some(m=>m.who==='me');
  return (
    <aside aria-label="Ask Donovan" style={{width:340,flex:'none',borderLeft:'1px solid var(--border)',background:'#fff',display:'flex',flexDirection:'column',minHeight:0}}>
      <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-3) var(--space-3-5)',borderBottom:'1px solid var(--border)'}}>
        <FleetToken size={24}/>
        <span style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.01em',flex:1}}>Ask Donovan</span>
        <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close Ask Donovan"><Icon name="x" size={17}/></button>
      </div>
      <div style={{padding:'var(--space-2-5) var(--space-3-5) 0'}}>
        <div style={{display:'inline-flex',alignItems:'center',gap:'var(--space-1-5)',maxWidth:'100%',height:26,padding:'0 var(--space-2-5)',borderRadius:13,background:'var(--secondary)',fontSize:'var(--text-xs)',color:'var(--secondary-foreground)'}}>
          <Icon name="eye" size={13} style={{flex:'none'}}/>
          <span style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>Looking at: <b style={{fontWeight:'var(--weight-semibold)',color:'var(--foreground)'}}>{TV_VERSIONS[version].label} · {to}</b></span>
        </div>
      </div>
      <div ref={listRef} role="log" aria-live="polite" style={{flex:1,overflowY:'auto',padding:'var(--space-3) var(--space-3-5)',display:'flex',flexDirection:'column',gap:'var(--space-2-5)'}}>
        {msgs.map((m,i)=>(
          <div key={i} style={{alignSelf:m.who==='me'?'flex-end':'flex-start',maxWidth:'88%',padding:'var(--space-2-5) var(--space-3)',borderRadius:12,fontSize:'var(--text-sm)',lineHeight:1.5,
            background:m.who==='me'?'var(--primary)':'var(--background)',color:m.who==='me'?'#fff':'var(--foreground)',border:m.who==='me'?0:'1px solid var(--border)',
            borderBottomRightRadius:m.who==='me'?4:12,borderBottomLeftRadius:m.who==='me'?12:4}}>{m.txt}</div>
        ))}
        {typing && <div role="status" className="muted" style={{fontSize:'var(--text-xs)',padding:'var(--space-0-5) var(--space-1)',display:'flex',alignItems:'center',gap:'var(--space-2)'}}><Spinner size={12}/>Donovan is thinking…</div>}
        {!asked && !typing && (
          <div style={{display:'flex',flexDirection:'column',gap:'var(--space-1-5)',marginTop:'var(--space-0-5)'}}>
            <span className="muted" style={{fontSize:'var(--text-xs)',fontWeight:'var(--weight-semibold)'}}>Suggested</span>
            {sugg.map(s=><button key={s} onClick={()=>ask(s)} style={{textAlign:'left',padding:'var(--space-2) var(--space-3)',borderRadius:9,border:'1px solid var(--border)',background:'#fff',cursor:'pointer',fontFamily:'inherit',fontSize:'var(--text-sm)',color:'var(--link)',fontWeight:'var(--weight-medium)'}}>{s}</button>)}
          </div>
        )}
      </div>
      <form onSubmit={e=>{e.preventDefault();ask(draft);}} style={{padding:'var(--space-3)',borderTop:'1px solid var(--border)',display:'flex',gap:'var(--space-2)',alignItems:'flex-end'}}>
        <label htmlFor="tv-ask" className="sr-only">Ask about this document</label>
        <textarea id="tv-ask" value={draft} onChange={e=>setDraft(e.target.value)} rows={1} placeholder="Ask about this document…"
          onKeyDown={e=>{ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); ask(draft); } }}
          style={{flex:1,resize:'none',minHeight:38,maxHeight:120,borderRadius:10,border:'1px solid var(--border-strong)',padding:'var(--space-2-5) var(--space-3)',fontSize:'var(--text-base)',fontFamily:'inherit',lineHeight:1.4}}/>
        <button type="submit" className="btn btn-primary btn-icon" aria-label="Send" disabled={!draft.trim()} style={{height:38,width:38}}><Icon name="send" size={16}/></button>
      </form>
    </aside>
  );
}

// ---------- the tool ----------
function TransversionModal({onClose, flash}){
  const [from,setFrom] = React.useState('auto');
  const [to,setTo] = React.useState('English');
  const [file,setFile] = React.useState(null);        // {name,size,ext,kind,url}
  const [error,setError] = React.useState('');
  const [upload,setUpload] = React.useState(null);    // 0..100 while uploading
  const [phase,setPhase] = React.useState('idle');    // idle | converting | done
  const [step,setStep] = React.useState(0);
  const [version,setVersion] = React.useState('formatted');
  const [chat,setChat] = React.useState(false);
  const [requesting,setRequesting] = React.useState(false);   // language request dialog
  // D-055: show when this file already has a language request
  const trAllReqs = typeof useTranslations!=='undefined' ? useTranslations() : [];
  const [showOrig,setShowOrig] = React.useState(true);         // panes can be collapsed to a rail
  const [showMt,setShowMt] = React.useState(true);
  const origBeforeChat = React.useRef(true);
  // Ask Donovan collapses the Original pane to make room; closing Donovan puts it back as it was
  function toggleChat(){
    if(!chat){ origBeforeChat.current = showOrig; setShowOrig(false); setShowMt(true); setChat(true); }
    else closeChat();
  }
  function closeChat(){ setChat(false); setShowOrig(origBeforeChat.current); }

  const fileKind = file ? TV_ACCEPT[file.ext] : null;
  const isImage = fileKind==='Image';
  const isMedia = fileKind==='Audio' || fileKind==='Video';
  const kind = isMedia ? 'media' : isImage ? 'handwritten' : 'document';
  // audio / video playback, shared by the player and both transcripts
  const [time,setTime] = React.useState(0);
  const [playing,setPlaying] = React.useState(false);
  const mediaRef = React.useRef(null);
  function seek(t){ setTime(t); if(mediaRef.current){ try{ mediaRef.current.currentTime=t; mediaRef.current.play(); }catch(e){} } else setPlaying(true); }
  const sample = TV_SAMPLES[kind];
  const detected = file && upload===null ? sample.lang : null;
  const srcLang = from==='auto' ? detected : from;
  const same = srcLang && srcLang===to;

  function take(files){
    setError('');
    const list = [...(files||[])];
    if(!list.length) return;
    if(list.length>1){ setError('Add one file at a time.'); return; }
    const f = list[0], ext = tvExt(f.name);
    if(!TV_ACCEPT[ext]){ setError('“'+f.name+'” can’t be converted. Use a PDF, Word, text or rich-text file, a JPG, PNG, TIFF or HEIC image, or an audio or video file.'); return; }
    const media = TV_ACCEPT[ext]==='Audio' || TV_ACCEPT[ext]==='Video';
    if(f.size>(media?TV_MAX_MEDIA:TV_MAX)){ setError('“'+f.name+'” is '+tvSize(f.size)+'. '+(media?'Audio and video can be up to 500 MB.':'Files can be up to 25 MB.')); return; }
    let url = null; try{ if((TV_ACCEPT[ext]==='Image' && ext!=='heic' && ext!=='tif' && ext!=='tiff') || media) url = URL.createObjectURL(f); }catch(e){}
    startUpload({name:f.name, size:f.size, ext, url});
  }
  function startUpload(f){
    setFile(f); setPhase('idle'); setChat(false); setUpload(0); setShowOrig(true); setShowMt(true); setTime(0); setPlaying(false);
    let p = 0;
    const tick = ()=>{ p += 18 + Math.random()*22; if(p>=100){ setUpload(null); } else { setUpload(Math.round(p)); setTimeout(tick, 140); } };
    setTimeout(tick, 140);
  }
  function trySample(){ startUpload({name:'Handwritten_note_Marbella_scan.jpg', size:2.4*1024*1024, ext:'jpg', url:null, sample:true}); }
  function tryMediaSample(){ startUpload({name:'Intercepted_call_0412.m4a', size:1.6*1024*1024, ext:'m4a', url:null, sample:true}); }
  function clear(){ if(file && file.url) try{ URL.revokeObjectURL(file.url); }catch(e){} setFile(null); setPhase('idle'); setUpload(null); setChat(false); setError(''); }

  const steps = isMedia
    ? ['Transcribing the '+fileKind.toLowerCase(), same?'Keeping '+to:'Translating to '+to, 'Adding speakers and timestamps, and writing the summary']
    : [isImage?'Reading the handwriting (OCR)':'Reading the file', same?'Keeping '+to:'Translating to '+to, 'Rebuilding the layout and writing the summary'];
  function convert(v){
    setVersion(v); setPhase('converting'); setStep(0);
    [600,1200,1800].forEach((ms,i)=>setTimeout(()=>{ if(i<2) setStep(i+1); else { setPhase('done'); } }, ms));
  }
  // no Convert button: the formatted version is made as soon as the file is uploaded,
  // and again whenever the languages change (D-032)
  React.useEffect(()=>{ if(file && upload===null && !same && phase==='idle') convert(version); },[file, upload, same, phase]);
  const outName = file ? file.name.replace(/\.[^.]+$/,'')+'_'+(to==='English'?'EN':to.slice(0,2).toUpperCase())+(version==='summary'?'_summary':'')+'.pdf' : '';
  function exportPdf(){ flash && flash('Exported '+outName); }

  const selSt = {height:32,borderRadius:6,border:'1px solid var(--border-strong)',padding:'0 var(--space-2-5)',fontSize:13,fontFamily:'inherit',background:'#fff',minWidth:170};
  const paneHead = (label, extra, onCollapse, side='left', name=label)=>(
    <div style={{display:'flex',alignItems:'center',gap:'var(--space-2)',padding:'var(--space-2-5) var(--space-2-5) var(--space-2-5) var(--space-4)',borderBottom:'1px solid var(--border)',background:'#fff',minHeight:44}}>
      {label && <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-semibold)'}}>{label}</span>}{extra}
      {onCollapse && <button className="btn btn-ghost btn-icon" style={{marginLeft:'auto',flex:'none'}} aria-label={'Collapse '+name} title={'Collapse '+name} onClick={onCollapse}><PanelIcon side={side}/></button>}
    </div>
  );

  return (
    <Dialog onClose={onClose} size="full" role="dialog" labelledBy="tv-title">

        {/* header */}
        <div style={{display:'flex',alignItems:'center',gap:'var(--space-3)',padding:'var(--space-3-5) var(--space-5)',borderBottom:'1px solid var(--border)'}}>
          <span style={{width:36,height:36,borderRadius:9,background:'var(--success-subtle)',color:'var(--success)',display:'flex',alignItems:'center',justifyContent:'center',flex:'none'}}><Icon name="translate" size={19}/></span>
          <div style={{flex:1,minWidth:0}}>
            <h2 id="tv-title" style={{fontSize:'var(--text-md)',fontWeight:'var(--weight-semibold)',letterSpacing:'-.02em',margin:0}}>Transversion</h2>
            <div className="muted" style={{fontSize:'var(--text-sm)'}}>Translate your own files, transcribe audio and video, and turn handwriting into digital documents.</div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close Transversion"><Icon name="x" size={18}/></button>
        </div>

        <div style={{flex:1,display:'flex',minHeight:0}}>
        <div style={{flex:1,display:'flex',flexDirection:'column',minWidth:0,minHeight:0}}>
        {/* languages + file + convert */}
        <div style={{display:'flex',alignItems:'flex-end',gap:'var(--space-2-5)',padding:'var(--space-3) var(--space-5)',borderBottom:'1px solid var(--border)',flexWrap:'wrap'}}>
          <div>
            <label htmlFor="tv-from" className="field-label" style={{marginBottom:'var(--space-1-5)'}}>From</label>
            <select id="tv-from" value={from} onChange={e=>{ setFrom(e.target.value); if(phase==='done') setPhase('idle'); }} style={selSt}>
              <option value="auto">{detected?'Auto-detect ('+detected+')':'Auto-detect'}</option>
              {TV_LANGS.map(l=><option key={l}>{l}</option>)}
            </select>
          </div>
          <button className="btn btn-ghost btn-icon" aria-label="Swap languages" title={from==='auto'?'Pick a From language to swap':'Swap languages'} disabled={from==='auto'}
            onClick={()=>{ const f=from; setFrom(to); setTo(f); if(phase==='done') setPhase('idle'); }} style={{marginBottom:0}}><Icon name="arrow_right" size={16}/></button>
          <div>
            <label htmlFor="tv-to" className="field-label" style={{marginBottom:'var(--space-1-5)'}}>To</label>
            <select id="tv-to" value={to} onChange={e=>{ setTo(e.target.value); if(phase==='done') setPhase('idle'); }} style={selSt}>
              {TV_LANGS.map(l=><option key={l}>{l}</option>)}
            </select>
          </div>
          {file && (
            <div style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',height:32,padding:'0 var(--space-1-5) 0 var(--space-2-5)',border:'1px solid var(--border)',borderRadius:6,marginLeft:'var(--space-2)',minWidth:0,maxWidth:380,background:'var(--background)'}}>
              <Icon name={isMedia?(fileKind==='Video'?'video':'audio'):isImage?'image':'file'} size={15} style={{color:'var(--muted-foreground)',flex:'none'}}/>
              <span style={{fontSize:'var(--text-sm)',fontWeight:'var(--weight-medium)',minWidth:0,display:'flex'}}><LeFileName name={file.name}/></span>
              <span className="muted" style={{fontSize:'var(--text-xs)',whiteSpace:'nowrap'}}>{tvSize(file.size)}</span>
              <button className="btn btn-ghost btn-icon btn-sm" aria-label={'Remove '+file.name} onClick={clear}><Icon name="x" size={14}/></button>
            </div>
          )}
        </div>
        {file && upload===null && (()=>{ const reqs = trAllReqs.filter(r=>r.source==='tv:'+file.name); if(!reqs.length) return null; const r = reqs[0];
          const st = (typeof MYREQ_TR!=='undefined' && MYREQ_TR[r.status]) || 'Submitted';
          return <div role="status" className="tv-sent">
            <Icon name="check_circle" size={16}/>
            <span><b>Language request sent</b> · {(TR_TYPES[r.rtype]||{}).label||'Request'} · {r.id}{r.due?' · due '+r.due:''}{reqs.length>1?' · '+reqs.length+' requests for this file':''}</span>
            <StatusPill sm m={{label:st, color:'var(--accent-hover)', tint:'var(--accent-subtle)'}}/>
            <button className="linkish tv-sent__link" onClick={()=>{ onClose(); typeof openMyRequests==='function' && openMyRequests(); }}>View in My requests</button>
          </div>; })()}
        {same && <div role="status" style={{padding:'var(--space-2) var(--space-5)',fontSize:'var(--text-sm)',color:'var(--warning-foreground)',background:'var(--warning-subtle)',borderBottom:'1px solid #F3E3B5'}}>The file is already in {to}. Pick a different “To” language.</div>}

        {/* body */}
        <div style={{flex:1,display:'flex',minHeight:0}}>
          {!file ? (
            <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:'var(--space-8)',background:'var(--background)'}}>
              <DropZone layout="hero" onFiles={take} accept={Object.keys(TV_ACCEPT).map(e=>'.'+e).join(',')} title="Drag a file here"
                hint={<React.Fragment>PDF, Word, text or rich text, a photo or scan of handwriting (JPG, PNG, TIFF, HEIC),<br/>or audio and video (MP3, WAV, M4A, MP4, MOV). One file at a time: documents up to 25 MB, media up to 500 MB.</React.Fragment>}>
                {error && <div role="alert" style={{marginTop:'var(--space-3-5)',padding:'var(--space-2-5) var(--space-3)',borderRadius:8,background:'var(--destructive-subtle)',border:'1px solid #FCA5A5',color:'var(--destructive-hover)',fontSize:'var(--text-sm)',textAlign:'left',display:'flex',gap:'var(--space-2)'}}><Icon name="alert" size={15} style={{flex:'none',marginTop:1}}/>{error}</div>}
                <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-4)'}}>No file handy? Try a sample{' '}
                  <button className="linkish" onClick={trySample} style={{border:0,background:'transparent',cursor:'pointer',fontFamily:'inherit',fontSize:'var(--text-sm)',padding:0}}>handwritten note</button>{' or '}
                  <button className="linkish" onClick={tryMediaSample} style={{border:0,background:'transparent',cursor:'pointer',fontFamily:'inherit',fontSize:'var(--text-sm)',padding:0}}>phone call recording</button></div>
              </DropZone>
            </div>
          ) : (
            <React.Fragment>
              {/* original */}
              {!showOrig ? <Rail label="Original" side="left" onExpand={()=>setShowOrig(true)}/> : (
              <section aria-label="Original" style={{flex:1,minWidth:0,display:'flex',flexDirection:'column',borderRight:'1px solid var(--border)'}}>
                {paneHead('Original', srcLang && <span className="attr attr--sm">{srcLang}{from==='auto'?' · detected':''}</span>, ()=>setShowOrig(false), 'left')}
                <div style={{flex:1,overflowY:'auto',padding:'var(--space-6)',background:'var(--background)'}}>
                  {upload!==null ? (
                    <div style={{maxWidth:360,margin:'var(--space-24) auto',textAlign:'center'}} role="status">
                      <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)'}}>Uploading {file.name}</div>
                      <div style={{height:6,borderRadius:3,background:'var(--secondary)',overflow:'hidden',marginTop:'var(--space-3)'}}><div style={{width:upload+'%',height:'100%',background:'var(--accent)',transition:'width .14s'}}></div></div>
                      <div className="muted" style={{fontSize:'var(--text-xs)',marginTop:'var(--space-1-5)'}}>{upload}%</div>
                    </div>
                  ) : isMedia ? (
                    <div style={{maxWidth:620,margin:'0 auto',display:'flex',flexDirection:'column',gap:'var(--space-3-5)'}}>
                      <TvPlayer file={file} video={fileKind==='Video'} duration={sample.duration} time={time} setTime={setTime} playing={playing} setPlaying={setPlaying} mediaRef={mediaRef}/>
                      {phase==='done' ? <div className="card" style={{padding:'var(--space-3)'}}><TvTranscript segments={sample.segments} field="src" time={time} onSeek={seek}/></div>
                        : <div className="muted" role="status" style={{fontSize:'var(--text-sm)',textAlign:'center',padding:'var(--space-6) 0'}}>Transcribing…</div>}
                    </div>
                  ) : file.url ? (
                    <img src={file.url} alt={'Original: '+file.name} style={{display:'block',maxWidth:'100%',margin:'0 auto',borderRadius:4,boxShadow:'var(--shadow-sm)'}}/>
                  ) : isImage ? <TvHandwritten d={sample.original}/> : <TvContract d={sample.original}/>}
                </div>
              </section>)}

              {/* result */}
              {!showMt ? <Rail label="Machine translation" side="right" onExpand={()=>setShowMt(true)}/> : (
              <section aria-label="Machine translation" style={{flex:1,minWidth:0,display:'flex',flexDirection:'column'}}>
                {paneHead(null, <React.Fragment>
                  {file && upload===null && !same && <SegControl size="sm" label="Machine translation version" value={version} onChange={setVersion}
                    options={Object.entries(TV_VERSIONS).map(([k,v])=>[k, k==='unformatted'?'Plain text':k==='formatted'?'Formatted':v.label, v.icon])}/>}
                  {phase==='done' && <span className="attr attr--sm">{to}</span>}
                </React.Fragment>, ()=>setShowMt(false), 'right', 'Machine translation')}
                <div style={{flex:1,overflowY:'auto',padding:'var(--space-6)',background:'var(--background)'}}>
                  {upload!==null ? null : phase==='idle' ? (
                    <div style={{maxWidth:380,margin:'var(--space-24) auto',textAlign:'center'}}>
                      <span style={{width:44,height:44,borderRadius:12,background:'#fff',border:'1px solid var(--border)',display:'inline-flex',alignItems:'center',justifyContent:'center',color:'var(--muted-foreground)'}}><Icon name="translate" size={20}/></span>
                      <div style={{fontSize:'var(--text-base)',fontWeight:'var(--weight-semibold)',marginTop:'var(--space-3)'}}>Nothing to translate</div>
                      <div className="muted" style={{fontSize:'var(--text-sm)',marginTop:'var(--space-1)',lineHeight:1.5}}>The file is already in {to}. Pick a different “To” language and it will translate automatically.</div>
                    </div>
                  ) : phase==='converting' ? (
                    <div style={{maxWidth:340,margin:'var(--space-16) auto'}} role="status" aria-live="polite">
                      {steps.map((s,i)=>(
                        <div key={i} style={{display:'flex',alignItems:'center',gap:'var(--space-2-5)',padding:'var(--space-2) 0',fontSize:'var(--text-base)',color:i<=step?'var(--foreground)':'var(--muted-foreground)'}}>
                          {i<step ? <Icon name="check_circle" size={17} style={{color:'var(--success)'}}/> : i===step ? <Spinner size={17}/> : <span style={{width:17,height:17,borderRadius:'50%',border:'1.5px solid var(--border-strong)'}}></span>}
                          {s}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div>
                      {version==='formatted' ? (isMedia ? <TvTranscript segments={sample.segments} field="en" time={time} onSeek={seek} page/> : isImage ? <TvLetter d={sample.formatted}/> : <TvContract d={sample.formatted}/>)
                        : version==='summary' ? <TvSummary sample={sample}/> : <TvPlain sample={sample} kind={kind}/>}
                      <div className="muted" style={{fontSize:'var(--text-xs)',textAlign:'center',marginTop:'var(--space-3)'}}>Machine translated with Google Translate{isImage?' from handwriting read by OCR':isMedia?' from a machine transcript':''}. Check names and figures before relying on it.</div>
                    </div>
                  )}
                </div>
              </section>)}
              {!showOrig && !showMt && <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',background:'var(--background)'}} className="muted"><span style={{fontSize:'var(--text-sm)'}}>Both panes are collapsed. Expand one from the side.</span></div>}
              {chat && phase==='done' && <TvDonovan file={file} sample={sample} version={version} to={to} onClose={closeChat}/>}
              {requesting && typeof SendToTranslatorModal!=='undefined' && (
                <SendToTranslatorModal types={isMedia ? ['qc','transcription','translation'] : ['qc','translation']}
                  source={{key:'tv:'+file.name, kind:isMedia?fileKind:isImage?'Image':'Document', title:file.name, file:{name:file.name, size:file.size}, lang:srcLang, rtype:'qc',
                    text:isMedia ? sample.segments.map(x=>x.src).join('\n') : tvText(sample.original),
                    mt:isMedia ? sample.segments.map(x=>x.en).join('\n') : tvText(sample.formatted), mtTo:to, subj:null, caseId:null}}
                  onClose={()=>setRequesting(false)}
                  onSent={r=>{ setRequesting(false); flash && flash('Language request sent · '+(r && r.id ? r.id : file.name)); }}/>)}
            </React.Fragment>
          )}
        </div>
        </div>
        {/* actions rail (D-046): icon buttons with tooltips, right of the language row and panes, only once a file is in */}
        {file && upload===null && (
          <nav className="tv-rail" aria-label="File actions">
            {(()=>{ const n = trAllReqs.filter(r=>r.source==='tv:'+file.name).length; return (
            <button className="btn btn-primary btn-icon tv-rail__btn" disabled={phase!=='done'} onClick={()=>setRequesting(true)}
              aria-label={'Create language request'+(n?' ('+n+' sent)':'')} title={phase!=='done'?'Create language request · available once the translation is ready':n?'Request sent · create another':'Create language request'}>
              <Icon name="plus" size={18}/>{n>0 && <span className="tv-rail__badge" aria-hidden="true"><Icon name="check" size={10} sw={3}/></span>}</button>); })()}
            <span className="tv-rail__sep" aria-hidden="true"></span>
            <button className={'btn btn-ghost btn-icon tv-rail__btn'+(chat?' is-on':'')} disabled={phase!=='done'} aria-pressed={chat} onClick={toggleChat}
              aria-label="Ask Donovan" title={phase==='done'?(chat?'Close Ask Donovan':'Ask Donovan about this file'):'Ask Donovan · available once the translation is ready'}><Icon name="sparkle" size={18}/></button>
            <TvShare file={phase==='done'?file:null} flash={flash}/>
            <button className="btn btn-ghost btn-icon tv-rail__btn" disabled={phase!=='done'} onClick={exportPdf}
              aria-label="Export PDF" title={phase==='done'?'Export PDF':'Export PDF · available once the translation is ready'}><Icon name="download" size={18}/></button>
          </nav>)}
        </div>
      </Dialog>
  );
}

Object.assign(window, { TransversionModal });
