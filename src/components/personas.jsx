/* global React */
const { Icon, Badge, Card, Button, MarginNote } = window;

// =====================================================================
// PERSONAS — 8 archetypes who touch APIO. Visual map: who they are,
// what they do, which screens they live in. Layout follows the order of
// the flow (left = entry-side, right = downstream / observers).
//
// One human is often ≥2 personas (k.lee is both Requestor and Batcher).
// The point is the role, not the seat.
// =====================================================================

const PERSONAS = [
  {
    id: 'requestor', name: 'Requestor', glyph: '✎',
    band: 'origination',
    exemplar: 'k.lee · HHS preparer',
    blurb: 'originates payment requests · types into Payment Req 360 or watches inbound feeds drop them in',
    quote: "I just need this rent paid before the 5th — please don't make me hunt for fields",
    power: 'creates · edits draft · attaches docs · re-saves',
    touches: ['payment360', 'payee360', 'batchTemplates'],
    tilt: -0.5,
  },
  {
    id: 'pmtAck', name: 'Payment Acknowledger', glyph: '✓',
    band: 'review',
    exemplar: 'r.ortiz · HHS supervisor',
    blurb: 'approves individual payment requests · user-entered flow only · usually answers from the Email Ack Flow on mobile',
    quote: "if the receipt is there and the GL combo lights up green, I'm signing",
    power: 'approves · rejects with reason · per payment',
    touches: ['payment360', 'kiosk'],
    tilt: 0.3,
  },
  {
    id: 'batcher', name: 'Batcher', glyph: '☰',
    band: 'origination',
    exemplar: 'k.lee (manual) · auto (HHS feed)',
    blurb: 'bundles ready payments into a batch · or accepts the batch the inbound feed auto-composed',
    quote: 'my morning is grouping the 502s by clerk before the lunch run',
    power: 'composes · splits · withdraws · re-bundles',
    touches: ['batch360', 'ingest'],
    tilt: -0.4,
  },
  {
    id: 'batchAck', name: 'Batch Acknowledger', glyph: '✓',
    band: 'review',
    exemplar: 'm.harper · HHS director · d.brooks · Jury supervisor',
    blurb: 'approves the batch · for inbound (auto-bundled) flows, this is the only ack that happens',
    quote: "two clicks per batch — I'm not reading every line, that's validation's job",
    power: 'approves · rejects whole batch · returns to preparer',
    touches: ['batch360', 'kiosk', 'ack'],
    tilt: 0.4,
  },
  {
    id: 'reviewer', name: 'Reviewer (AP)', glyph: '⌕',
    band: 'review',
    exemplar: 'm.tran · AP audit',
    blurb: 'final check before Fusion · clicks Post · watches Fusion for confirmation or rejection · returns rejects to dept',
    quote: 'I look for two things: GL combinations and pay group. The rest is just plumbing.',
    power: 'posts to fusion · holds · returns rejects',
    touches: ['ap360', 'post', 'status'],
    tilt: -0.3,
  },
  {
    id: 'adjuster', name: 'Adjuster', glyph: '✎',
    band: 'after-the-fact',
    exemplar: "r.galvez · Treasurer's Office",
    blurb: 'changes, cancels, or reissues payments after the fact · void & reissue · stop-pays · escheatment overrides',
    quote: 'the check bounced, the address was bad, the payee called and said it was wrong — my desk',
    power: 'void · stop-pay · reissue · adjust amount (with audit trail)',
    touches: ['payment360', 'batch360', 'status'],
    tilt: 0.5,
  },
  {
    id: 'viewer', name: 'Viewer', glyph: '⌕',
    band: 'inquiry',
    exemplar: 'dept finance · auditors · case managers',
    blurb: 'no edit · just inquiry · where is my check · what is the status · when was it acknowledged',
    quote: 'they called me three times this week about that one rent check',
    power: 'read · search · export own scope to xlsx',
    touches: ['status', 'payee360', 'payment360', 'reporting'],
    tilt: -0.3,
  },
  {
    id: 'admin', name: 'Administrator', glyph: '⚙',
    band: 'config',
    exemplar: 'ERP tech team · OBE',
    blurb: 'configures sources, rules, recipient lists, validation rules, supplemental fields · runs out of the Administrator sister app',
    quote: 'every new dept hands me a different mess · my job is to make it look like the same shape',
    power: 'configures system · NOT payment actions',
    touches: ['sourceCfg', 'validation', 'ack'],
    tilt: 0.4,
  },
];

