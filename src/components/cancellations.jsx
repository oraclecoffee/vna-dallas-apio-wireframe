/* global React */
const { Icon, Badge, Card, Button, Placeholder, Field,
        QueueTabs, StatusPill, SketchTable, RecordTabs, FieldPair,
        STATUS, fmtMoney, DEPT_LABEL, sourceCodesForDept } = window;
const { useState: useStateC } = React;

// =====================================================================
// CANCELLATIONS 360
//
// A new request TYPE created when someone hits "Request cancellation"
// on a Payment Req 360. Owns its own queue. Lifecycle:
//
//   OpenAtTreasurer ─Treasurer issues stop-pay / ACH return─▶ ActionTaken
//   OpenAtAP        ─AP voids invoice in Oracle Fusion──────▶ ActionTaken
//   OpenInternal    ─APIO marks cancelled (pre-Fusion)──────▶ ActionTaken
//   ActionTaken     ─requester / dept reviews outcome──────▶ Dispositioned
//
// Routing depends on where the original payment sits in the pipeline:
//   Pending / Validated / Acknowledged   →  Internal (APIO-only)
//   Transmitted / Posted                 →  AP (Oracle Fusion)
//   Paid / CheckPrinted / Mailed         →  Treasurer (banking portal)
//   Cleared                              →  Treasurer (ACH return / recovery)
// =====================================================================

const CXL_QUEUES = [
  { id: 'atTreasurer',  label: 'At Treasurer',  note: "banking-portal action · stop-pay · ACH return" },
  { id: 'atAP',         label: 'At AP',         note: 'Oracle Fusion · void · credit memo' },
  { id: 'internal',     label: 'Internal',      note: 'pre-Fusion · APIO marks cancelled' },
  { id: 'inProgress',   label: 'In Progress',   note: 'action taken · awaiting disposition' },
  { id: 'dispositioned', label: 'Dispositioned', note: 'closed' },
];

