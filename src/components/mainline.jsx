/* global React */
const { Icon, Badge, Card, Button } = window;
const { useState: useStateML } = React;

// =====================================================================
// MAINLINE + EXCEPTIONS — the six generic stages as a spine, with every
// department's exception attached at the stage where it inserts.
//
// Read: pick a department in the filter rail to spotlight its path.
// The mainline runs down the center. Exceptions branch off as sticky
// notes anchored to a specific generic story (G-XX).
// =====================================================================

const STAGES = [
  { id: 'entry', n: 1, name: 'Payment Request entry',
    stories: [
      { id: 'G-01', label: 'one-off entry' },
      { id: 'G-02', label: 'batch template' },
      { id: 'G-03', label: 'bulk load (file)' },
      { id: 'G-04', label: 'pick payee (unified master)' },
      { id: 'G-05', label: 'supplemental fields' },
      { id: 'G-06', label: 'inline validation' },
      { id: 'G-07', label: 'substitution rules' },
    ],
    page: 'payment360',
  },
  { id: 'batch', n: 2, name: 'Batch',
    stories: [
      { id: 'G-08', label: 'assemble batch' },
      { id: 'G-09', label: 'attach documents' },
      { id: 'G-10', label: 'review w/ totals' },
      { id: 'G-11', label: 'acknowledge' },
      { id: 'G-12', label: 'return for correction' },
    ],
    page: 'batch360',
  },
  { id: 'post', n: 3, name: 'Posting',
    stories: [
      { id: 'G-13', label: 'AP post to Fusion' },
      { id: 'G-14', label: 'preserve pay-alone' },
      { id: 'G-15', label: 'split across banks' },
    ],
    page: 'ap360',
  },
  { id: 'disb', n: 4, name: 'Disbursement',
    stories: [],
    page: 'status',
    note: 'Fusion-side · APIO observes via Status Tracker',
  },
  { id: 'inq', n: 5, name: 'Inquiry',
    stories: [
      { id: 'G-16', label: 'payee 360' },
      { id: 'G-17', label: 'payment 360' },
      { id: 'G-18', label: 'batch 360' },
      { id: 'G-19', label: 'reports' },
    ],
    page: 'status',
  },
  { id: 'adj', n: 6, name: 'Adjustments',
    stories: [
      { id: 'G-20', label: 'action menu · cancel · replace · stop-pay · reissue · accounting' },
    ],
    page: 'payment360',
  },
];

const CROSSCUT = [
  { id: 'G-21', label: 'configure source (no code)', page: 'sourceCfg' },
  { id: 'G-22', label: 'new supplier intake → AP', page: 'payee360' },
  { id: 'G-23', label: 'OTP dedup + $600 promotion watch', page: 'payee360' },
];

const DEPTS = [
  { id: 'sheriff',  short: 'Sheriff',     tag: 'G1', color: '#3a6ea5' },
  { id: 'hhs',      short: 'HHS',         tag: 'G5', color: '#7a4b96' },
  { id: 'ccdc',     short: 'CC/DC',       tag: 'G3', color: '#a04a3a' },
  { id: 'jury',     short: 'Jury / Treasurer', tag: 'G4', color: '#3f7a52' },
  { id: 'minor',    short: 'Constables / JPs / DA', tag: 'G2', color: '#8a6b1f' },
  { id: 'indigent', short: 'Indigent / Auditor', tag: 'G6', color: '#5e5e5e' },
  { id: 'ap',       short: 'AP-internal', tag: 'AP', color: '#1f3a4a' },
];

