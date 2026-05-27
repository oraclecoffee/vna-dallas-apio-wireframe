/* global React */
const { Icon, Badge, Card, Button, Placeholder, Scribble, MarginNote, ArrowPointer,
        QueueTabs, QUEUES, StatusPill, SketchTable, RecordTabs, FieldPair,
        PAYMENTS, PAYEES, STATUS, fmtMoney, filterPaymentsByDept, DEPT_LABEL } = window;
const { useState: useStateP } = React;
// =====================================================================
// PAYMENT RECORD — record-level tabs (Detail / Documents / Supplemental)
// =====================================================================
function PaymentRecord({ pmt, onBack, goPayee, goBatch }) {
  const [tab, setTab] = useStateP('detail');
  const [layout, setLayout] = useStateP('left');  // left | right | stacked | tabs
  const [editing, setEditing] = useStateP(false);
  const [actionsOpen, setActionsOpen] = useStateP(false);
  const [dupFlow, setDupFlow] = useStateP(null); // null | { newId, original }
  const [batchFlow, setBatchFlow] = useStateP(false);
  const [batchedTo, setBatchedTo] = useStateP(null); // { batchId, isNew } after submit
  const payee = PAYEES.find(p => p.name === pmt.payee);
  const currentBatch = batchedTo?.batchId || pmt.batch;

  const goAdjustments = () => {
    try { sessionStorage.setItem('apio-financials-queue', 'adjustments'); } catch {}
    window.goTo && window.goTo('ap360');
  };
  const doDuplicate = () => {
    const m = /(\d+)$/.exec(pmt.id);
    const next = m ? pmt.id.replace(/\d+$/, String(parseInt(m[1], 10) + 1).padStart(m[1].length, '0')) : pmt.id + '-COPY';
    setDupFlow({ newId: next, original: pmt.id });
  };

  const canBatch = !currentBatch && ['Pending', 'Validated', 'AckPending'].includes(pmt.status);

  return (
    <div>
      {/* BREADCRUMB */}
      <div style={{ padding: '10px 28px 0', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Button size="sm" variant="ghost" onClick={onBack}><Icon glyph="←" size={12}/> back to queue</Button>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>›</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink-2)' }}>{pmt.id}</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
          payment request · record view
        </span>
      </div>

      {/* SIMPLIFIED HEADER STRAP */}
      <div style={{ padding: '12px 28px 14px', display: 'flex', gap: 16, alignItems: 'flex-start', borderBottom: '2px dashed var(--ink-5)' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 32 }}>{pmt.payee}</h2>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--ink-3)' }}>{pmt.id}</span>
            {window.DeptPill && <window.DeptPill source={pmt.source} size="sm"/>}
            <StatusPill code={pmt.status}/>
            {pmt.critical && <Badge tone="red" dashed>CRITICAL · unack'd</Badge>}
          </div>

          {/* BATCH ASSIGNMENT STRIP */}
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>BATCH</span>
            {currentBatch ? (
              <BatchChip
                batchId={currentBatch}
                isNew={batchedTo?.isNew}
                onOpen={() => goBatch && goBatch(currentBatch)}
              />
            ) : canBatch ? (
              <>
                <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5, color: 'var(--ink-3)' }}>
                  not yet attached — batch this request to send for ack
                </span>
                <Button size="sm" variant="primary" onClick={() => setBatchFlow(true)}>
                  <Icon glyph="+" size={11}/> add to batch
                </Button>
              </>
            ) : (
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5, color: 'var(--ink-3)' }}>
                no batch — request status doesn't allow batching
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <ActionsDropdown
            open={actionsOpen}
            onToggle={() => setActionsOpen(!actionsOpen)}
            onClose={() => setActionsOpen(false)}
            items={[
              ...(canBatch ? [{
                id: 'add-to-batch', glyph: '+', label: 'Add to batch',
                hint: 'attach to an open batch or create a new one',
                onClick: () => setBatchFlow(true),
              }] : []),
              { id: 'duplicate',  glyph: '⎘', label: 'Duplicate',              hint: 'copy this request · mint a new id · show the flow',
                onClick: doDuplicate },
              { id: 'void',       glyph: '✗', label: 'Void',                   hint: 'mark as never-issued · audit trail kept' },
              { id: 'cancel',     glyph: '⊘', label: 'Request adjustment',     hint: 'opens an Adjustment under Financials',
                onClick: goAdjustments },
              { id: 'replace',    glyph: '↻', label: 'Cancel & Replace',       hint: 'opens adjustment + pre-fills a new pmt',
                onClick: goAdjustments },
            ]}
          />
          <Button size="sm" variant="primary" onClick={() => setEditing(true)}>edit</Button>
        </div>
      </div>

      {dupFlow && <DuplicateFlow pmt={pmt} newId={dupFlow.newId} onClose={() => setDupFlow(null)}/>}

      {editing && <EditAllSlideout pmt={pmt} payee={payee} onClose={() => setEditing(false)} onSave={() => setEditing(false)}/>}

      {batchFlow && window.SubmitToBatchSlideout && (
        <window.SubmitToBatchSlideout
          pmtIds={[pmt.id]}
          payments={[pmt]}
          dept={null}
          onClose={() => setBatchFlow(false)}
          onSubmit={({ batchId, isNew }) => {
            setBatchedTo({ batchId, isNew });
            setBatchFlow(false);
          }}
        />
      )}

      <RecordTabs active={tab} onChange={setTab}/>

      {tab === 'detail' && (
        <PaymentDetail pmt={pmt} payee={payee} layout={layout} goPayee={goPayee}/>
      )}

      {tab === 'documents' && <DocumentsTab pmt={pmt}/>}
      {tab === 'supplemental' && <SupplementalTab pmt={pmt}/>}
    </div>
  );
}

// =====================================================================
// PAYMENT DETAIL — split-pane layouts
// =====================================================================
function PaymentDetail({ pmt, payee, layout, goPayee }) {
  const data = <PaymentDataPane pmt={pmt} payee={payee} goPayee={goPayee}/>;
  const doc  = <PaymentDocPane pmt={pmt}/>;

  if (layout === 'stacked') {
    return (
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {data}
        {doc}
      </div>
    );
  }
  if (layout === 'tabs') {
    return (
      <div style={{ padding: 24 }}>
        {data}
        <div style={{ marginTop: 20, padding: 14, border: '2px dashed var(--ink-3)', borderRadius: 8, background: 'var(--paper-dim)' }}>
<Button size="sm" variant="ghost">[ source document ] — click to switch</Button>
        </div>
      </div>
    );
  }
  // left / right: split pane
  const leftIsData = layout === 'left';
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '1fr 1fr',
      gap: 18, padding: 24,
    }}>
      {leftIsData ? data : doc}
      {leftIsData ? doc : data}
    </div>
  );
}

