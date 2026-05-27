/* global React */
const { Icon, Badge } = window;
const { useState: useStateShell } = React;

// =====================================================================
// SIDEBAR — APIO Core nav. All 12 components in functional order.
// =====================================================================

const NAV = [
  { group: 'overview',  items: [
    { id: 'flow',        glyph: '→', label: 'end-to-end flow',     note: '§1.9' },
    { id: 'uml',         glyph: '◇', label: 'system sketch',       note: 'UML-ish' },
    { id: 'personas',    glyph: '☻', label: 'personas',            note: '8 roles' },
  ]},
  { group: '360 views', items: [
    { id: 'payee360',   glyph: '☰', label: 'Payee',          note: '3.1' },
    { id: 'payment360', glyph: '☰', label: 'Request',        note: '3.2', badge: '4' },
    { id: 'batch360',   glyph: '☰', label: 'Batch',          note: '3.5', badge: '1' },
    { id: 'file360',    glyph: '↓', label: 'File',           note: '3.5a', badge: '1' },
    { id: 'ap360',      glyph: '☰', label: 'Financials',     note: '3.5b · adjustments', badge: '7' },
  ]},
  { group: 'find', items: [
    { id: 'search',      glyph: '⌕', label: 'Search',         note: 'across all 360s' },
  ]},
  { group: 'pipelines', items: [
    { id: 'ingest',     glyph: '↓', label: 'inbound interface',  note: '3.0' },
    { id: 'post',       glyph: '↑', label: 'AP interface',      note: '3.10' },
    { id: 'status',     glyph: '⌕', label: 'status tracker',    note: '3.7' },
  ]},
  { group: 'configuration', items: [
    { id: 'batchTemplates',glyph: '☰', label: 'batch templates',   note: '3.3b' },
    { id: 'ack',        glyph: '✓', label: 'acknowledgements',  note: '3.4' },
    { id: 'validation', glyph: '!', label: 'validation engine', note: '3.8' },
    { id: 'vault',      glyph: '☰', label: 'document vault',    note: '3.6' },
    { id: 'sourceCfg',  glyph: '⚙', label: 'source config',     note: '3.9' },
    { id: 'reporting',  glyph: '☰', label: 'reporting',         note: '3.11' },
  ]},
  { group: 'sister apps', items: [
    { id: 'kiosk',      glyph: '✉', label: 'email ack flow',     note: 'SPA' },
  ]},
];

const DEPARTMENTS = [
  { id: 'sheriff',    label: "Sheriff's Office",       sub: 'bonds · seizures · evidence' },
  { id: 'hhs',        label: 'Health & Human Svcs',    sub: 'rent · utility assistance' },
  { id: 'jury',       label: 'Jury Services',          sub: 'juror duty payments' },
  { id: 'constables', label: 'Constables',             sub: 'pcts 1–5 · service fees' },
  { id: 'jp',           label: 'Justices of the Peace',  sub: 'jp 1-1 thru 5-2' },
  { id: 'treasurer',    label: "Treasurer's Office",     sub: 'misc disbursements' },
  { id: 'specialFunds', label: 'Special Funds',          sub: 'restitution · court business · legacy macros' },
  { id: 'all',          label: 'all departments',        sub: 'admin · cross-dept view' },
];

function DepartmentSwitcher({ value, onChange }) {
  const [open, setOpen] = useStateShell(false);
  const cur = DEPARTMENTS.find(d => d.id === value) || DEPARTMENTS[0];
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{
        width: '100%', textAlign: 'left',
        fontFamily: 'var(--font-sketch)', fontSize: 13,
        background: 'var(--paper)', color: 'var(--ink)',
        border: '2px solid var(--ink)', borderRadius: 6,
        padding: '8px 10px', cursor: 'pointer',
        boxShadow: 'var(--shadow-sketch)',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{
          width: 24, height: 24, borderRadius: 4, flexShrink: 0,
          border: '2px solid var(--ink)', background: 'var(--highlight)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700,
        }}>{cur.label[0]}</span>
        <span style={{ flex: 1, lineHeight: 1.15, minWidth: 0 }}>
          <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cur.label}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cur.sub}</div>
        </span>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 14 }}>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 50,
          background: 'var(--paper)', border: '2px solid var(--ink)', borderRadius: 6,
          boxShadow: 'var(--shadow-sketch-lg)', maxHeight: 320, overflowY: 'auto',
          transform: 'rotate(-0.3deg)',
        }}>
          {DEPARTMENTS.map((d) => (
            <button key={d.id} onClick={() => { onChange(d.id); setOpen(false); }} style={{
              display: 'block', width: '100%', textAlign: 'left',
              padding: '8px 10px', cursor: 'pointer',
              background: d.id === value ? 'var(--paper-dim)' : 'transparent',
              border: 'none', borderBottom: '1.5px dashed var(--ink-5)',
              fontFamily: 'var(--font-sketch)', fontSize: 13,
            }}>
              <div style={{ fontWeight: 700 }}>{d.label}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)' }}>{d.sub}</div>
            </button>
          ))}
          <div style={{ padding: '6px 10px', fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--redline)', borderTop: '2px dashed var(--ink-5)' }} data-redline>
            ?? scope by user role · § 7 still open
          </div>
        </div>
      )}
    </div>
  );
}

