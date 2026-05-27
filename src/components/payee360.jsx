/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote,
        QueueTabs, QUEUES, StatusPill, SketchTable, RecordTabs, FieldPair,
        PAYMENTS, BATCHES, STATUS, fmtMoney,
        filterBatchesByDept, filterPayeesByDept, DEPT_LABEL } = window;
const PAYEES = window.PAYEES;
const { useState: useStateB } = React;

// PAYEE 360
// =====================================================================
function Payee360({ pickedId, onPickedConsumed, dept }) {
  const [queue, setQueue] = useStateB('new');
  const [picked, setPicked] = useStateB(null);

  React.useEffect(() => {
    if (pickedId) {
      const p = PAYEES.find(x => x.id === pickedId);
      if (p) { setPicked(p); onPickedConsumed && onPickedConsumed(); }
    }
  }, [pickedId]);

  if (picked) return <PayeeRecord p={picked} onBack={() => setPicked(null)}/>;

  const PAYEE_QUEUES = [
    { id: 'new',             label: 'New',             note: 'first time seen — never ack\'d' },
    { id: 'needsAttention',  label: 'Needs Attention', note: 'TIN/addr changed · dup suspect · returned mail' },
    { id: 'verification',    label: 'Verification',    note: 'payee ack pending — review before paying' },
    { id: 'all',             label: 'All',             note: 'every payee, every status' },
  ];

  const scoped = filterPayeesByDept(PAYEES, dept);
  const counts = {
    new:            scoped.filter(p => p.isNew).length,
    needsAttention: scoped.filter(p => p.ackBlocker && !p.isNew).length,
    verification:   scoped.filter(p => p.ackBlocker).length,
    all:            scoped.length,
  };
  let rows = scoped;
  if (queue === 'new')            rows = scoped.filter(p => p.isNew);
  if (queue === 'needsAttention') rows = scoped.filter(p => p.ackBlocker && !p.isNew);
  if (queue === 'verification')   rows = scoped.filter(p => p.ackBlocker);

  return (
    <div>
      <QueueTabs active={queue} onChange={setQueue} counts={counts} queues={PAYEE_QUEUES} onSearch={() => alert('historical payee search — all-time, all sources')}/>
      <div style={{ padding: '10px 28px 0', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.5 }}>
        {rows.length} payees · {DEPT_LABEL[dept] || 'all departments'}
      </div>
      <SketchTable
        columns={[
          { key: 'id',   label: 'payee id', w: '120px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.id}</span> },
          { key: 'name', label: 'payee', w: '2.4fr', render: (r) => {
            // split addr into "street" + "city, state zip"
            const parts = (r.addr || '').split(',').map(s => s.trim());
            const street = parts[0] || '';
            const cityLine = parts.slice(1).join(', ');
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                  {r.isNew && <Badge tone="hl">new</Badge>}
                </span>
                {street && <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.25 }}>{street}</span>}
                {cityLine && <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.25 }}>{cityLine}</span>}
              </div>
            );
          }},
          { key: 'type', label: 'type',     w: '110px', render: (r) => <Badge dashed={r.type === 'PARTY'}>{r.type}</Badge> },
          { key: 'tin',  label: 'tin',      w: '130px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.tin}</span> },
          { key: 'recent', label: 'recent', w: '90px',  render: (r) => <span style={{ fontFamily: 'var(--font-mono)' }}>{r.recent} pmt</span> },
          { key: 'status', label: 'status', w: '150px', render: (r) => <StatusPill code={r.status}/> },
        ]}
        rows={rows}
        onPick={setPicked}
      />
    </div>
  );
}