// =====================================================================
// MOCK LINE ITEMS — synthesize 1-3 lines per payment based on amount/source.
// In a real app these come from the record; here we derive deterministically.
// =====================================================================
function mockLinesForPmt(pmt) {
  const seed = pmt.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const lineCount = pmt.amount > 5000 ? 3 : pmt.amount > 1500 ? 2 : 1;
  const taxRate = pmt.source && pmt.source.includes('HHS') ? 0 : 0.0825;
  const lines = [];
  let remaining = pmt.amount;
  for (let i = 0; i < lineCount; i++) {
    const isLast = i === lineCount - 1;
    const portion = isLast ? remaining : Math.round((pmt.amount / lineCount) * 100) / 100;
    remaining = Math.round((remaining - portion) * 100) / 100;
    lines.push({
      n: i + 1,
      desc: i === 0 ? pmt.desc : descForLine(pmt, i),
      amount: portion,
      tax: Math.round(portion * taxRate * 100) / 100,
      gl: glForSource(pmt.source, i),
      period: pmt.date,
      caseRef: pmt.source && pmt.source.startsWith('505') ? '24-CR-' + (1100 + (seed % 99)).toString() : null,
    });
  }
  return lines;
}
function descForLine(pmt, i) {
  if (pmt.source === 'HHS-RNT') return i === 1 ? 'Utility allowance · same period' : 'Late-fee waiver';
  if (pmt.source === 'JURY')    return 'Mileage reimbursement';
  if (pmt.source === 'HHS-GRT') return ['Equipment line', 'Personnel line', 'Indirect cost'][i] || 'Line ' + (i + 1);
  if (pmt.source && pmt.source.startsWith('505')) return ['Principal', 'Surety fee', 'Court fee'][i] || 'Line ' + (i + 1);
  return 'Line item ' + (i + 1);
}
function glForSource(src, i) {
  const fund = src && src.includes('HHS') ? '3500' : src && src.startsWith('505') ? '4400' : '1000';
  return `01-${fund}-${(src || 'GEN').slice(0, 4).replace(/-/g,'')}-0000-${7100 + i * 10}`;
}

// =====================================================================
// PAYMENT DATA PANE — simplified:
//   PAYEE (grouped) · TOTALS · DESCRIPTION · LINE-ITEM CARDS
// =====================================================================
function PaymentDataPane({ pmt, payee, goPayee }) {
  const lines = mockLinesForPmt(pmt);
  const tax = lines.reduce((s, l) => s + (l.tax || 0), 0);
  const subtotal = pmt.amount - tax;
  const [editLine, setEditLine] = useStateP(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* VALIDATION — runs above everything */}
      <Card style={{ padding: 14 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 8 }}>VALIDATION</div>
        <ValidationStrip pmt={pmt}/>
      </Card>

      {/* PAYEE — grouped */}
      <Card style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>PAYEE</span>
          {payee && <Button size="sm" variant="ghost" onClick={() => goPayee(payee.id)}>open in payee 360 →</Button>}
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            border: '2px solid var(--ink)', background: 'var(--paper-dim)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700,
            flexShrink: 0,
          }}>{(pmt.payee || '?').slice(0, 1)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, lineHeight: 1.1 }}>{pmt.payee}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 14px', marginTop: 4, fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)' }}>
              <span><span style={{ color: 'var(--ink-3)' }}>id · </span>{payee?.id || 'NEW PARTY · awaiting ack'}</span>
              <span><span style={{ color: 'var(--ink-3)' }}>type · </span>{payee?.type || 'PARTY'}</span>
              {payee?.tin && <span><span style={{ color: 'var(--ink-3)' }}>tin · </span><span style={{ fontFamily: 'var(--font-mono)' }}>{payee.tin}</span></span>}
            </div>
            {payee?.addr && (
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5, color: 'var(--ink-3)', marginTop: 2, lineHeight: 1.3 }}>{payee.addr}</div>
            )}
            {!payee && (
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5, color: 'var(--redline)', marginTop: 2 }}>
                no payee record on file — will be created on save
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* TOTALS */}
      <Card style={{ padding: 16 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>TOTALS</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          <TotalBox label="TOTAL"    value={fmtMoney(pmt.amount)} big/>
          <TotalBox label="TAX"      value={fmtMoney(tax)}/>
          <TotalBox label="SUBTOTAL" value={fmtMoney(subtotal)}/>
        </div>
      </Card>

      {/* DESCRIPTION */}
      <Card style={{ padding: 16 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 8 }}>DESCRIPTION</div>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 15, lineHeight: 1.45 }}>{pmt.desc}</div>
        <div style={{ marginTop: 8, display: 'flex', gap: '4px 16px', flexWrap: 'wrap', fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)' }}>
          <span>SOURCE · {pmt.source}</span>
          <span>·</span>
          <span>DATE · {pmt.date}</span>
          {pmt.batch && <><span>·</span><span>BATCH · {pmt.batch}</span></>}
        </div>
      </Card>

      {/* LINE ITEMS — compact rows · click any row to edit */}
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 4px', marginBottom: 8 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>LINE ITEMS · {lines.length}</span>
          <Button size="sm" variant="ghost"><Icon glyph="+" size={12}/> add line</Button>
        </div>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {lines.map((l, i) => (
            <LineItemRow
              key={l.n}
              line={l}
              pmt={pmt}
              divider={i < lines.length - 1}
              onPick={setEditLine}
            />
          ))}
        </Card>
      </div>

      {editLine && <LineEditSlideout line={editLine} pmt={pmt} onClose={() => setEditLine(null)} onSave={() => setEditLine(null)}/>}
    </div>
  );
}