function Sidebar({ active, onNavigate, dept, onDept }) {
  // Each nav item resolves to an <a href> via window.pagePath so cross-page
  // navigation is a real document load (fast cold-boot) instead of a giant
  // single-page Babel re-render. onNavigate, if provided, intercepts the click.
  const hrefFor = (id) => (window.pagePath ? window.pagePath(id) : '#');
  const handleClick = (id) => (e) => {
    if (onNavigate) { e.preventDefault(); onNavigate(id); }
  };
  return (
    <aside style={{
      width: 248, flexShrink: 0,
      background: 'var(--paper-dim)',
      borderRight: '2px solid var(--ink)',
      padding: '18px 14px',
      display: 'flex', flexDirection: 'column', gap: 14,
      overflowY: 'auto',
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, position: 'relative', paddingTop: 4 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.5, padding: '0 6px 2px' }}>
          DEPARTMENT
        </div>
        <DepartmentSwitcher value={dept} onChange={onDept}/>
      </div>

      {NAV.map((grp) => (
        <div key={grp.group} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.5, padding: '0 6px 4px' }}>
            {grp.group.toUpperCase()}
          </div>
          {grp.items.map((it) => {
            const isActive = active === it.id;
            return (
              <a key={it.id} href={hrefFor(it.id)} onClick={handleClick(it.id)}
                style={{
                  textDecoration: 'none',
                  fontFamily: 'var(--font-sketch)', fontSize: 14, textAlign: 'left',
                  background: isActive ? 'var(--ink)' : 'transparent',
                  color: isActive ? 'var(--paper)' : 'var(--ink)',
                  border: '2px solid ' + (isActive ? 'var(--ink)' : 'transparent'),
                  borderRadius: 6, padding: '6px 9px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 9,
                  boxShadow: isActive ? 'var(--shadow-sketch)' : 'none',
                }}>
                <Icon glyph={it.glyph} size={16}/>
                <span style={{ flex: 1, lineHeight: 1.1 }}>{it.label}</span>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9,
                  color: isActive ? 'var(--paper)' : 'var(--ink-3)', letterSpacing: 1,
                }}>{it.note}</span>
                {it.badge && !isActive && <Badge tone="hl">{it.badge}</Badge>}
              </a>
            );
          })}
        </div>
      ))}

      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 14, borderTop: '2px dashed var(--ink-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '6px 6px' }}>
          <div style={{
            width: 30, height: 30, borderRadius: '50%',
            border: '2px solid var(--ink)', background: 'var(--paper)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700,
          }}>k</div>
          <div style={{ flex: 1, lineHeight: 1.15 }}>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, fontWeight: 700 }}>k.lee</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)' }}>HHS preparer</div>
          </div>
          <Icon glyph="⚙" size={14}/>
        </div>
      </div>
    </aside>
  );
}