// Exceptions = where a dept deviates from the default. Anchored to a
// generic story (gen). Tone hints at impact (primary | modifier | off).
const EXCEPTIONS = [
  // ENTRY ----------------------------------------------------------------
  { dept: 'hhs',     gen: 'G-02', tone: 'primary',  text: 'PRIMARY entry · rent-roll template emits ~1000 PRs in one click' },
  { dept: 'hhs',     gen: 'G-03', tone: 'primary',  text: 'PRIMARY auto · KineTech 8001 / 8005 / 8006 feeds drop nightly' },
  { dept: 'hhs',     gen: 'G-05', tone: 'modifier', text: 'AA reference · sub-program · HUD flags' },
  { dept: 'hhs',     gen: 'G-06', tone: 'modifier', text: 'cross-line program-code consistency check' },
  { dept: 'hhs',     gen: 'G-04', tone: 'modifier', text: 'dual-party payee · Home Ownership · Form 255' },

  { dept: 'sheriff', gen: 'G-04', tone: 'modifier', text: 'payee defaults to receiving county / sheriff office' },
  { dept: 'sheriff', gen: 'G-05', tone: 'modifier', text: 'warrant# · AIS receipt# · bond payer · CWR receipt' },

  { dept: 'ccdc',    gen: 'G-07', tone: 'primary',  text: 'SUBSTITUTION ENGINE on · 502/504B multi-leg fan-out (SB/SA/SF/SP/BF/CF/CA/US/UC/XX/CB/AF/DC/SC)' },
  { dept: 'ccdc',    gen: 'G-03', tone: 'modifier', text: 'human upload for court-order lists · ad-hoc' },
  { dept: 'ccdc',    gen: 'G-06', tone: 'modifier', text: 'real-time DUPLICATE RECEIPT# check · Deborah\'s #1 pain' },
  { dept: 'ccdc',    gen: 'G-05', tone: 'modifier', text: 'receipt# · case# · defendant · code (SB/SA/SF/...)' },
  { dept: 'ccdc',    gen: 'G-04', tone: 'modifier', text: 'V/B/T/N/O lookup paths · bar# common' },

  { dept: 'jury',    gen: 'G-03', tone: 'primary',  text: 'AIS file drop · auto · plus jury pay-run file' },
  { dept: 'jury',    gen: 'G-02', tone: 'modifier', text: 'pay-run templates · weekly cadence' },
  { dept: 'jury',    gen: 'G-04', tone: 'modifier', text: 'OTP-heavy · jurors rarely return as suppliers' },
  { dept: 'jury',    gen: 'G-05', tone: 'modifier', text: 'jury# · original pmt# · exception reason' },

  { dept: 'minor',   gen: 'G-05', tone: 'modifier', text: 'per-fund supplemental fields' },
  { dept: 'minor',   gen: 'G-03', tone: 'modifier', text: 'rare human upload · fine-restitution lists' },

  { dept: 'indigent',gen: 'G-03', tone: 'primary',  text: 'PRIMARY · Indigent file (auto) + Auditor human spreadsheet upload' },
  { dept: 'indigent',gen: 'G-05', tone: 'modifier', text: 'POETA-heavy · attorney bar#' },

  { dept: 'ap',      gen: 'G-01', tone: 'modifier', text: 'AP-only acknowledgment · external signers skipped' },

  // BATCH ----------------------------------------------------------------
  { dept: 'hhs',     gen: 'G-11', tone: 'modifier', text: 'three-step ack · clerk → peer reviewer → Supervisor' },
  { dept: 'hhs',     gen: 'G-08', tone: 'modifier', text: 'one batch per pay-run · HUD Tue/Fri schedule' },
  { dept: 'hhs',     gen: 'G-09', tone: 'modifier', text: 'cover sheet + AA documentation required' },

  { dept: 'ccdc',    gen: 'G-08', tone: 'primary',  text: 'multi-preparer · 4–5 sections feed ONE 501 batch' },
  { dept: 'ccdc',    gen: 'G-10', tone: 'modifier', text: 'per-section subtotals · Civil / Probate / Criminal / Recording / Vitals / Trust' },
  { dept: 'ccdc',    gen: 'G-11', tone: 'modifier', text: 'per-section reviewers → 501 coordinator → signer' },
  { dept: 'ccdc',    gen: 'G-09', tone: 'modifier', text: 'signed court orders · receipt copies · per-line attachments' },

  { dept: 'indigent',gen: 'G-11', tone: 'modifier', text: 'grants pre-payment node inserted before signer' },

  { dept: 'jury',    gen: 'G-09', tone: 'modifier', text: 'approval emails · signature scans' },
  { dept: 'sheriff', gen: 'G-09', tone: 'modifier', text: 'bond docs · warrant copy' },

  { dept: 'ap',      gen: 'G-11', tone: 'modifier', text: 'single-step AP ack · no external signer chain' },
  { dept: 'ap',      gen: 'G-09', tone: 'modifier', text: 'internal memo only' },

  // POSTING --------------------------------------------------------------
  { dept: 'sheriff', gen: 'G-14', tone: 'primary',  text: 'PAY-ALONE ON · SF 505 always · bond reissues per-invoice' },
  { dept: 'indigent',gen: 'G-14', tone: 'modifier', text: 'child support → pay-alone ON per-invoice' },
  { dept: 'hhs',     gen: 'G-15', tone: 'primary',  text: 'AUTO-SPLIT REQUIRED · HHS suppliers paid from multiple bank accounts' },
  { dept: 'ccdc',    gen: 'G-13', tone: 'modifier', text: 'same-day pay for 501 / 502 / 506 · Treasury cuts same day' },

  // INQUIRY --------------------------------------------------------------
  { dept: 'hhs',     gen: 'G-16', tone: 'modifier', text: 'PII masking · VPD row-level isolation' },
  { dept: 'indigent',gen: 'G-16', tone: 'modifier', text: 'PII masking on attorney clients' },
  { dept: 'hhs',     gen: 'G-19', tone: 'modifier', text: 'Section 8 / 1099 hash on extracts' },
  { dept: 'ccdc',    gen: 'G-18', tone: 'modifier', text: 'per-section view in Batch 360' },

  // ADJUSTMENTS ----------------------------------------------------------
  { dept: 'jury',    gen: 'G-20', tone: 'primary',  text: 'PRIMARY USER · Cancel · Replace · Replace-new-funding · Stop Payment' },
  { dept: 'sheriff', gen: 'G-20', tone: 'modifier', text: 'CANCEL HIDDEN · Sheriff support does not do cancellations' },
  { dept: 'ccdc',    gen: 'G-20', tone: 'modifier', text: 'Stale Date Recovery · TBD pending Deborah' },
  { dept: 'ap',      gen: 'G-20', tone: 'modifier', text: 'Accounting Change is primary action' },

  // CROSS-CUTTING --------------------------------------------------------
  { dept: 'hhs',     gen: 'G-22', tone: 'modifier', text: 'W-9 + ACH + program approval · stricter justification' },
  { dept: 'ccdc',    gen: 'G-22', tone: 'modifier', text: 'W-9 + court-order ref' },
  { dept: 'ap',      gen: 'G-22', tone: 'modifier', text: 'OFF · AP raises supplier directly in Oracle Fusion' },
  { dept: 'jury',    gen: 'G-23', tone: 'modifier', text: '$600 promotion typically N/A (per-diem stays under)' },
  { dept: 'hhs',     gen: 'G-23', tone: 'modifier', text: 'PII-masked tracking · promotion deferred per HHS policy' },
];