function LineItemRow({ line, pmt, divider, onPick }) {
  return (
    <div
      onClick={() => onPick && onPick(line)}
      style={{
        display: 'grid',
        gridTemplateColumns: '34px minmax(0, 1.4fr) minmax(140px, 1fr) 110px 100px 60px',
        gap: 12, alignItems: 'center',
        padding: '10px 14px',
        borderBottom: divider ? '1.5px dashed var(--ink-5)' : 'none',
        cursor: 'pointer',
        background: 'var(--paper)',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--paper-dim)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--paper)'; }}
    >
      <div style={{
        width: 26, height: 26, borderRadius: '50%',
        border: '2px solid var(--ink)', background: 'var(--paper)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
      }}>{line.n}</div>

      {/* description (truncating) */}
      <span style={{
        fontFamily: 'var(--font-sketch)', fontSize: 14, fontWeight: 600,
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>{line.desc}</span>

      {/* GL combo */}
      <span style={{
        fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>{line.gl}</span>

      {/* period or case */}
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', whiteSpace: 'nowrap' }}>
        {line.caseRef || line.period}
      </span>

      {/* amount */}
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, textAlign: 'right', whiteSpace: 'nowrap' }}>
        {fmtMoney(line.amount)}
      </span>

      {/* edit chevron */}
      <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)', textAlign: 'right' }}>→</span>
    </div>
  );
}

// =====================================================================
// LINE EDIT SLIDEOUT — opens from the right when user clicks a line row
// =====================================================================
function TotalBox({ label, value, big }) {
  return (
    <div style={{
      border: '2px solid var(--ink)', borderRadius: 6,
      padding: '10px 12px',
      background: big ? 'var(--ink)' : 'var(--paper)',
      color: big ? 'var(--paper)' : 'var(--ink)',
    }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, opacity: big ? 0.75 : 0.6, letterSpacing: 1.4 }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: big ? 24 : 18, fontWeight: 700, marginTop: 2 }}>{value}</div>
    </div>
  );
}

function LineEditSlideout({ line, pmt, onClose, onSave }) {
  const Slideout = window.EditSlideout;
  const Field = window.EditField;
  const [data, setData] = useStateP({ ...line });
  const set = (k, v) => setData((prev) => ({ ...prev, [k]: v }));
  if (!Slideout || !Field) return null;

  return (
    <Slideout
      eyebrow={`LINE ${line.n} · ${pmt.id}`}
      title={data.desc || 'line item'}
      subtitle={`${fmtMoney(data.amount)} · ${pmt.source}`}
      pills={[
        window.DeptPill ? <window.DeptPill key="dept" source={pmt.source} size="sm"/> : null,
      ].filter(Boolean)}
      width={500}
      onClose={onClose}
      onSave={onSave}
      saveLabel="save line"
    >
      <Field label="description" value={data.desc} onChange={(v) => set('desc', v)} multiline/>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="amount" value={data.amount} onChange={(v) => set('amount', parseFloat(v) || 0)} type="number" prefix="$" mono/>
        <Field label="tax"    value={data.tax || 0} onChange={(v) => set('tax', parseFloat(v) || 0)} type="number" prefix="$" mono/>
      </div>
      <Field label="GL combo" value={data.gl} onChange={(v) => set('gl', v)} mono hint="fund · org · account · activity · futures"/>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="period" value={data.period} onChange={(v) => set('period', v)} mono/>
        {data.caseRef != null && (
          <Field label="case ref" value={data.caseRef} onChange={(v) => set('caseRef', v)} mono/>
        )}
      </div>
      <div style={{ paddingTop: 8, borderTop: '1.5px dashed var(--ink-5)' }}>
        <Button size="sm" variant="ghost"><Icon glyph="✗" size={11}/> remove line</Button>
      </div>
    </Slideout>
  );
}

// =====================================================================
// EDIT ALL SLIDEOUT — opens from the right when user clicks Edit on the
// payment record. Every field grouped by section, save / cancel at the bottom.
// =====================================================================
function EditAllSlideout({ pmt, payee, onClose, onSave }) {
  const lines = mockLinesForPmt(pmt);
  const tax = lines.reduce((s, l) => s + (l.tax || 0), 0);
  const [data, setData] = useStateP({
    payeeName: pmt.payee,
    payeeId:   payee?.id || '',
    payeeTin:  payee?.tin || '',
    payeeAddr: payee?.addr || '',
    total:     pmt.amount,
    tax,
    description: pmt.desc,
    source:    pmt.source,
    date:      pmt.date,
    payGroup:  'GENERAL',
    payMethod: 'CHECK',
    terms:     'IMMEDIATE',
    currency:  'USD',
    lines,
  });
  const set = (k, v) => setData((prev) => ({ ...prev, [k]: v }));

  const Slideout = window.EditSlideout;
  const Field = window.EditField;
  if (!Slideout || !Field) return null;

  return (
    <Slideout
      eyebrow={`EDIT · ${pmt.id}`}
      title={data.payeeName}
      subtitle={`${data.source} · ${data.date}`}
      pills={[
        window.DeptPill ? <window.DeptPill key="dept" source={pmt.source} size="sm"/> : null,
        <StatusPill key="status" code={pmt.status}/>,
      ].filter(Boolean)}
      width={620}
      onClose={onClose}
      onSave={onSave}
      saveLabel="save changes"
    >
      <EditSection title="Payee">
        <Field label="legal name"   value={data.payeeName} onChange={(v) => set('payeeName', v)}/>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="payee id" value={data.payeeId} onChange={(v) => set('payeeId', v)} mono/>
          <Field label="TIN / SSN" value={data.payeeTin} onChange={(v) => set('payeeTin', v)} mono/>
        </div>
        <Field label="address" value={data.payeeAddr} onChange={(v) => set('payeeAddr', v)} multiline/>
      </EditSection>

      <EditSection title="Amounts">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <Field label="total"    value={data.total} onChange={(v) => set('total', parseFloat(v) || 0)} type="number" prefix="$" mono/>
          <Field label="tax"      value={data.tax}   onChange={(v) => set('tax',   parseFloat(v) || 0)} type="number" prefix="$" mono/>
          <Field label="currency" value={data.currency} onChange={(v) => set('currency', v)} mono/>
        </div>
        <Field label="description" value={data.description} onChange={(v) => set('description', v)} multiline/>
      </EditSection>

      <EditSection title="Source & Routing">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="source code" value={data.source}    onChange={(v) => set('source', v)} mono/>
          <Field label="invoice date" value={data.date}     onChange={(v) => set('date', v)} mono/>
          <Field label="pay group" value={data.payGroup}    onChange={(v) => set('payGroup', v)} mono/>
          <Field label="pay method" value={data.payMethod}  onChange={(v) => set('payMethod', v)} mono/>
          <Field label="terms" value={data.terms}           onChange={(v) => set('terms', v)} mono/>
        </div>
      </EditSection>

      <EditSection title={`Line items · ${data.lines.length}`}
        actions={<Button size="sm" variant="ghost"><Icon glyph="+" size={11}/> add</Button>}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.lines.map((l, idx) => (
            <div key={idx} style={{
              border: '2px solid var(--ink)', borderRadius: 6,
              padding: 12, background: 'var(--paper)',
              display: 'flex', flexDirection: 'column', gap: 10,
            }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{
                  width: 22, height: 22, borderRadius: '50%',
                  border: '2px solid var(--ink)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700,
                }}>{l.n}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>LINE {l.n}</span>
                <span style={{ marginLeft: 'auto' }}>
                  <Button size="sm" variant="ghost"><Icon glyph="✗" size={10}/> remove</Button>
                </span>
              </div>
              <Field label="description" value={l.desc} onChange={(v) => {
                const next = data.lines.slice(); next[idx] = { ...l, desc: v }; set('lines', next);
              }}/>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <Field label="amount" value={l.amount} onChange={(v) => { const next = data.lines.slice(); next[idx] = { ...l, amount: parseFloat(v) || 0 }; set('lines', next); }} type="number" prefix="$" mono/>
                <Field label="tax"    value={l.tax || 0} onChange={(v) => { const next = data.lines.slice(); next[idx] = { ...l, tax: parseFloat(v) || 0 }; set('lines', next); }} type="number" prefix="$" mono/>
                <Field label="period" value={l.period} onChange={(v) => { const next = data.lines.slice(); next[idx] = { ...l, period: v }; set('lines', next); }} mono/>
              </div>
              <Field label="GL combo" value={l.gl} onChange={(v) => { const next = data.lines.slice(); next[idx] = { ...l, gl: v }; set('lines', next); }} mono/>
              {l.caseRef != null && (
                <Field label="case ref" value={l.caseRef} onChange={(v) => { const next = data.lines.slice(); next[idx] = { ...l, caseRef: v }; set('lines', next); }} mono/>
              )}
            </div>
          ))}
        </div>
      </EditSection>
    </Slideout>
  );
}

