/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote, FieldPair,
        SOURCES, PAYMENTS, PAYEES, BATCHES, fmtMoney } = window;
const { useState: useStateR } = React;

// =====================================================================
// REPORTING (3.11) — reports list (left) + focused Supplier Statement
// preview (right) with Excel-style sheet tabs.
// Default: multi-sheet xlsx — presentation up front, audit detail behind.
// =====================================================================

const REPORTS = [
  { id: 'supplier', name: 'Supplier Statement',         audience: 'supplier admin · dept finance · audit', sheets: 9,  hot: true },
  { id: 'batch',    name: 'Batch Statement',            audience: 'preparer · AP audit',                   sheets: 10 },
  { id: 'source',   name: 'Source Activity',            audience: 'department leads',                       sheets: 7 },
  { id: 'aging',    name: 'Acknowledgement Aging',      audience: 'compliance · audit',                     sheets: 5 },
  { id: 'poeta',    name: 'HHS POETA Reconciliation',   audience: 'HHS finance',                            sheets: 6 },
  { id: '1099',     name: '1099 Eligibility Watch',     audience: 'tax · audit',                            sheets: 4 },
  { id: 'failed',   name: 'Failed Validation Aging',    audience: 'preparer · dev',                         sheets: 3 },
];

const SHEETS = [
  { id: 'exp',  n: 1, label: 'Explanation',         band: 'header'  },
  { id: 'sum',  n: 2, label: 'Summary',             band: 'summary' },
  { id: 'stmt', n: 3, label: 'Statement Detail',    band: 'detail'  },
  { id: 'ytd',  n: 4, label: 'YTD by GL',           band: 'audit'   },
  { id: 'acks', n: 5, label: 'Acknowledgements',    band: 'audit'   },
  { id: 'vals', n: 6, label: 'Validations',         band: 'audit'   },
  { id: 'docs', n: 7, label: 'Documents',           band: 'audit'   },
  { id: 'addr', n: 8, label: 'Address & Bank Hist', band: 'audit'   },
  { id: 'log',  n: 9, label: 'Audit Log',           band: 'audit'   },
];

const BAND = {
  header:  { bg: '#fff7e0', stripe: 'var(--ink-3)',   tag: 'COVER'  },
  summary: { bg: 'var(--highlight)', stripe: 'var(--ink)', tag: 'PRESENTATION' },
  detail:  { bg: 'var(--paper)', stripe: 'var(--ink)', tag: 'PRESENTATION' },
  audit:   { bg: 'var(--paper-dim)', stripe: 'var(--ink-3)', tag: 'AUDIT'  },
};

// Pick a supplier with multiple payments so the report has body to it
const SUPPLIER = (PAYEES.find(p => p.name === 'United Way Dallas')) || PAYEES[5];
const PERIOD = { start: '2026-04-01', end: '2026-05-07' };

// =====================================================================
function Reporting() {
  const [selected, setSelected] = useStateR('supplier');
  const [sheet, setSheet] = useStateR('exp');

  return (
    <div style={{ padding: 28, position: 'relative' }}>
      <div style={{ display: 'flex', gap: 14, marginBottom: 16, alignItems: 'baseline' }}>
        <Badge>DEFAULT · MULTI-SHEET XLSX</Badge>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>
          presentation up front · audit detail behind · auditor-reconcilable
        </span>
        <span style={{ flex: 1 }}/>
        <SheetOrderingLegend/>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 22, alignItems: 'flex-start' }}>
        <ReportsList
          reports={REPORTS}
          selected={selected}
          onSelect={(id) => { setSelected(id); setSheet('exp'); }}
        />
        <div style={{ minWidth: 0 }}>
          {selected === 'supplier'
            ? <SupplierStatement sheet={sheet} setSheet={setSheet}/>
            : <ReportPlaceholder report={REPORTS.find(r => r.id === selected)}/>}
        </div>
      </div>
    </div>
  );
}