const CANCELLATIONS = [
  // ---- Treasurer queue: pmts past Fusion, need banking-portal action ----
  { id: 'CXL-1042', pmtId: 'PMT-50428', pmtPayee: 'Maria Hernandez',     pmtSource: 'JURY',    pmtAmount: 40.00,    pmtStage: 'Paid',         pmtBatch: 'B-3035', dept: 'Treasurer',   requestedBy: 'd.brooks', requestedAt: '2026-05-07 11:14', reason: 'duplicate · juror also paid in cash by clerk error',     owner: 'Treasurer', actionPath: 'banking-portal', status: 'OpenAtTreasurer' },
  { id: 'CXL-1040', pmtId: 'PMT-50441', pmtPayee: 'Casa Bella Apts',     pmtSource: 'HHS-RNT', pmtAmount: 1100.00,  pmtStage: 'Cleared',      pmtBatch: 'B-3025', dept: 'HHS',         requestedBy: 'r.ortiz',  requestedAt: '2026-05-06 15:22', reason: 'tenant moved out 04/15 · overpayment for May',           owner: 'Treasurer', actionPath: 'banking-portal', status: 'OpenAtTreasurer' },
  // sheriff coverage
  { id: 'CXL-1050', pmtId: 'PMT-50409', pmtPayee: 'Aetna Surety Bonds',  pmtSource: '505B',    pmtAmount: 3200.00,  pmtStage: 'Paid',         pmtBatch: 'B-3033', dept: 'Sheriff',     requestedBy: 'k.lee',    requestedAt: '2026-05-07 09:42', reason: 'wrong surety · bond was posted by Lone Star not Aetna',  owner: 'Treasurer', actionPath: 'banking-portal', status: 'OpenAtTreasurer' },
  { id: 'CXL-1051', pmtId: 'PMT-50415', pmtPayee: 'Pickens & Co Bail',   pmtSource: '505O',    pmtAmount: 800.00,   pmtStage: 'Cleared',      pmtBatch: 'B-3032', dept: 'Sheriff',     requestedBy: 'k.lee',    requestedAt: '2026-05-07 10:05', reason: 'court vacated bond · funds recoverable',                 owner: 'Treasurer', actionPath: 'banking-portal', status: 'OpenAtTreasurer' },

  // ---- AP queue: pmts mid-flight in Oracle, AP voids ----
  { id: 'CXL-1041', pmtId: 'PMT-50425', pmtPayee: 'United Way Dallas',   pmtSource: 'HHS-GRT', pmtAmount: 25000.00, pmtStage: 'Transmitted',  pmtBatch: 'B-3037', dept: 'HHS',         requestedBy: 'r.ortiz',  requestedAt: '2026-05-07 08:11', reason: 'wrong amount · should have been 24,500',                 owner: 'AP',        actionPath: 'oracle',         status: 'OpenAtAP' },
  { id: 'CXL-1043', pmtId: 'PMT-50423', pmtPayee: 'Live Oak Properties', pmtSource: 'HHS-RNT', pmtAmount: 980.00,   pmtStage: 'Posted',       pmtBatch: 'B-3038', dept: 'HHS',         requestedBy: 'k.lee',    requestedAt: '2026-05-07 10:02', reason: 'payee bank changed · need to re-issue with new account', owner: 'AP',        actionPath: 'oracle',         status: 'OpenAtAP' },
  // sheriff coverage
  { id: 'CXL-1052', pmtId: 'PMT-50418', pmtPayee: 'Liberty Bonding Co',  pmtSource: '505B',    pmtAmount: 1750.00,  pmtStage: 'Transmitted',  pmtBatch: 'B-3047', dept: 'Sheriff',     requestedBy: 'k.lee',    requestedAt: '2026-05-07 11:18', reason: 'GL combo wrong · should hit 505O not 505B',              owner: 'AP',        actionPath: 'oracle',         status: 'OpenAtAP' },
  { id: 'CXL-1053', pmtId: 'PMT-50419', pmtPayee: 'TX Bail Solutions',   pmtSource: '505O',    pmtAmount: 2400.00,  pmtStage: 'Posted',       pmtBatch: 'B-3048', dept: 'Sheriff',     requestedBy: 'k.lee',    requestedAt: '2026-05-07 11:45', reason: 'duplicate · already paid as PMT-50411',                  owner: 'AP',        actionPath: 'oracle',         status: 'OpenAtAP' },

  // ---- Internal: pre-Fusion · APIO-only cancel ----
  { id: 'CXL-1044', pmtId: 'PMT-50420', pmtPayee: 'Pickens & Co Bail',   pmtSource: '505O',    pmtAmount: 1200.00,  pmtStage: 'Pending',      pmtBatch: null,     dept: 'Sheriff',     requestedBy: 'k.lee',    requestedAt: '2026-05-07 12:00', reason: 'wrong amount on intake form · should be 1400',           owner: 'Internal',  actionPath: 'apio-only',      status: 'OpenInternal' },
  { id: 'CXL-1045', pmtId: 'PMT-50432', pmtPayee: 'Donna Estrada',        pmtSource: 'CON-1',   pmtAmount: 75.00,    pmtStage: 'Pending',      pmtBatch: null,     dept: 'Constable',   requestedBy: 'd.brooks', requestedAt: '2026-05-07 13:11', reason: 'case dismissed · no service fee owed',                   owner: 'Internal',  actionPath: 'apio-only',      status: 'OpenInternal' },
  // extra sheriff coverage
  { id: 'CXL-1054', pmtId: 'PMT-50421', pmtPayee: 'Lone Star Bail Bonds', pmtSource: '505B',   pmtAmount: 1500.00,  pmtStage: 'Validated',    pmtBatch: null,     dept: 'Sheriff',     requestedBy: 'k.lee',    requestedAt: '2026-05-07 13:30', reason: 'preparer error · bond was already returned by clerk',    owner: 'Internal',  actionPath: 'apio-only',      status: 'OpenInternal' },

  // ---- In progress: action recorded, awaiting disposition ----
  { id: 'CXL-1039', pmtId: 'PMT-50434', pmtPayee: 'Hassan Mehdi',         pmtSource: '502',     pmtAmount: 500.00,   pmtStage: 'Paid',         pmtBatch: 'B-3030', dept: 'County Clerk', requestedBy: 'k.lee', requestedAt: '2026-05-05 13:30', reason: 'court vacated · bond return reversed',                  owner: 'Treasurer', actionPath: 'banking-portal', status: 'ActionTaken', actionRef: 'JPM stop-pay #SP-9920',     actionBy: 'm.tran', actionAt: '2026-05-06 09:14' },
  { id: 'CXL-1037', pmtId: 'PMT-50422', pmtPayee: 'Bluebonnet Apts LLC', pmtSource: 'HHS-RNT', pmtAmount: 1145.00,  pmtStage: 'Posted',       pmtBatch: 'B-3038', dept: 'HHS',         requestedBy: 'r.ortiz',  requestedAt: '2026-05-06 09:00', reason: 'wrong period · should be 05/26 not 04/26',                owner: 'AP',        actionPath: 'oracle',         status: 'ActionTaken', actionRef: 'Fusion VOID #VC-22018',     actionBy: 'm.tran', actionAt: '2026-05-06 11:48' },
  // sheriff coverage
  { id: 'CXL-1055', pmtId: 'PMT-50410', pmtPayee: 'Pickens & Co Bail',    pmtSource: '505O',    pmtAmount: 950.00,   pmtStage: 'Paid',         pmtBatch: 'B-3032', dept: 'Sheriff',    requestedBy: 'k.lee',    requestedAt: '2026-05-06 14:20', reason: 'duplicate refund — surety already received check by hand', owner: 'Treasurer', actionPath: 'banking-portal', status: 'ActionTaken', actionRef: 'JPM stop-pay #SP-9931',   actionBy: 'm.tran', actionAt: '2026-05-07 08:50' },

  // ---- Dispositioned (closed) ----
  { id: 'CXL-1038', pmtId: 'PMT-50429', pmtPayee: 'Brandon Park',          pmtSource: 'JURY',    pmtAmount: 40.00,    pmtStage: 'Posted',       pmtBatch: 'B-3035', dept: 'Treasurer',  requestedBy: 'd.brooks', requestedAt: '2026-05-04 14:00', reason: 'wrong juror id · juror was Brad not Brandon',           owner: 'AP',        actionPath: 'oracle',         status: 'Dispositioned', actionRef: 'Fusion VOID #VC-22014', actionBy: 'm.tran', actionAt: '2026-05-05 11:11', disposition: 'voided · new pmt issued PMT-50441',     dispoBy: 'm.tran', dispoAt: '2026-05-05 11:30' },
  { id: 'CXL-1036', pmtId: 'PMT-50412', pmtPayee: 'Lone Star Bail Bonds', pmtSource: '505B',    pmtAmount: 1500.00,  pmtStage: 'Paid',         pmtBatch: 'B-3032', dept: 'Sheriff',     requestedBy: 'k.lee',    requestedAt: '2026-04-29 10:14', reason: 'wrong case · refund applied to 24-CR-1199 not 1188',     owner: 'Treasurer', actionPath: 'banking-portal', status: 'Dispositioned', actionRef: 'JPM ACH return #AR-77310', actionBy: 'm.tran', actionAt: '2026-04-30 13:01', disposition: 'recovered · funds back in 505B account', dispoBy: 'k.lee',   dispoAt: '2026-05-01 09:30' },
  { id: 'CXL-1030', pmtId: 'PMT-50331', pmtPayee: 'Aaron Whitaker',        pmtSource: 'JP-3',    pmtAmount: 285.00,   pmtStage: 'Cleared',      pmtBatch: 'B-3010', dept: 'JP',          requestedBy: 'd.brooks', requestedAt: '2026-04-20 11:14', reason: 'duplicate · already refunded in person at the JP',       owner: 'Treasurer', actionPath: 'banking-portal', status: 'Dispositioned', actionRef: 'JPM ACH return #AR-77150', actionBy: 'm.tran', actionAt: '2026-04-21 10:00', disposition: 'recovered',                            dispoBy: 'd.brooks', dispoAt: '2026-04-21 14:00' },
];