function EditSection({ title, actions, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', paddingBottom: 6, borderBottom: '1.5px dashed var(--ink-5)' }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>{title}</span>
        {actions}
      </div>
      {children}
    </div>
  );
}

// =====================================================================
// BATCH CHIP — inline pill showing the batch this request is attached to,
// with a tiny "open →" link to jump to Batch 360.
// =====================================================================
function BatchChip({ batchId, isNew, onOpen }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '3px 10px',
        border: '2px solid var(--ink)', borderRadius: 999,
        background: isNew ? 'var(--highlight)' : 'var(--paper)',
        fontFamily: 'var(--font-sketch)', fontSize: 12.5, fontWeight: 700,
        boxShadow: 'var(--shadow-sketch)',
      }}>
        <span style={{
          fontFamily: 'var(--font-display)', fontSize: 11,
          color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: 1,
        }}>{isNew ? 'new ·' : ''}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}>{batchId}</span>
      </span>
      <a onClick={onOpen} style={{
        cursor: 'pointer',
        fontFamily: 'var(--font-sketch)', fontSize: 12.5,
        color: 'var(--ink)', textDecoration: 'underline',
      }}>open batch →</a>
    </span>
  );
}

// =====================================================================
// PAYMENT DOC PANE — primary source document, class-ranked
// =====================================================================
function PaymentDocPane({ pmt }) {
  // class-ranked docs: Receipt > Invoice > Bill > Auth > Sys > Ref
  const docs = mockDocsForPmt(pmt);
  const [subTab, setSubTab] = useStateP('doc');
  const [active, setActive] = useStateP(0);
  const doc = docs[active];

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* SUBTAB STRIP — Source Doc / Other Transactions */}
      <DocSubtabs active={subTab} onChange={setSubTab} pmt={pmt}/>

      {subTab === 'doc' && (
        <>
          {docs.length === 0 ? (
            <Card tilt={0.2} dashed style={{ padding: 24, textAlign: 'center', minHeight: 400, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ink-3)' }}>no source doc on file</span>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>pane collapses; full width to data</span>
            </Card>
          ) : (
            <>
              {/* enumerated source-doc switcher */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>SOURCE DOCS</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-4)' }}>·</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{docs.length} attached</span>
                <div style={{ display: 'flex', gap: 6, marginLeft: 4 }}>
                  {docs.map((d, i) => {
                    const on = i === active;
                    return (
                      <button key={i} onClick={() => setActive(i)} title={d.kind + ' ' + d.no} style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '4px 10px',
                        border: '2px ' + (on ? 'solid' : 'dashed') + ' var(--ink' + (on ? '' : '-4') + ')',
                        background: on ? 'var(--ink)' : 'var(--paper)',
                        color: on ? 'var(--paper)' : 'var(--ink)',
                        borderRadius: 4, cursor: 'pointer',
                        fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 1,
                        boxShadow: on ? 'var(--shadow-sketch)' : 'none',
                      }}>
                        <span style={{ fontWeight: 700 }}>{String(i + 1).padStart(2, '0')}</span>
                        <span style={{ fontSize: 9, opacity: 0.85 }}>{d.kind}</span>
                      </button>
                    );
                  })}
                  <button title="attach another" style={{
                    padding: '4px 10px',
                    border: '2px dashed var(--ink-4)', background: 'var(--paper)', color: 'var(--ink-3)',
                    borderRadius: 4, cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontSize: 11,
                  }}>+</button>
                </div>
              </div>

              <DocSketch pmt={pmt} doc={doc}/>
            </>
          )}
        </>
      )}

      {subTab === 'other' && <OtherTransactions pmt={pmt}/>}
    </div>
  );
}