// =====================================================================
function ReportsList({ reports, selected, onSelect }) {
  return (
    <Card tilt={-0.2} style={{ padding: 0, overflow: 'hidden', position: 'sticky', top: 0 }}>
      <div style={{
        padding: '10px 14px',
        background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)',
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3,
      }}>CANONICAL REPORTS · {reports.length}</div>
      {reports.map((r, i) => {
        const isActive = r.id === selected;
        return (
          <button key={r.id} onClick={() => onSelect(r.id)} style={{
            display: 'block', width: '100%', textAlign: 'left',
            padding: '10px 14px', cursor: 'pointer',
            background: isActive ? 'var(--ink)' : 'transparent',
            color: isActive ? 'var(--paper)' : 'var(--ink)',
            border: 'none',
            borderBottom: i < reports.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
            fontFamily: 'var(--font-sketch)',
          }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 13.5 }}>{r.name}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isActive ? 'var(--paper)' : 'var(--ink-3)', letterSpacing: 1 }}>{r.sheets} sh</span>
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: isActive ? 'var(--paper)' : 'var(--ink-3)', marginTop: 2, opacity: isActive ? 0.85 : 1 }}>
              {r.audience}
            </div>
          </button>
        );
      })}
    </Card>
  );
}

// =====================================================================
function SupplierStatement({ sheet, setSheet }) {
  const cur = SHEETS.find(s => s.id === sheet) || SHEETS[0];
  const band = BAND[cur.band];

  return (
    <div>
      {/* Report header card */}
      <Card tilt={0.15} style={{
        padding: 16, marginBottom: 12,
        display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr auto', gap: 18, alignItems: 'center',
      }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>SUPPLIER · STATEMENT</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, lineHeight: 1.05, marginTop: 2 }}>{SUPPLIER.name}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', marginTop: 2 }}>{SUPPLIER.id} · TIN {SUPPLIER.tin}</div>
        </div>
        <FieldPair label="period" value={`${PERIOD.start}  →  ${PERIOD.end}`} mono/>
        <FieldPair label="run by" value="k.lee · 2026-05-07 09:14"/>
        <Button size="md" variant="primary"><Icon glyph="↓" size={14}/> download xlsx</Button>
      </Card>

      {/* Excel-style sheet tabs */}
      <SheetTabs sheets={SHEETS} active={sheet} onChange={setSheet}/>

      {/* Active sheet body */}
      <div style={{
        border: '2px solid var(--ink)', borderTop: 'none',
        borderRadius: '0 0 8px 8px',
        background: band.bg,
        boxShadow: 'var(--shadow-sketch)',
        position: 'relative',
        minHeight: 360,
      }}>
        {/* sheet-band ribbon */}
        <div style={{
          padding: '6px 16px',
          background: 'var(--paper)',
          borderBottom: '1.5px dashed var(--ink-5)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>
            SHEET {cur.n} / {SHEETS.length}
          </span>
          <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: 700 }}>{cur.label}</span>
          <Badge dashed tone={cur.band === 'audit' ? 'ink' : 'hl'}>{band.tag}</Badge>
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>
            traces to sheet {cur.band === 'summary' ? '3, 4–9' : cur.band === 'detail' ? '4–9' : '—'}
          </span>
        </div>

        <div style={{ padding: 18 }}>
          {cur.id === 'exp'  && <SheetExplanation/>}
          {cur.id === 'sum'  && <SheetSummary/>}
          {cur.id === 'stmt' && <SheetStatement/>}
          {cur.id === 'ytd'  && <SheetYTD/>}
          {cur.id === 'acks' && <SheetAcks/>}
          {cur.id === 'vals' && <SheetVals/>}
          {cur.id === 'docs' && <SheetDocs/>}
          {cur.id === 'addr' && <SheetAddr/>}
          {cur.id === 'log'  && <SheetLog/>}
        </div>
      </div>
    </div>
  );
}

