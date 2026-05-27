/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote, FieldPair,
        SOURCES, BATCHES, PAYMENTS, fmtMoney } = window;
const { useState: useStateO } = React;

// ACK CONFIG (3.4) — recipient lists per source × level
// =====================================================================
function AckConfig() {
  return (
    <div style={{ padding: 28, position: 'relative' }}>
      <div style={{ marginBottom: 14 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>flat ack model · v0.8</span>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>
          per source × level: recipient list + auto_ack + reminder_hours. that's all.
        </div>
      </div>
      <Card tilt={-0.2} style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '110px 130px 1fr 1fr 1fr 100px', padding: '10px 14px', borderBottom: '2px solid var(--ink)', background: 'var(--paper-dim)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, gap: 12 }}>
          <span>SOURCE</span><span>DEPT</span><span>PAYEE ACK · A</span><span>PAYMENT ACK · B</span><span>BATCH ACK · C</span><span>REMIND</span>
        </div>
        {SOURCES.slice(0, 8).map((s, i) => (
          <div key={s.code} style={{ display: 'grid', gridTemplateColumns: '110px 130px 1fr 1fr 1fr 100px', gap: 12, padding: '10px 14px', borderBottom: i < 7 ? '1.5px dashed var(--ink-5)' : 'none', fontFamily: 'var(--font-sketch)', fontSize: 12, alignItems: 'center' }}>
            <Badge>{s.code}</Badge>
            <span>{s.dept}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>data-ops, compliance</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{s.auto_ack ? <Badge tone="hl">auto-ack</Badge> : 'preparer-pool, peer'}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{s.dept.toLowerCase()}-signer, audit</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>24h</span>
          </div>
        ))}
      </Card>
</div>
  );
}


Object.assign(window, { AckConfig });
