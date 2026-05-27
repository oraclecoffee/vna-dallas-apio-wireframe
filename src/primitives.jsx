/* global React */
const { useState } = React;

// ============================================================================
// Icon — unicode glyphs only. The whole icon system.
// ============================================================================
function Icon({ glyph, size = 18, style }) {
  return (
    <span
      aria-hidden="true"
      style={{
        fontFamily: 'var(--font-display)',
        fontSize: size,
        lineHeight: 1,
        display: 'inline-block',
        width: size,
        textAlign: 'center',
        ...style,
      }}
    >
      {glyph}
    </span>
  );
}

// ============================================================================
// Button — primary / secondary / ghost
// ============================================================================
function Button({ variant = 'secondary', size = 'md', children, onClick, disabled, style }) {
  const base = {
    fontFamily: 'var(--font-sketch)',
    fontWeight: 700,
    border: '2px solid var(--ink)',
    borderRadius: 6,
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.4 : 1,
    boxShadow: variant === 'ghost' ? 'none' : 'var(--shadow-sketch)',
    transition: 'transform 80ms, box-shadow 80ms',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    whiteSpace: 'nowrap',
  };
  const sizes = {
    sm: { fontSize: 12, padding: '4px 10px' },
    md: { fontSize: 14, padding: '7px 16px' },
    lg: { fontSize: 17, padding: '11px 22px' },
  };
  const variants = {
    primary:   { background: 'var(--ink)', color: 'var(--paper)' },
    secondary: { background: 'var(--paper)', color: 'var(--ink)' },
    ghost:     { background: 'transparent', color: 'var(--ink)', borderStyle: 'dashed' },
    danger:    { background: 'var(--paper)', color: '#c84545', borderColor: '#c84545' },
  };
  return (
    <button
      onClick={disabled ? undefined : onClick}
      style={{ ...base, ...sizes[size], ...variants[variant], ...style }}
      onMouseDown={(e) => { e.currentTarget.style.transform = 'translate(1px,1px)'; e.currentTarget.style.boxShadow = 'none'; }}
      onMouseUp={(e) => { e.currentTarget.style.transform = 'rotate(-0.3deg)'; e.currentTarget.style.boxShadow = variant === 'ghost' ? 'none' : 'var(--shadow-sketch)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'rotate(-0.3deg)'; e.currentTarget.style.boxShadow = variant === 'ghost' ? 'none' : 'var(--shadow-sketch)'; }}
    >
      {children}
    </button>
  );
}

// ============================================================================
// Field — labeled input
// ============================================================================
function Field({ label, value, onChange, placeholder, helper, error, type = 'text', readOnly, multiline, options }) {
  const inputStyle = {
    fontFamily: 'var(--font-sketch)',
    fontSize: 15,
    color: 'var(--ink)',
    background: readOnly ? 'transparent' : 'var(--paper)',
    border: readOnly ? 'none' : '2px solid var(--ink)',
    borderBottom: readOnly ? '1.5px solid var(--ink-5)' : '2px solid var(--ink)',
    borderRadius: readOnly ? 0 : 6,
    padding: readOnly ? '6px 0' : '8px 12px',
    boxShadow: readOnly ? 'none' : 'var(--shadow-sketch)',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
    resize: 'none',
  };
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)' }}>{label}</span>
      {options ? (
        <select value={value} onChange={(e) => onChange?.(e.target.value)} style={inputStyle} disabled={readOnly}>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : multiline ? (
        <textarea value={value || ''} onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder} rows={3} readOnly={readOnly} style={inputStyle}/>
      ) : (
        <input type={type} value={value || ''} onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder} readOnly={readOnly} style={inputStyle}/>
      )}
      {(helper || error) && (
        <span style={{
          fontFamily: 'var(--font-sketch)',
          fontSize: 12,
          color: error ? '#c84545' : 'var(--ink-3)',
          textDecoration: error ? 'underline wavy #c84545' : 'none',
        }}>{error || helper}</span>
      )}
    </label>
  );
}

