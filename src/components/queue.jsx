/* global React */
const { Icon, Badge, Card, Button, MarginNote, STATUS, fmtMoney } = window;
const { useState: useStateQ } = React;

// =====================================================================
// QUEUE TABS — page-level tabs (1.10). Today / Needs Attention / Verification /
// AP Review / Settled + separate Historical Search mode.
// =====================================================================

const QUEUES = [
  { id: 'today',           label: 'Today',          note: 'arrived today' },
  { id: 'needsAttention',  label: 'Needs Attention', note: 'errors · stuck · expired' },
  { id: 'verification',    label: 'Verification',    note: 'with verifiers / acknowledgers' },
  { id: 'apReview',        label: 'AP Review',       note: 'queued for AP team' },
  { id: 'settled',         label: 'Payments/Processed ',         note: 'paid · cleared · closed' },
];

function QueueTabs({ active, onChange, counts = {}, onSearch, queues = QUEUES }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-end', gap: 0, padding: '0 28px',
      borderBottom: '2px solid var(--ink)', background: 'var(--paper-dim)',
    }}>
      {queues.map((q) => {
        const isActive = active === q.id;
        const count = counts[q.id] || 0;
        return (
          <button key={q.id} onClick={() => onChange(q.id)} style={{
            fontFamily: 'var(--font-sketch)', fontSize: 14, fontWeight: isActive ? 700 : 400,
            background: isActive ? 'var(--paper)' : 'transparent',
            color: 'var(--ink)',
            border: '2px solid ' + (isActive ? 'var(--ink)' : 'transparent'),
            borderBottom: isActive ? '2px solid var(--paper)' : '2px solid transparent',
            borderRadius: '8px 8px 0 0',
            padding: '8px 14px',
            cursor: 'pointer', marginBottom: -2,
            display: 'flex', alignItems: 'center', gap: 7,
            transform: isActive ? 'rotate(-0.3deg)' : 'none',
          }}>
            <span>{q.label}</span>
            {count > 0 && <Badge tone={isActive ? 'hl' : 'ink'}>{count}</Badge>}
          </button>
        );
      })}
      <div style={{ flex: 1 }}/>
      <button onClick={onSearch} style={{
        fontFamily: 'var(--font-sketch)', fontSize: 13,
        background: 'transparent', color: 'var(--ink)',
        border: '2px dashed var(--ink-3)', borderRadius: 6,
        padding: '6px 12px', cursor: 'pointer',
        marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6,
      }}>
        <Icon glyph="⌕" size={14}/> historical search
      </button>
    </div>
  );
}

// =====================================================================
// STATUS PILL — render a STATUS code as a sketch badge
// =====================================================================
function StatusPill({ code }) {
  const s = STATUS[code] || { label: code, tone: 'ink' };
  return <Badge tone={s.tone || 'ink'} dashed={s.tone === 'hl'}>{s.label}</Badge>;
}

// =====================================================================
// SKETCH TABLE — APEX Interactive Report stand-in
// =====================================================================
function SketchTable({ columns, rows, onPick, empty }) {
  if (!rows.length) {
    return (
      <div style={{
        margin: '20px 28px', padding: 36,
        border: '2px dashed var(--ink-3)', borderRadius: 8,
        background: 'var(--hatch-fill), var(--paper)',
        textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ink-3)',
      }}>{empty || 'nothing in this queue right now'}</div>
    );
  }
  return (
    <div style={{ padding: '14px 28px' }}>
      <div style={{
        border: '2px solid var(--ink)', borderRadius: 8,
        background: 'var(--paper)', boxShadow: 'var(--shadow-sketch)',
        overflow: 'hidden',
      }}>
        <div style={{
          display: 'grid', gridTemplateColumns: columns.map(c => c.w || '1fr').join(' '),
          fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)',
          letterSpacing: 1.5, padding: '10px 14px',
          borderBottom: '2px solid var(--ink)', background: 'var(--paper-dim)',
          gap: 12,
        }}>
          {columns.map((c) => <div key={c.key}>{c.label.toUpperCase()}</div>)}
        </div>
        {rows.map((r, i) => (
          <div key={r.id || i} onClick={() => onPick && onPick(r)} style={{
            display: 'grid', gridTemplateColumns: columns.map(c => c.w || '1fr').join(' '),
            fontFamily: 'var(--font-sketch)', fontSize: 13.5,
            padding: '10px 14px',
            borderBottom: i < rows.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
            cursor: onPick ? 'pointer' : 'default', gap: 12,
            alignItems: 'center',
          }}
          onMouseEnter={(e) => onPick && (e.currentTarget.style.background = 'var(--paper-dim)')}
          onMouseLeave={(e) => onPick && (e.currentTarget.style.background = 'transparent')}>
            {columns.map((c) => <div key={c.key} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: c.wrap ? 'normal' : 'nowrap' }}>{c.render ? c.render(r) : r[c.key]}</div>)}
          </div>
        ))}
      </div>
    </div>
  );
}

// =====================================================================
// RECORD-LEVEL TABS (1.7): Detail / Documents / Supplemental Data
// =====================================================================
function RecordTabs({ active, onChange, extra = [] }) {
  const tabs = [
    { id: 'detail',       label: 'detail' },
    { id: 'documents',    label: 'documents' },
    { id: 'supplemental', label: 'supplemental data' },
    ...extra,
  ];
  return (
    <div style={{ display: 'flex', gap: 6, padding: '0 28px', borderBottom: '2px solid var(--ink)', background: 'var(--paper)' }}>
      {tabs.map((t) => {
        const isActive = active === t.id;
        return (
          <button key={t.id} onClick={() => onChange(t.id)} style={{
            fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: isActive ? 700 : 400,
            background: isActive ? 'var(--ink)' : 'transparent',
            color: isActive ? 'var(--paper)' : 'var(--ink)',
            border: '2px solid ' + (isActive ? 'var(--ink)' : 'transparent'),
            borderBottom: 'none',
            borderRadius: '6px 6px 0 0',
            padding: '7px 14px', cursor: 'pointer',
            marginBottom: -2,
          }}>
            [ {t.label} ]
          </button>
        );
      })}
    </div>
  );
}

// =====================================================================
// FIELD PAIR — read-only label + value
// =====================================================================
function FieldPair({ label, value, mono, dashed, tilt = 0, redline, todo, style }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 2,
      padding: '6px 0',
      borderBottom: dashed ? '1.5px dashed var(--ink-5)' : 'none',
      ...style,
    }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.4 }}>
        {label.toUpperCase()}
      </span>
      <span style={{
        fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sketch)', fontSize: 14,
        color: redline ? 'var(--redline)' : 'var(--ink)',
        transform: tilt ? `rotate(${tilt}deg)` : 'none',
        textDecoration: redline ? 'underline wavy var(--redline)' : 'none',
      }}>{value}</span>
    </div>
  );
}

// =====================================================================
// EMPTY / TODO panel
// =====================================================================
function TodoPanel({ title, lines = [] }) {
  return (
    <div style={{
      margin: 28, padding: 28,
      border: '2px dashed var(--ink-3)', borderRadius: 10,
      background: 'var(--hatch-fill), var(--paper)',
      maxWidth: 720,
    }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, marginBottom: 10 }}>{title}</div>
      {lines.map((l, i) => (
        <div key={i} style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-2)', marginBottom: 6, lineHeight: 1.4 }}>
          <span style={{ color: 'var(--redline)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>TODO · </span>{l}
        </div>
      ))}
    </div>
  );
}

Object.assign(window, { QueueTabs, QUEUES, StatusPill, SketchTable, RecordTabs, FieldPair, TodoPanel });
