/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote, FieldPair,
        SOURCES, BATCHES, PAYMENTS, fmtMoney } = window;
const { useState: useStateO } = React;

// VAULT (3.6)
// =====================================================================
function Vault() {
  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
        {['Receipt','Invoice','Bill / Notice','Authorization','System-Generated','Reference Lookup'].map((c, i) => (
          <Badge key={c} dashed={i > 2}>{c}</Badge>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <Card key={i} tilt={(i % 5 - 2) * 0.3}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.3 }}>{['RECEIPT','INVOICE','AUTH','SYS','REF','BILL'][i % 6]}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, marginTop: 2 }}>DOC-7{(700+i).toString().padStart(3,'0')}</div>
            <Placeholder height={90} style={{ marginTop: 8 }}>[ doc ]</Placeholder>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)', marginTop: 6 }}>tagged · pmt + payee</div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// =====================================================================
// SOURCE CONFIG (3.9)
// =====================================================================
function SourceCfg() {
  return (
    <div style={{ padding: 28, position: 'relative' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)', marginBottom: 14 }}>
        "new source = new rows, not new screens" · "department-specific data = supplemental field, not canonical column"
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
        {[
          'SOURCES','RULES','FIELDS','ACK_CHAINS_BY_LEVEL','TEMPLATES','SUBSTITUTION_RULES',
          'POETA_MAPS','DOC_POLICIES','VALIDATION_BIND','INBOUND_MAPS','OUTBOUND_MAPS',
          'SUPPLEMENTAL_FIELDS','SUPPLEMENTAL_VALUES','REPORT_DEFINITIONS',
        ].map((tbl, i) => (
          <Card key={tbl} tilt={(i % 5 - 2) * 0.3} style={{ padding: 12 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-2)' }}>{tbl}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', marginTop: 4 }}>{(20 + i * 3)} rows</div>
          </Card>
        ))}
      </div>
</div>
  );
}

// =====================================================================
// REPORTING (3.11)
// =====================================================================
function Reporting() {
  const reports = [
    { name: 'Payee Statement', audience: 'payee admin, dept finance, audit', sheets: 9 },
    { name: 'Batch Statement', audience: 'preparer, AP audit', sheets: 10 },
    { name: 'Source Activity', audience: 'department leads', sheets: 7 },
    { name: 'Acknowledgement Aging', audience: 'compliance, audit', sheets: 5 },
    { name: 'HHS POETA Reconciliation', audience: 'HHS finance', sheets: 6 },
    { name: '1099 Eligibility Watch', audience: 'tax, audit', sheets: 4 },
    { name: 'Failed Validation Aging', audience: 'preparer, dev', sheets: 3 },
  ];
  return (
    <div style={{ padding: 28, position: 'relative' }}>
      <div style={{ display: 'flex', gap: 14, marginBottom: 18, alignItems: 'baseline' }}>
        <Badge>DEFAULT · MULTI-SHEET XLSX</Badge>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
          presentation up front · audit detail behind · auditor-reconcilable
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 22 }}>
        <Card tilt={-0.2}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>STANDARD SHEET ORDERING</div>
          {[
            ['1', 'Explanation', 'what this contains, period, run-by'],
            ['2', 'Summary', 'totals, counts, grouped subtotals'],
            ['3', 'Statement Detail', 'presentation-grade — handed to a manager'],
            ['4+', 'Audit Detail', 'raw / semi-raw — substrate behind 2 + 3'],
          ].map(([n, t, d]) => (
            <div key={n} style={{ display: 'grid', gridTemplateColumns: '40px 160px 1fr', padding: '8px 0', borderBottom: '1.5px dashed var(--ink-5)', alignItems: 'baseline', gap: 12 }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>{n}</span>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, fontWeight: 700 }}>{t}</span>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>{d}</span>
            </div>
          ))}
        </Card>

        <Card tilt={0.3}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>CANONICAL REPORTS</div>
          {reports.map((r) => (
            <div key={r.name} style={{ padding: '8px 0', borderBottom: '1.5px dashed var(--ink-5)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-sketch)', fontSize: 13 }}>
                <span style={{ fontWeight: 700 }}>{r.name}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{r.sheets} sheets</span>
              </div>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)' }}>{r.audience}</div>
            </div>
          ))}
        </Card>
      </div>

</div>
  );
}

Object.assign(window, { Vault, SourceCfg, Reporting });
