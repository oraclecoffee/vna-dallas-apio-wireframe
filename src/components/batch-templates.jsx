/* global React */
const { Icon, Badge, Card, Button, FieldPair, fmtMoney } = window;
const { useState: useStateBT, useMemo } = React;

// =====================================================================
// BATCH TEMPLATES — split into two screens:
//   (1) BatchTemplateIndex — searchable list. Click a row to open detail.
//   (2) BatchTemplateDetail — single template, all 20+ lines, run button.
// Selection passes via ?t=<id> in the URL so back/forward, links, and
// browser refresh all behave.
// =====================================================================

const HHS_RENTS = [
  { case: 'RA-26-0114', hh: 'Alvarez, M.',     vendor: 'Bluebonnet Apts LLC',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1450.00, status: 'ready' },
  { case: 'RA-26-0118', hh: 'Booker, T.',      vendor: 'Live Oak Properties',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1700.00, status: 'ready' },
  { case: 'RA-26-0121', hh: 'Cheng, L.',       vendor: 'Bluebonnet Apts LLC',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1325.00, status: 'ready' },
  { case: 'RA-26-0124', hh: 'Diaz, R.',        vendor: 'Casa Bella Apts',       gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1580.00, status: 'hold', note: 'recert overdue · pull from run' },
  { case: 'RA-26-0129', hh: 'Edwards, J.',     vendor: 'Stonebridge Mgmt',      gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1900.00, status: 'ready' },
  { case: 'RA-26-0133', hh: 'Fontaine, S.',    vendor: 'Live Oak Properties',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1100.00, status: 'ready' },
  { case: 'RA-26-0137', hh: 'Gallego, P.',     vendor: 'Bluebonnet Apts LLC',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1450.00, status: 'ready' },
  { case: 'RA-26-0140', hh: 'Hsu, B.',         vendor: 'Casa Bella Apts',       gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1620.00, status: 'ready' },
  { case: 'RA-26-0142', hh: 'Iyer, K.',        vendor: 'Stonebridge Mgmt',      gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1380.00, status: 'ready' },
  { case: 'RA-26-0145', hh: 'Jefferson, A.',   vendor: 'Live Oak Properties',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1750.00, status: 'ready' },
  { case: 'RA-26-0148', hh: 'Kowalski, D.',    vendor: 'Bluebonnet Apts LLC',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1500.00, status: 'ready' },
  { case: 'RA-26-0151', hh: 'Lopez, M.',       vendor: 'Casa Bella Apts',       gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1825.00, status: 'ready' },
  { case: 'RA-26-0154', hh: 'Mendez, F.',      vendor: 'Stonebridge Mgmt',      gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1290.00, status: 'new',  note: 'first run for this household' },
  { case: 'RA-26-0157', hh: 'Nguyen, T.',      vendor: 'Bluebonnet Apts LLC',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1680.00, status: 'ready' },
  { case: 'RA-26-0159', hh: "O'Brien, K.",     vendor: 'Live Oak Properties',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1550.00, status: 'ready' },
  { case: 'RA-26-0162', hh: 'Patel, S.',       vendor: 'Stonebridge Mgmt',      gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1410.00, status: 'hold', note: 'lease expired 5/31 · awaiting renewal' },
  { case: 'RA-26-0166', hh: 'Quintero, V.',    vendor: 'Casa Bella Apts',       gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1320.00, status: 'ready' },
  { case: 'RA-26-0169', hh: 'Reyes, A.',       vendor: 'Bluebonnet Apts LLC',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1875.00, status: 'ready' },
  { case: 'RA-26-0173', hh: 'Singh, R.',       vendor: 'Live Oak Properties',   gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1620.00, status: 'ready' },
  { case: 'RA-26-0176', hh: 'Thompson, E.',    vendor: 'Casa Bella Apts',       gl: '51080-100-HHS-RNT', from: '2026-06-01', to: '2026-06-30', amt: 1430.00, status: 'end',  note: 'final month · case closes 6/30' },
];