function cxlQueueFor(c) {
  if (c.status === 'OpenAtTreasurer') return 'atTreasurer';
  if (c.status === 'OpenAtAP')        return 'atAP';
  if (c.status === 'OpenInternal')    return 'internal';
  if (c.status === 'ActionTaken')     return 'inProgress';
  if (c.status === 'Dispositioned')   return 'dispositioned';
  return 'atTreasurer';
}

// dept lens uses original payment's source dept
function filterCxlByDept(rows, dept) {
  const codes = sourceCodesForDept(dept);
  if (!codes) return rows;
  return rows.filter(r => codes.has(r.pmtSource));
}

function ownerBadge(owner) {
  if (owner === 'Treasurer') return <Badge tone="hl">Treasurer</Badge>;
  if (owner === 'AP')        return <Badge tone="hl">AP</Badge>;
  if (owner === 'Internal')  return <Badge dashed>APIO-only</Badge>;
  return <Badge dashed>{owner}</Badge>;
}

// =====================================================================
function Cancellations360({ pickedId, onPickedConsumed, goPmt, dept }) {
  const [queue, setQueue] = useStateC('atTreasurer');
  const [picked, setPicked] = useStateC(null);

  React.useEffect(() => {
    if (pickedId) {
      const c = CANCELLATIONS.find(x => x.id === pickedId);
      if (c) { setPicked(c); onPickedConsumed && onPickedConsumed(); }
    }
  }, [pickedId]);

  if (picked) return <CxlRecord c={picked} onBack={() => setPicked(null)} goPmt={goPmt}/>;

  const scoped = filterCxlByDept(CANCELLATIONS, dept);
  const counts = CXL_QUEUES.reduce((acc, q) => {
    acc[q.id] = scoped.filter(c => cxlQueueFor(c) === q.id).length;
    return acc;
  }, {});
  const rows = scoped.filter(c => cxlQueueFor(c) === queue);

  return (
    <div>
      <div style={{ padding: '14px 28px 8px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
          a cancellation is a request — it lives until someone fixes the world outside APIO and dispositions it
        </span>
      </div>

      <QueueTabs active={queue} onChange={setQueue} counts={counts}
                 queues={CXL_QUEUES} onSearch={() => alert('historical cancellation search')}/>

      <div style={{ padding: '10px 28px 0', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.5 }}>
        {rows.length} cancellations · {DEPT_LABEL[dept] || 'all departments'}
      </div>

      <SketchTable
        columns={[
          { key: 'id',         label: 'cancel id', w: '110px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.id}</span> },
          { key: 'pmt',        label: 'original pmt', w: '160px', render: (r) => (
            <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.pmtId}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{r.pmtSource} · {r.pmtStage.toLowerCase()}</span>
            </span>
          ) },
          { key: 'payee',      label: 'payee',     w: '1fr' },
          { key: 'amount',     label: 'amount',    w: '110px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtMoney(r.pmtAmount)}</span> },
          { key: 'reason',     label: 'reason',    w: '1.5fr', wrap: true, render: (r) => <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5 }}>{r.reason}</span> },
          { key: 'owner',      label: 'owner',     w: '110px', render: (r) => ownerBadge(r.owner) },
          { key: 'requestedAt', label: 'opened',   w: '130px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.requestedAt}</span> },
        ]}
        rows={rows}
        onPick={setPicked}
        empty={queue === 'atTreasurer'   ? "nothing waiting on the Treasurer's desk" :
               queue === 'atAP'          ? 'no Oracle-side cancellations waiting on AP' :
               queue === 'internal'      ? 'no pre-Fusion cancellations' :
               queue === 'inProgress'    ? 'no cancellations awaiting disposition' :
               'no closed cancellations in this window'}
      />
    </div>
  );
}

// =====================================================================
// CANCELLATION RECORD — action panel · disposition panel · timeline
// =====================================================================
function CxlRecord({ c, onBack, goPmt }) {
  const [actionRef, setActionRef] = useStateC(c.actionRef || '');
  const [actionNote, setActionNote] = useStateC('');
  const [dispoOutcome, setDispoOutcome] = useStateC('voided');
  const [dispoNote, setDispoNote] = useStateC(c.disposition || '');
  const [stage, setStage] = useStateC(c.status);

  // Per-stage UI state
  const isOpen = stage.startsWith('Open');
  const isInProgress = stage === 'ActionTaken';
  const isClosed = stage === 'Dispositioned';

  const actionPathLabel = {
    'banking-portal': 'Banking portal (JPMorgan ACCESS)',
    'oracle':         'Oracle Fusion (Manage Invoices)',
    'apio-only':      'APIO only · no external system',
  }[c.actionPath];

  return (
    <div>
      <div style={{ padding: '10px 28px 0', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Button size="sm" variant="ghost" onClick={onBack}><Icon glyph="←" size={12}/> back to queue</Button>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>›</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{c.id}</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
          cancellation 360 · request · act · disposition
        </span>
      </div>

      {/* header card */}
      <div style={{ padding: '12px 28px 14px', borderBottom: '2px dashed var(--ink-5)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 32 }}>{c.id}</h2>
          <Badge>cancellation</Badge>
          {ownerBadge(c.owner)}
          <CxlStatus status={stage}/>
        </div>
        <div style={{ display: 'flex', gap: 22, marginTop: 6, fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-2)', flexWrap: 'wrap' }}>
          <span>opened {c.requestedAt} by <b>{c.requestedBy}</b></span>
          <span>· dept {c.dept}</span>
          <span>· path: <b>{actionPathLabel}</b></span>
        </div>
      </div>

      <div style={{ padding: 24, display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 20 }}>

        {/* LEFT — what's being cancelled, why */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* original payment */}
          <Card tilt={-0.2} style={{ padding: 18 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
              ORIGINAL PAYMENT
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <a onClick={() => goPmt && goPmt(c.pmtId)} style={{
                fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700,
                cursor: 'pointer', textDecoration: 'underline',
              }}>{c.pmtId}</a>
              <Badge>{c.pmtSource}</Badge>
              <StatusPill code={c.pmtStage}/>
              {c.pmtBatch && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                  · batch <b>{c.pmtBatch}</b>
                </span>
              )}
            </div>
            <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px' }}>
              <FieldPair label="payee" value={c.pmtPayee} dashed/>
              <FieldPair label="amount" value={fmtMoney(c.pmtAmount)} mono dashed/>
              <FieldPair label="dept" value={c.dept} dashed/>
              <FieldPair label="current stage" value={c.pmtStage} mono dashed/>
            </div>
          </Card>

          {/* reason */}
          <Card tilt={0.3} style={{ padding: 18 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 8 }}>
              REASON FOR CANCELLATION
            </div>
            <div style={{
              border: '1.5px dashed var(--ink-5)', borderRadius: 6,
              padding: '10px 12px', background: 'var(--paper-dim)',
              fontFamily: 'var(--font-sketch)', fontSize: 15,
            }}>
              {c.reason}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6 }}>
              requested by {c.requestedBy} · {c.requestedAt}
            </div>
          </Card>

          {/* timeline */}
          <CxlTimeline c={c} stage={stage}/>
        </div>

        {/* RIGHT — action + disposition */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* ACTION PANEL — depends on owner */}
          <Card tilt={0.2} style={{ padding: 18, position: 'relative' }}>
            <div className="tape"/>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6, marginTop: 6 }}>
              {c.owner === 'Internal'  ? 'ACTION · MARK CANCELLED IN APIO' :
               c.owner === 'AP'        ? 'ACTION · AP RECORDS ORACLE-SIDE VOID' :
                                         'ACTION · TREASURER RECORDS BANKING-PORTAL ACTION'}
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 10 }}>
              {actionInstruction(c)}
            </div>

            {/* if action already taken, show it */}
            {(isInProgress || isClosed) ? (
              <div style={{
                border: '2px solid var(--ink)', borderRadius: 6,
                padding: '10px 12px', background: 'var(--highlight)',
              }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>ACTION RECORDED</div>
                <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, fontWeight: 700, marginTop: 2 }}>{c.actionRef}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 2 }}>by {c.actionBy} · {c.actionAt}</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Field
                  label={c.actionPath === 'oracle' ? 'Oracle ref · ESS job / void number' :
                         c.actionPath === 'banking-portal' ? 'banking portal ref · stop-pay / return #' :
                         'APIO cancel note'}
                  value={actionRef}
                  onChange={setActionRef}
                  placeholder={c.actionPath === 'oracle' ? 'Fusion VOID #VC-...' :
                               c.actionPath === 'banking-portal' ? 'JPM stop-pay #SP-...' :
                               '— short note —'}
                />
                <Field
                  label="notes"
                  value={actionNote}
                  onChange={setActionNote}
                  multiline
                  placeholder="who you spoke to · attached evidence · anything weird"
                />
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button size="md" variant="primary" disabled={!actionRef} onClick={() => setStage('ActionTaken')}>
                    <Icon glyph="✓" size={14}/> record action taken
                  </Button>
                  <Button size="md" variant="ghost"><Icon glyph="+" size={12}/> attach evidence</Button>
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--ink-3)', marginTop: 2 }}>
                  recording an action moves this to <b>in progress</b> — disposition unlocks below
                </div>
              </div>
            )}
          </Card>

          {/* DISPOSITION PANEL — unlocked once action taken */}
          <Card tilt={-0.3} style={{ padding: 18 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
              DISPOSITION · close the cancellation
            </div>

            {isClosed ? (
              <div style={{
                border: '2px solid var(--ink)', borderRadius: 6,
                padding: '10px 12px', background: 'var(--paper-dim)',
              }}>
                <Badge>dispositioned</Badge>
                <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, fontWeight: 700, marginTop: 4 }}>{c.disposition}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 2 }}>by {c.dispoBy} · {c.dispoAt}</div>
              </div>
            ) : !isInProgress ? (
              <div style={{
                border: '1.5px dashed var(--ink-5)', borderRadius: 6, padding: 12,
                background: 'var(--paper-dim)',
                fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)',
              }}>
                <Icon glyph="!" size={12}/> locked — record the {c.owner === 'Internal' ? 'APIO cancel' : 'external action'} first
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Field
                  label="outcome"
                  value={dispoOutcome}
                  onChange={setDispoOutcome}
                  options={c.owner === 'AP'
                    ? ['voided', 'voided · new pmt issued', 'partial credit memo', 'unable to void (already paid by Fusion)']
                    : c.owner === 'Treasurer'
                      ? ['recovered', 'stop-pay placed (pending bank)', 'ACH returned', 'unrecoverable · write-off']
                      : ['cancelled in APIO', 'cancelled · replacement created', 'kept · no change needed']
                  }
                />
                <Field
                  label="notes"
                  value={dispoNote}
                  onChange={setDispoNote}
                  multiline
                  placeholder="what the requester needs to know · new pmt id if any"
                />
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button size="md" variant="primary" onClick={() => setStage('Dispositioned')}>
                    <Icon glyph="✓" size={14}/> disposition · close
                  </Button>
                  <Button size="md" variant="ghost">return to requester</Button>
                </div>
              </div>
            )}
          </Card>

          {/* WATCH — links back to source pmt */}
          <Card tilt={0.2} style={{ padding: 14 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6 }}>
              WATCH
            </div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>
              dispositioning this also writes a note onto <a onClick={() => goPmt && goPmt(c.pmtId)} style={{ cursor: 'pointer', textDecoration: 'underline', fontFamily: 'var(--font-mono)' }}>{c.pmtId}</a> in payment 360 — preparers see the link both ways.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

