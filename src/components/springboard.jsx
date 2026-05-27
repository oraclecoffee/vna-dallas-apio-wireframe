/* global React */
const { Icon, Badge, Card, Button, MarginNote } = window;

// =====================================================================
// SPRINGBOARD — APIO Core + sister apps launcher (1.8)
// Simplified: single-column primary, secondary apps below as a list.
// =====================================================================
function Springboard({ go }) {
  const navigate = go || ((id) => { if (window.goTo) window.goTo(id); });

  const primary = {
    id: 'core', name: 'APIO Core',
    desc: '12 components · payment requests, batches, files, financials',
    glyph: '⌂', target: 'flow',
    meta: 'in build · v0.9',
  };

  const live = [
    { id: 'kiosk', name: 'Email Ack Flow', desc: 'email → SSO → acknowledge', glyph: '✉', target: 'kiosk',
      meta: 'stage 2 · sketch' },
  ];

  const onHold = [
    { id: 'admin', name: 'Administrator',  desc: 'sources, rules, roles, retention',           glyph: '⚙',
      meta: 'backlog · post-Fusion', reason: 'waiting on roles model from IAM' },
    { id: 'dm',    name: 'Data Manager',   desc: 'bulk imports, cleanup, payee dedupe',        glyph: '⇪',
      meta: 'backlog · post-Fusion', reason: 'needs ingest schema lock' },
    { id: 'apa',   name: 'AP Automation',  desc: 'invoice capture · 3-way match · post-Fusion', glyph: '⚡',
      meta: 'separate project',      reason: 'owned by vendor (Coupa)'  },
  ];

  // ─── runsheet rows in display order — primary, live, then on-hold ─────────
  const rows = [
    { kind: 'primary', tag: 'PRIMARY',   chip: 'BUILDING',  app: primary },
    ...live.map(a   => ({ kind: 'live',   tag: 'LIVE',      chip: 'SKETCH',    app: a })),
    ...onHold.map(a => ({ kind: 'hold',   tag: 'ON HOLD',   chip: 'PAUSED',    app: a })),
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', padding: '40px 56px' }}>
      {/* HEADER */}
      <div style={{
        display: 'flex', alignItems: 'baseline', gap: 18,
        paddingBottom: 14, borderBottom: '2px solid var(--ink)',
        flexWrap: 'wrap',
      }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 28 }}>Dallas County</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.5 }}>
          FINANCE · APPLICATION SPRINGBOARD
        </span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>
          signed in · k.lee (HHS preparer)
        </span>
      </div>

      {/* WELCOME */}
      <div style={{ marginTop: 28, marginBottom: 18, display: 'flex', alignItems: 'flex-end', gap: 18, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 44 }}>welcome, k.</h2>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-3)', marginBottom: 6 }}>
          pick an app to start — paused apps below are visible but not clickable.
        </div>
      </div>

      {/* RUNSHEET — single column, every row in the same skeleton */}
      <div style={{ maxWidth: 880 }}>
        {/* runsheet head */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '92px 56px 1fr 130px 36px',
          gap: 14, alignItems: 'center',
          padding: '0 14px 8px',
          borderBottom: '2px solid var(--ink)',
          fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4,
        }}>
          <span>STATUS</span>
          <span/>
          <span>APP</span>
          <span>NOTES</span>
          <span style={{ textAlign: 'right' }}>GO</span>
        </div>

        {rows.map((r, i) => <RunsheetRow key={r.app.id} row={r} index={i + 1} navigate={navigate}/>)}
      </div>

      {/* FOOTER */}
      <div style={{
        marginTop: 40, paddingTop: 12, borderTop: '1.5px dashed var(--ink-5)',
        display: 'flex', gap: 14,
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-4)', letterSpacing: 1.3,
      }}>
        <span>DALLAS COUNTY · OFFICE OF BUDGET & EVALUATION</span>
        <span>·</span>
        <span>APIO v0.9 · MAY 2026</span>
        <span>·</span>
        <span>SUPPORT: ext-4400</span>
      </div>
    </div>
  );
}

