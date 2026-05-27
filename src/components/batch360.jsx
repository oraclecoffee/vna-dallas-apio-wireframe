/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote,
        QueueTabs, QUEUES, StatusPill, SketchTable, RecordTabs, FieldPair,
        DeptPill, ApprovalChain, deptForSource,
        PAYMENTS, BATCHES, STATUS, fmtMoney,
        filterBatchesByDept, filterPayeesByDept, DEPT_LABEL } = window;
const PAYEES = window.PAYEES;
const { useState: useStateB } = React;

// BATCH 360 — list (queues) + record view (transmit/ack center)
// =====================================================================

function Batch360({ pickedId, onPickedConsumed, goPmt, dept }) {
  const [queue, setQueue] = useStateB('today');
  const [picked, setPicked] = useStateB(null);

  React.useEffect(() => {
    if (pickedId) {
      const b = BATCHES.find(x => x.id === pickedId);
      if (b) { setPicked(b); onPickedConsumed && onPickedConsumed(); }
    }
  }, [pickedId]);

  if (picked) return <BatchRecord b={picked} onBack={() => setPicked(null)} goPmt={goPmt}/>;

  const scoped = filterBatchesByDept(BATCHES, dept);
  const counts = QUEUES.reduce((acc, q) => {
    acc[q.id] = scoped.filter(b => batchQueue(b) === q.id).length;
    return acc;
  }, {});
  const rows = scoped.filter(b => batchQueue(b) === queue);

  return (
    <div>
      <QueueTabs active={queue} onChange={setQueue} counts={counts} onSearch={() => alert('historical batch search')}/>
      <div style={{ padding: '10px 28px 0', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.5 }}>
        {rows.length} batches · {DEPT_LABEL[dept] || 'all departments'}
      </div>
      <SketchTable
        columns={[
          { key: 'id',     label: 'batch',    w: '110px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.id}</span> },
          { key: 'source', label: 'source · dept',   w: '210px', render: (r) => (
            <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <Badge>{r.source}</Badge>
              <DeptPill source={r.source} size="sm"/>
            </span>
          )},
          { key: 'count',  label: 'count',    w: '80px',  render: (r) => <span style={{ fontFamily: 'var(--font-mono)' }}>{r.count}</span> },
          { key: 'total',  label: 'total',    w: '130px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtMoney(r.total)}</span> },
          { key: 'preparer', label: 'preparer', w: '110px' },
          { key: 'date',   label: 'date',     w: '110px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.date}</span> },
          { key: 'status', label: 'status',   w: '160px', render: (r) => <span style={{ display: 'flex', gap: 6 }}><StatusPill code={r.status}/>{r.critical ? <Badge tone="red" dashed>{r.critical} crit</Badge> : null}</span> },
        ]}
        rows={rows}
        onPick={setPicked}
      />
    </div>
  );
}

function batchQueue(b) {
  return STATUS[b.status]?.queue || 'today';
}

// per-payment gate strip — shows which gate this payment req is sitting at,
// and how far it has moved through the flow.
function PmtGateBar({ pmt }) {
  const gates = [
    { id: 'val',  label: 'validated' },
    { id: 'ack',  label: 'pmt ack' },
    { id: 'bat',  label: 'batched' },
    { id: 'btk',  label: 'batch ack' },
    { id: 'tx',   label: 'transmit' },
    { id: 'post', label: 'posted' },
    { id: 'paid', label: 'paid' },
    { id: 'clr',  label: 'cleared' },
  ];
  const order = { Pending: 0, Validated: 1, Acknowledged: 2, Batched: 3, BatchAckPending: 3, BatchAck: 4, Transmitted: 5, Posted: 6, Paid: 7, Cleared: 8 };
  const reached = order[pmt.status] ?? 1;
  const blocked = pmt.critical;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 0' }}>
      {gates.map((g, i) => {
        const done = i < reached;
        const cur = i === reached;
        const pending = i > reached;
        return (
          <React.Fragment key={g.id}>
            <div title={g.label} style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '2px 7px',
              border: '1.5px ' + (done ? 'solid' : pending ? 'dashed' : 'solid') + ' var(--ink' + (pending ? '-4' : '') + ')',
              background: cur && blocked ? '#fde7e7' : cur ? 'var(--highlight)' : done ? 'var(--ink)' : 'var(--paper)',
              color: done ? 'var(--paper)' : 'var(--ink)',
              borderRadius: 3,
              fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 0.5,
              opacity: pending ? 0.55 : 1,
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 10 }}>{done ? '✓' : cur && blocked ? '!' : i + 1}</span>
              <span>{g.label}</span>
            </div>
            {i < gates.length - 1 && <span style={{ width: 6, height: 1.5, background: i < reached ? 'var(--ink)' : 'var(--ink-5)' }}/>}
          </React.Fragment>
        );
      })}
      {blocked && <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--redline)', marginLeft: 6 }}>blocked at {gates[reached].label}</span>}
    </div>
  );
}