// =====================================================================
// GLOBAL NAV — APEX-style top header (logo + app title left, utilities right)
// Sits above the page-level TopBar/breadcrumb.
// =====================================================================
function GlobalNav({ onHome, page, dept = "Sheriff's Office" }) {
  const utilities = [
    { id: 'apps',     glyph: '▦', label: 'apps',     note: 'springboard' },
    { id: 'search',   glyph: '⌕', label: 'search',   note: '⌘ K' },
    { id: 'notif',    glyph: '⚑', label: 'alerts',   badge: 3 },
    { id: 'help',     glyph: '?', label: 'help' },
  ];
  const homeHref = window.pagePath ? window.pagePath('springboard') : 'APIO.html';
  const handleHomeClick = (e) => { if (onHome) { e.preventDefault(); onHome(); } };
  return (
    <header style={{
      background: 'var(--ink)', color: 'var(--paper)',
      borderBottom: '2px solid var(--ink)',
      padding: '10px 24px',
      display: 'flex', alignItems: 'center', gap: 18,
      flexShrink: 0,
    }}>
      {/* logo + app */}
      <a href={homeHref} onClick={handleHomeClick} title="back to springboard"
         style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, color: 'inherit', textDecoration: 'none' }}>
        <span style={{
          width: 30, height: 30, borderRadius: 6,
          border: '2px solid var(--paper)', background: 'var(--highlight)', color: 'var(--ink)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700,
          transform: 'rotate(-3deg)', boxShadow: '1px 1px 0 var(--paper)',
        }}>D</span>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 1.5, opacity: 0.7 }}>DALLAS COUNTY · FINANCE</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: 0.5 }}>APIO Core</span>
        </div>
      </a>

      <span style={{ width: 1, height: 28, background: 'var(--paper)', opacity: 0.25 }}/>

      {/* dept context */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, opacity: 0.7, letterSpacing: 1.3 }}>DEPT</span>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: 700 }}>{dept}</span>
      </div>

      <div style={{ flex: 1 }}/>

      {/* utility nav */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {utilities.map((u) => (
          <button key={u.id} title={u.note ? `${u.label} · ${u.note}` : u.label} style={{
            background: 'transparent', color: 'var(--paper)',
            border: '2px solid transparent', borderRadius: 6,
            padding: '5px 9px', cursor: 'pointer',
            fontFamily: 'var(--font-sketch)', fontSize: 12,
            display: 'flex', alignItems: 'center', gap: 5, position: 'relative',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--paper)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'transparent'; }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1 }}>{u.glyph}</span>
            <span>{u.label}</span>
            {u.badge && (
              <span style={{
                position: 'absolute', top: -2, right: -2,
                minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8,
                background: 'var(--redline)', color: 'var(--paper)',
                fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '1.5px solid var(--ink)',
              }}>{u.badge}</span>
            )}
          </button>
        ))}

        <span style={{ width: 1, height: 22, background: 'var(--paper)', opacity: 0.25, margin: '0 6px' }}/>

        {/* user menu */}
        <button style={{
          background: 'transparent', color: 'var(--paper)',
          border: '2px solid var(--paper)', borderRadius: 999,
          padding: '3px 10px 3px 4px', cursor: 'pointer',
          fontFamily: 'var(--font-sketch)', fontSize: 12,
          display: 'flex', alignItems: 'center', gap: 7,
        }}>
          <span style={{
            width: 22, height: 22, borderRadius: '50%',
            background: 'var(--highlight)', color: 'var(--ink)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700,
          }}>k</span>
          <span>k.lee</span>
          <span style={{ fontSize: 10 }}>▾</span>
        </button>
      </nav>
    </header>
  );
}

// =====================================================================
// TOPBAR — page-level header, sits below GlobalNav
// =====================================================================
function TopBar({ title, breadcrumb = [], note, actions }) {
  return (
    <div style={{
      borderBottom: '2px solid var(--ink)', background: 'var(--paper)',
      padding: '14px 28px 14px',
      display: 'flex', alignItems: 'flex-end', gap: 16, justifyContent: 'space-between',
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
        {breadcrumb.length > 0 && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', display: 'flex', gap: 6 }}>
            {breadcrumb.map((b, i) => (
              <React.Fragment key={i}>
                <span>{b}</span>
                {i < breadcrumb.length - 1 && <span style={{ color: 'var(--ink-4)' }}>›</span>}
              </React.Fragment>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 36, margin: 0, lineHeight: 1, letterSpacing: 0.5 }}>{title}</h1>
          {note && <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)', transform: 'rotate(-1deg)', display: 'inline-block' }}>— {note}</span>}
        </div>
      </div>
      {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  );
}

// =====================================================================
// MARGIN NOTE — handwritten redline / TODO that floats in the margin
// =====================================================================
function MarginNote({ children, color = 'var(--redline)', tilt = -2, style }) {
  return (
    <div className="margin-note" style={{
      fontFamily: 'var(--font-display)', fontSize: 16,
      color, transform: `rotate(${tilt}deg)`,
      lineHeight: 1.2,
      ...style,
    }}>{children}</div>
  );
}

// arrow that points to something — paired with MarginNote
function ArrowPointer({ dir = 'left', length = 60, tilt = 0, style }) {
  const arrows = { left: '←', right: '→', up: '↑', down: '↓', upleft: '↖', upright: '↗' };
  return (
    <span style={{
      fontFamily: 'var(--font-display)', fontSize: 22,
      color: 'var(--redline)',
      letterSpacing: -2,
      transform: `rotate(${tilt}deg)`, display: 'inline-block',
      ...style,
    }}>{arrows[dir]}</span>
  );
}

Object.assign(window, { Sidebar, TopBar, GlobalNav, MarginNote, ArrowPointer });