// =====================================================================
// DOC SUBTABS — Source Doc / Other Transactions
// =====================================================================
function DocSubtabs({ active, onChange, pmt }) {
  const otherCount = vendorTransactions(pmt).length;
  const tabs = [
    { id: 'doc',   label: 'source doc',         note: 'invoice · receipt · authorization' },
    { id: 'other', label: 'other transactions', note: 'same vendor · last 12 mo', count: otherCount },
  ];
  return (
    <div style={{ display: 'flex', gap: 6, borderBottom: '2px solid var(--ink)', alignItems: 'flex-end' }}>
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <button key={t.id} onClick={() => onChange(t.id)} style={{
            fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: on ? 700 : 400,
            background: on ? 'var(--ink)' : 'transparent',
            color: on ? 'var(--paper)' : 'var(--ink)',
            border: '2px solid ' + (on ? 'var(--ink)' : 'transparent'),
            borderBottom: 'none',
            borderRadius: '6px 6px 0 0',
            padding: '6px 12px', cursor: 'pointer',
            marginBottom: -2,
            display: 'flex', alignItems: 'center', gap: 7,
          }}>
            <span>{t.label}</span>
            {t.count != null && (
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 10,
                background: on ? 'var(--paper)' : 'var(--ink)',
                color: on ? 'var(--ink)' : 'var(--paper)',
                borderRadius: 4, padding: '1px 6px', letterSpacing: 0.5,
              }}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// =====================================================================
// OTHER TRANSACTIONS — same vendor history
// =====================================================================
function vendorTransactions(pmt) {
  // every other payment for the same payee
  return PAYMENTS.filter(p => p.payee === pmt.payee && p.id !== pmt.id);
}

function OtherTransactions({ pmt }) {
  const rows = vendorTransactions(pmt);

  // synthesize a handful of historical rows so the demo isn't sparse for vendors
  // with only one in PAYMENTS. Stable by id seed.
  const seed = pmt.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = (i) => ((seed * (i + 11) * 9301 + 49297) % 233280) / 233280;
  const synth = Array.from({ length: Math.max(0, 6 - rows.length) }, (_, i) => {
    const month = ['Apr','Mar','Feb','Jan','Dec','Nov'][i] || 'Oct';
    const day = Math.floor(rnd(i) * 26 + 2).toString().padStart(2, '0');
    const yr = ['Apr','Mar','Feb','Jan'].includes(month) ? '2026' : '2025';
    const states = ['Cleared','Cleared','Cleared','Paid','Cleared','Cleared'];
    return {
      id: 'PMT-' + (49000 + Math.floor(rnd(i + 5) * 999)).toString(),
      payee: pmt.payee, source: pmt.source,
      date: yr + '-' + ({ Jan:'01',Feb:'02',Mar:'03',Apr:'04',May:'05',Jun:'06',Jul:'07',Aug:'08',Sep:'09',Oct:'10',Nov:'11',Dec:'12' }[month]) + '-' + day,
      amount: Math.round((rnd(i + 9) * 4500 + 200) * 100) / 100,
      status: states[i] || 'Cleared',
      desc: pmt.source === 'HHS-RNT' ? `Rent assist · ${month} cycle`
          : pmt.source === 'HHS-GRT' ? `${yr.slice(-2)}Q${Math.floor(i/3)+1} grant disbursement`
          : pmt.source === 'JURY'    ? `Juror per diem ${yr}-${({ Jan:'01',Feb:'02',Mar:'03',Apr:'04' }[month]) || '01'}-${day}`
          : `Routine payment · ${month} ${yr}`,
      synthetic: true,
    };
  });
  const all = [...rows, ...synth].slice(0, 8);
  const ytd = all.reduce((s, r) => s + r.amount, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* summary band */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10,
      }}>
        <Card tilt={-0.3} style={{ padding: 12 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.4 }}>VENDOR</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1.1, marginTop: 2 }}>{pmt.payee}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 2 }}>{all.length} prior payments shown</div>
        </Card>
        <Card tilt={0.2} style={{ padding: 12 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.4 }}>LIFETIME TOTAL (DEMO)</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginTop: 2 }}>{fmtMoney(ytd)}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>across all sources</div>
        </Card>
        <Card tilt={-0.2} style={{ padding: 12 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.4 }}>FLAGS</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
            <Badge>1099 watch</Badge>
            <Badge dashed>{pmt.source}</Badge>
            <Badge tone="hl">trusted</Badge>
          </div>
        </Card>
      </div>

      {/* transactions grid */}
      <div style={{ border: '2px solid var(--ink)', borderRadius: 6, overflow: 'hidden', background: 'var(--paper)', boxShadow: 'var(--shadow-sketch)' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: '100px 110px 1fr 80px 110px 100px',
          gap: 10, padding: '8px 12px',
          background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)',
          fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.3,
        }}>
          <span>DATE</span>
          <span>PMT ID</span>
          <span>DESCRIPTION</span>
          <span>SOURCE</span>
          <span style={{ textAlign: 'right' }}>AMOUNT</span>
          <span>STATUS</span>
        </div>
        {all.length === 0 && (
          <div style={{ padding: 24, textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
            no prior payments for this vendor
          </div>
        )}
        {all.map((r, i) => (
          <div key={r.id + i} style={{
            display: 'grid', gridTemplateColumns: '100px 110px 1fr 80px 110px 100px',
            gap: 10, padding: '8px 12px', alignItems: 'center',
            borderBottom: i < all.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
            fontFamily: 'var(--font-sketch)', fontSize: 12.5,
            opacity: r.synthetic ? 0.85 : 1,
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.date}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.id}</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.desc}</span>
            <Badge>{r.source}</Badge>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, textAlign: 'right' }}>{fmtMoney(r.amount)}</span>
            <StatusPill code={r.status}/>
          </div>
        ))}
      </div>
    </div>
  );
}

function mockDocsForPmt(pmt) {
  if (pmt.id === 'PMT-50412') return [
    { kind: 'RECEIPT',     no: 'R-77182',          from: '505B Sheriff' },
    { kind: 'COURT ORDER', no: 'CASE 24-CR-1188',  from: '361st District Court' },
    { kind: 'AUTH',        no: 'A-50412',          from: 'Sheriff Bond Desk' },
  ];
  if (pmt.source === 'HHS-RNT') return [
    { kind: 'INVOICE', no: 'INV-' + pmt.id.slice(-5), from: pmt.payee },
    { kind: 'BILL',    no: 'BILL-' + pmt.id.slice(-5), from: 'Centerpoint Energy' },
    { kind: 'AUTH',    no: 'A-RA-' + pmt.id.slice(-5), from: 'HHS caseworker' },
  ];
  if (pmt.source === 'JURY') return [
    { kind: 'SYS',  no: 'JMS-' + pmt.id.slice(-5), from: 'Tyler JMS' },
    { kind: 'REF',  no: 'JS-' + pmt.id.slice(-5),  from: 'jury summons' },
  ];
  return [
    { kind: 'INVOICE', no: 'INV-' + pmt.id.slice(-5), from: pmt.payee },
    { kind: 'AUTH',    no: 'A-' + pmt.id.slice(-5),   from: pmt.dept || 'preparer' },
  ];
}