function PayeeRecord({ p, onBack }) {
  const [tab, setTab] = useStateB('detail');
  const pmts = PAYMENTS.filter(x => x.payee === p.name);

  return (
    <div>
      <div style={{ padding: '10px 28px 0', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Button size="sm" variant="ghost" onClick={onBack}><Icon glyph="←" size={12}/> back to queue</Button>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>›</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{p.id}</span>
      </div>

      <div style={{ padding: '12px 28px 14px', display: 'flex', gap: 18, alignItems: 'flex-start', borderBottom: '2px dashed var(--ink-5)' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 32 }}>{p.name}</h2>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--ink-3)' }}>{p.id}</span>
            <Badge dashed={p.type === 'PARTY'}>{p.type}</Badge>
            <StatusPill code={p.status}/>
            {p.ackBlocker && <Badge tone="red" dashed>needs review before paying</Badge>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <Button size="sm" variant="ghost">edit</Button>
          {p.type === 'PARTY' && <Button size="sm" variant="ghost">promote → SUPPLIER</Button>}
          <Button size="sm" variant="ghost"><Icon glyph="☰" size={12}/> merge dup</Button>
        </div>
      </div>

      <RecordTabs active={tab} onChange={setTab}/>

      {tab === 'detail' && <PayeeDetail p={p} pmts={pmts}/>}
      {tab === 'documents' && <PayeeDocs p={p}/>}
      {tab === 'supplemental' && <PayeeSupp p={p}/>}
    </div>
  );
}

function PayeeDetail({ p, pmts }) {
  return (
    <div style={{ padding: 24, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, position: 'relative' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Card tilt={-0.3}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>IDENTITY</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px' }}>
            <FieldPair label="legal name" value={p.name} dashed/>
            <FieldPair label="TIN / SSN" value={p.tin} mono dashed redline={p.ackBlocker}/>
            <FieldPair label="type" value={p.type} dashed/>
            <FieldPair label="1099 eligible" value={p.individual ? 'yes — track $600' : 'no'} dashed/>
            <FieldPair label="address" value={p.addr} dashed style={{ gridColumn: 'span 2' }}/>
            <FieldPair label="status" value={p.status} dashed/>
            <FieldPair label="recent activity" value={p.recent + ' payments / 90d'} mono dashed/>
          </div>
        </Card>

        {p.ackBlocker && (
          <Card style={{ padding: 18, background: '#fde7e7', borderColor: 'var(--redline)' }}>
            <Badge tone="red">PAYEE ACK PENDING — LEVEL A</Badge>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, marginTop: 8, lineHeight: 1.5 }}>
              {p.isNew ? 'new PARTY — never acknowledged' : 'material change to TIN or address since last ack'}
            </div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', marginTop: 6 }}>
              recipient list: data-ops@dallas, compliance@dallas (anyone can ack — flat model)
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <Button size="md" variant="primary"><Icon glyph="✓" size={14}/> acknowledge</Button>
              <Button size="md" variant="ghost">re-send email</Button>
            </div>
          </Card>
        )}

        <Card>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>FUSION SUPPLIER SITES (federated)</div>
          {p.individual ? (
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)', lineHeight: 1.5 }}>
              <Badge dashed>PARTY</Badge> · individual payee · no supplier sites
              <div style={{ marginTop: 6 }}>
                Promote to <b>SUPPLIER</b> to provision a Fusion supplier site (required for non-1099 vendor-style payments).
              </div>
            </div>
          ) : (
            <>
              {[
                { code: 'DAL-001', name: 'Main remit · Wells Fargo ****4081', pay: 'ACH · NET-15', status: 'active',  last: '2026-05-04' },
                { code: 'DAL-002', name: 'Lockbox · PO Box 12-7740 Dallas', pay: 'CHECK · NET-30', status: 'active',  last: '2026-04-12' },
                { code: 'AUS-014', name: 'Austin office · TX Capital ****0917',pay: 'ACH · NET-15', status: 'inactive',last: '2025-09-30' },
              ].map((s, i, arr) => (
                <div key={s.code} style={{
                  display: 'grid', gridTemplateColumns: '90px 1fr 110px 70px 80px', gap: 10, alignItems: 'center',
                  padding: '8px 0',
                  borderBottom: i < arr.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
                  fontFamily: 'var(--font-sketch)', fontSize: 12.5,
                  opacity: s.status === 'inactive' ? 0.55 : 1,
                }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{s.code}</span>
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)' }}>{s.pay}</span>
                  <Badge tone={s.status === 'active' ? 'ink' : 'red'} dashed={s.status !== 'active'}>{s.status}</Badge>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)' }}>{s.last}</span>
                </div>
              ))}
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6, letterSpacing: 1 }}>
                READ-ONLY · sourced from Oracle Fusion · refreshed nightly
              </div>
            </>
          )}
        </Card>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Card tilt={0.3}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>PAYMENT TOTALS</span>
          </div>
          {(() => {
            const myTotal = pmts.reduce((s, x) => s + x.amount, 0);
            const myCount = pmts.length;
            return (
              <div style={{ display: 'flex', gap: 28, marginBottom: 16, paddingBottom: 12, borderBottom: '1.5px dashed var(--ink-5)' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.2 }}>YTD</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700 }}>{fmtMoney(myTotal)}</div>
                  <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)' }}>{myCount} pmts</div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.2 }}>AVG / PMT</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700 }}>{myCount ? fmtMoney(myTotal / myCount) : '—'}</div>
                  <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)' }}>mean</div>
                </div>
                <div style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
                  <Button size="sm" variant="ghost">lifetime · share of spend →</Button>
                </div>
              </div>
            );
          })()}
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6 }}>RECENT · 90D</div>
          {pmts.length ? pmts.map((pmt, i) => (
            <div key={pmt.id} style={{
              display: 'grid', gridTemplateColumns: '90px 1fr 90px 100px', gap: 10, alignItems: 'center',
              padding: '6px 0', borderBottom: i < pmts.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
              fontFamily: 'var(--font-sketch)', fontSize: 13,
            }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{pmt.date}</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pmt.desc}</span>
              <span style={{ fontFamily: 'var(--font-mono)', textAlign: 'right' }}>{fmtMoney(pmt.amount)}</span>
              <StatusPill code={pmt.status}/>
            </div>
          )) : (
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)', textAlign: 'center', padding: 20 }}>
              no payments in last 90 days
            </div>
          )}
        </Card>

        <Card tilt={-0.2} dashed>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>1099 WATCH</div>
          {p.individual ? (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 24, fontWeight: 700 }}>$80.00</div>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>YTD · $600 threshold</div>
              <div style={{ marginTop: 8, height: 8, border: '1.5px solid var(--ink)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: '13%', height: '100%', background: 'var(--ink)' }}/>
              </div>
            </div>
          ) : (
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>n/a · entity payee</div>
          )}
        </Card>
      </div>