const JURY_LINES = Array.from({ length: 8 }).map((_, i) => ({
  case: 'JUR-26-' + (5100 + i).toString(),
  hh: ['Hernandez, Maria','Park, Brandon','Whitaker, Aaron','Estrada, Donna','Cohen, Eliza','Pham, Linh','Akinjide, K.','O\'Connor, M.'][i],
  vendor: ['Hernandez, Maria','Park, Brandon','Whitaker, Aaron','Estrada, Donna','Cohen, Eliza','Pham, Linh','Akinjide, K.','O\'Connor, M.'][i],
  gl: '54110-110-JURY',
  from: '2026-05-15', to: '2026-05-15',
  amt: 40.00, status: 'ready',
}));

const GRANT_LINES = [
  { case: 'GRT-26-Q2-01', hh: 'United Way Dallas',    vendor: 'United Way Dallas',       gl: '52220-100-HHS-GRT-POETA', from: '2026-06-01', to: '2026-06-30', amt: 25000.00, status: 'ready' },
  { case: 'GRT-26-Q2-02', hh: 'CitySquare',           vendor: 'CitySquare',              gl: '52220-100-HHS-GRT-POETA', from: '2026-06-01', to: '2026-06-30', amt: 18500.00, status: 'ready' },
  { case: 'GRT-26-Q2-03', hh: 'Bridge Steps',         vendor: 'Bridge Steps',            gl: '52220-100-HHS-GRT-POETA', from: '2026-06-01', to: '2026-06-30', amt: 12200.00, status: 'ready' },
  { case: 'GRT-26-Q2-04', hh: 'Family Gateway',       vendor: 'Family Gateway',          gl: '52220-100-HHS-GRT-POETA', from: '2026-06-01', to: '2026-06-30', amt:  9800.00, status: 'hold', note: 'POETA grant key out of date' },
  { case: 'GRT-26-Q2-05', hh: 'Austin Street Center', vendor: 'Austin Street Center',    gl: '52220-100-HHS-GRT-POETA', from: '2026-06-01', to: '2026-06-30', amt:  7400.00, status: 'ready' },
];

const TEMPLATES = [
  {
    id: 'hhs-rents',
    name: 'HHS Monthly Rents',
    src: 'HHS-RNT',
    dept: 'Health & Human Services',
    cadence: 'monthly',
    period: 'Jun 1 — Jun 30, 2026',
    submitsAs: 'one batch',
    nextBatch: 'B-3055',
    lastRun: '2026-05-01 · B-3038 · paid',
    lines: HHS_RENTS,
    desc: 'rental assistance · one line per household · runs first business day of each month',
    autoAck: true,
    featured: true,
    column: 'household',
    owner: 'k.lee · HHS preparer',
  },
  {
    id: 'jury-daily',
    name: 'Jury Daily Payout',
    src: 'JURY',
    dept: 'Treasurer',
    cadence: 'daily',
    period: 'May 15, 2026',
    submitsAs: 'one batch per day',
    nextBatch: 'B-JURY-26-0515',
    lastRun: '2026-05-14 · B-JURY-26-0514 · paid',
    lines: JURY_LINES,
    desc: 'juror per-diem · one line per juror sworn that day · ~140 lines on heavy days',
    autoAck: false,
    column: 'juror',
    owner: 'd.brooks · Jury supervisor',
  },
  {
    id: 'hhs-grants',
    name: 'HHS Quarterly Grants',
    src: 'HHS-GRT',
    dept: 'Health & Human Services',
    cadence: 'quarterly',
    period: 'Q2 2026',
    submitsAs: 'one batch',
    nextBatch: 'B-3056',
    lastRun: '2026-02-01 · B-3014 · paid',
    lines: GRANT_LINES,
    desc: 'agency grant disbursements · POETA preset · one line per agency',
    autoAck: true,
    column: 'agency',
    owner: 'r.ortiz · HHS supervisor',
  },
  {
    id: 'sf12-print',
    name: 'SF-12 Printing Vendor',
    src: 'SF-12',
    dept: 'Special Funds',
    cadence: 'monthly',
    period: 'Jun 2026',
    submitsAs: 'one batch (1 line)',
    nextBatch: 'B-SF12-2606',
    lastRun: '2026-05-01 · paid',
    lines: [
      { case: 'SF12-2606', hh: 'Trinity Press Co.', vendor: 'Trinity Press Co.', gl: '54110-712-PRINT', from: '2026-06-01', to: '2026-06-30', amt: 4150.00, status: 'ready' },
    ],
    desc: 'monthly print invoice · preferred vendor · degenerate batch of one',
    autoAck: false,
    column: 'vendor',
    owner: 'j.miles · Special Funds',
  },
];