// =====================================================================
function Mainline({ go }) {
  const [filter, setFilter] = useStateML('all'); // dept id or 'all'

  return (
    <div style={{ padding: '20px 28px 60px', position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 14, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)', display: 'inline-block' }}>
          one pipeline · six stages · every department is a modifier on the same line
        </span>
        <span style={{ flex: 1 }}/>
        <ImpactLegend/>
      </div>

      <DeptRail depts={DEPTS} filter={filter} setFilter={setFilter}/>

      {/* the spine */}
      <div style={{ marginTop: 18, display: 'grid', gridTemplateColumns: '1fr', gap: 14 }}>
        {STAGES.map((s) => (
          <StageRow key={s.id} stage={s} go={go} filter={filter}/>
        ))}
      </div>

      {/* cross-cutting band */}
      <div style={{ marginTop: 28 }}>
        <CrosscutBand go={go} filter={filter}/>
      </div>
    </div>
  );
}

// =====================================================================
function DeptRail({ depts, filter, setFilter }) {
  const isAll = filter === 'all';
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', gap: 6, padding: '10px 12px',
      border: '2px solid var(--ink)', borderRadius: 8,
      background: 'var(--paper-dim)',
      boxShadow: 'var(--shadow-sketch)',
    }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4, alignSelf: 'center', marginRight: 4 }}>
        SPOTLIGHT
      </span>
      <DeptChip dept={{ id: 'all', short: 'all departments', tag: '·', color: 'var(--ink)' }}
                active={isAll} onClick={() => setFilter('all')}/>
      {depts.map((d) => (
        <DeptChip key={d.id} dept={d} active={filter === d.id} onClick={() => setFilter(d.id)}/>
      ))}
    </div>
  );
}