// ============================================================================
// Card — a bordered rectangle on paper
// ============================================================================
function Card({ children, dashed, hatch, tilt = 0, style, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        border: '2px ' + (dashed ? 'dashed' : 'solid') + ' var(--ink)',
        borderRadius: 8,
        background: hatch ? 'var(--hatch-fill), var(--paper)' : 'var(--paper)',
        boxShadow: 'var(--shadow-sketch)',
        padding: 16,
        cursor: onClick ? 'pointer' : 'default',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ============================================================================
// Badge / chip
// ============================================================================
function Badge({ children, filled, dashed, tone = 'ink' }) {
  const tones = {
    ink: { color: 'var(--ink)', borderColor: 'var(--ink)', bg: filled ? 'var(--ink)' : 'var(--paper)', fg: filled ? 'var(--paper)' : 'var(--ink)' },
    red: { color: '#c84545', borderColor: '#c84545', bg: 'var(--paper)', fg: '#c84545' },
    hl:  { color: 'var(--ink)', borderColor: 'var(--ink)', bg: 'var(--highlight)', fg: 'var(--ink)' },
  };
  const t = tones[tone];
  return (
    <span style={{
      fontFamily: 'var(--font-sketch)', fontSize: 11, fontWeight: 700,
      color: t.fg, background: t.bg,
      border: `2px ${dashed ? 'dashed' : 'solid'} ${t.borderColor}`,
      borderRadius: 999, padding: '2px 9px', lineHeight: 1.3, whiteSpace: 'nowrap',
    }}>{children}</span>
  );
}

// ============================================================================
// Annotation overlay — yellow highlighter behind text
// ============================================================================
function Scribble({ children }) {
  return (
    <span style={{
      backgroundImage: 'linear-gradient(transparent 60%, var(--highlight) 60%)',
      padding: '0 2px',
    }}>{children}</span>
  );
}

// ============================================================================
// Hatched placeholder — "haven't designed this yet"
// ============================================================================
function Placeholder({ children, height = 80, style }) {
  return (
    <div style={{
      border: '2px dashed var(--ink)',
      borderRadius: 6,
      background: 'var(--hatch-fill), var(--paper)',
      minHeight: height,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)',
      padding: 16, textAlign: 'center',
      ...style,
    }}>{children}</div>
  );
}

// ============================================================================
// DeptPill — colored pill showing the department for a request / batch
// ============================================================================
function DeptPill({ dept, source, size = 'md', style }) {
  // either pass a dept descriptor directly, or a source code to look up
  const d = dept || (source ? (window.deptForSource && window.deptForSource(source)) : null);
  if (!d) return null;
  const fontSize = size === 'sm' ? 10 : 12;
  const padding  = size === 'sm' ? '2px 7px' : '3px 10px';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding, borderRadius: 999,
      border: '2px solid var(--ink)',
      background: d.color || '#5a5246',
      color: '#fbfaf6',
      fontFamily: 'var(--font-sketch)', fontSize, fontWeight: 700,
      letterSpacing: 0.2,
      whiteSpace: 'nowrap',
      boxShadow: 'var(--shadow-sketch)',
      ...style,
    }}>
      <span style={{
        width: size === 'sm' ? 14 : 16, height: size === 'sm' ? 14 : 16, borderRadius: '50%',
        background: 'rgba(255,255,255,0.18)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size === 'sm' ? 9 : 10, fontWeight: 800,
      }}>{d.short[0]}</span>
      {d.short}
    </span>
  );
}