// =====================================================================
// BATCH RECORD — the transmit/ack center
// =====================================================================
function BatchRecord({ b, onBack, goPmt }) {
  const [tab, setTab] = useStateB('detail');
  const [ackOpen, setAckOpen] = useStateB(false);
  const realPmts = PAYMENTS.filter(p => p.batch === b.id);
  const pmts = window.padBatchPayments ? window.padBatchPayments(b, realPmts) : realPmts;

  return (
    <div>
      <div style={{ padding: '10px 28px 0', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Button size="sm" variant="ghost" onClick={onBack}><Icon glyph="←" size={12}/> back to queue</Button>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>›</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{b.id}</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
          batch 360 · record view
        </span>
      </div>

      <div style={{ padding: '12px 28px 14px', display: 'flex', gap: 18, alignItems: 'flex-start', borderBottom: '2px dashed var(--ink-5)' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 32 }}>{b.id}</h2>
            <Badge>{b.source}</Badge>
            <DeptPill source={b.source} size="sm"/>
            <StatusPill code={b.status}/>
            {b.critical > 0 && <Badge tone="red" dashed>{b.critical} unack'd CRITICAL</Badge>}
          </div>
          <div style={{ display: 'flex', gap: 22, marginTop: 6, fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-2)' }}>
            <span><b>{b.count} payments</b></span>
            <span>· {fmtMoney(b.total)}</span>
            <span>· preparer {b.preparer}</span>
            <span>· {b.date}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <Button size="sm" variant="ghost"><Icon glyph="✗" size={12}/> drop pmt</Button>
          <Button size="sm" variant="ghost"><Icon glyph="+" size={12}/> append pmt</Button>
        </div>
      </div>

      <RecordTabs active={tab} onChange={setTab}/>

      {tab === 'detail' && <BatchDetail b={b} pmts={pmts} goPmt={goPmt}/>}
      {tab === 'documents' && <BatchDocs b={b}/>}
      {tab === 'supplemental' && <BatchSupp b={b}/>}

      {ackOpen && (
        <window.AckModal
          title={`Acknowledge ${b.id}`}
          subtitle={`BATCH ACK · ${b.source}`}
          context={{ id: b.id, source: b.source, dept: window.deptForSource && window.deptForSource(b.source)?.short, total: b.total, count: b.count }}
          onClose={() => setAckOpen(false)}
        />
      )}
    </div>
  );
}

function BatchDetail({ b, pmts, goPmt }) {
  const [slidePmt, setSlidePmt] = useStateB(null);
  const [removedIds, setRemovedIds] = useStateB(() => new Set());
  const [removeNotice, setRemoveNotice] = useStateB(null); // {pmt, reason}
  const [pmtTab, setPmtTab] = useStateB('all'); // 'all' | 'attn'

  // Synthesize "needs attention" — failed validations, critical lines, returned ACH, etc.
  // In real data this comes from the record; here we derive a few demo cases per batch.
  const attnRows = React.useMemo(() => {
    const out = [];
    if (b.id === 'B-3041') {
      out.push({ id: 'PMT-50431', payee: 'Aaron Whitaker', amount: 285.00, source: b.source, status: 'Quarantined', reason: 'duplicate receipt-no R-77140', stage: 'fusion RECEIVE', age: '2h', kind: 'quarantine' });
    }
    // pull critical pmts and add as attention rows
    pmts.filter(p => p.critical && !removedIds.has(p.id)).forEach(p => {
      out.push({ id: p.id, payee: p.payee, amount: p.amount, source: p.source, status: p.status, reason: 'CRITICAL validation unack\'d · review before transmit', stage: 'pre-ack', age: 'now', kind: 'critical', pmt: p });
    });
    return out;
  }, [b, pmts, removedIds]);

  const visiblePmts = pmts.filter(p => !removedIds.has(p.id));
  const handleRemove = (pmt, reason) => {
    setRemovedIds(prev => { const next = new Set(prev); next.add(pmt.id); return next; });
    setRemoveNotice({ pmt, reason });
    setTimeout(() => setRemoveNotice(null), 6000);
  };
  const handleUndo = () => {
    if (!removeNotice) return;
    setRemovedIds(prev => { const next = new Set(prev); next.delete(removeNotice.pmt.id); return next; });
    setRemoveNotice(null);
  };

  return (
    <div style={{ padding: 24, display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, position: 'relative' }}>
      {/* LEFT — payments in batch */}
      <div>
        {/* MINI TABS — All / Needs Attention */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 12, borderBottom: '2px solid var(--ink)' }}>
          <PmtTab id="all"  label={`All payments · ${visiblePmts.length}`} active={pmtTab === 'all'}  onClick={() => setPmtTab('all')}/>
          <PmtTab id="attn" label={`Needs attention · ${attnRows.length}`}  active={pmtTab === 'attn'} onClick={() => setPmtTab('attn')} tone={attnRows.length ? 'red' : undefined}/>
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.2, paddingRight: 6 }}>
            click a row to open the side panel
          </span>
        </div>

        {removeNotice && (
          <div style={{
            border: '2px solid var(--ink)', borderRadius: 6, padding: '8px 12px',
            background: 'var(--highlight)',
            display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10,
            fontFamily: 'var(--font-sketch)', fontSize: 13,
          }}>
            <span><b>{removeNotice.pmt.id}</b> removed from {b.id} · sent back to dept</span>
            <span style={{ color: 'var(--ink-3)', fontSize: 12 }}>· "{removeNotice.reason}"</span>
            <span style={{ flex: 1 }}/>
            <Button size="sm" variant="ghost" onClick={handleUndo}>undo</Button>
          </div>
        )}

        {pmtTab === 'all' && (
          <PaymentsGrid
            rows={visiblePmts}
            slidePmt={slidePmt}
            onPick={setSlidePmt}
            removedCount={removedIds.size}
            batchCount={b.count}
          />
        )}

        {pmtTab === 'attn' && (
          <AttentionGrid
            rows={attnRows}
            onPick={(row) => row.pmt ? setSlidePmt(row.pmt) : goPmt && goPmt(row.id)}
            slidePmt={slidePmt}
          />
        )}

        {/* APPROVAL CHAIN — where this batch sits in the chain */}
        <div style={{ marginTop: 18 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 6, paddingLeft: 4 }}>
            APPROVAL CHAIN
          </div>
          <ApprovalChain stops={window.buildBatchChain(b)}/>
        </div>
      </div>

      {/* RIGHT — ack + transmit center */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Card tilt={0.3} style={{ padding: 18, position: 'relative' }}>
          <div className="tape"/>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10, marginTop: 6 }}>
            ACKNOWLEDGEMENT · LEVEL C · 3.4
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <FieldPair label="recipient list" value="k.lee, m.tran, audit-pool@dallas" mono dashed/>
            <FieldPair label="status" value={b.status === 'BatchAckPending' ? 'pending — anyone on list can ack' : 'acknowledged 2026-05-05 by m.tran'} dashed/>
            <FieldPair label="reminder" value="re-send email after 24h" mono dashed/>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            {b.status === 'BatchAckPending' ? (
              <>
                <Button size="md" variant="primary" onClick={() => setAckOpen(true)}><Icon glyph="✓" size={14}/> acknowledge</Button>
                <Button size="md" variant="danger">return to preparer</Button>
              </>
            ) : (
              <Button size="md" variant="ghost" disabled>already ack'd</Button>
            )}
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--ink-3)', marginTop: 10 }}>
            FLAT model — no order, no roles, first ack wins
          </div>
        </Card>

        <Card tilt={-0.3} style={{ padding: 18 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
            TRANSMIT · 3.10
          </div>
          {b.critical > 0 && (
            <div style={{
              border: '2px solid var(--redline)', borderRadius: 6, padding: 10, marginBottom: 12,
              background: '#fde7e7',
            }}>
              <Badge tone="red">BLOCKED</Badge>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, marginTop: 6 }}>
                {b.critical} payment{b.critical > 1 ? 's' : ''} have unacknowledged CRITICAL validations.
              </div>
            </div>
          )}
          <Button size="lg" variant="primary" disabled={b.status === 'BatchAckPending' || b.critical > 0}>
            <Icon glyph="↑" size={16}/> {['Transmitted','Posted','Paid','Cleared'].includes(b.status) ? 're-transmit' : 'transmit to fusion'}
          </Button>
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', marginTop: 10 }}>
            builds FBDI ZIP → erpintegrations → ESS Job ID → poll until accepted
          </div>
          {['Transmitted','Posted','Paid','Cleared'].includes(b.status) && (
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1.5px dashed var(--ink-5)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 14px' }}>
              <FieldPair label="ESS job id" value={'JOB-' + (887400 + parseInt(b.id.slice(-4), 10))} mono/>
              <FieldPair label="zip name" value={b.id + '_FBDI.zip'} mono/>
              <FieldPair label="rows accepted" value={b.count + ' / ' + b.count} mono/>
              <FieldPair label="poll attempts" value="3 (12s)" mono/>
              <FieldPair label="transmitted at" value={b.date + ' 14:02:11'} mono/>
              <FieldPair label="transmitted by" value="3.10 svc-acct" mono/>
            </div>
          )}
        </Card>

        <Card tilt={0.2} style={{ padding: 18, position: 'relative' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
            AP-SIDE OBSERVATION
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {[
              { l: 'received',  done: ['Transmitted','Posted','Paid','Cleared'].includes(b.status) },
              { l: 'posted',    done: ['Posted','Paid','Cleared'].includes(b.status) },
              { l: 'paid',      done: ['Paid','Cleared'].includes(b.status) },
              { l: 'cleared',   done: b.status === 'Cleared' },
            ].map((s) => (
              <div key={s.l} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{
                  width: 18, height: 18, borderRadius: 3,
                  border: '2px solid var(--ink)',
                  background: s.done ? 'var(--ink)' : 'var(--paper)',
                  color: 'var(--paper)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'var(--font-display)', fontSize: 12,
                }}>{s.done ? '✓' : ''}</span>
                <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: s.done ? 'var(--ink)' : 'var(--ink-4)' }}>{s.l}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

{/* AUDIT TIMELINE — below the fold */}
      <div style={{ gridColumn: '1 / -1', marginTop: 8 }}>
        <BatchAuditTimeline b={b}/>
      </div>

      {/* RIGHT SLIDEOUT — payment adjust panel */}
      {slidePmt && (
        <PaymentSlideout
          pmt={slidePmt}
          onClose={() => setSlidePmt(null)}
          onOpenFull={() => { setSlidePmt(null); goPmt && goPmt(slidePmt.id); }}
          onRemove={handleRemove}
        />
      )}
    </div>
  );
}

// =====================================================================
// PAYMENT SLIDEOUT — opens from the right · adjust a payment inline ·
// without leaving the batch context. Link to full payment 360 for the
// deeper editor.
// =====================================================================
function PaymentSlideout({ pmt, onClose, onOpenFull, onRemove }) {
  const [amount, setAmount] = useStateB(pmt.amount);
  const [desc,   setDesc]   = useStateB(pmt.desc);
  const [gl,     setGl]     = useStateB('01-3500-' + pmt.source.replace(/-/g, '') + '-0000-7100');
  const [note,   setNote]   = useStateB('');
  const [stage,  setStage]  = useStateB('idle'); // idle | saving | saved
  const [confirmRemove, setConfirmRemove] = useStateB(false);
  const [removeReason, setRemoveReason]   = useStateB('');

  const isCritical = !!pmt.critical;
  const editable = !['Paid','Cleared','Posted','Transmitted'].includes(pmt.status);

  const save = () => {
    setStage('saving');
    setTimeout(() => setStage('saved'), 600);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80 }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(40,38,32,0.32)' }}/>
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0,
        width: 520, maxWidth: '92vw',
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
          background: 'var(--paper-dim)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>ADJUST PAYMENT · IN-BATCH</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, lineHeight: 1.05 }}>{pmt.payee}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{pmt.id}</span>
                <Badge>{pmt.source}</Badge>
                <StatusPill code={pmt.status}/>
                {isCritical && <Badge tone="red" dashed>CRIT</Badge>}
              </div>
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
          {!editable && (
            <div style={{
              border: '2px dashed var(--redline)', borderRadius: 6, padding: 10,
              background: 'rgba(218,75,75,0.08)',
              fontFamily: 'var(--font-sketch)', fontSize: 12.5, color: 'var(--ink-2)',
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--redline)' }}>!</span>
              <span>this payment has moved past dept ack — adjustments must go through <b>financials · adjustments</b></span>
            </div>
          )}

          {isCritical && (
            <div style={{
              border: '2px solid var(--redline)', borderRadius: 6, padding: 10,
              background: '#fde7e7',
              display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'center',
            }}>
              <div>
                <Badge tone="red">CRITICAL</Badge>
                <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, marginTop: 4 }}>duplicate receipt-no — review before saving</div>
              </div>
              <Button size="sm" variant="primary">acknowledge</Button>
            </div>
          )}

          <SlideField label="amount"  value={amount} onChange={(v) => setAmount(parseFloat(v) || 0)} type="number" prefix="$" mono readOnly={!editable}/>
          <SlideField label="line description" value={desc} onChange={setDesc} multiline readOnly={!editable}/>
          <SlideField label="GL combo" value={gl} onChange={setGl} mono readOnly={!editable}/>
          <SlideField label="adjustment note · why this change" value={note} onChange={setNote} multiline placeholder="e.g. dept resubmitted with updated lease end date"/>

          <div style={{
            border: '1.5px dashed var(--ink-5)', borderRadius: 6, padding: 12,
            background: 'var(--paper-dim)',
            display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px',
          }}>
            <FieldPair label="batch" value={pmt.batch || '—'} mono/>
            <FieldPair label="date" value={pmt.date} mono/>
            <FieldPair label="payee" value={pmt.payee}/>
            <FieldPair label="source" value={pmt.source} mono/>
          </div>

          {confirmRemove && (
            <div style={{
              border: '2px solid var(--redline)', borderRadius: 6, padding: 12,
              background: '#fde7e7',
              display: 'flex', flexDirection: 'column', gap: 8,
            }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--redline)' }}>
                remove this payment from the batch?
              </div>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 1.5 }}>
                Removes <b>{pmt.id}</b> from <b>{pmt.batch}</b>. The payment goes back to <b>Pending</b> in the dept's queue — preparer can fix it and re-attach to the next open batch for {pmt.source}, or void it.
              </div>
              <SlideField
                label="reason · required"
                value={removeReason}
                onChange={setRemoveReason}
                multiline
                placeholder="e.g. wrong lease period · resubmit on next cycle"
              />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <Button size="sm" variant="ghost" onClick={() => { setConfirmRemove(false); setRemoveReason(''); }}>cancel</Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!removeReason.trim()}
                  onClick={() => { onRemove && onRemove(pmt, removeReason); onClose(); }}
                >
                  <Icon glyph="✗" size={11}/> confirm remove
                </Button>
              </div>
            </div>
          )}

          {stage === 'saved' && (
            <div style={{
              border: '2px solid var(--ink)', borderRadius: 6, padding: 10,
              background: 'var(--highlight)',
              fontFamily: 'var(--font-sketch)', fontSize: 13,
            }}>
              <Badge>saved</Badge> · redline trail written · batch totals re-summed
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
          <Button size="sm" variant="ghost" onClick={onOpenFull}>open full payment 360 →</Button>
          <span style={{ flex: 1 }}/>
          {editable && !confirmRemove && (
            <Button size="md" variant="ghost" onClick={() => setConfirmRemove(true)} style={{ color: 'var(--redline)' }}>
              <Icon glyph="✗" size={12}/> remove from batch
            </Button>
          )}
          <Button size="md" variant="ghost" onClick={onClose}>cancel</Button>
          <Button size="md" variant="primary" onClick={save} disabled={!editable || stage === 'saving' || confirmRemove}>
            <Icon glyph="✓" size={12}/> {stage === 'saving' ? 'saving…' : stage === 'saved' ? 'save again' : 'save adjustment'}
          </Button>
        </div>
      </div>
      <style>{`
        @keyframes slide-in-right { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
    </div>
  );
}

// little labelled input for the slideout
function SlideField({ label, value, onChange, multiline, mono, type = 'text', prefix, placeholder, readOnly }) {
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
          fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--ink-3)',
        }}>{prefix}</span>}
        {multiline
          ? <textarea value={value} readOnly={readOnly} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={2} style={{ ...sharedStyle, resize: 'vertical' }}/>
          : <input value={value} readOnly={readOnly} onChange={(e) => onChange(e.target.value)} type={type} placeholder={placeholder} style={{ ...sharedStyle, paddingLeft: prefix ? 24 : 10 }}/>
        }
      </div>
    </div>
  );
}

// =====================================================================
// PaymentTab — chip-style tab for the in-detail Payments / Needs Attention
// =====================================================================
function PmtTab({ id, label, active, tone, onClick }) {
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
// PaymentsGrid — proper data grid (rows + columns, sticky header). Replaces
// the previous card list.
// =====================================================================
function PaymentsGrid({ rows, slidePmt, onPick, removedCount, batchCount }) {
  if (!rows.length) {
    return (
      <div style={{
        border: '2px solid var(--ink)', borderRadius: 6, padding: 30,
        textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--ink-3)',
        background: 'var(--paper)',
      }}>
        [ {batchCount} payments — not in sample data ]
      </div>
    );
  }
  const colTemplate = '110px 1fr 110px 100px 1fr 130px';
  return (
    <div style={{
      border: '2px solid var(--ink)', borderRadius: 6,
      background: 'var(--paper)',
      boxShadow: 'var(--shadow-sketch)',
      overflow: 'hidden',
    }}>
      {/* header row */}
      <div style={{
        display: 'grid', gridTemplateColumns: colTemplate, gap: 12,
        padding: '8px 14px',
        background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)',
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3,
      }}>
        <span>PMT ID</span><span>PAYEE</span><span>STATUS</span><span style={{ textAlign: 'right' }}>AMOUNT</span><span>DESCRIPTION</span><span>FLOW</span>
      </div>
      {removedCount > 0 && (
        <div style={{
          padding: '6px 14px',
          background: 'rgba(218,75,75,0.08)',
          borderBottom: '1.5px dashed var(--ink-5)',
          fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--redline)', letterSpacing: 1.2,
        }}>{removedCount} payment{removedCount > 1 ? 's' : ''} removed this session</div>
      )}
      {rows.map((p, i) => {
        const isActive = slidePmt && slidePmt.id === p.id;
        return (
          <div key={p.id} onClick={() => onPick(p)} style={{
            display: 'grid', gridTemplateColumns: colTemplate, gap: 12, alignItems: 'center',
            padding: '10px 14px',
            borderBottom: i < rows.length - 1 ? '1px dashed var(--ink-5)' : 'none',
            background: isActive ? 'var(--highlight)' : 'transparent',
            cursor: 'pointer',
            fontFamily: 'var(--font-sketch)', fontSize: 13,
          }}
          onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--paper-dim)'; }}
          onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}>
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
        );
      })}
    </div>
  );
}

// =====================================================================
// AttentionGrid — failed / critical / quarantined records pulled together
// =====================================================================
function AttentionGrid({ rows, onPick }) {
  if (!rows.length) {
    return (
      <div style={{
        border: '2px dashed var(--ink-4)', borderRadius: 6, padding: 30,
        textAlign: 'center', fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-3)',
        background: 'var(--paper)',
        backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 8px, rgba(40,38,32,0.04) 8px 9px)',
      }}>
        nothing needs attention right now — critical lines and fusion rejects will surface here.
      </div>
    );
  }
  const colTemplate = '110px 1fr 110px 100px 1fr 90px 130px';
  return (
    <div style={{
      border: '2px solid var(--redline)', borderRadius: 6,
      background: 'var(--paper)',
      boxShadow: 'var(--shadow-sketch)',
      overflow: 'hidden',
    }}>
      <div style={{
        display: 'grid', gridTemplateColumns: colTemplate, gap: 12,
        padding: '8px 14px',
        background: '#fde7e7', borderBottom: '2px solid var(--redline)',
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3,
      }}>
        <span>PMT ID</span><span>PAYEE</span><span>STATUS</span><span style={{ textAlign: 'right' }}>AMOUNT</span><span>WHY</span><span>STAGE</span><span style={{ textAlign: 'right' }}>FIX</span>
      </div>
      {rows.map((r, i) => (
        <div key={r.id} onClick={() => onPick(r)} style={{
          display: 'grid', gridTemplateColumns: colTemplate, gap: 12, alignItems: 'center',
          padding: '10px 14px',
          borderBottom: i < rows.length - 1 ? '1px dashed var(--ink-5)' : 'none',
          cursor: 'pointer',
          fontFamily: 'var(--font-sketch)', fontSize: 13,
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = '#fcf2f2'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, textDecoration: 'underline' }}>{r.id}</span>
          <span style={{ fontWeight: 700, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.payee}</span>
          <Badge tone="red" dashed={r.kind === 'critical'}>{r.kind === 'quarantine' ? 'quarantined' : 'critical'}</Badge>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13, textAlign: 'right' }}>{fmtMoney(r.amount)}</span>
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--redline)', fontSize: 12.5 }}>{r.reason}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{r.stage}</span>
          <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
            <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); onPick(r); }}>correct</Button>
          </div>
        </div>
      ))}
    </div>
  );
}

// =====================================================================
// QUARANTINE — failed-line panel (US-055) (legacy, kept for other callers)
// =====================================================================
function Quarantine({ b, goPmt }) {
  // sample quarantine: B-3041 (the unack'd batch) gets one stuck line; others empty.
  const qrows = b.id === 'B-3041' ? [
    { id: 'PMT-50431', payee: 'Aaron Whitaker', amount: 285.00, reason: 'duplicate receipt-no R-77140', stage: 'fusion RECEIVE', age: '2h' },
  ] : [];

  return (
    <div style={{ marginTop: 22, position: 'relative' }}>
      <Card dashed hatch={qrows.length === 0} tilt={0.4} style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Badge tone={qrows.length ? 'red' : undefined}>FAILED · {qrows.length}</Badge>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>quarantine</span>
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.2 }}>US-055</span>
        </div>
        {qrows.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>
            empty — lines that fail fusion-side RECEIVE will land here for re-transmit or correct
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
            {qrows.map((r, i) => (
              <div key={r.id} style={{
                border: '1.5px solid var(--redline)', borderRadius: 4, padding: '8px 12px',
                background: '#fde7e7',
                display: 'grid', gridTemplateColumns: '110px 1fr auto', gap: 12, alignItems: 'center',
              }}>
                <span onClick={() => goPmt && goPmt(r.id)} style={{ fontFamily: 'var(--font-mono)', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>{r.id}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: 700 }}>{r.payee} · {fmtMoney(r.amount)}</div>
                  <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>
                    {r.stage} → <span style={{ color: 'var(--redline)' }}>{r.reason}</span> · {r.age} ago
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <Button size="sm" variant="ghost">correct</Button>
                  <Button size="sm" variant="primary">re-tx</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// =====================================================================
// AUDIT TIMELINE — every event on this batch
// =====================================================================
function BatchAuditTimeline({ b }) {
  // build a synthetic but realistic event log per status
  const events = buildBatchEvents(b);
  return (
    <Card tilt={-0.15} style={{ padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>AUDIT TIMELINE</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-4)' }}>· immutable · per-batch</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{events.length} events</span>
        <Button size="sm" variant="ghost"><Icon glyph="↓" size={12}/> export csv</Button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {events.map((e, i) => (
          <div key={i} style={{
            display: 'grid',
            gridTemplateColumns: '110px 24px 90px 130px 1fr',
            gap: 12,
            alignItems: 'flex-start',
            padding: '10px 0',
            borderBottom: i < events.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{e.time}</span>
            {/* gutter dot */}
            <span style={{
              width: 16, height: 16, borderRadius: '50%',
              border: '2px solid var(--ink)',
              background: e.tone === 'red' ? 'var(--redline)' : e.tone === 'hl' ? 'var(--highlight)' : 'var(--ink)',
              marginTop: 2, justifySelf: 'center',
            }}/>
            <Badge dashed>{e.module}</Badge>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 }}>{e.kind}</span>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>{e.msg}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{e.actor}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function buildBatchEvents(b) {
  const ess = 'JOB-' + (887400 + parseInt(b.id.slice(-4), 10));
  const day = b.date;
  const all = [
    { time: day + ' 09:14', module: '3.0',    kind: 'COMPOSE',    msg: `batch composed · ${b.count} payments · total ${fmtMoney(b.total)}`, actor: 'preparer ' + b.preparer },
    { time: day + ' 09:14', module: '3.8',    kind: 'VALIDATE',   msg: 'batch-level validation · all rules pass', actor: 'svc-acct' },
    b.critical > 0
      ? { time: day + ' 09:15', module: '3.8', kind: 'CRITICAL',   tone: 'red',  msg: `${b.critical} critical validation${b.critical > 1 ? 's' : ''} flagged · transmit blocked`, actor: 'svc-acct' }
      : null,
    { time: day + ' 09:18', module: '3.4',    kind: 'ACK-EMAIL',  msg: 'recipient list notified · k.lee, m.tran, audit-pool@dallas',                actor: '3.4 notifier' },
    b.status === 'BatchAckPending'
      ? { time: '—',            module: '3.4', kind: 'AWAITING',   tone: 'hl',   msg: 'batch ack pending · 0 of 3 recipients responded',                          actor: '—' }
      : { time: day + ' 11:02', module: '3.4', kind: 'ACK',        msg: 'batch acknowledged · flat model · first ack wins',                                       actor: 'm.tran' },
    ['Transmitted','Posted','Paid','Cleared'].includes(b.status)
      ? { time: day + ' 14:02', module: '3.10', kind: 'TRANSMIT', msg: `FBDI zip built · POST erpintegrations · ${ess} captured`,                              actor: '3.10 svc-acct' }
      : null,
    ['Transmitted','Posted','Paid','Cleared'].includes(b.status)
      ? { time: day + ' 14:02', module: 'Fusion', kind: 'RECEIVE', msg: `${b.count} of ${b.count} invoice rows accepted into AP`,                               actor: 'fusion gateway' }
      : null,
    ['Posted','Paid','Cleared'].includes(b.status)
      ? { time: day + ' 14:09', module: 'Fusion', kind: 'POST',    msg: 'invoices posted · GL combinations valid',                                              actor: 'fusion AP' }
      : null,
    ['Paid','Cleared'].includes(b.status)
      ? { time: day + ' 16:30', module: 'Fusion', kind: 'PAY',     msg: 'PPR completed · ' + (b.source.includes('JURY') ? 'ACH issued' : 'check printed') + ' · ' + b.count + ' lines', actor: 'fusion treasury' }
      : null,
    b.status === 'Cleared'
      ? { time: '+3d 09:01',  module: '3.7',    kind: 'CLEAR',    msg: 'bank recon · all lines cleared',                                                       actor: 'recon job' }
      : null,
  ].filter(Boolean);
  return all;
}

function BatchDocs({ b }) {
  return (
    <div style={{ padding: 28 }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 14 }}>
        BATCH-LEVEL ATTACHMENTS · COVER SHEETS, RECON REPORTS, MODE-C ACK EVIDENCE (LEGACY)
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18 }}>
        <Card tilt={-0.3} style={{ minHeight: 200 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>COVER SHEET</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginTop: 4 }}>{b.id}-cover.pdf</div>
          <Placeholder height={120} style={{ marginTop: 10 }}>[ cover ]</Placeholder>
        </Card>
        <Card tilt={0.4} style={{ minHeight: 200 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>RECON REPORT</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginTop: 4 }}>{b.id}-recon.xlsx</div>
          <Placeholder height={120} style={{ marginTop: 10 }}>[ recon ]</Placeholder>
        </Card>
        <Card dashed hatch tilt={0.2} style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 6 }}>
          <Icon glyph="+" size={32}/>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>attach</span>
        </Card>
      </div>
    </div>
  );
}

function BatchSupp({ b }) {
  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 14 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>supplemental data</span>
        <Badge dashed>reporting + extract only</Badge>
      </div>
      <Card style={{ maxWidth: 720 }} tilt={-0.2}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
          BATCH-LEVEL FIELDS · {b.source}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px' }}>
          <FieldPair label="grant cycle"  value="2026-Q2" mono dashed/>
          <FieldPair label="service county" value="Dallas" dashed/>
          <FieldPair label="escheatment flag" value="no" dashed/>
          <FieldPair label="legacy ref" value="—" mono dashed/>
        </div>
      </Card>
    </div>
  );
}


Object.assign(window, { Batch360 });