const COLUMN_LABEL = { household: 'HOUSEHOLD', juror: 'JUROR', agency: 'AGENCY', vendor: 'VENDOR' };

// expose so the detail-page file can read by id
window.BATCH_TEMPLATES = TEMPLATES;
window.findBatchTemplate = (id) => TEMPLATES.find(t => t.id === id) || null;

// helper used by both screens
function lineStats(lines) {
  const total = lines.reduce((s, l) => s + l.amt, 0);
  const ready = lines.filter(l => l.status !== 'hold');
  const held = lines.filter(l => l.status === 'hold');
  return { total, readyN: ready.length, heldN: held.length, readyTotal: ready.reduce((s, l) => s + l.amt, 0) };
}

// =====================================================================
// SCREEN 1 — INDEX (search + select)
// =====================================================================
function BatchTemplateIndex() {
  const [query, setQuery] = useStateBT('');
  const [dept, setDept] = useStateBT('all');
  const [cadence, setCadence] = useStateBT('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEMPLATES.filter(t => {
      if (dept !== 'all' && t.dept !== dept) return false;
      if (cadence !== 'all' && t.cadence !== cadence) return false;
      if (!q) return true;
      return [t.name, t.src, t.dept, t.desc, t.owner].join(' ').toLowerCase().includes(q);
    });
  }, [query, dept, cadence]);

  const depts = ['all', ...Array.from(new Set(TEMPLATES.map(t => t.dept)))];
  const cadences = ['all', ...Array.from(new Set(TEMPLATES.map(t => t.cadence)))];

  return (
    <div style={{ padding: 28 }}>
      {/* SEARCH BAR */}
      <Card tilt={-0.15} style={{ padding: 16, marginBottom: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr auto', gap: 14, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <span style={{
              position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
              fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)',
            }}>⌕</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="search · name · source · owner · description"
              style={{
                width: '100%', boxSizing: 'border-box',
                fontFamily: 'var(--font-sketch)', fontSize: 15,
                border: '2px solid var(--ink)', borderRadius: 6,
                padding: '10px 12px 10px 38px',
                background: 'var(--paper)',
                boxShadow: 'var(--shadow-sketch)',
              }}
            />
          </div>
          <Pill label="DEPT" value={dept} onChange={setDept} options={depts}/>
          <Pill label="CADENCE" value={cadence} onChange={setCadence} options={cadences}/>
          <Button size="md" variant="primary"><Icon glyph="+" size={14}/> new template</Button>
        </div>
      </Card>

      {/* RESULTS COUNT */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 10 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.3 }}>
          {filtered.length} of {TEMPLATES.length} templates
        </span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>
          click a row to open the run sheet
        </span>
        <Button size="sm" variant="ghost"><Icon glyph="↓" size={12}/> import from xlsx</Button>
      </div>

      {/* RESULT GRID */}
      <div style={{ border: '2px solid var(--ink)', borderRadius: 6, overflow: 'hidden', background: 'var(--paper)', boxShadow: 'var(--shadow-sketch)' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: '40px 1.8fr 1.3fr 110px 110px 100px 120px 60px',
          gap: 12, padding: '10px 14px',
          background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)',
          fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3,
        }}>
          <span></span><span>NAME</span><span>DEPT · SOURCE</span><span>CADENCE</span><span>LINES</span><span style={{ textAlign: 'right' }}>RUN TOTAL</span><span>NEXT BATCH</span><span></span>
        </div>
        {filtered.length === 0 && (
          <div style={{ padding: 36, textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)' }}>
            no templates match "{query}"
          </div>
        )}
        {filtered.map((t, i) => {
          const s = lineStats(t.lines);
          return (
            <a key={t.id} href={'batch-template.html?t=' + t.id} style={{
              display: 'grid', gridTemplateColumns: '40px 1.8fr 1.3fr 110px 110px 100px 120px 60px',
              gap: 12, padding: '12px 14px', alignItems: 'center',
              borderBottom: i < filtered.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
              background: t.featured ? 'rgba(247,217,89,0.18)' : 'transparent',
              color: 'var(--ink)', textDecoration: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-sketch)',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--paper-dim)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = t.featured ? 'rgba(247,217,89,0.18)' : 'transparent'; }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>{t.featured ? '★' : (i + 1).toString().padStart(2, '0')}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, lineHeight: 1.1 }}>{t.name}</div>
                <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', marginTop: 2, lineHeight: 1.3 }}>{t.desc}</div>
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5 }}>{t.dept}</div>
                <Badge>{t.src}</Badge>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>{t.cadence}</span>
              <span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700 }}>{s.readyN}</span>
                {s.heldN > 0 && (
                  <span style={{ marginLeft: 6, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--redline)' }}>+{s.heldN} held</span>
                )}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, textAlign: 'right' }}>{fmtMoney(s.readyTotal)}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)' }}>{t.nextBatch}</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ink-3)', textAlign: 'right' }}>→</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function Pill({ label, value, onChange, options }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.3 }}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} style={{
        fontFamily: 'var(--font-sketch)', fontSize: 14,
        border: '2px solid var(--ink)', borderRadius: 6,
        padding: '8px 10px',
        background: 'var(--paper)', color: 'var(--ink)',
        cursor: 'pointer',
        boxShadow: 'var(--shadow-sketch)',
      }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

// =====================================================================
// SCREEN 2 — DETAIL (the run sheet)
// =====================================================================
function BatchTemplateDetail({ id }) {
  const tBase = (window.findBatchTemplate && window.findBatchTemplate(id)) || TEMPLATES[0];
  // local working copy so edits stick within the session
  const [lines, setLines] = useStateBT(() => tBase.lines.map(l => ({ ...l })));
  const [editing, setEditing] = useStateBT(null);   // index of line being edited
  const [generated, setGenerated] = useStateBT(null); // { batchId, readyN, total } once "run" clicked
  const t = { ...tBase, lines };
  const s = lineStats(lines);
  const newN = lines.filter(l => l.status === 'new').length;
  const endN = lines.filter(l => l.status === 'end').length;

  const updateLine = (i, patch) => setLines((prev) => prev.map((l, j) => j === i ? { ...l, ...patch } : l));
  const removeLine = (i) => setLines((prev) => prev.filter((_, j) => j !== i));
  const runGenerate = () => {
    setGenerated({ batchId: t.nextBatch, readyN: s.readyN, readyTotal: s.readyTotal, heldN: s.heldN });
  };

  return (
    <div style={{ padding: 28, position: 'relative' }}>
      {/* breadcrumb back */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <a href="batch-templates.html" style={{
          fontFamily: 'var(--font-sketch)', fontSize: 13,
          color: 'var(--ink)', textDecoration: 'none',
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '5px 10px',
          border: '2px solid var(--ink)', borderRadius: 6,
          background: 'var(--paper)',
          boxShadow: 'var(--shadow-sketch)',
        }}>
          <Icon glyph="←" size={12}/> all batch templates
        </a>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>›</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{t.id}</span>
        <Badge>{t.src}</Badge>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>
          last run: {t.lastRun}
        </span>
      </div>

      {/* header */}
      <Card tilt={0.15} style={{
        padding: 18, marginBottom: 12,
        display: 'grid', gridTemplateColumns: '1.8fr 1fr 1fr auto', gap: 18, alignItems: 'center',
      }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>{t.dept.toUpperCase()}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, lineHeight: 1.05, marginTop: 2 }}>{t.name}</div>
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)', marginTop: 4 }}>{t.desc}</div>
        </div>
        <FieldPair label="cadence · period" value={t.cadence + ' · ' + t.period}/>
        <FieldPair label="submits as" value={t.submitsAs + ' → ' + t.nextBatch}/>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
          <Button size="md" variant="primary" onClick={runGenerate}><Icon glyph="→" size={14}/> run · generate batch</Button>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>creates {s.readyN} pmt reqs · {fmtMoney(s.readyTotal)}</span>
        </div>
      </Card>

      {/* tile row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 12 }}>
        <Tile label="LINES"      value={lines.length}/>
        <Tile label="READY"      value={s.readyN}/>
        <Tile label="HELD"       value={s.heldN}  tone={s.heldN ? 'red' : undefined}/>
        <Tile label="NEW / END"  value={(newN || 0) + ' / ' + (endN || 0)}/>
        <Tile label="AUTO-ACK"   value={t.autoAck ? 'yes' : 'no'} tone={t.autoAck ? 'hl' : undefined}/>
      </div>

      <LineGrid t={t} onEdit={(i) => setEditing(i)} onRemove={removeLine}/>

      {/* template-shape footer */}
      <div style={{
        marginTop: 14, padding: 14,
        border: '2px dashed var(--ink-3)', borderRadius: 6,
        background: 'var(--paper-dim)',
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 14,
      }}>
        <FieldPair label="template shape" value="source + GL preset + line repeater" mono/>
        <FieldPair label="line keys" value={`case · ${t.column} · vendor · period · amount`} mono/>
        <FieldPair label="validation" value={t.autoAck ? 'data-driven · auto-ack on green' : 'data-driven · manual ack required'}/>
        <FieldPair label="owner" value={t.owner}/>
      </div>

      {/* SLIDE-OUT · EDIT A LINE */}
      {editing != null && lines[editing] && (
        <LineEditSlideout
          line={lines[editing]}
          column={COLUMN_LABEL[t.column] || 'PAYEE'}
          onClose={() => setEditing(null)}
          onSave={(patch) => { updateLine(editing, patch); setEditing(null); }}
          onRemove={() => { removeLine(editing); setEditing(null); }}
        />
      )}

      {/* RUN · GENERATE BATCH FLOW MODAL */}
      {generated && (
        <GenerateBatchFlow
          t={t}
          gen={generated}
          onClose={() => setGenerated(null)}
        />
      )}
    </div>
  );
}

