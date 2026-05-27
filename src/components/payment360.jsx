/* global React */
const { Icon, Badge, Card, Button, Placeholder, Scribble, MarginNote, ArrowPointer,
        QueueTabs, QUEUES, StatusPill, SketchTable, RecordTabs, FieldPair,
        DeptPill, EditSlideout, EditField,
        PAYMENTS, BATCHES, PAYEES, STATUS, fmtMoney, filterPaymentsByDept, DEPT_LABEL,
        deptForSource } = window;
const { useState: useStateP, useMemo: useMemoP } = React;

// =====================================================================
// PAYMENT REQ 360 — Two modes:
//   list mode (queues) -> click row -> record mode (with split-pane)
// =====================================================================

function Payment360({ goPayee, goBatch, dept }) {
  const [queue, setQueue]     = useStateP('today');
  const [picked, setPicked]   = useStateP(null);
  const [selected, setSelected] = useStateP(() => new Set());
  const [batchFlow, setBatchFlow] = useStateP(null); // { ids: string[] } when slideout open
  const [submitted, setSubmitted] = useStateP(null); // { batchId, count, isNew } toast

  const scoped = filterPaymentsByDept(PAYMENTS, dept);
  const counts = QUEUES.reduce((acc, q) => {
    acc[q.id] = scoped.filter(p => (STATUS[p.status]?.queue) === q.id).length;
    return acc;
  }, {});

  if (picked) {
    const PaymentRecord = window.PaymentRecord;
    return <PaymentRecord pmt={picked} onBack={() => setPicked(null)} goPayee={goPayee} goBatch={goBatch}/>;
  }

  const rows = scoped.filter(p => STATUS[p.status]?.queue === queue);

  // Only payments that haven't been batched (or are in a still-open batch) can be added/submitted.
  const isBatchable = (p) => ['Pending', 'Validated', 'AckPending'].includes(p.status) || !p.batch;
  const batchableRows = rows.filter(isBatchable);

  const allSelected = batchableRows.length > 0 && batchableRows.every(p => selected.has(p.id));
  const someSelected = selected.size > 0;

  const toggleRow = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const toggleAll = () => {
    setSelected(prev => {
      if (allSelected) return new Set();
      const next = new Set(prev);
      batchableRows.forEach(p => next.add(p.id));
      return next;
    });
  };
  const clearSelection = () => setSelected(new Set());

  const startBatchFlow = (ids) => setBatchFlow({ ids });
  const completeBatch = ({ batchId, isNew, ids }) => {
    setSubmitted({ batchId, count: ids.length, isNew });
    setSelected(new Set());
    setBatchFlow(null);
    setTimeout(() => setSubmitted(null), 6000);
  };

  return (
    <div>
      <QueueTabs active={queue} onChange={setQueue} counts={counts} onSearch={() => alert('historical search — full filter set, scans full archive')}/>

      <div style={{ position: 'relative', padding: '14px 28px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 4 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.5 }}>
            {rows.length} payments · {DEPT_LABEL[dept] || 'all departments'} · scoped to k.lee · last 90 days
          </span>
          <Button size="sm" variant="ghost"><Icon glyph="↓" size={12}/> filter</Button>
          <Button size="sm" variant="ghost"><Icon glyph="↓" size={12}/> source</Button>
          <Button size="sm" variant="ghost"><Icon glyph="↓" size={12}/> sort</Button>
        </div>
      </div>

      {/* SUBMITTED TOAST */}
      {submitted && (
        <div style={{
          margin: '10px 28px 0',
          border: '2px solid var(--ink)', borderRadius: 6, padding: '8px 14px',
          background: 'var(--highlight)',
          display: 'flex', alignItems: 'center', gap: 12,
          fontFamily: 'var(--font-sketch)', fontSize: 13,
        }}>
          <Badge>{submitted.isNew ? 'new batch' : 'added'}</Badge>
          <span>
            <b>{submitted.count}</b> payment{submitted.count > 1 ? 's' : ''} {submitted.isNew ? 'created' : 'added to'} <b>{submitted.batchId}</b> · sent to batch 360 for ack
          </span>
          <span style={{ flex: 1 }}/>
          <Button size="sm" variant="ghost" onClick={() => { setSubmitted(null); goBatch && goBatch(submitted.batchId); }}>open batch →</Button>
          <Button size="sm" variant="ghost" onClick={() => setSubmitted(null)}>dismiss</Button>
        </div>
      )}

      {/* PAYMENTS GRID */}
      <PaymentsQueueGrid
        rows={rows}
        batchableRows={batchableRows}
        selected={selected}
        allSelected={allSelected}
        onToggleRow={toggleRow}
        onToggleAll={toggleAll}
        onPick={setPicked}
        onAddToBatch={(id) => startBatchFlow([id])}
        isBatchable={isBatchable}
      />

      {/* STICKY SELECTION BAR */}
      {someSelected && (
        <SelectionBar
          count={selected.size}
          onClear={clearSelection}
          onSubmit={() => startBatchFlow([...selected])}
        />
      )}

      {/* SUBMIT TO BATCH SLIDEOUT */}
      {batchFlow && (
        <SubmitToBatchSlideout
          pmtIds={batchFlow.ids}
          payments={PAYMENTS.filter(p => batchFlow.ids.includes(p.id))}
          dept={dept}
          onClose={() => setBatchFlow(null)}
          onSubmit={(payload) => completeBatch({ ...payload, ids: batchFlow.ids })}
        />
      )}
    </div>
  );
}

// =====================================================================
// PAYMENTS QUEUE GRID — check column + thumbnail + row + per-row "+ batch"
// =====================================================================
function PaymentsQueueGrid({ rows, batchableRows, selected, allSelected, onToggleRow, onToggleAll, onPick, onAddToBatch, isBatchable }) {
  if (!rows.length) {
    return (
      <div style={{
        margin: '20px 28px', padding: 36,
        border: '2px dashed var(--ink-3)', borderRadius: 8,
        background: 'var(--paper)',
        textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ink-3)',
      }}>nothing in this queue right now</div>
    );
  }
  const cols = '46px 64px 110px 200px 1.6fr 110px 1.5fr 130px 110px';

  return (
    <div style={{ padding: '14px 28px' }}>
      <div style={{
        border: '2px solid var(--ink)', borderRadius: 8,
        background: 'var(--paper)', boxShadow: 'var(--shadow-sketch)',
        overflow: 'hidden',
      }}>
        {/* header */}
        <div style={{
          display: 'grid', gridTemplateColumns: cols, gap: 12,
          padding: '10px 14px',
          background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)',
          fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.5,
          alignItems: 'center',
        }}>
          <div onClick={(e) => { e.stopPropagation(); onToggleAll(); }} style={{ cursor: batchableRows.length ? 'pointer' : 'default' }}>
            <SketchCheckbox checked={allSelected} indeterminate={!allSelected && batchableRows.some(p => selected.has(p.id))} disabled={!batchableRows.length}/>
          </div>
          <div></div>
          <div>DATE</div>
          <div>SOURCE · DEPT</div>
          <div>PAYEE</div>
          <div style={{ textAlign: 'right' }}>AMOUNT</div>
          <div>DESCRIPTION</div>
          <div>STATUS</div>
          <div style={{ textAlign: 'right' }}>BATCH</div>
        </div>

        {rows.map((r, i) => {
          const canBatch = isBatchable(r);
          const isChecked = selected.has(r.id);
          return (
            <div key={r.id} onClick={() => onPick(r)} style={{
              display: 'grid', gridTemplateColumns: cols, gap: 12, alignItems: 'center',
              padding: '10px 14px',
              borderBottom: i < rows.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
              cursor: 'pointer',
              background: isChecked ? 'rgba(247,217,89,0.18)' : 'transparent',
              fontFamily: 'var(--font-sketch)', fontSize: 13,
            }}
            onMouseEnter={(e) => { if (!isChecked) e.currentTarget.style.background = 'var(--paper-dim)'; }}
            onMouseLeave={(e) => { if (!isChecked) e.currentTarget.style.background = 'transparent'; }}>
              {/* CHECKBOX */}
              <div onClick={(e) => { e.stopPropagation(); if (canBatch) onToggleRow(r.id); }} style={{ cursor: canBatch ? 'pointer' : 'not-allowed', opacity: canBatch ? 1 : 0.3 }}>
                <SketchCheckbox checked={isChecked} disabled={!canBatch}/>
              </div>
              {/* THUMB */}
              <button onClick={(e) => { e.stopPropagation(); onPick(r); }} title="open detail" style={{
                width: 44, height: 56, padding: 0, cursor: 'pointer',
                border: '2px solid var(--ink)', borderRadius: 4,
                background: 'var(--paper-dim)', boxShadow: 'var(--shadow-sketch)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
              }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, color: 'var(--ink-3)', lineHeight: 1 }}>{r.source}</span>
                <span style={{ width: 28, height: 1.5, background: 'var(--ink-4)' }}/>
                <span style={{ width: 22, height: 1.5, background: 'var(--ink-4)' }}/>
                <span style={{ width: 26, height: 1.5, background: 'var(--ink-4)' }}/>
              </button>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.date}</span>
              <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                <Badge>{r.source}</Badge>
                <DeptPill source={r.source} size="sm"/>
              </span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.payee}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, textAlign: 'right' }}>{fmtMoney(r.amount)}</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--ink-3)' }}>{r.desc}</span>
              <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <StatusPill code={r.status}/>
                {r.critical && <span title="unack'd CRITICAL validation" style={{ color: 'var(--redline)', fontFamily: 'var(--font-display)', fontSize: 18 }}>!</span>}
              </span>
              {/* BATCH CELL — either link to existing batch, or "+ batch" button if eligible */}
              <span style={{ textAlign: 'right' }}>
                {r.batch ? (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink-3)' }}>{r.batch}</span>
                ) : canBatch ? (
                  <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); onAddToBatch(r.id); }}>
                    <Icon glyph="+" size={11}/> batch
                  </Button>
                ) : (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-4)' }}>—</span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SketchCheckbox({ checked, indeterminate, disabled }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      width: 18, height: 18,
      border: '2px solid ' + (disabled ? 'var(--ink-4)' : 'var(--ink)'),
      borderRadius: 4,
      background: checked || indeterminate ? 'var(--ink)' : 'var(--paper)',
      color: 'var(--paper)',
      fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, lineHeight: 1,
      boxShadow: !disabled && !checked ? 'var(--shadow-sketch)' : 'none',
    }}>
      {checked ? '✓' : indeterminate ? '–' : ''}
    </span>
  );
}