function DocSketch({ pmt, doc }) {
  // generic attachment — drawn as scanned-looking pages, not parsed HTML.
  // Multiple pages stack vertically so this pane balances the left pane
  // when the left side grows with line items.
  const lines = pmt ? mockLinesForPmt(pmt) : [{}];
  const pageCount = Math.max(2, Math.min(5, lines.length + 1));
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);
  const seed = (doc.kind + doc.no).split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const tilt = ((seed % 5) - 2) * 0.10;

  return (
    <div style={{
      position: 'relative',
      padding: 14,
      background: '#ece8dc',
      borderRadius: 4,
      boxShadow: '3px 4px 0 var(--ink-5), 0 0 0 1px var(--ink-4)',
      transform: `rotate(${tilt}deg)`,
      display: 'flex', flexDirection: 'column', gap: 14,
    }}>
      {/* tape on first page */}
      <div style={{
        position: 'absolute', top: -8, left: '50%',
        transform: 'translateX(-50%) rotate(-3deg)',
        width: 70, height: 16,
        background: 'rgba(244,228,140,0.7)',
        borderLeft: '1px dashed var(--ink-4)', borderRight: '1px dashed var(--ink-4)',
      }}/>

      {pages.map((p) => (
        <DocPage key={p} doc={doc} pageNum={p} pageCount={pageCount} pmt={pmt} seed={seed + p * 17}/>
      ))}
    </div>
  );
}

function DocPage({ doc, pageNum, pageCount, pmt, seed }) {
  const rnd = (i) => ((seed * (i + 7) * 9301 + 49297) % 233280) / 233280;
  // each page has a unique line pattern based on seed
  const lineCount = pageNum === 1 ? 14 : pageNum === pageCount ? 10 : 18;
  const lines = Array.from({ length: lineCount }, (_, i) => ({
    w: 30 + rnd(i) * 60,
    o: 0.55 + rnd(i + 30) * 0.35,
    gap: rnd(i + 60) > 0.85,
  }));
  const isFirst = pageNum === 1;
  const isLast  = pageNum === pageCount;
  const isMiddle = !isFirst && !isLast;
  const pmtLines = pmt ? mockLinesForPmt(pmt) : [];

  return (
    <div style={{
      position: 'relative',
      background: 'linear-gradient(180deg, #fbf8ee 0%, #f4efe0 100%)',
      border: '1px solid #c8c1a8',
      padding: '22px 26px 26px',
      minHeight: isFirst ? 360 : 300,
      filter: 'contrast(0.95)',
    }}>
      {/* FIRST PAGE — letterhead + meta + body + line-table + signature */}
      {isFirst && (
        <>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 18 }}>
            <div style={{
              width: 56, height: 40,
              background: 'repeating-linear-gradient(45deg, #6b6655 0 3px, transparent 3px 6px), #9c9684',
              opacity: 0.55, borderRadius: 2,
            }}/>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ height: 11, width: '60%', background: '#3d3a30', opacity: 0.7, borderRadius: 1 }}/>
              <div style={{ height: 6,  width: '40%', background: '#3d3a30', opacity: 0.45, borderRadius: 1 }}/>
              <div style={{ height: 6,  width: '32%', background: '#3d3a30', opacity: 0.4, borderRadius: 1 }}/>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-end' }}>
              <div style={{ height: 7, width: 80, background: '#3d3a30', opacity: 0.55 }}/>
              <div style={{ height: 6, width: 60, background: '#3d3a30', opacity: 0.4 }}/>
              <div style={{ height: 6, width: 70, background: '#3d3a30', opacity: 0.4 }}/>
            </div>
          </div>
          <div style={{ height: 1, background: '#3d3a30', opacity: 0.5, marginBottom: 14 }}/>
        </>
      )}

      {/* MIDDLE PAGE — header strip with page-N indicator + sectional title block */}
      {isMiddle && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, paddingBottom: 8, borderBottom: '1px dashed #b3ac95' }}>
            <div style={{ height: 6, width: 100, background: '#3d3a30', opacity: 0.55 }}/>
            <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 9, color: '#6b6655', letterSpacing: 1.2 }}>
              CONT. · pg {pageNum}
            </span>
          </div>
          {/* sub-section title */}
          <div style={{ height: 9, width: '45%', background: '#3d3a30', opacity: 0.55, marginBottom: 8, borderRadius: 1 }}/>
        </>
      )}

      {/* LINES — vary per page */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {lines.map((l, i) => (
          <React.Fragment key={i}>
            <div style={{
              height: 5, width: l.w + '%',
              background: '#3d3a30', opacity: l.o * 0.6, borderRadius: 1,
            }}/>
            {l.gap && <div style={{ height: 6 }}/>}
          </React.Fragment>
        ))}
      </div>

      {/* FIRST PAGE — line-item table mirroring the actual pmt lines */}
      {isFirst && pmtLines.length > 0 && (
        <div style={{
          marginTop: 16, padding: 10,
          border: '1px solid #b3ac95',
          background: 'rgba(255,255,255,0.35)',
          display: 'flex', flexDirection: 'column', gap: 6,
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
            <div style={{ height: 5, width: '50%', background: '#3d3a30', opacity: 0.55, borderRadius: 1 }}/>
            <div style={{ height: 5, width: '60%', background: '#3d3a30', opacity: 0.55, borderRadius: 1, justifySelf: 'end' }}/>
          </div>
          {pmtLines.map((_, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10, alignItems: 'center' }}>
              <div style={{ height: 5, width: (60 + rnd(i + 90) * 30) + '%', background: '#3d3a30', opacity: 0.45 + rnd(i + 120) * 0.2, borderRadius: 1 }}/>
              <div style={{ height: 5, width: (40 + rnd(i + 150) * 25) + '%', background: '#3d3a30', opacity: 0.55, borderRadius: 1, justifySelf: 'end' }}/>
            </div>
          ))}
        </div>
      )}

      {/* MIDDLE PAGE — small generic table to add density */}
      {isMiddle && (
        <div style={{
          marginTop: 14, padding: 10,
          border: '1px solid #b3ac95',
          background: 'rgba(255,255,255,0.35)',
          display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', rowGap: 6, columnGap: 10,
        }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{
              height: 5, width: (40 + rnd(i + 200) * 50) + '%',
              background: '#3d3a30', opacity: 0.45 + rnd(i + 230) * 0.2, borderRadius: 1,
            }}/>
          ))}
        </div>
      )}

      {/* LAST PAGE — signature scribble + stamp */}
      {isLast && pageCount > 1 && (
        <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ height: 6, width: 90, background: '#3d3a30', opacity: 0.4 }}/>
            <svg width="120" height="26" viewBox="0 0 120 26" style={{ opacity: 0.65 }}>
              <path d="M2 18 q 8 -14 16 -2 t 16 4 q 10 -10 22 -2 t 24 -4 q 10 6 28 2"
                stroke="#222" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
            </svg>
            <div style={{ height: 1, width: 130, background: '#3d3a30', opacity: 0.5 }}/>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-end' }}>
            <div style={{ height: 8, width: 80, background: '#3d3a30', opacity: 0.55 }}/>
            <div style={{ height: 12, width: 110, background: '#222', opacity: 0.7 }}/>
          </div>
        </div>
      )}

      {/* scan noise */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: 'repeating-linear-gradient(115deg, rgba(0,0,0,0.04) 0 1px, transparent 1px 4px)',
        mixBlendMode: 'multiply',
      }}/>

      {/* hand annotation — only on first page */}
      {isFirst && (
        <div style={{
          position: 'absolute', right: 18, top: 70,
          fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--redline)', opacity: 0.85,
        }}>verified ✓</div>
      )}

      {/* doc kind chip — first page only */}
      {isFirst && (
        <div style={{
          position: 'absolute', top: 8, right: 8,
          fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)',
          background: 'rgba(255,255,255,0.7)', padding: '2px 6px',
          border: '1px solid var(--ink-4)', borderRadius: 2, letterSpacing: 1.3,
        }}>{doc.kind} · {doc.no}</div>
      )}

      {/* page number — bottom right */}
      <div style={{
        position: 'absolute', bottom: 8, right: 12,
        fontFamily: 'var(--font-mono)', fontSize: 9, color: '#6b6655', letterSpacing: 1.4,
      }}>pg {pageNum} of {pageCount}</div>
    </div>
  );
}

