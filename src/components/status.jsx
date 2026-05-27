/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote, FieldPair,
        SOURCES, BATCHES, PAYMENTS, fmtMoney } = window;
const { useState: useStateO } = React;

// STATUS TRACKER (3.7)
// =====================================================================
function Status() {
  const buckets = [
    { label: 'Validating',  count: 1, tone: 'ink' },
    { label: 'Failed',      count: 1, tone: 'red' },
    { label: 'Awaiting Ack', count: 4, tone: 'hl' },
    { label: 'Transmitted', count: 1 },
    { label: 'Posted',      count: 2 },
    { label: 'Paid',        count: 1 },
    { label: 'Cleared',     count: 1 },
  ];
  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 12, marginBottom: 22 }}>
        {buckets.map((b, i) => (
          <Card key={b.label} tilt={[-0.3, 0.2, -0.2, 0.4, -0.3, 0.3, -0.2][i]}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.3 }}>{b.label.toUpperCase()}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 30, marginTop: 4, color: b.tone === 'red' ? 'var(--redline)' : 'var(--ink)' }}>{b.count}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 18 }}>
        <Card tilt={-0.2}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>EVENT FEED · LIVE</div>
          {[
            ['06:14:02', '3.0', 'INGEST', 'KineTech batch 0507-A · 38 rows accepted'],
            ['06:18:44', '3.8', 'VALIDATE', 'PMT-50431 → CRITICAL · duplicate receipt-no'],
            ['07:02:11', '3.4', 'ACK', 'B-3038 acknowledged by m.tran'],
            ['07:04:50', '3.10', 'TRANSMIT', 'B-3037 → ESS Job 887412'],
            ['07:08:33', 'Fusion', 'RECEIVE', 'B-3037 invoice rows accepted (1/1)'],
            ['07:09:01', 'Fusion', 'POST', 'B-3037 posted'],
          ].map((e, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '90px 60px 90px 1fr', gap: 12, padding: '6px 0', borderBottom: '1.5px dashed var(--ink-5)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
              <span style={{ color: 'var(--ink-3)' }}>{e[0]}</span>
              <Badge>{e[1]}</Badge>
              <span style={{ fontWeight: 700 }}>{e[2]}</span>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>{e[3]}</span>
            </div>
          ))}
        </Card>
        <Card tilt={0.3} dashed>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>"WHERE'S MY CHECK?"</div>
          <input placeholder="payee or pmt id" style={{
            fontFamily: 'var(--font-sketch)', fontSize: 14,
            border: '2px solid var(--ink)', borderRadius: 6, padding: '8px 12px',
            width: '100%', boxSizing: 'border-box', boxShadow: 'var(--shadow-sketch)',
          }}/>
          </Card>
      </div>
    </div>
  );
}

// =====================================================================
// VALIDATION ENGINE (3.8)
// =====================================================================
function Validation() {
  const rules = [
    { id: 'V-001', sev: 'CRITICAL', name: 'duplicate receipt-no', kind: 'data', sources: 'ALL', phase: 'on-save' },
    { id: 'V-002', sev: 'CRITICAL', name: 'GL combination on active list', kind: 'reference', sources: 'ALL', phase: 'on-save, on-transmit' },
    { id: 'V-003', sev: 'WARNING',  name: 'amount > 1.5× source mean', kind: 'data', sources: 'ALL', phase: 'on-save' },
    { id: 'V-004', sev: 'INFO',     name: 'payee no recent activity', kind: 'data', sources: 'ALL', phase: 'on-save' },
    { id: 'V-005', sev: 'CRITICAL', name: 'POETA combination valid', kind: 'reference', sources: 'HHS-*', phase: 'on-save' },
    { id: 'V-006', sev: 'CRITICAL', name: 'address normalized (USPS)', kind: 'shape', sources: 'ALL', phase: 'on-blur' },
    { id: 'V-007', sev: 'CRITICAL', name: 'CHECKLIST: I received goods/services', kind: 'checklist', sources: '502, 504B', phase: 'on-batch' },
    { id: 'V-008', sev: 'CRITICAL', name: 'CHECKLIST: payment for authorized purpose', kind: 'checklist', sources: 'ALL', phase: 'on-batch' },
    { id: 'V-009', sev: 'WARNING',  name: 'pay group consistent across lines', kind: 'consistency', sources: 'ALL', phase: 'on-save' },
    { id: 'V-010', sev: 'CRITICAL', name: 'escheatment / stale-date', kind: 'data', sources: 'JURY', phase: 'on-batch' },
  ];
  return (
    <div style={{ padding: 28, position: 'relative' }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        <Badge>INFO · 1</Badge>
        <Badge tone="hl">WARNING · 2</Badge>
        <Badge tone="red">CRITICAL · 7 (must ack)</Badge>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--redline)' }}>
          philosophy: data-driven, not business-rule. visibility, not control.
        </span>
      </div>
      <Card tilt={-0.2} style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '70px 90px 1fr 110px 130px 140px', padding: '10px 14px', borderBottom: '2px solid var(--ink)', background: 'var(--paper-dim)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, gap: 12 }}>
          <span>ID</span><span>SEV</span><span>RULE</span><span>KIND</span><span>SOURCES</span><span>PHASE</span>
        </div>
        {rules.map((r, i) => (
          <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '70px 90px 1fr 110px 130px 140px', gap: 12, padding: '10px 14px', borderBottom: i < rules.length - 1 ? '1.5px dashed var(--ink-5)' : 'none', fontFamily: 'var(--font-sketch)', fontSize: 13, alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.id}</span>
            <Badge tone={r.sev === 'CRITICAL' ? 'red' : r.sev === 'WARNING' ? 'hl' : 'ink'} dashed={r.sev === 'INFO'}>{r.sev}</Badge>
            <span>{r.kind === 'checklist' && <span style={{ fontFamily: 'var(--font-display)', color: 'var(--redline)' }}>☐ </span>}{r.name}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{r.kind}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.sources}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{r.phase}</span>
          </div>
        ))}
      </Card>
</div>
  );
}


Object.assign(window, { Status, Validation });