function DeptChip({ dept, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '5px 10px',
      border: '2px solid ' + (active ? dept.color : 'var(--ink)'),
      background: active ? dept.color : 'var(--paper)',
      color: active ? 'var(--paper)' : 'var(--ink)',
      borderRadius: 6,
      fontFamily: 'var(--font-sketch)', fontSize: 12.5, fontWeight: active ? 700 : 400,
      cursor: 'pointer',
      boxShadow: active ? 'var(--shadow-sketch)' : 'none',
      transform: active ? 'rotate(-0.3deg)' : 'none',
    }}>
      <span style={{
        fontFamily: 'var(--font-mono)', fontSize: 9.5,
        background: active ? 'rgba(255,255,255,0.25)' : 'var(--paper-dim)',
        color: active ? 'var(--paper)' : 'var(--ink-3)',
        padding: '1px 5px', borderRadius: 3, letterSpacing: 0.8,
      }}>{dept.tag}</span>
      {dept.short}
    </button>
  );
}

// =====================================================================
function StageRow({ stage, go, filter }) {
  // exceptions tied to any G-XX in this stage
  const stageGens = new Set(stage.stories.map(s => s.id));
  const ex = EXCEPTIONS.filter(e => stageGens.has(e.gen));
  const visible = filter === 'all' ? ex : ex.filter(e => e.dept === filter);
  const dimmed = filter !== 'all' && visible.length === 0;

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '180px 1fr',
      gap: 18, alignItems: 'stretch',
      opacity: dimmed ? 0.32 : 1,
      transition: 'opacity 120ms',
    }}>
      {/* spine cell */}
      <div style={{
        position: 'relative',
        padding: '14px 12px',
        background: 'var(--ink)', color: 'var(--paper)',
        border: '2px solid var(--ink)', borderRadius: 8,
        boxShadow: 'var(--shadow-sketch)',
        display: 'flex', flexDirection: 'column', gap: 6,
        cursor: stage.page ? 'pointer' : 'default',
      }} onClick={stage.page ? () => go && go(stage.page) : undefined}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, opacity: 0.7, letterSpacing: 1.4 }}>STAGE {stage.n}</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, lineHeight: 1.1 }}>{stage.name}</div>
        {stage.note && (
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11.5, opacity: 0.85, marginTop: 4, lineHeight: 1.3 }}>
            {stage.note}
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 'auto', paddingTop: 6 }}>
          {stage.stories.map(st => (
            <span key={st.id} title={st.label} style={{
              fontFamily: 'var(--font-mono)', fontSize: 9.5,
              padding: '2px 5px',
              background: 'rgba(255,255,255,0.16)',
              color: 'var(--paper)',
              border: '1px solid rgba(255,255,255,0.35)',
              borderRadius: 3, letterSpacing: 0.6,
            }}>{st.id}</span>
          ))}
        </div>
      </div>

      {/* exceptions cell */}
      <div style={{
        position: 'relative',
        padding: '12px 14px',
        border: '2px dashed var(--ink-3)', borderRadius: 8,
        background: 'var(--paper)',
        minHeight: 110,
      }}>
        {visible.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--ink-3)', padding: 6 }}>
            no exceptions {filter === 'all' ? '' : 'for this dept'} · runs at default
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 10,
          }}>
            {visible.map((e, i) => <ExceptionNote key={i} ex={e}/>)}
          </div>
        )}
      </div>
    </div>
  );
}