// helper · what the action panel says
function actionInstruction(c) {
  if (c.owner === 'Internal') {
    return 'mark this payment cancelled in APIO — pre-Fusion · no external system';
  }
  if (c.owner === 'AP') {
    if (c.pmtStage === 'Transmitted') return 'open Oracle Fusion · Manage Invoices · cancel before posting';
    if (c.pmtStage === 'Posted')      return 'open Oracle Fusion · Manage Invoices · void invoice';
    return 'open Oracle Fusion · take Oracle-side action';
  }
  // Treasurer
  if (c.pmtStage === 'Paid' || c.pmtStage === 'CheckPrinted' || c.pmtStage === 'Mailed')
    return 'open JPMorgan ACCESS · place stop-payment on the check / ACH';
  if (c.pmtStage === 'Cleared')
    return 'open JPMorgan ACCESS · initiate ACH return / recovery';
  return 'take banking-side action';
}

// status pill specific to cancellations
function CxlStatus({ status }) {
  const map = {
    OpenAtTreasurer: { label: "open · at Treasurer", tone: 'hl' },
    OpenAtAP:        { label: "open · at AP",        tone: 'hl' },
    OpenInternal:    { label: 'open · APIO-only',    tone: 'ink' },
    ActionTaken:     { label: 'action taken',        tone: 'ink' },
    Dispositioned:   { label: 'dispositioned',       tone: 'ink' },
  };
  const s = map[status] || { label: status, tone: 'ink' };
  return <Badge tone={s.tone} dashed={s.tone === 'hl'}>{s.label}</Badge>;
}

