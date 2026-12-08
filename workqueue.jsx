// workqueue.jsx — shared "assigned to you / your team" datatable that fronts
// each work workspace (Clearance, Prep, Memos, Review). Click a row to drop
// into the single-document work area for that workspace.

// segmented scope control: Assigned to me · My team · All
function ScopeTabs({ scopes, scope, setScope, counts }) {
  return (
    <div style={{ display: 'flex', gap: 'var(--space-1)', background: 'var(--seg-track)', padding: 'var(--space-1)', borderRadius: 9, width: 'fit-content' }} data-tour="ws-scope">
      {scopes.map((s) => {
        const on = scope === s.id;
        return (
          <button key={s.id} onClick={() => setScope(s.id)}
            style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', border: 0,
              background: on ? '#fff' : 'transparent', color: on ? 'var(--foreground)' : 'var(--muted-foreground)',
              fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', padding: 'var(--space-2) var(--space-3-5)', borderRadius: 7, cursor: 'pointer',
              boxShadow: on ? 'var(--shadow-sm)' : 'none', transition: '.12s' }}>
            {s.label}
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', minWidth: 16, height: 16, padding: '0 var(--space-1-5)', borderRadius: 8,
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              background: on ? 'var(--primary-tint)' : 'transparent', color: on ? 'var(--primary)' : 'var(--ink-4)' }}>{counts[s.id]}</span>
          </button>);
      })}
    </div>);
}

// a person cell (avatar + first name) — workspace passes its own resolver
function QPerson({ av, name }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', whiteSpace: 'nowrap' }}>
      {av}<span style={{ fontSize: 'var(--text-sm)', color: 'var(--secondary-foreground)', fontWeight: 'var(--weight-medium)' }}>{name}</span>
    </span>);
}

// leading "title" cell: icon tile + title + sub-line
function QTitle({ icon, color, tint, title, sub, glyph }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3-5)', minWidth: 0 }}>
      <span style={{ width: 34, height: 34, borderRadius: 9, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: tint || (withAlpha(color,'18')), color: color }}>{glyph || <Icon name={icon} size={17} />}</span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 'var(--text-base)', fontWeight: 'var(--weight-semibold)', color: 'var(--foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', letterSpacing: '-.01em' }}>{title}</span>
        {sub && <span style={{ display: 'block', fontSize: 'var(--text-xs)', color: 'var(--ink-4)', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</span>}
      </span>
    </span>);
}

// the datatable shell used by every workspace's landing view
function WorkQueue({ blurb, lead, scopes, scopeOf, rows, columns, onOpen, idKey = 'id', emptyLabel = 'Nothing assigned here right now.' }) {
  const [scope, setScope] = React.useState(scopes[0].id);
  const counts = {};
  scopes.forEach((s) => { counts[s.id] = s.id === 'all' ? rows.length : rows.filter((r) => scopeOf(r) === s.id).length; });
  const list = scope === 'all' ? rows : rows.filter((r) => scopeOf(r) === scope);

  return (
    <div className="page" style={{ paddingTop: 'var(--space-6)', paddingBottom: 'var(--space-16)', maxWidth: 1240 }}>
      {blurb && <p data-tour="ws-blurb" style={{ fontSize: 'var(--text-base)', margin: 0, color: 'var(--muted-foreground)', maxWidth: 640, lineHeight: 1.5 }}>{blurb}</p>}
      {lead}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3-5)', margin: 'var(--space-6) 0 var(--space-3-5)' }}>
        <ScopeTabs scopes={scopes} scope={scope} setScope={setScope} counts={counts} />
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-4)', fontWeight: 'var(--weight-medium)' }}>{list.length} {list.length === 1 ? 'item' : 'items'}</span>
      </div>

      <div className="card" data-tour="ws-table" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)', tableLayout: 'fixed' }}>
          <colgroup>
            {columns.map((c, i) => <col key={i} style={{ width: c.width || 'auto' }} />)}
            <col style={{ width: 40 }} />
          </colgroup>
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={i} style={{ textAlign: c.align || 'left', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)',
                  color: 'var(--muted-foreground)', padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>{c.label}</th>
              ))}
              <th style={{ borderBottom: '1px solid var(--border)' }}></th>
            </tr>
          </thead>
          <tbody>
            {list.map((r, ri) => (
              <tr key={r[idKey]} onClick={() => onOpen(r[idKey])}
                style={{ cursor: 'pointer', transition: 'background .12s' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--background)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                {columns.map((c, ci) => (
                  <td key={ci} style={{ padding: c.pad || '13px 16px', borderTop: ri ? '1px solid var(--border)' : 0,
                    textAlign: c.align || 'left', verticalAlign: 'middle', color: 'var(--secondary-foreground)' }}>{c.render(r)}</td>
                ))}
                <td style={{ borderTop: ri ? '1px solid var(--border)' : 0, textAlign: 'right', padding: '0 var(--space-3-5)' }}>
                  <Icon name="chevron_right" size={16} style={{ color: 'var(--ink-4)' }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && (
          <div style={{ padding: 'var(--space-12) var(--space-5)', textAlign: 'center', color: 'var(--muted-foreground)' }}>
            <Icon name="inbox" size={24} style={{ color: 'var(--ink-4)' }} />
            <div style={{ fontSize: 'var(--text-base)', marginTop: 'var(--space-2-5)', fontWeight: 'var(--weight-medium)' }}>{emptyLabel}</div>
          </div>
        )}
      </div>
    </div>);
}

Object.assign(window, { WorkQueue, ScopeTabs, QPerson, QTitle });