function Tile({ label, value, tone }) {
  const color = tone === 'red' ? 'var(--redline)' : 'var(--ink)';
  return (
    <Card tilt={(Math.random() - 0.5) * 0.5} style={{ padding: 12, minHeight: 72 }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', letterSpacing: 1.4 }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, lineHeight: 1.05, marginTop: 4, color }}>{value}</div>
    </Card>
  );
}

// =====================================================================
function LineGrid({ t, onEdit, onRemove }) {
  const col = COLUMN_LABEL[t.column] || 'PAYEE';
  return (
    <div style={{ border: '2px solid var(--ink)', borderRadius: 6, overflow: 'hidden', background: 'var(--paper)', boxShadow: 'var(--shadow-sketch)' }}>
      <div style={{
        display: 'grid', gridTemplateColumns: '40px 110px 1.3fr 1.1fr 1.6fr 170px 110px 90px',
        gap: 10, padding: '8px 14px',
        background: 'var(--paper-dim)', borderBottom: '2px solid var(--ink)',
        fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3,
      }}>
        <span>#</span><span>CASE</span><span>{col}</span><span>VENDOR / REMIT-TO</span><span>GL · PERIOD</span><span style={{ textAlign: 'right' }}>AMOUNT</span><span>STATUS</span><span></span>
      </div>
      {t.lines.map((l, i) => (
        <div key={l.case} onClick={() => onEdit && onEdit(i)} style={{
          display: 'grid', gridTemplateColumns: '40px 110px 1.3fr 1.1fr 1.6fr 170px 110px 90px',
          gap: 10, padding: '8px 14px', alignItems: 'center',
          borderBottom: i < t.lines.length - 1 ? '1px dashed var(--ink-5)' : 'none',
          background: l.status === 'hold' ? '#fde7e7' : l.status === 'new' ? 'rgba(247,217,89,0.20)' : 'transparent',
          fontFamily: 'var(--font-sketch)', fontSize: 13,
          cursor: onEdit ? 'pointer' : 'default',
        }}
        onMouseEnter={(e) => { if (onEdit) e.currentTarget.style.outline = '2px solid var(--ink)'; }}
        onMouseLeave={(e) => { if (onEdit) e.currentTarget.style.outline = 'none'; }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{(i + 1).toString().padStart(2, '0')}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{l.case}</span>
          <span style={{ fontWeight: 700 }}>{l.hh}</span>
          <span>{l.vendor}</span>
          <div style={{ lineHeight: 1.15 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>{l.gl}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{l.from} → {l.to}</div>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, fontWeight: 700, textAlign: 'right' }}>{fmtMoney(l.amt)}</span>
          <span>
            <Badge tone={l.status === 'hold' ? 'red' : l.status === 'new' ? 'hl' : 'ink'} dashed={l.status === 'end' || l.status === 'new'}>{l.status}</Badge>
            {l.note && <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 10, color: l.status === 'hold' ? 'var(--redline)' : 'var(--ink-3)', marginTop: 2, lineHeight: 1.2 }}>{l.note}</div>}
          </span>
          <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
            <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); onEdit && onEdit(i); }}>edit →</Button>
          </div>
        </div>
      ))}
      <div style={{
        display: 'grid', gridTemplateColumns: '40px 110px 1.3fr 1.1fr 1.6fr 170px 110px 90px',
        gap: 10, padding: '10px 14px',
        background: 'var(--paper-dim)', borderTop: '2px solid var(--ink)',
        fontFamily: 'var(--font-display)', fontSize: 15, alignItems: 'center',
      }}>
        <span/><span/><span/><span/>
        <span style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.2 }}>RUN TOTAL · {t.lines.length} LINES</span>
        <span style={{ fontFamily: 'var(--font-mono)', textAlign: 'right', fontWeight: 700 }}>{fmtMoney(t.lines.reduce((s, l) => s + l.amt, 0))}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>→ {t.nextBatch}</span>
        <span/>
      </div>
    </div>
  );
}