// =====================================================================
// SELECTION BAR — sticky bottom strip when one or more rows are checked
// =====================================================================
function SelectionBar({ count, onClear, onSubmit }) {
  return (
    <div style={{
      position: 'sticky', bottom: 0, zIndex: 50,
      margin: '10px 28px 16px',
      border: '2px solid var(--ink)', borderRadius: 8,
      background: 'var(--ink)', color: 'var(--paper)',
      padding: '10px 16px',
      display: 'flex', alignItems: 'center', gap: 14,
      fontFamily: 'var(--font-sketch)', fontSize: 14,
      boxShadow: '0 -2px 0 var(--ink-5), var(--shadow-sketch)',
    }}>
      <span style={{
        width: 24, height: 24, borderRadius: '50%',
        background: 'var(--highlight)', color: 'var(--ink)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700,
      }}>{count}</span>
      <span><b>{count}</b> payment{count > 1 ? 's' : ''} selected</span>
      <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>
        · submit to a batch to send for acknowledgement
      </span>
      <span style={{ flex: 1 }}/>
      <Button size="sm" variant="ghost" onClick={onClear} style={{ color: 'var(--paper)' }}>clear</Button>
      <Button size="md" variant="primary" onClick={onSubmit}>
        <Icon glyph="→" size={12}/> Submit to batch
      </Button>
    </div>
  );
}