// =====================================================================
// TIMELINE — request → routed → action → disposition
// =====================================================================
function CxlTimeline({ c, stage }) {
  const events = [
    { time: c.requestedAt,   module: '3.2',    kind: 'REQUEST', msg: `cancellation opened on ${c.pmtId}`, actor: c.requestedBy },
    { time: c.requestedAt,   module: 'router', kind: 'ROUTE',   msg: `pmt at "${c.pmtStage}" → routed to ${c.owner === 'Internal' ? 'APIO-only' : c.owner}`, actor: 'system' },
    { time: c.requestedAt,   module: '3.4',    kind: 'NOTIFY',  msg: c.owner === 'Internal' ? 'requester notified — APIO-only cancel' : `${c.owner} queue notified · email + dashboard badge`, actor: '3.4 notifier', tone: 'hl' },

    (stage === 'ActionTaken' || stage === 'Dispositioned')
      ? { time: c.actionAt || '—', module: c.actionPath === 'oracle' ? 'Oracle' : c.actionPath === 'banking-portal' ? 'Bank' : 'APIO',
          kind: 'ACT', msg: `action recorded · ${c.actionRef || '(no ref)'}`, actor: c.actionBy || '—' }
      : { time: '—', module: '—', kind: 'PENDING', tone: 'hl', msg: `awaiting action from ${c.owner === 'Internal' ? 'requester' : c.owner}`, actor: '—' },

    stage === 'Dispositioned'
      ? { time: c.dispoAt || '—', module: '3.2', kind: 'CLOSE', msg: `dispositioned — ${c.disposition}`, actor: c.dispoBy || '—' }
      : null,
  ].filter(Boolean);

  return (
    <Card tilt={-0.15} style={{ padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>TIMELINE</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{events.length} events</span>
      </div>
      <div>
        {events.map((e, i) => (
          <div key={i} style={{
            display: 'grid', gridTemplateColumns: '130px 24px 90px 130px 1fr',
            gap: 12, alignItems: 'flex-start',
            padding: '10px 0',
            borderBottom: i < events.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{e.time}</span>
            <span style={{
              width: 16, height: 16, borderRadius: '50%',
              border: '2px solid var(--ink)',
              background: e.tone === 'red' ? 'var(--redline)' : e.tone === 'hl' ? 'var(--highlight)' : 'var(--ink)',
              marginTop: 2, justifySelf: 'center',
            }}/>
            <Badge dashed>{e.module}</Badge>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 }}>{e.kind}</span>
            <div>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>{e.msg}</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{e.actor}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

Object.assign(window, { Cancellations360,
  CANCELLATIONS_DATA: CANCELLATIONS,
  filterCancellationsByDept: filterCxlByDept });
