// feedback.jsx — Submit feedback popup (opened from the Message icon in the header)

const FB_CATS = [
  { id: 'bug',     label: 'Bug',         icon: 'alert',   sub: 'Something is broken or isn’t working the way it should.' },
  { id: 'issue',   label: 'Issue',       icon: 'issue',    sub: 'It works, but it’s confusing, slow or gets in your way.' },
  { id: 'feature', label: 'New feature', icon: 'bulb',    sub: 'An idea for something IMIN doesn’t do yet.' },
  { id: 'kudos',   label: 'Kudos',       icon: 'star',    sub: 'Something you like that we should keep doing.' },
];
const FB_CLS = [
  ['U', 'UNCLASSIFIED'],
  ['CUI', 'CUI'],
  ['S', 'SECRET // NOFORN'],
];
const FB_MAX_MB = 10;

function FeedbackModal({ onClose }) {
  const [cat, setCat] = React.useState(null);
  const [cls, setCls] = React.useState('U');
  const [details, setDetails] = React.useState('');
  const [shots, setShots] = React.useState([]);   // {id, name, url}
  const [tried, setTried] = React.useState(false);
  const firstRef = React.useRef(null);


  function addFiles(list) {
    const imgs = [...list].filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) { window.__flash && window.__flash('Attach an image — PNG, JPG or GIF', 'error'); return; }
    const ok = imgs.filter((f) => f.size <= FB_MAX_MB * 1048576);
    if (ok.length < imgs.length) window.__flash && window.__flash('Images must be ' + FB_MAX_MB + ' MB or smaller');
    setShots((s) => [...s, ...ok.map((f, i) => ({ id: Date.now() + '-' + i, name: f.name && f.name !== 'image.png' ? f.name : 'Pasted screenshot ' + (s.length + i + 1) + '.png', url: URL.createObjectURL(f) }))].slice(0, 5));
  }
  function onPaste(e) {
    const files = [...(e.clipboardData && e.clipboardData.files || [])];
    if (files.some((f) => f.type.startsWith('image/'))) { e.preventDefault(); addFiles(files); }
  }

  const errCat = tried && !cat, errDetails = tried && !details.trim();
  function submit() {
    setTried(true);
    if (!cat || !details.trim()) return;
    window.__flash && window.__flash('Thanks — your feedback was sent');
    onClose();
  }

  const label = (t, id, req) => <label htmlFor={id} style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', marginBottom: 'var(--space-1-5)' }}>{t}{req && <span aria-hidden="true" style={{ color: 'var(--destructive)' }}> *</span>}</label>;
  const err = (id, t) => <div id={id} role="alert" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1-5)', fontSize: 'var(--text-xs)', color: 'var(--destructive)', marginTop: 'var(--space-1-5)' }}><Icon name="alert" size={13} />{t}</div>;

  return (
    <Dialog onClose={onClose} size="md" role="dialog" labelledBy="fb-t" describedBy="fb-d">
        {/* header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)', padding: 'var(--space-5) var(--space-5) var(--space-4)', borderBottom: '1px solid var(--border)' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 id="fb-t" style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-semibold)', letterSpacing: '-.01em', margin: 0 }}>Submit feedback</h2>
            <p id="fb-d" className="muted" style={{ fontSize: 'var(--text-sm)', margin: 'var(--space-1) 0 0', lineHeight: 1.5 }}>Tell us what’s working, what isn’t and what you’d like to see. The IMIN team reads every submission.</p>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} title="Close"><Icon name="x" size={17} /></button>
        </div>

        <div style={{ padding: 'var(--space-5) var(--space-5) var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          {/* category */}
          <fieldset style={{ border: 0, margin: 0, padding: 0 }} aria-describedby={errCat ? 'fb-cat-err' : undefined}>
            <legend style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', marginBottom: 'var(--space-2)', padding: 0 }}>Feedback category<span aria-hidden="true" style={{ color: 'var(--destructive)' }}> *</span></legend>
            <div role="radiogroup" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 'var(--space-2)' }}>
              {FB_CATS.map((c, i) => {
                const on = cat === c.id;
                return (
                  <label key={c.id} className={'fb-choice' + (on ? ' fb-choice--on' : '') + (errCat ? ' fb-choice--err' : '')}>
                    <input ref={i === 0 ? firstRef : null} type="radio" name="fb-cat" value={c.id} checked={on} onChange={() => setCat(c.id)} />
                    <span className="fb-choice__dot" aria-hidden="true"></span>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1-5)', fontSize: 'var(--text-base)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)' }}>{c.label}</span>
                      <span style={{ display: 'block', fontSize: 'var(--text-xs)', lineHeight: 1.45, color: 'var(--muted-foreground)', marginTop: 'var(--space-0-5)' }}>{c.sub}</span>
                    </span>
                  </label>);
              })}
            </div>
            {errCat && err('fb-cat-err', 'Choose a category')}
          </fieldset>

          <div style={{ height: 1, background: 'var(--border)', margin: '0 -20px' }}></div>

          {/* classification */}
          <div>
            {label('Classification', 'fb-cls', true)}
            <select id="fb-cls" className="tb-in" value={cls} onChange={(e) => setCls(e.target.value)} aria-describedby="fb-cls-h">
              {FB_CLS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <div id="fb-cls-h" className="muted" style={{ fontSize: 'var(--text-xs)', marginTop: 'var(--space-1-5)' }}>The highest classification of anything in your details or screenshots.</div>
          </div>

          {/* details */}
          <div>
            {label('Details', 'fb-details', true)}
            <textarea id="fb-details" className="tb-in" rows={5} value={details} onChange={(e) => setDetails(e.target.value)} onPaste={onPaste}
              placeholder="Tell us more about your feedback" aria-invalid={errDetails || undefined} aria-describedby={errDetails ? 'fb-details-err' : undefined}
              style={{ minHeight: 116, borderColor: errDetails ? 'var(--destructive)' : undefined }} />
            {errDetails && err('fb-details-err', 'Add a few words about your feedback')}
          </div>

          {/* attachment */}
          <div>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', marginBottom: 'var(--space-1-5)' }}>Attachment <span className="muted" style={{ fontWeight: 'var(--weight-regular)' }}>(optional)</span></div>
            <DropZone layout="row" icon="image" label="Add a screenshot: paste, drop or browse" onPaste={onPaste} onFiles={addFiles}
              accept="image/png,image/jpeg,image/gif,image/webp" multiple
              title="Paste a screenshot" between=" (Ctrl + V), drop one here, or " browse="browse" hint={`PNG, JPG or GIF · up to ${FB_MAX_MB} MB · 5 images max`}>
              {shots.length > 0 &&
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
                  {shots.map((sh) =>
                    <div key={sh.id} style={{ position: 'relative', width: 104 }}>
                      <img src={sh.url} alt={sh.name} style={{ width: 104, height: 70, objectFit: 'cover', borderRadius: 7, border: '1px solid var(--border)', display: 'block', background: '#fff' }} />
                      <div className="muted" style={{ fontSize: 'var(--text-xs)', marginTop: 'var(--space-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sh.name}</div>
                      <button className="fb-x" title={'Remove ' + sh.name} aria-label={'Remove ' + sh.name} onClick={() => setShots((s) => s.filter((x) => x.id !== sh.id))}><Icon name="x" size={12} sw={2.4} /></button>
                    </div>)}
                </div>}
            </DropZone>
          </div>
        </div>

        {/* footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', padding: 'var(--space-3-5) var(--space-5)', borderTop: '1px solid var(--border)', background: 'var(--background)' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit}><Icon name="send" size={15} />Submit feedback</button>
        </div>
      </Dialog>
  );
}

Object.assign(window, { FeedbackModal });