// ============================================================================
// ActionSelect — single primary action with a chevron that opens a menu of
// alternative actions. The selected action becomes the primary; clicking the
// label fires it, clicking the chevron picks a different one.
//
// Usage:
//   const [action, setAction] = useState('post');
//   <ActionSelect
//     value={action}
//     onChange={setAction}
//     onFire={(id) => doIt(id)}
//     options={[
//       { id: 'post',     label: 'Acknowledge & Post to Fusion', glyph: '↑', hint: '...' },
//       { id: 'ack',      label: 'Acknowledge only',             glyph: '✓', hint: '...' },
//       { id: 'return',   label: 'Return to dept',               glyph: '↩', hint: '...' },
//     ]}
//   />
// ============================================================================
function ActionSelect({ value, onChange, onFire, options, disabled, size = 'md' }) {
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.id === value) || options[0];
  const padY = size === 'md' ? 9 : 6;
  const padX = size === 'md' ? 14 : 10;
  const fontSize = size === 'md' ? 14 : 12;
  return (
    <div style={{ position: 'relative', display: 'inline-flex' }}>
      <button onClick={() => onFire && onFire(current.id)} disabled={disabled} style={{
        padding: `${padY}px ${padX}px`,
        background: disabled ? 'var(--ink-5)' : 'var(--ink)', color: 'var(--paper)',
        border: '2px solid var(--ink)',
        borderRight: '2px solid var(--ink)',
        borderRadius: '8px 0 0 8px',
        fontFamily: 'var(--font-sketch)', fontWeight: 700, fontSize,
        cursor: disabled ? 'not-allowed' : 'pointer',
        boxShadow: 'var(--shadow-sketch)',
        display: 'inline-flex', alignItems: 'center', gap: 8,
      }}>
        {current.glyph && <span style={{ fontFamily: 'var(--font-display)', fontSize: fontSize + 2, lineHeight: 1 }}>{current.glyph}</span>}
        {current.label}
      </button>
      <button onClick={() => setOpen(!open)} disabled={disabled} title="other actions" style={{
        padding: `${padY}px 10px`,
        background: disabled ? 'var(--ink-5)' : 'var(--ink-2)', color: 'var(--paper)',
        border: '2px solid var(--ink)', borderLeft: '1px solid var(--paper-dim)',
        borderRadius: '0 8px 8px 0',
        fontFamily: 'var(--font-display)', fontSize: fontSize + 4, lineHeight: 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        boxShadow: 'var(--shadow-sketch)',
      }}>▾</button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 60 }}/>
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', right: 0,
            minWidth: 280, zIndex: 70,
            background: 'var(--paper)',
            border: '2px solid var(--ink)', borderRadius: 8,
            boxShadow: 'var(--shadow-sketch-lg, 4px 6px 0 var(--ink-5))',
            padding: 6,
          }}>
            {options.map(opt => (
              <div key={opt.id} onClick={() => { onChange && onChange(opt.id); setOpen(false); }} style={{
                padding: '8px 10px', borderRadius: 5,
                cursor: 'pointer',
                background: opt.id === value ? 'var(--highlight)' : 'transparent',
                display: 'flex', alignItems: 'flex-start', gap: 10,
              }}
              onMouseEnter={(e) => { if (opt.id !== value) e.currentTarget.style.background = 'var(--paper-dim)'; }}
              onMouseLeave={(e) => { if (opt.id !== value) e.currentTarget.style.background = 'transparent'; }}>
                {opt.glyph && <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1, marginTop: 1 }}>{opt.glyph}</span>}
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13.5, fontWeight: 700 }}>{opt.label}</div>
                  {opt.hint && <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)', marginTop: 2 }}>{opt.hint}</div>}
                </div>
                {opt.id === value && <span style={{ fontFamily: 'var(--font-display)', fontSize: 16 }}>✓</span>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// ApprovalChain — horizontal chain of approval stops a request / batch passes
// through. Each stop has a label, an actor, a timestamp, and a state:
//   done    — checked off; show actor + timestamp
//   current — where the work sits right now
//   future  — not yet
//   skipped — optional stop bypassed for this flow (renders dimmed + dashed)
//
// Pass stops in flow order; the component draws arrows between them.
// ============================================================================
function ApprovalChain({ stops, style }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'stretch', gap: 0,
      flexWrap: 'wrap',
      padding: '10px 6px',
      ...style,
    }}>
      {stops.map((s, i) => (
        <React.Fragment key={s.id || i}>
          <ChainStop stop={s}/>
          {i < stops.length - 1 && <ChainArrow nextState={stops[i + 1].state}/>}
        </React.Fragment>
      ))}
    </div>
  );
}

function ChainStop({ stop }) {
  const { label, actor, when, state = 'future', note } = stop;
  const isDone    = state === 'done';
  const isCurrent = state === 'current';
  const isSkipped = state === 'skipped';
  const bg = isDone    ? 'var(--ink)'
           : isCurrent ? 'var(--highlight)'
           : isSkipped ? 'var(--paper-dim)'
                       : 'var(--paper)';
  const fg = isDone    ? 'var(--paper)' : 'var(--ink)';
  return (
    <div style={{
      minWidth: 150, maxWidth: 220,
      padding: '8px 12px',
      border: '2px solid var(--ink)',
      borderStyle: isSkipped ? 'dashed' : 'solid',
      borderRadius: 8,
      background: bg, color: fg,
      opacity: isSkipped ? 0.65 : 1,
      boxShadow: isCurrent ? 'var(--shadow-sketch)' : 'none',
      display: 'flex', flexDirection: 'column', gap: 2,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{
          width: 18, height: 18, borderRadius: '50%',
          border: `2px solid ${fg}`,
          background: isDone ? 'var(--paper)' : 'transparent',
          color: isDone ? 'var(--ink)' : fg,
          fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          {isDone ? '✓' : isSkipped ? '—' : isCurrent ? '●' : ''}
        </span>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5, fontWeight: 700, lineHeight: 1.2 }}>{label}</span>
      </div>
      {isDone && (actor || when) && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: fg, opacity: 0.85, marginLeft: 24, lineHeight: 1.25 }}>
          {actor && <div>{actor}</div>}
          {when && <div>{when}</div>}
        </div>
      )}
      {isCurrent && (
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--redline)', marginLeft: 24 }}>
          {note || 'awaiting'}
        </div>
      )}
      {isSkipped && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', marginLeft: 24, letterSpacing: 1 }}>
          NOT REQUIRED
        </div>
      )}
      {!isDone && !isCurrent && !isSkipped && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', marginLeft: 24, letterSpacing: 1 }}>
          PENDING
        </div>
      )}
    </div>
  );
}