function docTitle(kind) {
  return ({
    RECEIPT:       'official receipt',
    INVOICE:       'invoice',
    BILL:          'bill / notice',
    AUTH:          'authorization',
    'COURT ORDER': 'court order',
    SYS:           'system record',
    REF:           'reference',
  })[kind] || kind.toLowerCase();
}

// =====================================================================
// TIMELINE — status events
// =====================================================================
function Timeline({ pmt }) {
  const all = ['Pending','Validated','Acknowledged','Transmitted','Posted','Paid','Cleared'];
  const idx = all.indexOf(pmt.status);
  const reached = idx === -1 ? 1 : idx + 1;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginTop: 4, flexWrap: 'wrap' }}>
      {all.map((s, i) => {
        const done = i < reached;
        const cur = i === reached - 1;
        return (
          <React.Fragment key={s}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 22, height: 22, borderRadius: '50%',
                border: '2px solid var(--ink)',
                background: done ? (cur ? 'var(--highlight)' : 'var(--ink)') : 'var(--paper)',
                color: done && !cur ? 'var(--paper)' : 'var(--ink)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-display)', fontSize: 12,
                boxShadow: cur ? 'var(--shadow-sketch)' : 'none',
              }}>{done ? '✓' : i + 1}</div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.2 }}>{s}</span>
            </div>
            {i < all.length - 1 && (
              <div style={{ flex: 1, minWidth: 14, borderTop: '2px ' + (done ? 'solid' : 'dashed') + ' var(--ink-3)', marginBottom: 16 }}/>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// =====================================================================
// VALIDATION STRIP
// =====================================================================
function ValidationStrip({ pmt }) {
  const sample = [
    { sev: 'INFO',     msg: 'payee acknowledged 2026-04-12' },
    { sev: 'WARNING',  msg: 'amount 1.4× source mean (still allowed)' },
    pmt.critical ? { sev: 'CRITICAL', msg: 'duplicate receipt-no — see PMT-49922' } : null,
  ].filter(Boolean);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {sample.map((v, i) => (
        <div key={i} style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '5px 10px', borderRadius: 5,
          background: v.sev === 'CRITICAL' ? '#fde7e7' : v.sev === 'WARNING' ? 'var(--highlight)' : 'transparent',
          border: '1.5px ' + (v.sev === 'CRITICAL' ? 'solid var(--redline)' : 'dashed var(--ink-5)'),
        }}>
          <Badge tone={v.sev === 'CRITICAL' ? 'red' : v.sev === 'WARNING' ? 'hl' : 'ink'} dashed={v.sev === 'INFO'}>{v.sev}</Badge>
          <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)' }}>{v.msg}</span>
          {v.sev === 'CRITICAL' && <Button size="sm" variant="primary" style={{ marginLeft: 'auto' }}>acknowledge</Button>}
        </div>
      ))}
    </div>
  );
}

// =====================================================================
// DOCUMENTS TAB — full-screen doc management
// =====================================================================
function DocumentsTab({ pmt }) {
  const docs = mockDocsForPmt(pmt);
  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.3 }}>{docs.length} DOCS · CLASSES: RECEIPT &gt; INVOICE &gt; BILL &gt; AUTH &gt; SYS &gt; REF</span>
        <Button size="sm" variant="primary"><Icon glyph="+" size={12}/> attach</Button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 18 }}>
        {docs.map((d, i) => (
          <Card key={i} tilt={[-0.4, 0.3, -0.2, 0.4][i % 4]} style={{ minHeight: 260 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>{d.kind}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, marginTop: 4 }}>{d.no}</div>
            <Placeholder height={140} style={{ marginTop: 10 }}>[ doc preview ]</Placeholder>
            <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
              <Button size="sm" variant="ghost">open</Button>
              <Button size="sm" variant="ghost">replace</Button>
            </div>
          </Card>
        ))}
        <Card dashed hatch tilt={0.5} style={{ minHeight: 260, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon glyph="+" size={40}/>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>drop a file here</span>
          <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>or click to browse</span>
        </Card>
      </div>
    </div>
  );
}