// =====================================================================
// SUBMIT TO BATCH SLIDEOUT — pick existing open batch OR create new
// =====================================================================
function SubmitToBatchSlideout({ pmtIds, payments, dept, onClose, onSubmit }) {
  // Group selected payments by source — a batch is per-source, so we route per group.
  const groupedBySource = useMemoP(() => {
    const m = new Map();
    for (const p of payments) {
      if (!m.has(p.source)) m.set(p.source, []);
      m.get(p.source).push(p);
    }
    return [...m.entries()].map(([source, pmts]) => ({ source, pmts }));
  }, [payments]);

  // Per source-group, the user picks: new batch OR an existing open batch.
  const initial = useMemoP(() => {
    const obj = {};
    for (const g of groupedBySource) {
      const openBatches = BATCHES.filter(b => b.source === g.source && (b.status === 'BatchAckPending' || b.status === 'AckPending' || b.status === 'Validated'));
      obj[g.source] = { mode: openBatches.length ? 'existing' : 'new', batchId: openBatches[0]?.id || null, name: defaultBatchName(g.source) };
    }
    return obj;
  }, [groupedBySource]);
  const [choices, setChoices] = useStateP(initial);

  const setChoice = (source, patch) => setChoices(prev => ({ ...prev, [source]: { ...prev[source], ...patch } }));

  const totalAmount = payments.reduce((s, p) => s + p.amount, 0);

  const handleSubmit = () => {
    // For demo, just use the first source group's outcome to fire the toast.
    // (Real submit would route each group separately to its destination batch.)
    const first = groupedBySource[0];
    const c = choices[first.source];
    const batchId = c.mode === 'new'
      ? `B-${3050 + Math.floor(Math.random() * 50)}`
      : c.batchId;
    onSubmit({ batchId, isNew: c.mode === 'new' });
  };

  const canSubmit = Object.values(choices).every(c =>
    (c.mode === 'new' && c.name && c.name.trim()) ||
    (c.mode === 'existing' && c.batchId)
  );

  return (
    <EditSlideout
      eyebrow={`SUBMIT TO BATCH · ${pmtIds.length} PAYMENT${pmtIds.length > 1 ? 'S' : ''}`}
      title={pmtIds.length === 1 ? payments[0]?.payee : `${pmtIds.length} payment requests`}
      subtitle={`${groupedBySource.length} source group${groupedBySource.length > 1 ? 's' : ''} · ${fmtMoney(totalAmount)}`}
      pills={[
        groupedBySource.length === 1 && groupedBySource[0].source && <Badge key="src">{groupedBySource[0].source}</Badge>,
        groupedBySource.length === 1 && <DeptPill key="dept" source={groupedBySource[0].source} size="sm"/>,
      ].filter(Boolean)}
      width={600}
      onClose={onClose}
      onSave={handleSubmit}
      saveLabel={`submit · send for ack`}
      saveDisabled={!canSubmit}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{
          padding: 12,
          border: '1.5px dashed var(--ink-5)', borderRadius: 6,
          background: 'var(--paper-dim)',
          fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5,
        }}>
          Batches are <b>per source code</b> — payments on different sources route to different batches.
          Submitting sends each batch to <b>Batch 360</b> for dept ack, then on to Financials.
        </div>

        {groupedBySource.map((g) => {
          const choice = choices[g.source];
          const openBatches = BATCHES.filter(b => b.source === g.source && (b.status === 'BatchAckPending' || b.status === 'AckPending' || b.status === 'Validated'));
          const subtotal = g.pmts.reduce((s, p) => s + p.amount, 0);
          return (
            <div key={g.source} style={{
              border: '2px solid var(--ink)', borderRadius: 8,
              background: 'var(--paper)',
              boxShadow: 'var(--shadow-sketch)',
              padding: 14,
              display: 'flex', flexDirection: 'column', gap: 12,
            }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                <Badge>{g.source}</Badge>
                <DeptPill source={g.source} size="sm"/>
                <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>
                  <b>{g.pmts.length}</b> payment{g.pmts.length > 1 ? 's' : ''} · {fmtMoney(subtotal)}
                </span>
              </div>

              {/* MODE TOGGLE */}
              <div style={{ display: 'flex', gap: 0, border: '2px solid var(--ink)', borderRadius: 6, overflow: 'hidden' }}>
                <ModeBtn
                  active={choice.mode === 'existing'}
                  onClick={() => setChoice(g.source, { mode: 'existing', batchId: openBatches[0]?.id || null })}
                  disabled={!openBatches.length}
                  label={openBatches.length ? `Add to open batch (${openBatches.length})` : 'No open batches'}
                />
                <ModeBtn
                  active={choice.mode === 'new'}
                  onClick={() => setChoice(g.source, { mode: 'new' })}
                  label="Create new batch"
                />
              </div>

              {choice.mode === 'existing' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {openBatches.map(b => (
                    <BatchOption
                      key={b.id}
                      b={b}
                      checked={choice.batchId === b.id}
                      onClick={() => setChoice(g.source, { batchId: b.id })}
                    />
                  ))}
                </div>
              )}

              {choice.mode === 'new' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <EditField
                    label="batch name"
                    value={choice.name}
                    onChange={(v) => setChoice(g.source, { name: v })}
                    hint="auto-generated · you can rename for clarity"
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <FieldPair label="batch ID" value="auto-assigned on submit" mono dashed/>
                    <FieldPair label="initial status" value="BatchAckPending" mono dashed/>
                  </div>
                </div>
              )}

              {/* PMT LIST */}
              <details style={{ borderTop: '1.5px dashed var(--ink-5)', paddingTop: 8 }}>
                <summary style={{ cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>
                  {g.pmts.length} payment{g.pmts.length > 1 ? 's' : ''} in this group
                </summary>
                <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {g.pmts.map(p => (
                    <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '110px 1fr 100px', gap: 8, fontFamily: 'var(--font-sketch)', fontSize: 12 }}>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{p.id}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.payee}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', textAlign: 'right' }}>{fmtMoney(p.amount)}</span>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          );
        })}
      </div>
    </EditSlideout>
  );
}

function ModeBtn({ active, onClick, disabled, label }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      flex: 1, padding: '8px 10px',
      background: active ? 'var(--ink)' : (disabled ? 'var(--paper-dim)' : 'var(--paper)'),
      color: active ? 'var(--paper)' : (disabled ? 'var(--ink-4)' : 'var(--ink)'),
      border: 'none',
      fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: 700,
      cursor: disabled ? 'not-allowed' : 'pointer',
    }}>{label}</button>
  );
}