function ChainArrow({ nextState }) {
  const dimmed = nextState === 'skipped' || nextState === 'future';
  return (
    <div style={{
      alignSelf: 'center',
      fontFamily: 'var(--font-display)', fontSize: 22,
      color: dimmed ? 'var(--ink-3)' : 'var(--ink)',
      opacity: dimmed ? 0.5 : 1,
      margin: '0 2px',
      userSelect: 'none',
    }}>→</div>
  );
}

// ============================================================================
// EditSlideout — generic right-side panel for quick-editing a row from any
// queue. Renders title strap + arbitrary children + footer with primary +
// secondary actions. Pages compose their own field set inside.
// ============================================================================
function EditSlideout({
  title, subtitle, eyebrow,
  pills,           // array of React nodes shown next to title (DeptPill, StatusPill, Badge)
  onClose,
  onOpenFull,      // optional → adds an "open full record →" button bottom-left
  onSave,
  saveLabel = 'save',
  saveDisabled,
  width = 520,
  children,
  footerLeft,      // optional override for footer-left content
  tone = 'default', // 'default' | 'warn' (highlight header tinted)
}) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80 }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(40,38,32,0.32)' }}/>
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0,
        width, maxWidth: '92vw',
        background: 'var(--paper)',
        borderLeft: '3px solid var(--ink)',
        boxShadow: '-6px 0 0 var(--ink-5)',
        display: 'flex', flexDirection: 'column',
        animation: 'slide-in-right 180ms cubic-bezier(.2,.8,.3,1)',
      }}>
        {/* HEADER */}
        <div style={{
          padding: '14px 18px',
          borderBottom: '2px solid var(--ink)',
          background: tone === 'warn' ? 'var(--highlight)' : 'var(--paper-dim)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {eyebrow && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>{eyebrow.toUpperCase()}</div>}
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, lineHeight: 1.05 }}>{title}</div>
              {subtitle && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.1, marginTop: 2 }}>{subtitle}</div>}
              {pills && pills.length > 0 && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
                  {pills.map((p, i) => <React.Fragment key={i}>{p}</React.Fragment>)}
                </div>
              )}
            </div>
            <button onClick={onClose} title="close" style={{
              background: 'var(--paper)', border: '2px solid var(--ink)', borderRadius: 6,
              width: 30, height: 30, cursor: 'pointer',
              fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1,
              boxShadow: 'var(--shadow-sketch)',
            }}>×</button>
          </div>
        </div>

        {/* BODY */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {children}
        </div>

        {/* FOOTER */}
        <div style={{
          padding: '12px 18px',
          borderTop: '2px solid var(--ink)',
          background: 'var(--paper-dim)',
          display: 'flex', gap: 8, alignItems: 'center',
        }}>
          {footerLeft != null ? footerLeft : (
            onOpenFull ? <Button size="sm" variant="ghost" onClick={onOpenFull}>open full record →</Button> : <span/>
          )}
          <span style={{ flex: 1 }}/>
          <Button size="md" variant="ghost" onClick={onClose}>cancel</Button>
          {onSave && (
            <Button size="md" variant="primary" disabled={saveDisabled} onClick={onSave}>
              <Icon glyph="✓" size={12}/> {saveLabel}
            </Button>
          )}
        </div>
      </div>
      <style>{`@keyframes slide-in-right { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>
    </div>
  );
}

// ============================================================================
// EditField — labelled input for use inside an EditSlideout. Supports
// readOnly, mono font, multi-line, prefix (e.g. $), placeholder.
// ============================================================================
function EditField({ label, value, onChange, multiline, mono, type = 'text', prefix, placeholder, readOnly, hint }) {
  const sharedStyle = {
    fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sketch)',
    fontSize: 14,
    border: '2px solid ' + (readOnly ? 'var(--ink-5)' : 'var(--ink)'),
    borderRadius: 6,
    padding: '8px 10px',
    background: readOnly ? 'var(--paper-dim)' : 'var(--paper)',
    color: readOnly ? 'var(--ink-3)' : 'var(--ink)',
    width: '100%', boxSizing: 'border-box',
    boxShadow: readOnly ? 'none' : 'var(--shadow-sketch)',
  };
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 4 }}>{label.toUpperCase()}</div>
      <div style={{ position: 'relative' }}>
        {prefix && <span style={{
          position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
          fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--ink-3)', zIndex: 1,
        }}>{prefix}</span>}
        {multiline
          ? <textarea value={value || ''} readOnly={readOnly} onChange={(e) => onChange && onChange(e.target.value)} placeholder={placeholder} rows={3} style={{ ...sharedStyle, resize: 'vertical' }}/>
          : <input value={value == null ? '' : value} readOnly={readOnly} onChange={(e) => onChange && onChange(e.target.value)} type={type} placeholder={placeholder} style={{ ...sharedStyle, paddingLeft: prefix ? 24 : 10 }}/>
        }
      </div>
      {hint && <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11.5, color: 'var(--ink-3)', marginTop: 3 }}>{hint}</div>}
    </div>
  );
}

// ============================================================================
// AckModal — universal acknowledgement modal. Open it from Batch 360 /
// File 360 / Financials / system sketch — the form is the same shape so
// users see the same gate everywhere.
//
// Three affirmations the user has to tick before Acknowledge enables:
//   1. I validated the transactions
//   2. I acknowledge the totals are correct
//   3. I am authorized to acknowledge for this dept / source
//
// Primary button shows 'Acknowledge' → flips to 'Acknowledged' on submit.
// Secondary button is 'Route for acknowledgement' (passes the ack along).
// ============================================================================
function AckModal({
  title = 'Acknowledgement',
  subtitle,
  context,                        // { id, source, dept, total, count } — shown as a strap
  onClose,
  onAck,
  onRoute,
  questions,                      // optional override array of 3 strings
}) {
  const qs = questions && questions.length === 3 ? questions : [
    'I validated the transactions in this batch',
    'I acknowledge the totals and GL combinations are correct',
    "I am authorized to acknowledge for this department / source",
  ];
  const [ticks, setTicks] = useState([false, false, false]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [routed, setRouted] = useState(false);
  const allTicked = ticks.every(Boolean);

  const toggle = (i) => setTicks(prev => prev.map((v, j) => j === i ? !v : v));
  const commitAck = () => { setAcknowledged(true); onAck && onAck(); };
  const commitRoute = () => { setRouted(true); onRoute && onRoute(); };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20,
    }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(40,38,32,0.45)' }}/>

      <div style={{
        position: 'relative', zIndex: 1,
        width: 560, maxWidth: '100%', maxHeight: '92vh',
        display: 'flex', flexDirection: 'column',
        background: 'var(--paper)',
        border: '2px solid var(--ink)', borderRadius: 10,
        boxShadow: 'var(--shadow-sketch, 4px 5px 0 var(--ink-5))',
      }}>
        {/* HEADER */}
        <div style={{
          padding: '14px 18px',
          borderBottom: '2px solid var(--ink)',
          background: acknowledged ? 'var(--highlight)' : 'var(--paper-dim)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 24 }}>✓</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>
              {(subtitle || 'ACK ENGINE · 3 AFFIRMATIONS').toUpperCase()}
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, lineHeight: 1.05 }}>{title}</div>
          </div>
          <button onClick={onClose} title="close" style={{
            background: 'var(--paper)', border: '2px solid var(--ink)', borderRadius: 6,
            width: 30, height: 30, cursor: 'pointer',
            fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1,
            boxShadow: 'var(--shadow-sketch, 2px 2px 0 var(--ink-5))',
          }}>×</button>
        </div>

        {/* BODY */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {context && (
            <div style={{
              border: '1.5px dashed var(--ink-5)', borderRadius: 6,
              padding: '10px 12px',
              background: 'var(--paper-dim)',
              display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px 16px',
              fontFamily: 'var(--font-sketch)', fontSize: 12.5,
            }}>
              {context.id     && <div><span style={{ color: 'var(--ink-3)' }}>id · </span><span style={{ fontFamily: 'var(--font-mono)' }}>{context.id}</span></div>}
              {context.source && <div><span style={{ color: 'var(--ink-3)' }}>source · </span><span style={{ fontFamily: 'var(--font-mono)' }}>{context.source}</span></div>}
              {context.count  != null && <div><span style={{ color: 'var(--ink-3)' }}>lines · </span><span style={{ fontFamily: 'var(--font-mono)' }}>{context.count}</span></div>}
              {context.total  != null && <div><span style={{ color: 'var(--ink-3)' }}>total · </span><span style={{ fontFamily: 'var(--font-mono)' }}>${context.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>}
              {context.dept   && <div style={{ gridColumn: '1 / -1' }}><span style={{ color: 'var(--ink-3)' }}>dept · </span>{context.dept}</div>}
            </div>
          )}

          {/* 3 AFFIRMATIONS */}
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 6 }}>
              YOU MUST AFFIRM
            </div>
            <div style={{
              border: '2px solid var(--ink)', borderRadius: 8,
              background: 'var(--paper)',
              padding: '6px 14px',
              boxShadow: 'var(--shadow-sketch, 3px 3px 0 var(--ink-5))',
            }}>
              {qs.map((q, i) => (
                <label key={i} onClick={() => acknowledged ? null : toggle(i)} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10,
                  padding: '12px 0',
                  borderBottom: i < qs.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
                  cursor: acknowledged ? 'default' : 'pointer',
                  opacity: acknowledged ? 0.7 : 1,
                }}>
                  <span style={{
                    width: 24, height: 24, borderRadius: 4,
                    border: '2px solid var(--ink)',
                    background: ticks[i] ? 'var(--ink)' : 'var(--paper)',
                    color: 'var(--paper)',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700,
                    flexShrink: 0, marginTop: 1,
                  }}>{ticks[i] ? '✓' : ''}</span>
                  <span style={{
                    fontFamily: 'var(--font-sketch)', fontSize: 14, lineHeight: 1.35,
                    color: ticks[i] ? 'var(--ink)' : 'var(--ink-2)',
                    fontWeight: 600,
                  }}>{q}</span>
                </label>
              ))}
            </div>
          </div>

          {acknowledged && (
            <div style={{
              fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink)',
              border: '2px solid var(--ink)', borderRadius: 8,
              padding: '10px 12px',
              background: 'var(--highlight)',
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>✓</span>
              <div>
                <div><b>Acknowledged</b> · signed as k.lee · {new Date().toISOString().slice(0,10)}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)', letterSpacing: 1, marginTop: 2 }}>
                  recorded · downstream notified · audit entry written
                </div>
              </div>
            </div>
          )}
          {routed && !acknowledged && (
            <div style={{
              fontFamily: 'var(--font-sketch)', fontSize: 13,
              border: '2px solid var(--ink)', borderRadius: 8,
              padding: '10px 12px',
              background: 'var(--paper-dim)',
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>↗</span>
              <div>
                <div><b>Routed for acknowledgement</b> · sent to next approver in queue</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)', letterSpacing: 1, marginTop: 2 }}>
                  email sent · in-app badge raised
                </div>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div style={{
          padding: '12px 18px',
          borderTop: '2px solid var(--ink)',
          background: 'var(--paper-dim)',
          display: 'flex', gap: 8, alignItems: 'center',
        }}>
          <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>
            {acknowledged ? 'ack recorded — close when ready'
              : routed ? 'routed — you can still acknowledge if you affirm'
              : allTicked ? 'all 3 affirmed · ready to acknowledge'
              : `${ticks.filter(Boolean).length} of 3 affirmed`}
          </span>
          <Button size="md" variant="ghost" disabled={acknowledged || routed} onClick={commitRoute}>
            <Icon glyph="↗" size={12}/> Route for acknowledgement
          </Button>
          <Button
            size="md"
            variant={acknowledged ? 'ghost' : 'primary'}
            disabled={acknowledged || !allTicked}
            onClick={commitAck}
            style={acknowledged ? {
              background: 'var(--ink)', color: 'var(--paper)',
              borderColor: 'var(--ink)', opacity: 1,
            } : undefined}
          >
            <Icon glyph="✓" size={12}/> {acknowledged ? 'Acknowledged' : 'Acknowledge'}
          </Button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Icon, Button, Field, Card, Badge, Scribble, Placeholder, useState,
  DeptPill, ActionSelect, ApprovalChain,
  EditSlideout, EditField, AckModal });