// =====================================================================
// SUPPLEMENTAL DATA TAB — per-source extension fields, reporting only
// =====================================================================
function SupplementalTab({ pmt }) {
  const supp = sampleSuppFor(pmt);
  return (
    <div style={{ padding: 28, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 14 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>supplemental data</span>
        <Badge dashed>reporting + extract only</Badge>
        <Badge tone="red" dashed>never gates flow</Badge>
      </div>
      <Card tilt={-0.2} style={{ maxWidth: 720 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
          PER-SOURCE FIELDS · {pmt.source}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px' }}>
          {supp.map((s) => (
            <FieldPair key={s.label} label={s.label} value={s.value} mono dashed/>
          ))}
        </div>
        </Card>
</div>
  );
}

function sampleSuppFor(pmt) {
  if (pmt.source.startsWith('HHS')) return [
    { label: 'program subcode', value: 'RA-EMRG-04' },
    { label: 'case manager', value: 'K. Lee' },
    { label: 'intake date', value: '2026-04-21' },
    { label: 'household size', value: '3' },
    { label: 'eligibility cycle', value: '2026-Q2' },
  ];
  if (pmt.source.startsWith('505')) return [
    { label: 'agency code', value: 'DSO-CR-12' },
    { label: 'out-of-county flag', value: pmt.source === '505B' ? 'YES' : 'no' },
    { label: 'warrant cross-ref', value: 'W-' + pmt.id.slice(-5) },
    { label: 'bond hardcopy id', value: 'BHC-' + pmt.id.slice(-5) },
  ];
  if (pmt.source === 'JURY') return [
    { label: 'exception type', value: 'standard' },
    { label: 'duty date', value: pmt.date },
    { label: 'court room', value: 'D-204' },
  ];
  return [
    { label: 'note 1', value: '—' },
    { label: 'note 2', value: '—' },
  ];
}

// =====================================================================
// ACTIONS DROPDOWN — single button collapses the long row of secondary actions
// =====================================================================
function ActionsDropdown({ open, onToggle, onClose, items }) {
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={onToggle} style={{
        fontFamily: 'var(--font-sketch)', fontSize: 13,
        background: 'var(--paper)', color: 'var(--ink)',
        border: '2px solid var(--ink)', borderRadius: 6,
        padding: '5px 12px', cursor: 'pointer',
        boxShadow: 'var(--shadow-sketch)',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span>Actions</span>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, lineHeight: 1 }}>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <>
          {/* click-outside layer */}
          <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 40 }}/>
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', right: 0,
            minWidth: 280, zIndex: 50,
            background: 'var(--paper)',
            border: '2px solid var(--ink)', borderRadius: 6,
            boxShadow: 'var(--shadow-sketch-lg)',
            overflow: 'hidden',
          }}>
            {items.map((it, i) => (
              <button key={it.id} onClick={() => { onClose(); it.onClick && it.onClick(); }} style={{
                display: 'flex', flexDirection: 'column', gap: 1,
                width: '100%', textAlign: 'left',
                padding: '10px 14px', cursor: 'pointer',
                background: 'transparent', color: 'var(--ink)',
                border: 'none',
                borderBottom: i < items.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
                fontFamily: 'var(--font-sketch)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--paper-dim)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700 }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, width: 16, textAlign: 'center' }}>{it.glyph}</span>
                  {it.label}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', paddingLeft: 24 }}>{it.hint}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// =====================================================================
// DUPLICATE FLOW — shows the lifecycle the duplicated payment will follow.
// Surfaces inline under the record header after "Duplicate" is clicked.
// =====================================================================
function DuplicateFlow({ pmt, newId, onClose }) {
  // Mirror the flow steps from FlowDiagram (user-entered path), compressed.
  // pmt.source determines whether ack is per-pmt (user) or batch (inbound).
  const inbound = ['HHS-RNT','HHS-GRT','JURY','505O','505B'].includes(pmt.source);
  const steps = [
    { n: 1, t: 'duplicated',         d: `copy of ${pmt.id} · pre-filled · editable`,                  here: true },
    { n: 2, t: 'payment req',        d: 'preparer reviews + saves the new req' },
    { n: 3, t: inbound ? 'batch ack' : 'payment ack', d: inbound ? 'rolls up in next inbound batch' : 'per-pmt ack', ack: true },
    { n: 4, t: 'batch · transmit',   d: 'bundled · FBDI built · sent to Fusion' },
    { n: 5, t: 'AP review',          d: 'financials queue · post to Fusion' },
    { n: 6, t: 'fusion · pay · clear', d: 'PPR · check / ACH · bank recon' },
  ];

  return (
    <div style={{
      margin: '14px 28px 0',
      border: '2px solid var(--ink)', borderRadius: 8,
      background: 'var(--highlight)',
      boxShadow: 'var(--shadow-sketch)',
      padding: '14px 18px 16px',
      position: 'relative',
    }}>
      <button onClick={onClose} title="dismiss" style={{
        position: 'absolute', top: 6, right: 10,
        background: 'transparent', border: 'none', cursor: 'pointer',
        fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ink-3)',
      }}>×</button>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>DUPLICATED</span>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 24 }}>{newId}</span>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)' }}>
          new payment req · pre-filled from <b>{pmt.id}</b> · same payee · same source · awaiting your review
        </span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <Button size="sm" variant="ghost" onClick={onClose}>dismiss</Button>
          <Button size="sm" variant="primary">open new req →</Button>
        </span>
      </div>

      <div style={{
        marginTop: 12,
        display: 'flex', alignItems: 'stretch', gap: 0,
        background: 'var(--paper)',
        border: '2px solid var(--ink)', borderRadius: 6,
        padding: '10px 12px',
        overflowX: 'auto',
      }}>
        {steps.map((s, i) => (
          <React.Fragment key={s.n}>
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
              minWidth: 110, padding: '4px 6px',
              opacity: s.here ? 1 : 0.85,
            }}>
              <div style={{
                width: 30, height: 30, borderRadius: '50%',
                border: '2px solid var(--ink)',
                background: s.here ? 'var(--highlight)' : s.ack ? 'rgba(247,217,89,0.45)' : 'var(--paper)',
                color: 'var(--ink)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700,
                boxShadow: s.here ? 'var(--shadow-sketch)' : 'none',
              }}>{s.n}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, lineHeight: 1, textAlign: 'center' }}>{s.t}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', textAlign: 'center', lineHeight: 1.25, letterSpacing: 0.2 }}>{s.d}</div>
              {s.here && (
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--redline)', letterSpacing: 1.4, marginTop: 1,
                }}>YOU ARE HERE</span>
              )}
              {s.ack && !s.here && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8, color: 'var(--ink-3)', letterSpacing: 1.3 }}>APPROVAL</span>}
            </div>
            {i < steps.length - 1 && (
              <div style={{
                alignSelf: 'center', flexShrink: 0,
                fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ink-3)',
                margin: '0 -2px',
              }}>→</div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

// trailing globals injected by split
Object.assign(window, { PaymentRecord, DuplicateFlow });