</div>
  );
}

function PayeeDocs({ p }) {
  // Per-document metadata — status, dates, source, expiry where it makes sense
  const docs = p.individual ? [
    { id: 'W-9',         label: 'W-9',                  status: 'current',  filed: '2024-11-02', verified: '2024-11-02 by m.tran', expires: null,         source: 'uploaded · DocuSign', hint: 'TIN matches IRS TIN-match service' },
    { id: 'ID-VERIFY',   label: 'ID Verification',      status: 'current',  filed: '2024-11-02', verified: '2024-11-02 by m.tran', expires: null,         source: "TX driver's license · 7847-...-9912", hint: 'name + DOB match payee record' },
    { id: 'VOIDED-CHK',  label: 'Voided Check',         status: 'current',  filed: '2025-03-15', verified: '2025-03-15 by k.lee',  expires: null,         source: 'remit-to: JPMorgan ****6612', hint: 'matches Fusion supplier site' },
    { id: 'W8',          label: 'W-8BEN (if non-US)',   status: 'n/a',      filed: null,         verified: null,                   expires: null,         source: 'US person · not required', hint: '' },
  ] : [
    { id: 'W-9',         label: 'W-9 (Entity)',         status: 'current',  filed: '2024-08-12', verified: '2024-08-12 by audit',  expires: null,         source: 'uploaded · DocuSign', hint: 'EIN matches IRS records' },
    { id: 'TIN-CERT',    label: 'TIN Certification',    status: 'current',  filed: '2024-08-12', verified: '2024-08-15 by audit',  expires: '2027-08-12', source: 'IRS TIN-match — clear', hint: '3-year refresh policy' },
    { id: 'BANKING',     label: 'Banking · Voided Chk', status: 'current',  filed: '2025-02-01', verified: '2025-02-01 by t.ops',  expires: null,         source: 'remit-to: Wells Fargo ****4081', hint: 'verified by penny-test ACH' },
    { id: 'COI',         label: 'Certificate of Ins.',  status: 'expiring', filed: '2024-06-01', verified: '2024-06-01 by risk',   expires: '2025-06-01', source: 'Travelers · CGL $2M', hint: 'expires in 19 days — request renewal' },
    { id: 'SOS',         label: 'Sec of State filing',  status: 'current',  filed: '2024-08-12', verified: '2024-08-12 by audit',  expires: null,         source: 'TX SOS · file # 0801234567', hint: 'active · in good standing' },
    { id: 'W8',          label: 'W-8BEN-E (if foreign)',status: 'n/a',      filed: null,         verified: null,                   expires: null,         source: 'US entity · not required', hint: '' },
  ];

  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 14 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>documents</span>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>
          payee-level evidence · IRS, banking, identity, compliance
        </span>
        <span style={{ marginLeft: 'auto' }}>
          <Button size="sm" variant="ghost"><Icon glyph="+" size={12}/> upload</Button>
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18 }}>
        {docs.map((d) => (
          <Card key={d.id} style={{ padding: 16, minHeight: 220, display: 'flex', flexDirection: 'column', gap: 10, opacity: d.status === 'n/a' ? 0.45 : 1 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>{d.id}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1.1, marginTop: 1 }}>{d.label}</div>
              </div>
              <DocStatus status={d.status}/>
            </div>

            {/* mini sketch preview — a tiny scan-like block */}
            <DocPreview kind={d.id}/>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-2)' }}>
              {d.filed    && <div><span style={{ color: 'var(--ink-3)' }}>FILED · </span>{d.filed}</div>}
              {d.verified && <div><span style={{ color: 'var(--ink-3)' }}>VERIFIED · </span>{d.verified}</div>}
              {d.expires  && <div><span style={{ color: 'var(--ink-3)' }}>EXPIRES · </span>{d.expires}</div>}
              {d.source   && <div><span style={{ color: 'var(--ink-3)' }}>SRC · </span>{d.source}</div>}
            </div>
            {d.hint && <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11.5, color: 'var(--ink-3)', lineHeight: 1.3 }}>{d.hint}</div>}
            {d.status !== 'n/a' && (
              <div style={{ marginTop: 'auto', display: 'flex', gap: 6 }}>
                <Button size="sm" variant="ghost"><Icon glyph="⌕" size={11}/> view</Button>
                <Button size="sm" variant="ghost">history</Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

function DocStatus({ status }) {
  if (status === 'current')   return <Badge>current</Badge>;
  if (status === 'expiring')  return <Badge tone="red" dashed>expiring</Badge>;
  if (status === 'missing')   return <Badge tone="red">missing</Badge>;
  if (status === 'n/a')       return <Badge dashed>n/a</Badge>;
  return <Badge dashed>{status}</Badge>;
}

function DocPreview({ kind }) {
  // tiny stylized scan — 3 lines of varying lengths + signature scribble for IDs
  const lines = [88, 60, 72, 45, 55, 38];
  return (
    <div style={{
      border: '1.5px dashed var(--ink-5)', borderRadius: 4,
      background: '#fbf8ee',
      padding: 10, minHeight: 60,
      display: 'flex', flexDirection: 'column', gap: 4,
    }}>
      {lines.map((w, i) => (
        <div key={i} style={{ height: 4, width: w + '%', background: '#3d3a30', opacity: 0.45 - i * 0.04, borderRadius: 1 }}/>
      ))}
      {(/W-9|VOIDED|BANK|ID-VER/.test(kind)) && (
        <svg width="100" height="18" viewBox="0 0 100 18" style={{ marginTop: 4, opacity: 0.55 }}>
          <path d="M2 12 q 8 -10 14 -2 t 14 4 q 8 -8 18 -2 t 20 -3 q 8 4 22 1" stroke="#222" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
        </svg>
      )}
    </div>
  );
}

function PayeeSupp({ p }) {
  // Three groups of supplemental fields — per business need, payee-level reporting only
  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>supplemental data</span>
        <Badge dashed>reporting + extract only</Badge>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>
          dept-specific fields · never canonical · safe to add new ones
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
        {/* HHS GROUP */}
        <Card>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>HHS · case management</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px' }}>
            <FieldPair label="case manager" value="K. Lee" dashed/>
            <FieldPair label="caseload"     value="HHS-RNT-2026" mono dashed/>
            <FieldPair label="intake date"  value="2026-04-21" mono dashed/>
            <FieldPair label="program"      value="ERA-2 · rent assistance" dashed/>
            <FieldPair label="county of res." value="Dallas" dashed/>
            <FieldPair label="out-of-county flag" value="no" dashed/>
            <FieldPair label="household size" value="4" mono dashed/>
            <FieldPair label="reauth due"   value="2026-10-21" mono dashed/>
          </div>
        </Card>

        {/* SHERIFF GROUP */}
        <Card>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>SHERIFF · surety / bonds</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px' }}>
            <FieldPair label="surety license #" value="TX-SUR-44218" mono dashed/>
            <FieldPair label="license expiry"   value="2027-03-15" mono dashed/>
            <FieldPair label="qualifying power" value="$250,000" mono dashed/>
            <FieldPair label="agency code"      value="LBB-22" mono dashed/>
            <FieldPair label="active bonds"     value="14" mono dashed/>
            <FieldPair label="forfeited (YTD)"  value="0" mono dashed/>
            <FieldPair label="last bond date"   value="2026-05-04" mono dashed/>
            <FieldPair label="suspension flag"  value="no" dashed/>
          </div>
        </Card>

        {/* TREASURER / TAX GROUP */}
        <Card>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>TREASURER · banking / tax</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px' }}>
            <FieldPair label="pay group"        value="ACH · NET-15" mono dashed/>
            <FieldPair label="last ACH trace"   value="TR-997816224" mono dashed/>
            <FieldPair label="vendor type"      value={p.individual ? 'individual' : 'entity'} dashed/>
            <FieldPair label="1099 eligible"    value={p.individual ? 'yes (track $600)' : 'no'} dashed/>
            <FieldPair label="state w/h"        value="TX · 0%" mono dashed/>
            <FieldPair label="backup w/h"       value="no" dashed/>
            <FieldPair label="W-9 on file"      value="yes · 2024-11-02" mono dashed/>
            <FieldPair label="dispute history"  value="none" dashed/>
          </div>
        </Card>

        {/* AUDIT / NOTES GROUP */}
        <Card dashed>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>AUDIT TRAIL · payee-level</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: 'var(--font-sketch)', fontSize: 13 }}>
            {[
              { when: '2026-05-06 14:22', who: 'k.lee',  what: 'updated case manager note' },
              { when: '2026-05-04 09:08', who: 'audit',  what: 'ack\'d — TIN/addr match W-9' },
              { when: '2026-04-21 11:30', who: 'k.lee',  what: 'created payee from HHS intake' },
              { when: '2024-11-02 16:14', who: 'm.tran', what: 'W-9 verified · IRS TIN-match clear' },
            ].map((e, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '130px 80px 1fr', gap: 8 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{e.when}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{e.who}</span>
                <span>{e.what}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div style={{ marginTop: 18, padding: 14, border: '1.5px dashed var(--ink-5)', borderRadius: 6, background: 'var(--paper-dim)' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6 }}>WHERE THESE FIELDS GO</div>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5 }}>
          Supplemental fields never travel to Fusion or onto a check — they ride the multi-sheet extract for audit and reporting only.
          New supplemental fields can be added per dept without a schema change.
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Payee360 });