// =====================================================================
// LINE EDIT — right-side slideout. Lets the user adjust amount, dates,
// status, note · or remove the line from this run.
// =====================================================================
function LineEditSlideout({ line, column, onClose, onSave, onRemove }) {
  const [amt,    setAmt]    = useStateBT(line.amt);
  const [from,   setFrom]   = useStateBT(line.from);
  const [to,     setTo]     = useStateBT(line.to);
  const [status, setStatus] = useStateBT(line.status);
  const [note,   setNote]   = useStateBT(line.note || '');
  const [vendor, setVendor] = useStateBT(line.vendor);
  const [gl,     setGl]     = useStateBT(line.gl);

  const colLabel = column.toLowerCase();
  return (
    <Slideout title={`edit · ${line.case}`} subtitle={colLabel + ' · ' + line.hh} onClose={onClose}>
      <LineField label={`${colLabel}`} value={line.hh} readOnly/>
      <FieldEdit label="vendor / remit-to" value={vendor} onChange={setVendor}/>
      <FieldEdit label="GL combo" value={gl} onChange={setGl} mono/>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <FieldEdit label="period start" value={from} onChange={setFrom} mono/>
        <FieldEdit label="period end" value={to} onChange={setTo} mono/>
      </div>
      <FieldEdit label="amount" value={amt} onChange={(v) => setAmt(parseFloat(v) || 0)} type="number" mono prefix="$"/>
      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 5 }}>STATUS</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['ready','hold','new','end'].map(s => (
            <button key={s} onClick={() => setStatus(s)} style={{
              padding: '5px 10px',
              border: '2px solid var(--ink)',
              borderRadius: 4,
              background: s === status ? 'var(--ink)' : 'var(--paper)',
              color: s === status ? 'var(--paper)' : 'var(--ink)',
              cursor: 'pointer',
              fontFamily: 'var(--font-sketch)', fontSize: 12,
              boxShadow: s === status ? 'var(--shadow-sketch)' : 'none',
            }}>{s}</button>
          ))}
        </div>
      </div>
      <FieldEdit label="note" value={note} onChange={setNote} multiline placeholder="why hold? why end? notes for the run sheet"/>

      <div style={{
        marginTop: 18, paddingTop: 14, borderTop: '1.5px dashed var(--ink-5)',
        display: 'flex', gap: 8, justifyContent: 'space-between', alignItems: 'center',
      }}>
        <Button size="sm" variant="ghost" onClick={onRemove}><Icon glyph="✗" size={12}/> remove from run</Button>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button size="md" variant="ghost" onClick={onClose}>cancel</Button>
          <Button size="md" variant="primary" onClick={() => onSave({ amt, from, to, status, note, vendor, gl })}>
            <Icon glyph="✓" size={12}/> save line
          </Button>
        </div>
      </div>
    </Slideout>
  );
}

