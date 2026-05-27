/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote,
        QueueTabs, StatusPill, SketchTable, RecordTabs, FieldPair,
        DeptPill, ActionSelect, ApprovalChain,
        PAYMENTS, BATCHES, STATUS, fmtMoney, DEPT_LABEL, deptForSource,
        filterBatchesByDept } = window;
const { useState: useStateAP } = React;

// =====================================================================
// AP 360 (3.5b) — AP team's review queue. Sits AFTER Batch 360 (dept ack)
// and BEFORE the Post / AP Interface (3.10) Fusion handshake.
//
// AP staff lifecycle for a batch:
//   Acknowledged ─review─▶ Post to Fusion ─▶ Transmitted ─poll─▶ Posted
//                                                        └─reject─▶ Rejected (back to dept)
//                  Posted ─Fusion runs PPR─▶ Paid ─bank recon─▶ Cleared
// =====================================================================

// =====================================================================
// APPROVAL CHAIN — see buildBatchChain in data.jsx.
// =====================================================================

const AP_QUEUES = [
  { id: 'auditor',     label: 'Auditor Review',  note: 'flagged PRs · audit signs off before AP can post' },
  { id: 'ready',       label: 'Ready to Post',   note: 'cleared audit (or no audit needed) · AP review' },
  { id: 'inFlight',    label: 'In Process ',     note: 'sent to fusion · awaiting confirm' },
  { id: 'settled',     label: 'Settled',         note: 'paid · cleared · closed' },
  { id: 'exceptions',  label: 'Exceptions',      note: 'rejects · holds · returned to dept' },
  { id: 'adjustments', label: 'Adjustments',     note: 'AP works cancellations · stop-pay · void · recover' },
];

// sources that require financial-audit sign-off before posting (grants,
// seizure fund, special funds, court-clerk bonds). other dept signals can
// also push a batch here: critical-validation count or total > $10k.
const AUDIT_SOURCES = new Set(['HHS-GRT', 'DA-SEZ', 'SF-12', '502', '504B']);
const AUDIT_THRESHOLD = 10000;

function needsAuditorReview(batch) {
  if (batch.auditorReview === false) return false; // explicit override
  if (batch.auditorReview === true)  return true;
  // any source token in audit list
  const toks = String(batch.source).split(/\s*\+\s*|\s*,\s*/).map(s => s.trim());
  if (toks.some(t => AUDIT_SOURCES.has(t))) return true;
  if ((batch.critical || 0) > 0) return true;
  if ((batch.total || 0) >= AUDIT_THRESHOLD) return true;
  return false;
}

function apQueueFor(batch) {
  if (batch.apReject) return 'exceptions';
  const s = batch.status;
  if (s === 'Acknowledged') return needsAuditorReview(batch) ? 'auditor' : 'ready';
  if (s === 'AuditorHold')  return 'auditor';
  if (['Transmitting','Transmitted','Received','Posted'].includes(s)) return 'inFlight';
  if (['Paid','CheckPrinted','Mailed','Cleared'].includes(s)) return 'settled';
  if (['OnHold','Failed'].includes(s)) return 'exceptions';
  return null;
}