// =====================================================================
// RUNSHEET ROW — one row of the springboard runsheet.
//   columns: status pill | glyph tile | name + desc + sub-meta | notes | go
//   "primary" row uses inverted ink fill; "live" is the regular sketch card;
//   "hold" is dashed + dimmed but still a real card, not a footnote.
// =====================================================================
function RunsheetRow({ row, index, navigate }) {
  const { kind, tag, chip, app } = row;
  const onHold   = kind === 'hold';
  const primary  = kind === 'primary';
  const clickable = !onHold;

  // tone for the status chip on the LEFT margin
  const tagTone = primary ? 'ink' : onHold ? 'red' : 'hl';

  // visuals for the card body
  const cardStyle = {
    display: 'grid',
    gridTemplateColumns: '92px 56px 1fr 130px 36px',
    gap: 14, alignItems: 'center',
    padding: '14px',
    borderBottom: '1.5px dashed var(--ink-5)',
    cursor: clickable ? 'pointer' : 'not-allowed',
    background: primary ? 'var(--ink)' : 'var(--paper)',
    color: primary ? 'var(--paper)' : 'var(--ink)',
    opacity: onHold ? 0.78 : 1,
    transition: 'transform 120ms, background 120ms',
  };
  const glyphTileStyle = {
    width: 50, height: 50,
    border: '2px ' + (onHold ? 'dashed' : 'solid') + ' ' + (primary ? 'var(--paper)' : 'var(--ink)'),
    borderRadius: 6,
    background: primary ? 'transparent' : onHold ? 'var(--paper-dim)' : 'var(--paper-dim)',
    color: primary ? 'var(--paper)' : 'var(--ink)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'var(--font-display)',
    fontSize: 26, lineHeight: 1,
    boxShadow: onHold ? 'none' : 'var(--shadow-sketch)',
    transform: onHold ? 'rotate(-1.5deg)' : primary ? 'rotate(-1deg)' : 'rotate(-0.5deg)',
  };

  const onClick = () => { if (clickable) navigate(app.target); };

  return (
    <div
      onClick={onClick}
      onMouseEnter={(e) => { if (clickable) e.currentTarget.style.transform = 'translateX(3px)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateX(0)'; }}
      style={cardStyle}
    >
      {/* col 1 — STATUS pill + tiny row index */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
        <span style={{
          display: 'inline-block',
          padding: '3px 8px',
          border: '1.5px ' + (onHold ? 'dashed' : 'solid') + ' ' + (primary ? 'var(--paper)' : 'var(--ink)'),
          borderRadius: 3,
          fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 1.3,
          background: primary ? 'transparent' : onHold ? 'transparent' : 'var(--highlight)',
          color: primary ? 'var(--paper)' : 'var(--ink)',
        }}>{tag}</span>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 9,
          color: primary ? 'rgba(255,255,255,0.55)' : 'var(--ink-4)',
          letterSpacing: 1.3,
        }}>{String(index).padStart(2, '0')} · {chip}</span>
      </div>

      {/* col 2 — glyph tile */}
      <div style={glyphTileStyle}>{app.glyph}</div>

      {/* col 3 — name + desc + sub-meta */}
      <div style={{ minWidth: 0 }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: primary ? 28 : 20,
          lineHeight: 1.1,
          textDecoration: onHold ? 'line-through' : 'none',
          textDecorationColor: 'var(--ink-4)',
          textDecorationThickness: '1.5px',
        }}>{app.name}</div>
        <div style={{
          fontFamily: 'var(--font-sketch)', fontSize: 13, marginTop: 3,
          color: primary ? 'rgba(255,255,255,0.85)' : 'var(--ink-3)',
        }}>{app.desc}</div>
        {onHold && app.reason && (
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-4)',
            letterSpacing: 0.4, marginTop: 4,
          }}>↳ {app.reason}</div>
        )}
      </div>

      {/* col 4 — notes / meta */}
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 10,
        color: primary ? 'rgba(255,255,255,0.7)' : 'var(--ink-3)',
        letterSpacing: 0.6, lineHeight: 1.5,
      }}>
        {app.meta}
      </div>

      {/* col 5 — go arrow / lock */}
      <span style={{
        textAlign: 'right',
        fontFamily: 'var(--font-display)', fontSize: primary ? 26 : 20,
        color: primary ? 'var(--paper)' : onHold ? 'var(--ink-4)' : 'var(--ink-3)',
      }}>{onHold ? '×' : '→'}</span>
    </div>
  );
}

// =====================================================================
// END-TO-END FLOW — simplified, single linear column.
// Two paths (user-entered vs inbound) collapse into one shared flow,
// with the small differences noted as captions on the relevant steps.
// =====================================================================
// =====================================================================
// FLOW DIAGRAM — bare-minimum. 8 words on a line. Hand-off as a bar.
// =====================================================================
function FlowDiagram({ go }) {
  const dept = [
    { n: 1, label: 'Prepare',     go: 'payment360' },
    { n: 2, label: 'Batch',       go: 'batch360' },
    { n: 3, label: 'Acknowledge', ack: true, go: 'ack' },
    { n: 4, label: 'Submit',      go: 'batch360' },
  ];
  const fin = [
    { n: 5, label: 'Accept',   ack: true, optional: true },
    { n: 6, label: 'Audit',    ack: true, optional: true },
    { n: 7, label: 'Post',     ack: true, go: 'ap360' },
    { n: 8, label: 'Disburse', go: 'status' },
  ];

  return (
    <div style={{ padding: '40px 28px 60px', maxWidth: 920 }}>
      <h2 style={{ margin: '0 0 24px', fontFamily: 'var(--font-display)', fontSize: 28 }}>end-to-end flow</h2>

      <FlowRow label="DEPT" steps={dept} go={go}/>
      <div style={{ height: 16 }}/>
      <FlowRow label="FINANCIALS" steps={fin} go={go}/>

      <div style={{
        marginTop: 28,
        fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)',
      }}>
        <b style={{ color: 'var(--ink-2)' }}>highlighted</b> = approval · <b style={{ color: 'var(--ink-2)' }}>dashed</b> = optional · click any step
      </div>
    </div>
  );
}

function FlowRow({ label, steps, go }) {
  return (
    <div style={{ display: 'flex', alignItems: 'stretch', gap: 0 }}>
      <div style={{
        width: 90, flexShrink: 0,
        display: 'flex', alignItems: 'center',
        fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5, color: 'var(--ink-3)',
      }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, flexWrap: 'wrap' }}>
        {steps.map((s, i) => (
          <React.Fragment key={s.n}>
            <FlowChip step={s} onClick={s.go && go ? () => go(s.go) : undefined}/>
            {i < steps.length - 1 && (
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-4)' }}>→</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function FlowChip({ step: s, onClick }) {
  const ack = !!s.ack;
  const optional = !!s.optional;
  return (
    <span
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 7,
        padding: '6px 12px',
        border: '2px ' + (optional ? 'dashed' : 'solid') + ' ' + (optional ? 'var(--ink-3)' : 'var(--ink)'),
        borderRadius: 6,
        background: ack && !optional ? 'var(--highlight)' : 'var(--paper)',
        cursor: onClick ? 'pointer' : 'default',
        fontFamily: 'var(--font-display)', fontSize: 14,
        opacity: optional ? 0.8 : 1,
      }}
    >
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{s.n}</span>
      {s.label}
    </span>
  );
}

Object.assign(window, { Springboard, FlowDiagram });