// =====================================================================
function ExceptionNote({ ex }) {
  const dept = DEPTS.find(d => d.id === ex.dept) || DEPTS[0];
  const tone = ex.tone || 'modifier';
  const bg = tone === 'primary'
    ? 'var(--highlight)'
    : tone === 'off'
    ? 'var(--paper-dim)'
    : 'var(--paper)';
  return (
    <div style={{
      padding: 10,
      background: bg,
      border: '1.5px solid var(--ink)',
      borderLeft: '5px solid ' + dept.color,
      borderRadius: 5,
      boxShadow: '1.5px 1.5px 0 var(--ink-5)',
      transform: `rotate(${(ex.text.length % 5 - 2) * 0.12}deg)`,
      fontFamily: 'var(--font-sketch)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 0.9,
          padding: '1px 5px', borderRadius: 3,
          background: dept.color, color: 'var(--paper)',
        }}>{dept.tag}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-2)', fontWeight: 700 }}>{dept.short}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)' }}>·</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 0.6 }}>{ex.gen}</span>
        {tone === 'primary' && (
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 8.5, letterSpacing: 1,
            padding: '1px 5px', borderRadius: 3,
            border: '1px solid var(--ink)',
            marginLeft: 'auto',
          }}>PRIMARY</span>
        )}
      </div>
      <div style={{ fontSize: 12.5, color: 'var(--ink)', lineHeight: 1.35 }}>{ex.text}</div>
    </div>
  );
}

// =====================================================================
function CrosscutBand({ go, filter }) {
  // exceptions for cross-cutting stories
  const crossIds = new Set(CROSSCUT.map(c => c.id));
  const ex = EXCEPTIONS.filter(e => crossIds.has(e.gen));
  const visible = filter === 'all' ? ex : ex.filter(e => e.dept === filter);

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '180px 1fr',
      gap: 18, alignItems: 'stretch',
    }}>
      <div style={{
        padding: '14px 12px',
        background: 'var(--paper-dim)',
        border: '2px dashed var(--ink)', borderRadius: 8,
        display: 'flex', flexDirection: 'column', gap: 6,
      }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>CROSS-CUTTING</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, lineHeight: 1.1 }}>everywhere</div>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11.5, color: 'var(--ink-3)', marginTop: 2, lineHeight: 1.3 }}>
          config · supplier intake · OTP dedup
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 'auto', paddingTop: 6 }}>
          {CROSSCUT.map(c => (
            <button key={c.id} onClick={() => go && go(c.page)} title={c.label} style={{
              fontFamily: 'var(--font-mono)', fontSize: 9.5,
              padding: '2px 5px',
              background: 'var(--paper)',
              border: '1.5px solid var(--ink)',
              borderRadius: 3, letterSpacing: 0.6,
              cursor: 'pointer',
            }}>{c.id}</button>
          ))}
        </div>
      </div>

      <div style={{
        padding: '12px 14px',
        border: '2px dashed var(--ink-3)', borderRadius: 8,
        background: 'var(--paper)',
        minHeight: 110,
      }}>
        {visible.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--ink-3)', padding: 6 }}>
            no cross-cutting exceptions {filter === 'all' ? '' : 'for this dept'}
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 10,
          }}>
            {visible.map((e, i) => <ExceptionNote key={i} ex={e}/>)}
          </div>
        )}
      </div>
    </div>
  );
}

// =====================================================================
function ImpactLegend() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px', border: '1.5px dashed var(--ink-3)', borderRadius: 6, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 0.8 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{ width: 14, height: 12, background: 'var(--highlight)', border: '1.5px solid var(--ink)', borderRadius: 2 }}/>
        primary path
      </span>
      <span style={{ color: 'var(--ink-4)' }}>·</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span style={{ width: 14, height: 12, background: 'var(--paper)', border: '1.5px solid var(--ink)', borderRadius: 2 }}/>
        modifier
      </span>
    </div>
  );
}

Object.assign(window, { Mainline });