const BAND_STYLE = {
  origination:    { color: 'var(--ink)',      label: 'ORIGINATION' },
  review:         { color: 'var(--ink-2)',    label: 'REVIEW · APPROVAL' },
  'after-the-fact': { color: 'var(--redline)', label: 'AFTER THE FACT' },
  inquiry:        { color: 'var(--ink-3)',    label: 'INQUIRY' },
  config:         { color: 'var(--ink-2)',    label: 'CONFIG' },
};

// short label for touch chips — page id -> label
const TOUCH_LABEL = {
  payment360: 'Payment Req 360',
  payee360:   'Payee 360',
  batch360:   'Batch 360',
  ap360:      'Financials',
  ingest:     'Inbound',
  post:       'AP Interface',
  status:     'Status',
  validation: 'Validation',
  batchTemplates: 'Batch Templates',
  ack:        'Ack Config',
  vault:      'Vault',
  sourceCfg:  'Source Config',
  reporting:  'Reporting',
  kiosk:      'Email Ack',
};

// =====================================================================
function Personas({ go }) {
  const navigate = go || ((id) => { if (window.goTo) window.goTo(id); });

  return (
    <div style={{ padding: '20px 28px 60px', position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap', marginBottom: 16 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)', display: 'inline-block' }}>
          eight archetypes · one human is usually two or three of them
        </span>
        <span style={{ flex: 1 }}/>
        <BandLegend/>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 18,
        maxWidth: 1340,
      }}>
        {PERSONAS.map((p) => (
          <PersonaCard key={p.id} p={p} navigate={navigate}/>
        ))}
      </div>

      {/* OVERLAP NOTE — one of the most important framings */}
      <div style={{
        marginTop: 28, padding: 20,
        border: '2px dashed var(--ink-3)', borderRadius: 10,
        background: 'var(--paper-dim)',
        display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 22,
      }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.5, marginBottom: 4 }}>READ THIS</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, lineHeight: 1.1 }}>personas overlap.</div>
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)', marginTop: 6 }}>
            scope is by role, not by seat. one badge does many jobs.
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <OverlapExample
            who="k.lee · HHS preparer"
            wears={['Requestor', 'Batcher', 'Viewer']}
            note="types rent reqs · groups them into a batch · checks status when payees call"
          />
          <OverlapExample
            who="m.tran · AP audit"
            wears={['Reviewer (AP)', 'Viewer']}
            note="posts to Fusion all day · also runs the daily aging report"
          />
          <OverlapExample
            who="r.galvez · Treasurer"
            wears={['Adjuster', 'Viewer']}
            note="handles voids and stop-pays · pulls statements for council"
          />
          <OverlapExample
            who="ERP tech team"
            wears={['Administrator']}
            note="only one that does NOT touch payments · only configures"
          />
        </div>
      </div>

</div>
  );
}

