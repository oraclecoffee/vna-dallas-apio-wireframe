/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote, FieldPair,
        SOURCES, BATCHES, PAYMENTS, fmtMoney } = window;
const { useState: useStateO } = React;

// INGEST INTERFACE (3.0)
// =====================================================================
function Ingest() {
  return (
    <div style={{ padding: 28, position: 'relative' }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'baseline', marginBottom: 18 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.3 }}>
          SYSTEM-FED ONLY · HUMAN UI ENTRY HAPPENS IN PAYMENT REQ 360
        </span>
        <Button size="sm" variant="ghost"><Icon glyph="+" size={12}/> register source</Button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 18 }}>
        {SOURCES.filter(s => s.ingest === 'system').map((s, i) => (
          <Card key={s.code} tilt={[-0.3, 0.2, -0.2, 0.4, -0.3][i % 5]}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>{s.code}</span>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-3)' }}>{s.dept}</span>
              <Badge dashed style={{ marginLeft: 'auto' }}>active</Badge>
            </div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, marginTop: 4 }}>{s.name}</div>
            <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 14px' }}>
              <FieldPair label="listener" value={['file-drop','DB pull','API push','email-attach'][i % 4]} mono/>
              <FieldPair label="last ingest" value="2026-05-07 06:14" mono/>
              <FieldPair label="last 7d" value={(120 + i * 30) + ' rows'} mono/>
              <FieldPair label="auto-ack" value={s.auto_ack ? 'yes (HHS)' : 'no'} mono/>
            </div>
            <div style={{ marginTop: 10, display: 'flex', gap: 6 }}>
              <Button size="sm" variant="ghost" onClick={() => {
                const el = document.getElementById('mapping-manager-callout');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  el.style.transition = 'background 200ms';
                  el.style.background = 'var(--highlight)';
                  setTimeout(() => { el.style.background = 'var(--paper-dim)'; }, 1400);
                }
              }}>view map →</Button>
              <Button size="sm" variant="ghost">test feed</Button>
            </div>
          </Card>
        ))}
      </div>
<div id="mapping-manager-callout" style={{ marginTop: 22, padding: 16, border: '2px dashed var(--ink-3)', borderRadius: 8, background: 'var(--paper-dim)' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>maps live in Data Manager → Mapping Manager (sister app)</div>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)', marginTop: 4 }}>
          new source onboards by drawing a map, not by writing code. APIO Core just executes maps.
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// AP INTERFACE (3.10) — integration to Fusion · action: Post
// =====================================================================
function Post() {
  const ready = BATCHES.filter(b => b.status === 'BatchAckPending' || b.status === 'Acknowledged');
  const transmitted = BATCHES.filter(b => ['Transmitted','Posted','Paid','Cleared'].includes(b.status));
  return (
    <div style={{ padding: 28, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 14 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>AP INTERFACE · INTEGRATION TO FUSION</span>
        <span style={{ marginLeft: 'auto' }}/>
        <button style={{
          fontFamily: 'var(--font-sketch)', fontSize: 14,
          background: 'var(--ink)', color: 'var(--paper)',
          border: '2px solid var(--ink)', borderRadius: 6,
          padding: '6px 16px', cursor: 'pointer',
          boxShadow: 'var(--shadow-sketch)',
        }}>Post →</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
        <Card tilt={-0.2}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>READY TO POST</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, marginTop: 4 }}>{ready.length}</div>
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>batches ack'd, no critical blockers</div>
        </Card>
        <Card tilt={0.3}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>IN-FLIGHT TO FUSION</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, marginTop: 4 }}>{transmitted.length}</div>
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>posted, observing fusion</div>
        </Card>
      </div>

      <div style={{ marginTop: 22 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 10 }}>FBDI pipeline</div>
        <div style={{
          border: '2px solid var(--ink)', borderRadius: 8, padding: 18, background: 'var(--paper)',
          display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'space-between',
          boxShadow: 'var(--shadow-sketch)',
        }}>
          {['build ZIP','POST erpintegrations','capture ESS Job ID','poll until accepted','attach docs'].map((s, i, arr) => (
            <React.Fragment key={s}>
              <div style={{ flex: 1, textAlign: 'center', fontFamily: 'var(--font-sketch)', fontSize: 13, padding: 6 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1 }}>STEP {i+1}</div>
                <div>{s}</div>
              </div>
              {i < arr.length - 1 && <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ink-3)' }}>→</span>}
            </React.Fragment>
          ))}
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--redline)', marginTop: 10 }}>
          ⚠ never projects SUPPLEMENTAL DATA (1.7 invariant)
        </div>
      </div>

</div>
  );
}


Object.assign(window, { Ingest, Post });