function BatchOption({ b, checked, onClick }) {
  return (
    <div onClick={onClick} style={{
      display: 'grid', gridTemplateColumns: '24px 110px 1fr 90px 100px', gap: 10, alignItems: 'center',
      padding: '8px 12px',
      border: '2px solid ' + (checked ? 'var(--ink)' : 'var(--ink-5)'),
      borderRadius: 6,
      background: checked ? 'var(--highlight)' : 'var(--paper)',
      cursor: 'pointer',
      fontFamily: 'var(--font-sketch)', fontSize: 12.5,
    }}>
      <span style={{
        width: 18, height: 18, borderRadius: '50%',
        border: '2px solid var(--ink)',
        background: checked ? 'var(--ink)' : 'var(--paper)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {checked && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--paper)' }}/>}
      </span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{b.id}</span>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        <span style={{ fontWeight: 700 }}>{b.count}</span> pmt{b.count > 1 ? 's' : ''} · opened {b.date} · {b.preparer}
      </span>
      <span style={{ fontFamily: 'var(--font-mono)', textAlign: 'right' }}>{fmtMoney(b.total)}</span>
      <StatusPill code={b.status}/>
    </div>
  );
}

function defaultBatchName(source) {
  const today = new Date().toISOString().slice(0, 10);
  return `${source} · ${today}`;
}

Object.assign(window, { Payment360, SubmitToBatchSlideout });