// inject mock rows so every (department × subtab) cell shows data in the demo.
// Each dept gets at least one batch in each of auditor / ready / inFlight /
// settled / exceptions, plus the cross-dept exceptions already on file.
function withMockExceptions(batches) {
  const seed = [
    // ---- original cross-dept seeds ----
    { id: 'B-3036', source: 'CON-1',   count: 3,   total: 295.00,   status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-04', critical: 1, apReject: 'GL combination 51080-100 inactive · returned to preparer' },
    { id: 'B-3042', source: 'DA-SEZ',  count: 1,   total: 8800.00,  status: 'Acknowledged', preparer: 'k.lee',   date: '2026-05-07', critical: 0, auditorReview: true, auditorReason: 'DA seizure fund · over policy threshold' },
    { id: 'B-3043', source: 'HHS-GRT', count: 4,   total: 72300.00, status: 'Acknowledged', preparer: 'r.ortiz', date: '2026-05-07', critical: 0, auditorReason: 'Q2 grant disbursement · > $10k' },

    // ---- Sheriff (505O / 505B) — five queues ----
    { id: 'B-3044', source: '505O', count: 1,  total: 14500.00, status: 'Acknowledged', preparer: 'k.lee', date: '2026-05-07', critical: 0, auditorReview: true,  auditorReason: '505O bond > $10k policy threshold' },
    { id: 'B-3046', source: '505B', count: 5,  total: 7250.00,  status: 'Acknowledged', preparer: 'k.lee', date: '2026-05-06', critical: 0, auditorReview: false },
    { id: 'B-3047', source: '505B', count: 3,  total: 4200.00,  status: 'Transmitted',  preparer: 'k.lee', date: '2026-05-06', critical: 0 },
    { id: 'B-3048', source: '505O', count: 12, total: 22400.00, status: 'Posted',       preparer: 'k.lee', date: '2026-05-05', critical: 0 },
    { id: 'B-3032', source: '505O', count: 8,  total: 12300.00, status: 'Cleared',      preparer: 'k.lee', date: '2026-04-30', critical: 0 },
    { id: 'B-3033', source: '505B', count: 6,  total: 5900.00,  status: 'Paid',         preparer: 'k.lee', date: '2026-05-01', critical: 0 },
    { id: 'B-3045', source: '505O', count: 1,  total: 4250.00,  status: 'Acknowledged', preparer: 'k.lee', date: '2026-05-07', critical: 0, apReject: 'supplier not in Fusion AP master yet · returned to preparer' },

    // ---- HHS — extras to cover ready / exceptions (Acknowledged / Transmitted / Cleared exist already) ----
    { id: 'B-3049', source: 'HHS-RNT', count: 12, total: 13680.00, status: 'Acknowledged', preparer: 'auto',    date: '2026-05-07', critical: 0, auditorReview: false },
    { id: 'B-3051', source: 'HHS-RNT', count: 1,  total: 1180.00,  status: 'Acknowledged', preparer: 'auto',    date: '2026-05-07', critical: 0, apReject: 'payee bank account ACH-blocked · holds' },
    { id: 'B-3052', source: 'HHS-GRT', count: 2,  total: 38400.00, status: 'Paid',         preparer: 'r.ortiz', date: '2026-05-02', critical: 0 },

    // ---- Treasurer (JURY) — auditor / ready / settled / exceptions (inFlight via B-3035) ----
    { id: 'B-3053', source: 'JURY', count: 350, total: 14000.00, status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-07', critical: 1, auditorReason: 'critical validation · daily total > $10k' },
    { id: 'B-3050', source: 'JURY', count: 88,  total: 3520.00,  status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-07', critical: 0, auditorReview: false },
    { id: 'B-3054', source: 'JURY', count: 142, total: 5680.00,  status: 'Cleared',      preparer: 'd.brooks', date: '2026-04-28', critical: 0 },
    { id: 'B-3055', source: 'JURY', count: 2,   total: 80.00,    status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-07', critical: 0, apReject: 'juror SSN mismatch in 1099 master · 2 lines held' },

    // ---- Constables (CON-1) — auditor / ready / inFlight / settled (exceptions via B-3036) ----
    { id: 'B-3057', source: 'CON-1', count: 1,  total: 11200.00, status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-07', critical: 0, auditorReview: true, auditorReason: 'single line > $10k policy threshold' },
    { id: 'B-3056', source: 'CON-1', count: 4,  total: 380.00,   status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-07', critical: 0, auditorReview: false },
    { id: 'B-3058', source: 'CON-1', count: 8,  total: 760.00,   status: 'Transmitted',  preparer: 'd.brooks', date: '2026-05-05', critical: 0 },
    { id: 'B-3059', source: 'CON-1', count: 10, total: 950.00,   status: 'Cleared',      preparer: 'd.brooks', date: '2026-04-25', critical: 0 },

    // ---- JP (JP-3) — all five queues ----
    { id: 'B-3062', source: 'JP-3', count: 1, total: 12500.00, status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-07', critical: 0, auditorReview: true, auditorReason: 'JP refund > $10k · unusual for this source' },
    { id: 'B-3060', source: 'JP-3', count: 2, total: 540.00,   status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-07', critical: 0, auditorReview: false },
    { id: 'B-3063', source: 'JP-3', count: 5, total: 1200.00,  status: 'Transmitted',  preparer: 'd.brooks', date: '2026-05-05', critical: 0 },
    { id: 'B-3064', source: 'JP-3', count: 3, total: 825.00,   status: 'Paid',         preparer: 'd.brooks', date: '2026-05-01', critical: 0 },
    { id: 'B-3061', source: 'JP-3', count: 1, total: 285.00,   status: 'Acknowledged', preparer: 'd.brooks', date: '2026-05-07', critical: 1, apReject: 'duplicate of PMT-50431 already in Fusion · merge needed' },
  ];
  return [...seed, ...batches];
}

// =====================================================================
function AP360({ goPmt, dept }) {
  const [queue, setQueue] = useStateAP(() => {
    try {
      const u = new URLSearchParams(location.search);
      const fromUrl = u.get('queue');
      if (fromUrl) return fromUrl;
      const q = sessionStorage.getItem('apio-financials-queue');
      if (q) { sessionStorage.removeItem('apio-financials-queue'); return q; }
    } catch {}
    return 'auditor';
  });
  const [picked, setPicked] = useStateAP(() => {
    try {
      const u = new URLSearchParams(location.search);
      const pickedId = u.get('batch');
      if (pickedId) {
        const b = (window.withMockExceptions ? window.withMockExceptions(BATCHES) : BATCHES).find(x => x.id === pickedId);
        return b || null;
      }
    } catch {}
    return null;
  });

  if (picked) return <APBatchReview b={picked} onBack={() => setPicked(null)} goPmt={goPmt}/>;

  const scoped = filterBatchesByDept(withMockExceptions(BATCHES), dept)
    .filter(b => apQueueFor(b) !== null);

  // Adjustments count piggy-backs on Cancellations360's data set.
  const cxlScoped = (typeof window.filterCancellationsByDept === 'function')
    ? window.filterCancellationsByDept(window.CANCELLATIONS_DATA || [], dept)
    : [];
  const counts = AP_QUEUES.reduce((acc, q) => {
    if (q.id === 'adjustments') acc[q.id] = cxlScoped.length;
    else acc[q.id] = scoped.filter(b => apQueueFor(b) === q.id).length;
    return acc;
  }, {});

  // ADJUSTMENTS queue body comes from cancellations.jsx
  if (queue === 'adjustments') {
    return (
      <div>
        <QueueTabs active={queue} onChange={setQueue} counts={counts}
                   queues={AP_QUEUES} onSearch={() => alert('historical AP search')}/>
        {window.Cancellations360
          ? <window.Cancellations360 goPmt={goPmt} dept={dept}/>
          : <div style={{ padding: 24, fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)' }}>loading adjustments…</div>}
      </div>
    );
  }

  const rows = scoped.filter(b => apQueueFor(b) === queue);

  const sumTotal = rows.reduce((s, r) => s + r.total, 0);

  return (
    <div>
      <QueueTabs active={queue} onChange={setQueue} counts={counts}
                 queues={AP_QUEUES} onSearch={() => alert('historical AP search')}/>

      {/* worklist banner */}
      <div style={{ padding: '10px 28px 0', display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.5 }}>
          {rows.length} batches · {fmtMoney(sumTotal)} · {DEPT_LABEL[dept] || 'all departments'}
        </span>
        {queue === 'ready' && rows.length > 0 && (
          <Button size="sm" variant="primary">
            <Icon glyph="↑" size={12}/> post all {rows.length} →
          </Button>
        )}
        {queue === 'auditor' && (
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
            financial audit desk · these block AP until signed off
          </span>
        )}
        {queue === 'ready' && (
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
            AP review desk · k.lee → m.tran (AP audit)
          </span>
        )}
      </div>

      <SketchTable
        columns={[
          { key: 'id',     label: 'batch',     w: '110px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.id}</span> },
          { key: 'source', label: 'source · dept', w: '210px', render: (r) => (
            <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <Badge>{r.source}</Badge>
              <DeptPill source={r.source} size="sm"/>
            </span>
          )},
          { key: 'count',  label: 'count',     w: '70px',  render: (r) => <span style={{ fontFamily: 'var(--font-mono)' }}>{r.count}</span> },
          { key: 'total',  label: 'total',     w: '130px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtMoney(r.total)}</span> },
          { key: 'preparer', label: 'preparer',w: '110px' },
          { key: 'date',   label: 'dept ack',  w: '110px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.date}</span> },
          { key: 'status', label: 'status',    w: '170px', render: (r) => (
            <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <StatusPill code={r.status}/>
              {r.apReject && <Badge tone="red" dashed>rejected</Badge>}
              {r.critical ? <Badge tone="red" dashed>{r.critical} crit</Badge> : null}
            </span>
          )},
          { key: 'fusionRef', label: queue === 'auditor' ? 'audit reason' : 'fusion ref', w: '180px', render: (r) => {
            if (queue === 'auditor') {
              return (
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2, lineHeight: 1.2 }}>
                  <Badge tone="red" dashed>audit required</Badge>
                  <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)' }}>
                    {r.auditorReason || (r.critical ? 'has critical validations' : (r.total >= 10000 ? '> $10,000 policy threshold' : 'flagged source · auto-routed'))}
                  </span>
                </span>
              );
            }
            return (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>
                {r.status === 'Acknowledged' ? '—' :
                 r.status === 'Cleared' ? `ESS ${882000 + parseInt(r.id.slice(2))}` :
                 r.status === 'Paid' ? `ESS ${884000 + parseInt(r.id.slice(2))}` :
                 `ESS ${887000 + parseInt(r.id.slice(2))}`}
              </span>
            );
          }},
        ]}
        rows={rows}
        onPick={setPicked}
        empty={queue === 'auditor' ? 'no batches waiting for audit · all clear' :
               queue === 'ready' ? 'no batches waiting for AP review' :
               queue === 'inFlight' ? 'nothing in flight to Fusion right now' :
               queue === 'exceptions' ? 'no exceptions · all green' :
               'no settled batches in this window'}
      />
    </div>
  );
}

// =====================================================================
// AP BATCH REVIEW — single batch open for AP review · post button at top
// =====================================================================
function APBatchReview({ b, onBack, goPmt }) {
  const [tab, setTab] = useStateAP('detail');
  const [confirmAction, setConfirmAction] = useStateAP(null); // 'ack' | 'ackPost' | null
  const [primaryAction, setPrimaryAction] = useStateAP('ackPost');
  const realPmts = PAYMENTS.filter(p => p.batch === b.id);
  const pmts = padBatchPayments(b, realPmts);
  const isReady = b.status === 'Acknowledged' && !b.apReject;
  const rejected = !!b.apReject;
  const chain = window.buildBatchChain(b);
  const dept = deptForSource && deptForSource(b.source);

  const actionOptions = [
    { id: 'ackPost', glyph: '↑', label: 'Acknowledge & Post to Fusion',
      hint: 'AP signs off · builds FBDI · POSTs to Oracle ERP integrations · polls ESS for accept' },
    { id: 'ack',     glyph: '✓', label: 'Acknowledge only',
      hint: 'AP signs off · batch sits in Ready to Post · post in a separate action later' },
    { id: 'return',  glyph: '↩', label: 'Return to dept',
      hint: 'send the batch back to the originating department with a note' },
  ];

  return (
    <div>
      {/* BREADCRUMB */}
      <div style={{ padding: '10px 28px 0', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Button size="sm" variant="ghost" onClick={onBack}><Icon glyph="←" size={12}/> back to AP queue</Button>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>›</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink-2)' }}>{b.id}</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
          financials · AP review · post
        </span>
      </div>

      {/* SLIM HEADER STRAP — matches Batch 360 */}
      <div style={{ padding: '12px 28px 14px', display: 'flex', gap: 18, alignItems: 'flex-start', borderBottom: '2px dashed var(--ink-5)' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 32 }}>{b.id}</h2>
            <Badge>{b.source}</Badge>
            {dept && <DeptPill dept={dept} size="sm"/>}
            <StatusPill code={b.status}/>
            {b.critical > 0 && <Badge tone="red" dashed>{b.critical} unack'd CRITICAL</Badge>}
            {rejected && <Badge tone="red" dashed>fusion rejected</Badge>}
          </div>
          <div style={{ display: 'flex', gap: 22, marginTop: 6, fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-2)', flexWrap: 'wrap' }}>
            <span><b>{b.count} payments</b></span>
            <span>· {fmtMoney(b.total)}</span>
            <span>· dept ack {b.preparer}</span>
            <span>· {b.date}</span>
          </div>
        </div>
      </div>

      {rejected && (
        <div style={{
          margin: '12px 28px 0', padding: 14,
          border: '2px dashed var(--redline)', borderRadius: 8,
          background: 'rgba(218,75,75,0.06)',
          display: 'flex', alignItems: 'flex-start', gap: 12,
        }} data-redline>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--redline)' }}>!</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--redline)', letterSpacing: 1.4 }}>FUSION REJECTION</div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, marginTop: 2 }}>{b.apReject}</div>
          </div>
        </div>
      )}

      <APBatchDetail b={b} pmts={pmts} goPmt={goPmt}
        isReady={isReady} rejected={rejected}
        primaryAction={primaryAction} setPrimaryAction={setPrimaryAction}
        actionOptions={actionOptions} onFire={(id) => { if (id === 'return') alert('return-to-dept flow (mock)'); else setConfirmAction(id); }}/>

      {/* CONFIRM PANEL — only shown when user picks an action.
          Contains the pre-post checklist + commit / cancel. */}
      {confirmAction && (
        <AckConfirm
          batch={b}
          action={confirmAction}
          onCancel={() => setConfirmAction(null)}
          onCommit={() => { setConfirmAction(null); }}
        />
      )}
    </div>
  );
}

// =====================================================================
// ACK CONFIRM — the pre-post / pre-ack checklist that opens as a right
// slideout when the user picks Acknowledge or Acknowledge & Post. The
// checklist NO LONGER lives in the main detail view — it is the gate.
// =====================================================================
function AckConfirm({ batch, action, onCancel, onCommit }) {
  const b = batch;
  const willPost = action === 'ackPost';
  const items = [
    ['dept ack signed off',     true,                         'verified the originating dept finished their acknowledgement'],
    ['no critical validations', !b.critical,                  b.critical ? `${b.critical} critical line${b.critical>1?'s':''} still unresolved` : 'no reds in this batch'],
    ['GL combinations active',  !b.apReject,                  b.apReject ? 'inactive combo detected · see rejection note' : 'all combos enabled in Fusion'],
    ['supplier accts confirmed', true,                         'every payee has an active supplier site for the pay-group'],
    ['pay group consistent',     true,                         'all lines route through the same pay group / bank'],
  ];
  const blockers = items.filter(([, ok]) => !ok);
  const canCommit = blockers.length === 0;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 90 }}>
      <div onClick={onCancel} style={{ position: 'absolute', inset: 0, background: 'rgba(40,38,32,0.35)' }}/>
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0,
        width: 560, maxWidth: '92vw',
        background: 'var(--paper)',
        borderLeft: '3px solid var(--ink)',
        boxShadow: '-6px 0 0 var(--ink-5)',
        display: 'flex', flexDirection: 'column',
        animation: 'slide-in-right 180ms cubic-bezier(.2,.8,.3,1)',
      }}>
        <div style={{
          padding: '14px 20px',
          borderBottom: '2px solid var(--ink)',
          background: willPost ? 'var(--highlight)' : 'var(--paper-dim)',
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>
            {willPost ? 'ACKNOWLEDGE & POST · CONFIRM' : 'ACKNOWLEDGE · CONFIRM'}
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, lineHeight: 1.05, marginTop: 2 }}>
            {b.id} · {b.source}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 14 }}>{fmtMoney(b.total)} · {b.count} payment{b.count===1?'':'s'}</span>
            {window.DeptPill && window.deptForSource && <window.DeptPill dept={window.deptForSource(b.source)} size="sm"/>}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 8 }}>
              AP PRE-{willPost ? 'POST' : 'ACK'} CHECKLIST
            </div>
            <div style={{
              border: '2px solid var(--ink)', borderRadius: 8,
              background: 'var(--paper)',
              padding: '6px 14px',
              boxShadow: 'var(--shadow-sketch)',
            }}>
              {items.map(([label, ok, hint], i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 0',
                  borderBottom: i < items.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
                }}>
                  <span style={{
                    width: 22, height: 22, borderRadius: 4,
                    border: '2px solid var(--ink)',
                    background: ok ? 'var(--ink)' : 'var(--paper)',
                    color: 'var(--paper)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700,
                    flexShrink: 0, marginTop: 1,
                  }}>{ok ? '✓' : ''}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, fontWeight: 700, color: ok ? 'var(--ink)' : 'var(--redline)' }}>{label}</div>
                    <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', marginTop: 1 }}>{hint}</div>
                  </div>
                  {!ok && <Badge tone="red" dashed>blocker</Badge>}
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 6 }}>
              AP ACKNOWLEDGEMENT
            </div>
            <Card dashed style={{ padding: 12 }}>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13.5, lineHeight: 1.5 }}>
                By committing, you record <b>Accounts Payable acknowledgement</b> for this batch
                on behalf of <b>m.tran</b>. This is the final approval before {willPost ? 'transmittal to Fusion' : 'the batch sits in Ready to Post'}.
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10 }}>
                <input type="checkbox" defaultChecked id="apack-confirm"/>
                <label htmlFor="apack-confirm" style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>
                  I have reviewed every line and the source brief
                </label>
              </div>
            </Card>
          </div>

          {willPost && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 6 }}>
                WHAT HAPPENS NEXT
              </div>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, lineHeight: 1.55, color: 'var(--ink-2)' }}>
                Commit will: build the FBDI ZIP · POST to <code style={{ fontFamily: 'var(--font-mono)' }}>erpintegrations</code> · capture the ESS Job ID · poll until Fusion accepts. Settle / pay-run happen downstream.
              </div>
            </div>
          )}
        </div>

        <div style={{
          padding: '12px 20px',
          borderTop: '2px solid var(--ink)',
          background: 'var(--paper-dim)',
          display: 'flex', gap: 10, alignItems: 'center',
        }}>
          <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>
            {canCommit ? 'checklist clear' : `${blockers.length} blocker${blockers.length>1?'s':''} — resolve before committing`}
          </span>
          <Button size="md" variant="ghost" onClick={onCancel}>cancel</Button>
          <Button size="md" variant="primary" disabled={!canCommit} onClick={onCommit}>
            <Icon glyph={willPost ? '↑' : '✓'} size={14}/> {willPost ? 'commit · acknowledge & post' : 'commit · acknowledge'}
          </Button>
        </div>
      </div>
      <style>{`@keyframes slide-in-right { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>
    </div>
  );
}

// =====================================================================
function APBatchDetail({ b, pmts, goPmt, isReady, rejected, primaryAction, setPrimaryAction, actionOptions, onFire }) {
  const [pmtTab, setPmtTab] = useStateAP('all');

  // Replicate batch360's "needs attention" — critical lines + fusion rejects + quarantined.
  const attnRows = React.useMemo(() => {
    const out = [];
    if (b.apReject) {
      out.push({ id: b.id + '-fusion', payee: b.source + ' batch', amount: b.total, source: b.source, status: 'Rejected', reason: b.apReject, stage: 'fusion RECEIVE', kind: 'fusionReject' });
    }
    pmts.filter(p => p.critical).forEach(p => {
      out.push({ id: p.id, payee: p.payee, amount: p.amount, source: p.source, status: p.status, reason: 'CRITICAL validation unack\'d · review before transmit', stage: 'pre-ack', kind: 'critical', pmt: p });
    });
    return out;
  }, [b, pmts]);

  return (
    <div style={{ padding: 24, display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 22 }}>
      {/* LEFT — payments in batch (same look as Batch 360) */}
      <div>
        {/* MINI TABS */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 12, borderBottom: '2px solid var(--ink)' }}>
          <APPmtTab id="all"  label={`All payments · ${pmts.length}`} active={pmtTab === 'all'}  onClick={() => setPmtTab('all')}/>
          <APPmtTab id="attn" label={`Needs attention · ${attnRows.length}`} active={pmtTab === 'attn'} onClick={() => setPmtTab('attn')} tone={attnRows.length ? 'red' : undefined}/>
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.2, paddingRight: 6 }}>
            click a row to inspect the payment
          </span>
        </div>

        {pmtTab === 'all' && (
          pmts.length ? <APPaymentsGrid rows={pmts} onPick={(p) => goPmt && goPmt(p.id)} /> :
          <div style={{
            border: '2px solid var(--ink)', borderRadius: 6, padding: 30,
            textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--ink-3)',
            background: 'var(--paper)',
          }}>[ no payments — batch is shell only ]</div>
        )}

        {pmtTab === 'attn' && <APAttentionGrid rows={attnRows} onPick={(row) => row.pmt ? goPmt(row.pmt.id) : goPmt(row.id)}/>}
      </div>

      {/* RIGHT — AP review center · post button lives here (matches Batch 360's ack/transmit cards) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Card style={{ padding: 18, position: 'relative' }}>
          <div className="tape"/>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10, marginTop: 6 }}>
            AP ACKNOWLEDGEMENT · 3.5b
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <FieldPair label="reviewer" value="m.tran (AP)" dashed/>
            <FieldPair label="dept ack" value={`${b.date} · ${b.preparer}`} mono dashed/>
            <FieldPair label="status" value={
              isReady ? 'awaiting AP acknowledgement' :
              rejected ? 'fusion rejected · resolve & re-tx' :
              b.status === 'Transmitted' ? 'transmitted · awaiting fusion' :
              b.status === 'Posted' ? 'posted · awaiting PPR' :
              ['Paid', 'Cleared'].includes(b.status) ? 'settled' : 'no action'
            } dashed/>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            {isReady ? (
              <ActionSelect value={primaryAction} onChange={setPrimaryAction} onFire={onFire} options={actionOptions}/>
            ) : !rejected && b.status !== 'Acknowledged' ? (
              <Button size="md" variant="ghost"><Icon glyph="⌕" size={12}/> check Fusion status</Button>
            ) : rejected ? (
              <Button size="md" variant="ghost"><Icon glyph="↩" size={12}/> return to dept</Button>
            ) : null}
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--ink-3)', marginTop: 10 }}>
            checklist opens before any commit
          </div>
        </Card>

        <Card style={{ padding: 18 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
            SOURCE BRIEF
          </div>
          <FieldPair label="source" value={b.source} mono dashed/>
          <FieldPair label="period" value={b.date} mono dashed/>
          {b.auditorReason && <FieldPair label="auditor note" value={b.auditorReason} dashed/>}
        </Card>

        {b.critical > 0 && (
          <Card style={{ padding: 16, borderColor: 'var(--redline)', background: '#fde7e7' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Badge tone="red">BLOCKED</Badge>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 14 }}>{b.critical} CRITICAL line{b.critical > 1 ? 's' : ''}</span>
            </div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5, marginTop: 6, color: 'var(--ink-2)', lineHeight: 1.5 }}>
              Open the <b>Needs attention</b> tab to resolve before acknowledging.
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

// =====================================================================
// AP REVIEW CHAIN — simplified diagram tailored for AP clerks.
// Collapses everything that happened before AP got the batch into a single
// "Dept submitted" pill on the left. Focus is on the three central-office
// stops: Auditor (if required) → Treasurer (if required) → Accounts Payable.
// =====================================================================
function APReviewChain({ b }) {
  const fullChain = window.buildBatchChain(b);
  const dept   = fullChain.find(s => s.id === 'dept');
  const second = fullChain.find(s => s.id === '2nd');
  const auditor = fullChain.find(s => s.id === 'auditor');
  const treasurer = fullChain.find(s => s.id === 'treasurer');
  const ap = fullChain.find(s => s.id === 'ap');

  // Compose the collapsed "Dept submitted" stop — done once dept stops are past.
  const deptDone = dept.state === 'done' && (second.state === 'done' || second.state === 'skipped');
  const deptStop = {
    label: 'Dept submitted',
    actor: second.state === 'done' && second.actor ? `${dept.actor} → ${second.actor}` : (dept.actor || 'dept'),
    when: dept.when,
    state: deptDone ? 'done' : (dept.state === 'current' || second.state === 'current' ? 'current' : 'future'),
    sub: second.state === 'skipped' ? '1 level' : '2 levels acknowledged',
  };

  const stops = [deptStop, auditor, treasurer, ap];

  return (
    <div style={{
      border: '2px solid var(--ink)', borderRadius: 8,
      background: 'var(--paper)',
      boxShadow: 'var(--shadow-sketch)',
      padding: '12px 16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>AP REVIEW · CENTRAL-OFFICE LANE</span>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)' }}>auditor + treasurer are optional · skipped when not required</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'stretch', gap: 0, flexWrap: 'wrap' }}>
        {stops.map((s, i) => (
          <React.Fragment key={s.id || i}>
            <APChainStop stop={s}/>
            {i < stops.length - 1 && (
              <div style={{
                alignSelf: 'center', flexShrink: 0,
                fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)',
                margin: '0 4px',
              }}>→</div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function APChainStop({ stop }) {
  const { label, actor, when, state = 'future', sub } = stop;
  const isDone    = state === 'done';
  const isCurrent = state === 'current';
  const isSkipped = state === 'skipped';

  const bg = isDone    ? 'var(--ink)'
           : isCurrent ? 'var(--highlight)'
           : isSkipped ? 'var(--paper-dim)'
                       : 'var(--paper)';
  const fg = isDone ? 'var(--paper)' : 'var(--ink)';

  return (
    <div style={{
      minWidth: 140,
      padding: '10px 14px',
      border: '2px solid var(--ink)',
      borderStyle: isSkipped ? 'dashed' : 'solid',
      borderRadius: 8,
      background: bg, color: fg,
      opacity: isSkipped ? 0.55 : 1,
      boxShadow: isCurrent ? 'var(--shadow-sketch)' : 'none',
      display: 'flex', flexDirection: 'column', gap: 4,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <span style={{
          width: 18, height: 18, borderRadius: '50%',
          border: `2px solid ${fg}`,
          background: isDone ? 'var(--paper)' : 'transparent',
          color: isDone ? 'var(--ink)' : fg,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
          flexShrink: 0,
        }}>
          {isDone ? '✓' : isSkipped ? '—' : isCurrent ? '●' : ''}
        </span>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: 700, lineHeight: 1.15 }}>{label}</span>
      </div>
      {isDone && (actor || when) && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: fg, opacity: 0.8, marginLeft: 25, lineHeight: 1.3 }}>
          {actor && <div>{actor}</div>}
          {when && <div>{when}</div>}
        </div>
      )}
      {!isDone && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', marginLeft: 25, letterSpacing: 1 }}>
          {isCurrent ? 'YOU ARE HERE' : isSkipped ? 'NOT REQUIRED' : 'PENDING'}
        </div>
      )}
      {sub && isDone && (
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: fg, opacity: 0.6, marginLeft: 25, letterSpacing: 0.8 }}>{sub}</div>
      )}
    </div>
  );
}

// =====================================================================
// padBatchPayments — for batches whose count > the rows we have in PAYMENTS,
// synthesize realistic placeholder rows so the AP grid always shows the
// full set the user expects. The synthesized rows are clearly marked as
// 'sample' but behave like normal records (clickable, with payee + amount).
// =====================================================================
function padBatchPayments(batch, real) {
  if (!batch || real.length >= batch.count) return real;
  const missing = batch.count - real.length;
  if (missing <= 0) return real;

  // Per-source archetypes so the synthesized rows look like the real ones.
  const archetype = sourceArchetype(batch.source);
  const out = real.slice();
  const usedNames = new Set(real.map(p => p.payee));
  const baseAmt = real.length ? Math.round((batch.total - real.reduce((s, p) => s + p.amount, 0)) / missing * 100) / 100 : Math.round(batch.total / batch.count * 100) / 100;

  let nextNum = 50500;
  for (let i = 0; i < missing; i++) {
    let name = archetype.names[i % archetype.names.length];
    let suffix = 1;
    while (usedNames.has(name)) { name = `${archetype.names[i % archetype.names.length]} (${++suffix})`; }
    usedNames.add(name);
    const amt = jitterAmount(baseAmt, i, archetype.spread);
    out.push({
      id: `PMT-${nextNum + i}`,
      source: real[0]?.source || archetype.fallbackSource || batch.source.split(/[\s+]/)[0],
      payee: name,
      amount: amt,
      status: real[0]?.status || batch.status,
      batch: batch.id,
      date: batch.date,
      desc: archetype.descs[i % archetype.descs.length],
      synthetic: true,
    });
  }
  return out;
}

function jitterAmount(base, i, spread = 0.15) {
  const phase = Math.sin(i * 2.39) * spread;
  return Math.max(1, Math.round(base * (1 + phase) * 100) / 100);
}

function sourceArchetype(src) {
  const s = String(src || '').split(/[\s+]/)[0];
  if (s === 'JURY') return {
    fallbackSource: 'JURY',
    names: ['Maria Hernandez','Brandon Park','Linda Yu','Marcus Allen','Sara Patel','Jordan Lee','Ethan Khan','Priya Shah','Carlos Rivera','Aisha Williams','Daniel Choi','Olivia Brooks','Tomás Vega','Hannah Cole','Devon Hayes','Renee Cho','Isaac Mendez','Joon Park','Tasha Ford','Liam O\'Brien'],
    descs: ['Juror per diem 2026-05-03','Juror mileage 2026-05-03','Juror per diem 2026-05-03','Juror per diem 2026-05-03','Juror per diem + mileage'],
  };
  if (s === 'HHS-RNT') return {
    fallbackSource: 'HHS-RNT',
    names: ['Bluebonnet Apts LLC','Live Oak Properties','Casa Bella Apts','Mockingbird Lane LP','Highland Park Realty','Greenleaf Holdings','Cedar Court Homes','Magnolia Manor','Westmoreland Estates','Pecan Grove Apts','Stonewall Trust','Belmont Ridge LP','Pinecrest Holdings','Sunrise Properties','Trinity Heights LP'],
    descs: ['Rent assist · case mgr K.Lee · 05/26','Rent assist · case mgr R.Ortiz · 05/26','Rent assist · case mgr K.Lee · 05/26','Rent assist · case mgr M.Tran · 05/26'],
    spread: 0.25,
  };
  if (s === '502') return {
    fallbackSource: '502',
    names: ['Hassan Mehdi','Joel Anders','Renee Cho','Devon Hayes','Priya Shah','Marcus Allen','Tasha Ford','Liam O\'Brien'],
    descs: ['Cash bond refund — case 25-CR-1108','Cash bond refund — case 25-CR-1192','Cash bond refund — case 25-CR-1240','Cash bond refund'],
    spread: 0.3,
  };
  if (s === '505B') return {
    fallbackSource: '505B',
    names: ['Lone Star Bail Bonds','Aabbott Surety Co.','Texas Surety Group'],
    descs: ['Bond refund — case 24-CR-1188','Bond refund — case 25-CR-0042','Bond refund — case 25-CR-2210'],
    spread: 0.2,
  };
  if (s === '505O') return {
    fallbackSource: '505O',
    names: ['Pickens & Co Bail','Aetna Surety Bonds','Liberty Bonding Co','TX Bail Solutions'],
    descs: ['Bond refund — multi-leg','Bond refund · partial','Bond refund · full release'],
    spread: 0.2,
  };
  if (s === 'HHS-GRT') return {
    fallbackSource: 'HHS-GRT',
    names: ['United Way Dallas','Catholic Charities','Salvation Army TX','Family Gateway','Bridge Recovery Center'],
    descs: ['Q2 grant disbursement','Q2 grant disbursement','Q2 grant disbursement','Q2 grant disbursement'],
    spread: 0.05,
  };
  return {
    fallbackSource: s || 'GEN',
    names: ['Sample Payee A','Sample Payee B','Sample Payee C','Sample Payee D','Sample Payee E'],
    descs: ['Auto-generated sample line','Auto-generated sample line'],
    spread: 0.2,
  };
}
function APPmtTab({ id, label, active, tone, onClick }) {
  const dotColor = tone === 'red' ? 'var(--redline)' : 'var(--ink-3)';
  return (
    <button onClick={onClick} style={{
      padding: '8px 14px',
      background: active ? 'var(--ink)' : 'transparent',
      color: active ? 'var(--paper)' : 'var(--ink-2)',
      border: 'none',
      borderTopLeftRadius: 6, borderTopRightRadius: 6,
      cursor: 'pointer',
      fontFamily: 'var(--font-sketch)', fontSize: 13.5, fontWeight: 700,
      display: 'inline-flex', alignItems: 'center', gap: 6,
      marginBottom: -2,
      borderTop: active ? '2px solid var(--ink)' : '2px solid transparent',
      borderLeft: active ? '2px solid var(--ink)' : '2px solid transparent',
      borderRight: active ? '2px solid var(--ink)' : '2px solid transparent',
    }}>
      {tone === 'red' && <span style={{ width: 7, height: 7, borderRadius: '50%', background: active ? '#fbb' : dotColor }}/>}
      {label}
    </button>
  );
}

// =====================================================================
// PmtGateBar — per-payment flow strip (lifted from batch360.jsx so AP grid
// renders identically to the dept-side grid).
// =====================================================================
function PmtGateBar({ pmt, compact }) {
  const gates = [
    { id: 'val',  label: 'validated' },
    { id: 'ack',  label: 'ack\'d' },
    { id: 'tx',   label: 'sent to fusion' },
    { id: 'post', label: 'posted' },
    { id: 'paid', label: 'paid' },
    { id: 'clr',  label: 'cleared' },
  ];
  const orderFor = {
    Pending:           0,
    Validating:        0,
    Validated:         1,
    PayeeAckPending:   1,
    PaymentAckPending: 1,
    AckPending:        1,
    BatchAckPending:   1,
    Acknowledged:      2,
    Transmitted:       3,
    Received:          3,
    Posted:            4,
    Paid:              5,
    Cleared:           6,
    Failed:            -1,
    Quarantined:       -1,
    Rejected:          -1,
    Cancelled:         -1,
  };
  const reached = orderFor[pmt.status] ?? 0;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: compact ? 2 : 4,
      fontFamily: 'var(--font-mono)', fontSize: compact ? 8.5 : 9, color: 'var(--ink-3)',
    }}>
      {gates.map((g, i) => {
        const done = i < reached;
        const here = i === reached;
        return (
          <React.Fragment key={g.id}>
            <span style={{
              width: compact ? 8 : 9, height: compact ? 8 : 9, borderRadius: '50%',
              border: '1.5px solid var(--ink)',
              background: done ? 'var(--ink)' : here ? 'var(--highlight)' : 'var(--paper)',
            }} title={g.label}/>
            {i < gates.length - 1 && (
              <span style={{
                flex: 1, height: 1.5,
                background: done ? 'var(--ink)' : 'var(--ink-5)',
                opacity: done ? 1 : 0.6,
              }}/>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function APPaymentsGrid({ rows, onPick }) {
  const cols = '110px 1fr 110px 100px 1fr 130px';
  return (
    <div style={{
      border: '2px solid var(--ink)', borderRadius: 6,
      background: 'var(--paper)',
      boxShadow: 'var(--shadow-sketch)',
      overflow: 'hidden',
    }}>
      <div style={{
        display: 'grid', gridTemplateColumns: cols, gap: 12,
        padding: '8px 14px',
        background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)',
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3,
      }}>
        <span>PMT ID</span><span>PAYEE</span><span>STATUS</span><span style={{ textAlign: 'right' }}>AMOUNT</span><span>DESCRIPTION</span><span>FLOW</span>
      </div>
      {rows.map((p, i) => (
        <div key={p.id} onClick={() => onPick(p)} style={{
          display: 'grid', gridTemplateColumns: cols, gap: 12, alignItems: 'center',
          padding: '10px 14px',
          borderBottom: i < rows.length - 1 ? '1px dashed var(--ink-5)' : 'none',
          cursor: 'pointer',
          fontFamily: 'var(--font-sketch)', fontSize: 13,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--paper-dim)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{p.id}</span>
          <span style={{ fontWeight: 700, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {p.payee}
            {p.critical && <Badge tone="red" dashed style={{ marginLeft: 6 }}>CRIT</Badge>}
          </span>
          <StatusPill code={p.status}/>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13, textAlign: 'right' }}>{fmtMoney(p.amount)}</span>
          <span style={{ color: 'var(--ink-3)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>{p.desc}</span>
          <div style={{ minWidth: 0 }}>
            <PmtGateBar pmt={p} compact/>
          </div>
        </div>
      ))}
    </div>
  );
}

function APAttentionGrid({ rows, onPick }) {
  if (!rows.length) {
    return (
      <div style={{
        border: '2px dashed var(--ink-4)', borderRadius: 6, padding: 30,
        textAlign: 'center', fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-3)',
        background: 'var(--paper)',
        backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 8px, rgba(40,38,32,0.04) 8px 9px)',
      }}>
        nothing needs attention — critical lines and fusion rejects will surface here.
      </div>
    );
  }
  const cols = '110px 1fr 130px 100px 1fr 100px';
  return (
    <div style={{
      border: '2px solid var(--redline)', borderRadius: 6,
      background: 'var(--paper)',
      boxShadow: 'var(--shadow-sketch)',
      overflow: 'hidden',
    }}>
      <div style={{
        display: 'grid', gridTemplateColumns: cols, gap: 12,
        padding: '8px 14px',
        background: '#fde7e7', borderBottom: '2px solid var(--redline)',
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3,
      }}>
        <span>ID</span><span>PAYEE</span><span>KIND</span><span style={{ textAlign: 'right' }}>AMOUNT</span><span>WHY</span><span>STAGE</span>
      </div>
      {rows.map((r, i) => (
        <div key={r.id} onClick={() => onPick(r)} style={{
          display: 'grid', gridTemplateColumns: cols, gap: 12, alignItems: 'center',
          padding: '10px 14px',
          borderBottom: i < rows.length - 1 ? '1px dashed var(--ink-5)' : 'none',
          cursor: 'pointer',
          fontFamily: 'var(--font-sketch)', fontSize: 13,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = '#fcf2f2'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, textDecoration: 'underline' }}>{r.id}</span>
          <span style={{ fontWeight: 700, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.payee}</span>
          <Badge tone="red" dashed={r.kind === 'critical'}>{r.kind === 'fusionReject' ? 'fusion reject' : 'critical'}</Badge>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13, textAlign: 'right' }}>{fmtMoney(r.amount)}</span>
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--redline)', fontSize: 12.5 }}>{r.reason}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{r.stage}</span>
        </div>
      ))}
    </div>
  );
}

// =====================================================================
function APFusionHandshake({ b }) {
  const steps = [
    { id: 1, label: 'build FBDI ZIP',          done: b.status !== 'Acknowledged' || b.apReject },
    { id: 2, label: 'POST erpintegrations',    done: ['Transmitted','Received','Posted','Paid','Cleared'].includes(b.status) },
    { id: 3, label: 'capture ESS Job ID',      done: ['Received','Posted','Paid','Cleared'].includes(b.status) },
    { id: 4, label: 'poll until accepted',     done: ['Posted','Paid','Cleared'].includes(b.status) },
    { id: 5, label: 'attach docs (post-load)', done: ['Posted','Paid','Cleared'].includes(b.status) },
    { id: 6, label: 'PPR · check or ACH',      done: ['Paid','Cleared'].includes(b.status) },
    { id: 7, label: 'bank recon · clear',      done: b.status === 'Cleared' },
  ];
  const failed = b.apReject;
  return (
    <div style={{ padding: 28 }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 10 }}>fusion handshake · {b.id}</div>
      <Card tilt={0.2} style={{ padding: 0, overflow: 'hidden' }}>
        {steps.map((s, i) => (
          <div key={s.id} style={{
            display: 'grid', gridTemplateColumns: '50px 1fr 140px',
            gap: 14, padding: '12px 16px',
            borderBottom: i < steps.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
            alignItems: 'center',
            background: s.done ? 'var(--paper)' : 'var(--paper-dim)',
            opacity: s.done ? 1 : 0.6,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              border: '2px solid var(--ink)',
              background: s.done ? 'var(--ink)' : 'var(--paper)',
              color: s.done ? 'var(--paper)' : 'var(--ink)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700,
            }}>{s.done ? '✓' : s.id}</div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14 }}>{s.label}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', textAlign: 'right' }}>
              {s.done ? 'complete' : failed && s.id === 4 ? 'fusion rejected' : 'pending'}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

Object.assign(window, { AP360, padBatchPayments });