// =====================================================================
// SLIDEOUT — generic right-side panel + backdrop. Re-used by line-edit.
// =====================================================================
function Slideout({ title, subtitle, onClose, width = 460, children }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80 }}>
      <div onClick={onClose} style={{
        position: 'absolute', inset: 0,
        background: 'rgba(40,38,32,0.32)',
        animation: 'fade-in 120ms ease-out',
      }}/>
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0,
        width, maxWidth: '90vw',
        background: 'var(--paper)',
        borderLeft: '3px solid var(--ink)',
        boxShadow: '-6px 0 0 var(--ink-5)',
        display: 'flex', flexDirection: 'column',
        animation: 'slide-in-right 180ms cubic-bezier(.2,.8,.3,1)',
      }}>
        <div style={{
          padding: '14px 18px',
          borderBottom: '2px solid var(--ink)',
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'var(--paper-dim)',
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, lineHeight: 1.05 }}>{title}</div>
            {subtitle && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.2, marginTop: 2 }}>{subtitle}</div>}
          </div>
          <button onClick={onClose} title="close" style={{
            background: 'var(--paper)', border: '2px solid var(--ink)', borderRadius: 6,
            width: 30, height: 30, cursor: 'pointer',
            fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1,
            boxShadow: 'var(--shadow-sketch)',
          }}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {children}
        </div>
      </div>
      <style>{`
        @keyframes slide-in-right { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

// inline labelled input (read-only)
function LineField({ label, value }) {
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 4 }}>{label.toUpperCase()}</div>
      <div style={{
        fontFamily: 'var(--font-sketch)', fontSize: 14,
        padding: '8px 10px',
        border: '1.5px dashed var(--ink-5)', borderRadius: 5,
        background: 'var(--paper-dim)', color: 'var(--ink-2)',
      }}>{value}</div>
    </div>
  );
}

function FieldEdit({ label, value, onChange, multiline, mono, type = 'text', prefix, placeholder }) {
  const sharedStyle = {
    fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sketch)',
    fontSize: 14,
    border: '2px solid var(--ink)', borderRadius: 6,
    padding: '8px 10px',
    background: 'var(--paper)', color: 'var(--ink)',
    width: '100%', boxSizing: 'border-box',
    boxShadow: 'var(--shadow-sketch)',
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
          ? <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={3} style={{ ...sharedStyle, resize: 'vertical' }}/>
          : <input value={value} onChange={(e) => onChange(e.target.value)} type={type} placeholder={placeholder} style={{ ...sharedStyle, paddingLeft: prefix ? 24 : 10 }}/>
        }
      </div>
    </div>
  );
}

// =====================================================================
// GENERATE BATCH FLOW — center modal showing the lifecycle a freshly-run
// template will travel. Lands at Batch 360 with a link to open it.
// =====================================================================
function GenerateBatchFlow({ t, gen, onClose }) {
  const steps = [
    { n: 1, t: 'template',          d: `${t.name} · ${gen.readyN} ready lines`, here: true,  go: null },
    { n: 2, t: 'validate per line', d: 'data-driven · per-source rules · holds are skipped' },
    { n: 3, t: 'assemble batch',    d: `1 payment req per line → ${gen.batchId}`,                            ack: false },
    { n: 4, t: 'batch · in dept',   d: `batch landed in batch 360 · awaiting ${t.autoAck ? 'auto-ack' : 'dept ack'}`, ack: true, go: 'batch360' },
    { n: 5, t: 'transmit',          d: 'FBDI built · POST erpintegrations · ESS job id captured' },
    { n: 6, t: 'AP review · post',  d: 'financials queue · post to Fusion',                                 go: 'ap360' },
    { n: 7, t: 'fusion · pay · clear', d: 'PPR · check / ACH · bank recon' },
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 90, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(40,38,32,0.40)' }}/>
      <div style={{
        position: 'relative',
        width: 'min(960px, 92vw)', maxHeight: '92vh', overflowY: 'auto',
        background: 'var(--highlight)',
        border: '3px solid var(--ink)', borderRadius: 10,
        boxShadow: 'var(--shadow-sketch-lg)',
        padding: '20px 24px 22px',
      }}>
        <button onClick={onClose} title="dismiss" style={{
          position: 'absolute', top: 10, right: 14,
          background: 'transparent', border: 'none', cursor: 'pointer',
          fontFamily: 'var(--font-display)', fontSize: 26, color: 'var(--ink-3)',
        }}>×</button>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginBottom: 4 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>BATCH GENERATED</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 32, lineHeight: 1 }}>{gen.batchId}</span>
          <Badge>{t.src}</Badge>
          <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-2)' }}>
            from <b>{t.name}</b> · {gen.readyN} payment reqs · {fmtMoney(gen.readyTotal)}
            {gen.heldN > 0 && <span style={{ color: 'var(--redline)' }}> · {gen.heldN} held line{gen.heldN > 1 ? 's' : ''} skipped</span>}
          </span>
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)', marginBottom: 14 }}>
          here's the flow your new batch will travel · click any step to jump in
        </div>

        <div style={{
          background: 'var(--paper)',
          border: '2px solid var(--ink)', borderRadius: 8,
          padding: '14px 16px',
          display: 'flex', alignItems: 'stretch', gap: 0,
          overflowX: 'auto',
        }}>
          {steps.map((s, i) => (
            <React.Fragment key={s.n}>
              <div
                onClick={() => s.go && window.goTo && window.goTo(s.go)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                  minWidth: 130, padding: '6px 8px',
                  cursor: s.go ? 'pointer' : 'default',
                  position: 'relative',
                }}
                onMouseEnter={(e) => { if (s.go) e.currentTarget.style.background = 'var(--paper-dim)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <div style={{
                  width: 38, height: 38, borderRadius: '50%',
                  border: '2px solid var(--ink)',
                  background: s.here ? 'var(--highlight)' : s.ack ? 'rgba(247,217,89,0.55)' : 'var(--paper)',
                  color: 'var(--ink)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700,
                  boxShadow: s.here ? 'var(--shadow-sketch)' : 'none',
                }}>{s.n}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1.05, textAlign: 'center' }}>{s.t}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--ink-3)', textAlign: 'center', lineHeight: 1.3 }}>{s.d}</div>
                {s.here && (
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'var(--redline)', letterSpacing: 1.4,
                  }}>YOU ARE HERE</span>
                )}
                {s.ack && !s.here && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 8.5, color: 'var(--ink-3)', letterSpacing: 1.3 }}>APPROVAL</span>}
                {s.go && !s.here && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.2 }}>→ open</span>}
              </div>
              {i < steps.length - 1 && (
                <div style={{
                  alignSelf: 'center', flexShrink: 0,
                  fontFamily: 'var(--font-display)', fontSize: 24, color: 'var(--ink-3)',
                  margin: '0 -2px',
                }}>→</div>
              )}
            </React.Fragment>
          ))}
        </div>

        <div style={{ marginTop: 16, display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)', marginRight: 'auto' }}>
            template lines stay editable · re-run any time
          </span>
          <Button size="md" variant="ghost" onClick={onClose}>stay on template</Button>
          <Button size="md" variant="primary" onClick={() => {
            try { sessionStorage.setItem('apio-picked-batch', gen.batchId); } catch {}
            window.goTo && window.goTo('batch360');
          }}>open {gen.batchId} in batch 360 →</Button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { BatchTemplateIndex, BatchTemplateDetail });