// =====================================================================
function PersonaCard({ p, navigate }) {
  const band = BAND_STYLE[p.band];
  return (
    <Card tilt={p.tilt} style={{
      padding: 16, display: 'flex', flexDirection: 'column', gap: 10,
      minHeight: 360, position: 'relative',
    }}>
      {/* band stripe */}
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 1.4,
        color: band.color,
        borderBottom: '1.5px dashed ' + band.color,
        paddingBottom: 4, marginBottom: 4,
      }}>{band.label}</div>

      {/* avatar + name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Avatar name={p.name} glyph={p.glyph}/>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, lineHeight: 1.05 }}>{p.name}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.2, marginTop: 2 }}>
            E.G. {p.exemplar.toUpperCase()}
          </div>
        </div>
      </div>

      {/* blurb */}
      <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13.5, color: 'var(--ink-2)', lineHeight: 1.4 }}>
        {p.blurb}
      </div>

      {/* pull quote */}
      <div style={{
        position: 'relative',
        padding: '10px 12px 10px 22px',
        background: 'var(--paper-dim)',
        borderRadius: 6,
        fontFamily: 'var(--font-display)', fontSize: 16,
        color: 'var(--ink)',
        lineHeight: 1.25,
      }}>
        <span style={{
          position: 'absolute', left: 4, top: -2,
          fontFamily: 'var(--font-display)', fontSize: 38,
          color: 'var(--ink-4)', lineHeight: 1,
        }}>“</span>
        {p.quote}
      </div>

      {/* power scope */}
      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 2 }}>CAN</div>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12.5, color: 'var(--ink-2)' }}>{p.power}</div>
      </div>

      {/* touches */}
      <div style={{ marginTop: 'auto' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 6 }}>LIVES IN</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {p.touches.map((tid) => (
            <TouchChip key={tid} pageId={tid} navigate={navigate}/>
          ))}
        </div>
      </div>
    </Card>
  );
}

// =====================================================================
function Avatar({ name, glyph }) {
  const initials = name.split(/[\s\(]/)[0].slice(0, 1).toUpperCase();
  return (
    <div style={{
      width: 48, height: 48, borderRadius: '50%',
      border: '2px solid var(--ink)', background: 'var(--highlight)',
      color: 'var(--ink)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700,
      flexShrink: 0,
      boxShadow: 'var(--shadow-sketch)',
      position: 'relative',
    }}>
      {initials}
      <span style={{
        position: 'absolute', bottom: -4, right: -6,
        width: 22, height: 22, borderRadius: '50%',
        border: '2px solid var(--ink)', background: 'var(--paper)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
      }}>{glyph}</span>
    </div>
  );
}

function TouchChip({ pageId, navigate }) {
  const label = TOUCH_LABEL[pageId] || pageId;
  return (
    <a
      href={window.pagePath ? window.pagePath(pageId) : '#'}
      onClick={(e) => { e.preventDefault(); navigate(pageId); }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        fontFamily: 'var(--font-mono)', fontSize: 10,
        background: 'var(--paper)',
        border: '1.5px solid var(--ink)',
        color: 'var(--ink)',
        padding: '3px 7px', borderRadius: 4,
        textDecoration: 'none',
        cursor: 'pointer',
        boxShadow: '1px 1px 0 var(--ink-5)',
        letterSpacing: 0.4,
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--highlight)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--paper)'; }}>
      {label} <span style={{ fontFamily: 'var(--font-display)', fontSize: 11 }}>→</span>
    </a>
  );
}

function BandLegend() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 8px', border: '1.5px dashed var(--ink-3)', borderRadius: 6 }}>
      {Object.entries(BAND_STYLE).map(([k, v]) => (
        <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)', fontSize: 9.5, letterSpacing: 1, color: v.color }}>
          <span style={{ width: 14, height: 4, background: v.color, borderRadius: 1 }}/>
          {v.label}
        </span>
      ))}
    </div>
  );
}

function OverlapExample({ who, wears, note }) {
  return (
    <div style={{
      padding: 12,
      border: '1.5px solid var(--ink)',
      borderRadius: 6,
      background: 'var(--paper)',
      boxShadow: 'var(--shadow-sketch)',
    }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>
        ONE HUMAN
      </div>
      <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: 700, marginTop: 1 }}>{who}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
        {wears.map((w) => (
          <Badge key={w} tone="hl">{w}</Badge>
        ))}
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--ink-3)', marginTop: 6, lineHeight: 1.25 }}>
        {note}
      </div>
    </div>
  );
}

Object.assign(window, { Personas });