// =====================================================================
function SheetTabs({ sheets, active, onChange }) {
  return (
    <div style={{
      display: 'flex', gap: 2, padding: '0 4px',
      borderBottom: '2px solid var(--ink)', background: 'var(--paper-dim)',
      borderRadius: '8px 8px 0 0', overflowX: 'auto',
    }}>
      {sheets.map((s) => {
        const isActive = s.id === active;
        const band = BAND[s.band];
        return (
          <button key={s.id} onClick={() => onChange(s.id)} style={{
            flexShrink: 0,
            fontFamily: 'var(--font-sketch)', fontSize: 12, fontWeight: isActive ? 700 : 400,
            background: isActive ? band.bg : 'transparent',
            color: 'var(--ink)',
            border: '2px solid ' + (isActive ? 'var(--ink)' : 'transparent'),
            borderBottom: 'none',
            borderRadius: '6px 6px 0 0',
            padding: '7px 12px', cursor: 'pointer',
            marginBottom: -2,
            display: 'flex', alignItems: 'center', gap: 6,
            transform: isActive ? 'rotate(-0.3deg)' : 'none',
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1 }}>{s.n}</span>
            <span>{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// =====================================================================
// SHEET CONTENT
// =====================================================================
function SheetExplanation() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 22, fontFamily: 'var(--font-sketch)' }}>
      <div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 6 }}>What this report contains</div>
        <p style={{ fontSize: 13.5, color: 'var(--ink-2)', lineHeight: 1.5, marginTop: 0 }}>
          A full statement of activity for supplier <strong>{SUPPLIER.name}</strong> across all sources, departments, and payment states during the period above. Sheets 1–3 are presentation-grade and can be handed to the supplier or to dept finance unchanged. Sheets 4–9 are the audit substrate every number on sheets 2 and 3 traces back to.
        </p>

        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginTop: 18, marginBottom: 4 }}>Scope</div>
        <ul style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5, paddingLeft: 18, margin: 0 }}>
          <li>All payment requests where payee = <strong>{SUPPLIER.id}</strong></li>
          <li>Date filter on payment date (not batch date)</li>
          <li>Includes voided · stop-pay · reissued — full audit trail</li>
          <li>Excludes drafts that never reached "validated"</li>
        </ul>

        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginTop: 18, marginBottom: 4 }}>Definitions</div>
        <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', rowGap: 4, columnGap: 12, fontSize: 12.5, color: 'var(--ink-2)' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>POSTED</span>
          <span>recorded in Oracle Fusion AP — not yet paid</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>PAID</span>
          <span>check printed or ACH issued by Fusion PPR</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>CLEARED</span>
          <span>bank reconciliation confirms cash movement</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Card tilt={-0.3} dashed style={{ padding: 14 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>RUN METADATA</div>
          <FieldPair label="period start"  value={PERIOD.start} mono/>
          <FieldPair label="period end"    value={PERIOD.end}   mono/>
          <FieldPair label="generated"     value="2026-05-07 09:14:22 CT" mono/>
          <FieldPair label="run by"        value="k.lee (HHS preparer)"/>
          <FieldPair label="data freshness" value="APIO live · Fusion last sync 09:13:50" mono/>
        </Card>
        <Card tilt={0.25} style={{ padding: 14 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 4 }}>SUPPLIER ID</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>{SUPPLIER.id}</div>
          <FieldPair label="legal name" value={SUPPLIER.name}/>
          <FieldPair label="tin" value={SUPPLIER.tin} mono/>
          <FieldPair label="remit-to" value={SUPPLIER.addr}/>
          <FieldPair label="type" value={SUPPLIER.type} mono/>
        </Card>
      </div>
    </div>
  );
}

// -- helpers used by multiple sheets -----------------------------------
function StatTile({ label, value, sub }) {
  return (
    <Card tilt={(Math.random() - 0.5) * 0.6} style={{ padding: 14, minHeight: 92 }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.4 }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 30, lineHeight: 1.05, marginTop: 4 }}>{value}</div>
      {sub && <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11.5, color: 'var(--ink-3)', marginTop: 2 }}>{sub}</div>}
    </Card>
  );
}

function MiniBars({ rows, totalKey = 'amount', labelKey = 'label' }) {
  const max = Math.max(...rows.map(r => r[totalKey]));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {rows.map((r) => (
        <div key={r[labelKey]} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 100px', gap: 8, alignItems: 'center', fontFamily: 'var(--font-sketch)', fontSize: 12.5 }}>
          <span>{r[labelKey]}</span>
          <div style={{ height: 10, background: 'var(--paper-dim)', border: '1.5px solid var(--ink)', borderRadius: 2, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(r[totalKey] / max) * 100}%`, background: 'var(--ink)' }}/>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, textAlign: 'right' }}>{fmtMoney(r[totalKey])}</span>
        </div>
      ))}
    </div>
  );
}

function SheetSummary() {
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 18 }}>
        <StatTile label="TOTAL PAID"      value={fmtMoney(75215.00)} sub="period · cleared bank"/>
        <StatTile label="IN-FLIGHT"       value={fmtMoney(27125.00)} sub="posted, not yet paid"/>
        <StatTile label="PENDING REVIEW"  value={fmtMoney(2080.00)}  sub="awaiting batch ack"/>
        <StatTile label="ON HOLD"         value="—"                  sub="no holds in period"/>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 18 }}>
        <Card tilt={-0.15} style={{ padding: 14 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>BY SOURCE</div>
          <MiniBars rows={[
            { label: 'HHS-GRT', amount: 50000 },
            { label: 'HHS-RNT', amount: 27340 },
            { label: '505B',    amount: 18250 },
            { label: '502',     amount:  8830 },
          ]}/>
        </Card>
        <Card tilt={0.2} style={{ padding: 14 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>BY STATE · END OF PERIOD</div>
          {[
            ['Cleared',     12, 75215.00],
            ['Paid',         2, 27125.00],
            ['Posted',       1, 25000.00],
            ['Acknowledged', 1,  2080.00],
            ['Failed',       0,     0.00],
          ].map(([label, n, amt], i) => (
            <div key={label} style={{
              display: 'grid', gridTemplateColumns: '110px 50px 1fr', gap: 8,
              padding: '5px 0',
              borderBottom: i < 4 ? '1.5px dashed var(--ink-5)' : 'none',
              fontFamily: 'var(--font-sketch)', fontSize: 12.5,
            }}>
              <span>{label}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{n}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, textAlign: 'right' }}>{fmtMoney(amt)}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

function SheetStatement() {
  // demo rows scoped to this supplier
  const rows = [
    { date: '2026-04-08', id: 'PMT-50319', desc: 'Q2 grant disbursement',           source: 'HHS-GRT', batch: 'B-3018', amount: 25000.00, state: 'Cleared' },
    { date: '2026-04-15', id: 'PMT-50342', desc: 'Rent assist · 04 cycle',          source: 'HHS-RNT', batch: 'B-3022', amount:  4250.00, state: 'Cleared' },
    { date: '2026-04-22', id: 'PMT-50398', desc: 'Rent assist · 04 cycle · sup.',   source: 'HHS-RNT', batch: 'B-3025', amount:  1240.00, state: 'Cleared' },
    { date: '2026-04-28', id: 'PMT-50410', desc: 'Bond refund · case 24-CR-1188',   source: '505B',    batch: 'B-3030', amount: 18250.00, state: 'Paid' },
    { date: '2026-05-04', id: 'PMT-50425', desc: 'Q2 grant disbursement (top-up)',  source: 'HHS-GRT', batch: 'B-3037', amount: 25000.00, state: 'Posted' },
    { date: '2026-05-05', id: 'PMT-50422', desc: 'Rent assist · 05 cycle',          source: 'HHS-RNT', batch: 'B-3038', amount:  1145.00, state: 'Paid' },
    { date: '2026-05-06', id: 'PMT-50441', desc: 'Misc invoice · printing',         source: '502',     batch: 'B-3041', amount:  2080.00, state: 'Acknowledged' },
  ];
  return (
    <div style={{ border: '1.5px solid var(--ink)', borderRadius: 6, background: 'var(--paper)', overflow: 'hidden' }}>
      <div style={{
        display: 'grid', gridTemplateColumns: '100px 110px 1fr 90px 100px 120px 130px',
        padding: '8px 12px', gap: 10,
        background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)',
        fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.3,
      }}>
        <span>DATE</span><span>PMT ID</span><span>DESCRIPTION</span><span>SOURCE</span><span>BATCH</span><span style={{ textAlign: 'right' }}>AMOUNT</span><span>STATE</span>
      </div>
      {rows.map((r, i) => (
        <div key={r.id} style={{
          display: 'grid', gridTemplateColumns: '100px 110px 1fr 90px 100px 120px 130px',
          padding: '8px 12px', gap: 10,
          borderBottom: i < rows.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
          fontFamily: 'var(--font-sketch)', fontSize: 12.5, alignItems: 'center',
        }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.date}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.id}</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.desc}</span>
          <Badge>{r.source}</Badge>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.batch}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, textAlign: 'right', fontWeight: 700 }}>{fmtMoney(r.amount)}</span>
          <Badge tone={r.state === 'Cleared' || r.state === 'Paid' ? 'ink' : 'hl'} dashed={r.state === 'Acknowledged'}>{r.state}</Badge>
        </div>
      ))}
      <div style={{
        display: 'grid', gridTemplateColumns: '100px 110px 1fr 90px 100px 120px 130px',
        padding: '10px 12px', gap: 10,
        background: 'var(--paper-dim)', borderTop: '2px solid var(--ink)',
        fontFamily: 'var(--font-display)', fontSize: 15,
      }}>
        <span/><span/><span style={{ textAlign: 'right' }}>period total</span><span/><span/>
        <span style={{ fontFamily: 'var(--font-mono)', textAlign: 'right', fontWeight: 700 }}>{fmtMoney(76965 + 25000 + 2080)}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>7 payments</span>
      </div>
    </div>
  );
}

function SheetYTD() {
  const rows = [
    { gl: '51080-100-HHS-RNT', amt: 27340.00, n: 12, dept: 'HHS' },
    { gl: '51080-100-HHS-GRT', amt: 50000.00, n:  2, dept: 'HHS' },
    { gl: '38240-505-BOND',    amt: 18250.00, n:  1, dept: 'Sheriff' },
    { gl: '54110-502-MISC',    amt:  2080.00, n:  1, dept: 'County Clerk' },
  ];
  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 10, fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>
        pivot · GL combination × payment count × total
      </div>
      <div style={{ border: '1.5px solid var(--ink)', borderRadius: 6, background: 'var(--paper)', overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 130px 70px 120px', padding: '8px 12px', gap: 10, background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)', fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.3 }}>
          <span>GL COMBINATION</span><span>DEPT</span><span style={{ textAlign: 'right' }}>N</span><span style={{ textAlign: 'right' }}>YTD $</span>
        </div>
        {rows.map((r, i) => (
          <div key={r.gl} style={{ display: 'grid', gridTemplateColumns: '1fr 130px 70px 120px', gap: 10, padding: '8px 12px', borderBottom: i < rows.length - 1 ? '1.5px dashed var(--ink-5)' : 'none', fontFamily: 'var(--font-mono)', fontSize: 11.5, alignItems: 'center' }}>
            <span>{r.gl}</span>
            <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5 }}>{r.dept}</span>
            <span style={{ textAlign: 'right' }}>{r.n}</span>
            <span style={{ textAlign: 'right', fontWeight: 700 }}>{fmtMoney(r.amt)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SheetAcks() {
  const events = [
    { when: '2026-04-08 06:14', pmt: 'PMT-50319', level: 'Batch',   actor: 'm.harper · HHS director',  channel: 'kiosk' },
    { when: '2026-04-15 08:01', pmt: 'PMT-50342', level: 'Batch',   actor: 'auto · HHS-RNT',           channel: 'auto' },
    { when: '2026-04-22 09:30', pmt: 'PMT-50398', level: 'Batch',   actor: 'auto · HHS-RNT',           channel: 'auto' },
    { when: '2026-04-28 07:45', pmt: 'PMT-50410', level: 'Payment', actor: 'r.ortiz · HHS supervisor', channel: 'kiosk' },
    { when: '2026-04-28 07:48', pmt: 'PMT-50410', level: 'Batch',   actor: 'm.harper · HHS director',  channel: 'kiosk' },
    { when: '2026-05-05 06:50', pmt: 'PMT-50422', level: 'Batch',   actor: 'auto · HHS-RNT',           channel: 'auto' },
    { when: '2026-05-06 14:22', pmt: 'PMT-50441', level: 'Batch',   actor: '—',                       channel: '—', pending: true },
  ];
  return (
    <div style={{ border: '1.5px solid var(--ink)', borderRadius: 6, background: 'var(--paper)', overflow: 'hidden' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '150px 110px 90px 1fr 90px', padding: '8px 12px', gap: 10, background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)', fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.3 }}>
        <span>TIMESTAMP</span><span>PMT</span><span>LEVEL</span><span>ACTOR</span><span>CHANNEL</span>
      </div>
      {events.map((e, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '150px 110px 90px 1fr 90px', gap: 10, padding: '8px 12px', borderBottom: i < events.length - 1 ? '1.5px dashed var(--ink-5)' : 'none', fontFamily: 'var(--font-sketch)', fontSize: 12.5, alignItems: 'center', opacity: e.pending ? 0.55 : 1 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{e.when}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{e.pmt}</span>
          <Badge dashed={e.level === 'Payment'}>{e.level}</Badge>
          <span>{e.actor} {e.pending && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>· pending</span>}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{e.channel}</span>
        </div>
      ))}
    </div>
  );
}

function SheetVals() {
  return (
    <div style={{ fontFamily: 'var(--font-sketch)', color: 'var(--ink-2)' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 6 }}>Validation fires during period</div>
      <div style={{ fontSize: 13, marginBottom: 14 }}>0 critical · 1 warning · 2 info · all auto-resolved before transmit</div>
      {[
        ['2026-04-15', 'PMT-50342', 'V-003', 'WARNING', 'amount > 1.5× source mean', 'reviewed by r.ortiz'],
        ['2026-04-28', 'PMT-50410', 'V-004', 'INFO',    'payee no recent activity',   'noted'],
        ['2026-05-04', 'PMT-50425', 'V-004', 'INFO',    'payee no recent activity',   'noted'],
      ].map((r, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '100px 110px 70px 90px 1fr 1fr', gap: 10, padding: '7px 0', borderBottom: '1.5px dashed var(--ink-5)', fontSize: 12.5 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r[0]}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r[1]}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r[2]}</span>
          <Badge tone={r[3] === 'WARNING' ? 'hl' : 'ink'} dashed={r[3] === 'INFO'}>{r[3]}</Badge>
          <span>{r[4]}</span>
          <span style={{ color: 'var(--ink-3)' }}>{r[5]}</span>
        </div>
      ))}
    </div>
  );
}

function SheetDocs() {
  return <SheetStub label="Documents attached · period" lines={['DOC-7012 · grant award letter', 'DOC-7019 · rent ledger · 04 cycle', 'DOC-7027 · receipt · check 100488', 'DOC-7031 · bond release · case 24-CR-1188']}/>;
}
function SheetAddr() {
  return <SheetStub label="Address & banking changes · period" lines={['2026-04-12 · remit-to address updated by k.lee · old/new in audit log', 'no banking changes in period']}/>;
}
function SheetLog() {
  return <SheetStub label="Raw event stream · 142 rows" lines={['PMT.create · PMT.validate · PMT.ack · BATCH.compose · BATCH.ack · FUSION.transmit · FUSION.post · FUSION.pay · BANK.recon', '', 'every row on sheets 2 and 3 reconstructs from this stream']}/>;
}
function SheetStub({ label, lines }) {
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 8 }}>{label}</div>
      {lines.map((l, i) => (
        <div key={i} style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)', padding: '4px 0' }}>{l || <span style={{ display: 'block', height: 6 }}/>}</div>
      ))}
      <div style={{
        marginTop: 16, padding: 12,
        border: '1.5px dashed var(--ink-3)', borderRadius: 6,
        background: 'var(--paper)',
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.2,
      }}>
        AUDIT SHEET · full content in downloaded xlsx
      </div>
    </div>
  );
}

// =====================================================================
function ReportPlaceholder({ report }) {
  if (!report) return null;
  return (
    <Card tilt={0.15} style={{ padding: 28, minHeight: 360, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', gap: 10 }}>
      <Badge dashed>{report.sheets} SHEETS</Badge>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 32 }}>{report.name}</div>
      <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-3)' }}>for {report.audience}</div>
      <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)', maxWidth: 540, marginTop: 6 }}>
        Follows the same 1-2-3-4+ sheet ordering as the Supplier Statement. Detail view not yet mocked — click Supplier Statement on the left to see the full structure.
      </div>
      <Button size="md" variant="primary" style={{ marginTop: 14 }}><Icon glyph="↓" size={14}/> generate xlsx</Button>
    </Card>
  );
}

// =====================================================================
function SheetOrderingLegend() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px', border: '1.5px dashed var(--ink-3)', borderRadius: 6, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1 }}>
      <span><strong>1</strong> Explanation</span>
      <span style={{ color: 'var(--ink-4)' }}>·</span>
      <span><strong>2</strong> Summary</span>
      <span style={{ color: 'var(--ink-4)' }}>·</span>
      <span><strong>3</strong> Statement</span>
      <span style={{ color: 'var(--ink-4)' }}>·</span>
      <span><strong>4+</strong> Audit Detail</span>
    </div>
  );
}

Object.assign(window, { Reporting });
