/* global React */
const { Icon, Badge, Card, Button, MarginNote } = window;

// =====================================================================
// SYSTEM SKETCH — simplified. APIO Core as a single 5-block pipeline
// flanked by inputs (left) and outputs (right), with shared services as
// a thin strip beneath and a single actor row at the very bottom.
// =====================================================================
function UML({ go }) {
  const navigate = go || ((id) => { if (window.goTo) window.goTo(id); });
  const [ackOpen, setAckOpen] = React.useState(false);

  // 5-stage pipeline through APIO Core
  const pipeline = [
    { id: 'inbound', n: 1, label: 'Inbound',    sub: 'parse + validate', glyph: '↓', target: 'ingest' },
    { id: 'req',     n: 2, label: 'Request',    sub: 'one payment',      glyph: '☰', target: 'payment360', primary: true },
    { id: 'batch',   n: 3, label: 'Batch',      sub: 'group · ack',      glyph: '☰', target: 'batch360', primary: true },
    { id: 'fin',     n: 4, label: 'Financials', sub: 'AP review · post', glyph: '↑', target: 'ap360', primary: true },
  ];

  // Shared services that touch every stage
  const services = [
    { id: 'payee',  label: 'Payee 360',  glyph: '☰', target: 'payee360' },
    { id: 'ack',    label: 'Ack engine', glyph: '✓', onClick: () => setAckOpen(true) },
    { id: 'status', label: 'Status',     glyph: '⌕', target: 'status' },
    { id: 'vault',  label: 'Documents',  glyph: '☰', target: 'vault' },
    { id: 'cfg',    label: 'Sources cfg',glyph: '⚙', target: 'sourceCfg' },
  ];

  return (
    <div style={{ padding: '28px 28px 60px', maxWidth: 1180 }}>
      <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: 28 }}>system sketch</h2>
      <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)', marginBottom: 22 }}>
        inputs → APIO pipeline → outputs · shared services below · click any block to open
      </div>

      {/* ============ TOP ROW · INPUTS · PIPELINE · OUTPUTS ============ */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '180px 1fr 180px',
        gap: 14, alignItems: 'stretch',
      }}>
        {/* INPUTS */}
        <SideStack label="INPUTS" tone="dim">
          <SideBox glyph="⌂" title="Source systems" sub="HHS · jury · sheriff · grants"/>
          <SideBox glyph="✎" title="Preparer"        sub="manual req for 502 / cons / JP"/>
        </SideStack>

        {/* PIPELINE */}
        <div style={{
          border: '2px dashed var(--ink-3)', borderRadius: 10,
          padding: '14px 12px 16px',
          background: 'var(--paper-dim)',
          position: 'relative',
        }}>
          <div style={{
            position: 'absolute', top: -10, left: 18,
            background: 'var(--paper)', padding: '0 8px',
            fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.4, color: 'var(--ink-2)',
          }}>APIO CORE · PIPELINE</div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 4,
            marginTop: 6,
          }}>
            {pipeline.map((s, i) => (
              <React.Fragment key={s.id}>
                <PipeBlock step={s} onClick={s.target ? () => navigate(s.target) : undefined}/>
                {i < pipeline.length - 1 && <PipeArrow/>}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* OUTPUTS */}
        <SideStack label="OUTPUTS" tone="dim" align="end">
          <SideBox glyph="⌂" title="Oracle Fusion" sub="AP · PPR · GL"/>
          <SideBox glyph="⌂" title="Bank"          sub="check · ACH · recon"/>
        </SideStack>
      </div>

      {/* ============ SHARED SERVICES STRIP ============ */}
      <div style={{
        marginTop: 18,
        border: '2px solid var(--ink)', borderRadius: 10,
        background: 'var(--paper)',
        boxShadow: 'var(--shadow-sketch)',
        padding: '12px 14px',
      }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.4, color: 'var(--ink-3)', marginBottom: 8 }}>
          SHARED SERVICES · TOUCHES EVERY STAGE
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${services.length}, 1fr)`, gap: 8 }}>
          {services.map((s) => (
            <ServiceChip key={s.id} svc={s} onClick={s.onClick ? s.onClick : (s.target ? () => navigate(s.target) : undefined)}/>
          ))}
        </div>
      </div>

      {/* ============ ACTORS ROW ============ */}
      <div style={{
        marginTop: 18,
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10,
      }}>
        <Actor label="Preparer"   sub="dept · types or imports"/>
        <Actor label="Approver"   sub="dept signer · L1 / L2"/>
        <Actor label="AP clerk"   sub="reviews + posts"/>
        <Actor label="Auditor"    sub="optional review · reporting"/>
      </div>

      {/* ============ LEGEND ============ */}
      <div style={{
        marginTop: 18,
        display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center',
        fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)',
      }}>
        <LegendItem swatch={{ background: 'var(--ink)' }} label="360 view"/>
        <LegendItem swatch={{ background: 'var(--paper)', border: '2px solid var(--ink)' }} label="pipeline stage"/>
        <LegendItem swatch={{ background: 'var(--paper)', border: '2px dashed var(--ink)' }} label="external"/>
        <LegendItem swatch={{ background: 'transparent',  border: '2px dashed var(--ink-3)' }} label="actor"/>
      </div>

      {/* ============ ACKNOWLEDGEMENT MODAL ============ */}
      {ackOpen && <AckModal onClose={() => setAckOpen(false)}/>}
    </div>
  );
}

// =====================================================================
// PipeBlock — one block in the central pipeline.
// =====================================================================
function PipeBlock({ step: s, onClick }) {
  const primary = !!s.primary;
  return (
    <div
      onClick={onClick}
      style={{
        flex: 1,
        minWidth: 0,
        border: '2px solid var(--ink)',
        borderRadius: 8,
        background: primary ? 'var(--ink)' : 'var(--paper)',
        color: primary ? 'var(--paper)' : 'var(--ink)',
        boxShadow: 'var(--shadow-sketch)',
        padding: '12px 12px',
        cursor: onClick ? 'pointer' : 'default',
        display: 'flex', flexDirection: 'column', gap: 4,
        transition: 'transform 100ms ease-out',
      }}
      onMouseEnter={(e) => { if (onClick) e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <span style={{
          width: 22, height: 22, borderRadius: '50%',
          border: '2px solid currentColor',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700,
          flexShrink: 0,
        }}>{s.n}</span>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1.1 }}>{s.label}</span>
      </div>
      <div style={{
        fontFamily: 'var(--font-sketch)', fontSize: 11.5,
        opacity: primary ? 0.78 : 0.7,
        marginLeft: 29, lineHeight: 1.3,
      }}>{s.sub}</div>
    </div>
  );
}

function PipeArrow() {
  return (
    <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--ink-3)', flexShrink: 0 }}>→</span>
  );
}

// =====================================================================
// SideStack — left or right column wrapper
// =====================================================================
function SideStack({ label, children, align }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: align === 'end' ? 'stretch' : 'stretch' }}>
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.4, color: 'var(--ink-3)',
        textAlign: align === 'end' ? 'right' : 'left',
      }}>{label}</div>
      {children}
    </div>
  );
}

function SideBox({ glyph, title, sub }) {
  return (
    <div style={{
      border: '2px dashed var(--ink)', borderRadius: 8,
      background: 'var(--paper)',
      padding: '10px 10px',
      display: 'flex', flexDirection: 'column', gap: 2,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 16 }}>{glyph}</span>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, lineHeight: 1.1 }}>{title}</span>
      </div>
      <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)', lineHeight: 1.25 }}>{sub}</div>
    </div>
  );
}

function ServiceChip({ svc, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        border: '2px solid var(--ink-3)', borderRadius: 6,
        background: 'var(--paper)',
        padding: '8px 10px',
        cursor: onClick ? 'pointer' : 'default',
        display: 'flex', alignItems: 'center', gap: 7,
        transition: 'transform 100ms ease-out',
      }}
      onMouseEnter={(e) => { if (onClick) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.borderColor = 'var(--ink)'; } }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--ink-3)'; }}
    >
      <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, lineHeight: 1 }}>{svc.glyph}</span>
      <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>{svc.label}</span>
    </div>
  );
}

function Actor({ label, sub }) {
  return (
    <div style={{
      border: '2px dashed var(--ink-3)', borderRadius: 999,
      padding: '8px 14px',
      display: 'flex', alignItems: 'center', gap: 10,
      background: 'transparent',
    }}>
      <span style={{
        width: 26, height: 26, borderRadius: '50%',
        border: '2px solid var(--ink-3)',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--ink-3)',
        flexShrink: 0,
      }}>☻</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, lineHeight: 1 }}>{label}</div>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)' }}>{sub}</div>
      </div>
    </div>
  );
}

function LegendItem({ swatch, label }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 3, ...swatch }}/>
      {label}
    </span>
  );
}

// =====================================================================
// AckModal — sample acknowledgement form: checklist + 3 questions +
// verified-by sign-off. Triggered from the "Ack engine" service chip.
// On submit: primary button flips to "Acknowledged" and stays disabled.
// =====================================================================
function AckModal({ onClose }) {
  const [checks, setChecks] = React.useState({
    amount:    true,
    payee:     true,
    gl:        false,
    period:    true,
    supporting:false,
  });
  const [answers, setAnswers] = React.useState({ q1: '', q2: '', q3: '' });
  const [verified, setVerified] = React.useState(false);
  const [acknowledged, setAcknowledged] = React.useState(false);
  const [routed,       setRouted]       = React.useState(false);

  const items = [
    { key: 'amount',     label: 'Amount matches the source document',     hint: 'e.g. invoice total · bond return slip · juror count × per-diem' },
    { key: 'payee',      label: 'Payee name + remit-to verified',          hint: 'W-9 on file · supplier site active in Fusion' },
    { key: 'gl',         label: 'GL combo is active and the right fund',   hint: 'no inactive segments · matches source preset' },
    { key: 'period',     label: 'Period / case ref is correct',            hint: 'no overlap with a prior payment for the same period' },
    { key: 'supporting', label: 'Supporting docs attached or referenced',  hint: 'invoice / order / authorization in the document vault' },
  ];

  const total   = items.length;
  const passed  = items.filter(i => checks[i.key]).length;
  const blocked = items.filter(i => !checks[i.key]);
  const allChecked = passed === total;
  const allAnswered = answers.q1.trim() && answers.q2.trim() && answers.q3.trim();
  const canSubmit = allChecked && allAnswered && verified;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20,
    }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(40,38,32,0.45)' }}/>

      <div style={{
        position: 'relative', zIndex: 1,
        width: 640, maxWidth: '100%', maxHeight: '92vh',
        display: 'flex', flexDirection: 'column',
        background: 'var(--paper)',
        border: '2px solid var(--ink)', borderRadius: 10,
        boxShadow: 'var(--shadow-sketch)',
      }}>
        {/* HEADER */}
        <div style={{
          padding: '14px 18px',
          borderBottom: '2px solid var(--ink)',
          background: 'var(--highlight)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 24 }}>✓</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>ACK ENGINE · SAMPLE FORM</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, lineHeight: 1.05 }}>Acknowledgement</div>
          </div>
          <button onClick={onClose} title="close" style={{
            background: 'var(--paper)', border: '2px solid var(--ink)', borderRadius: 6,
            width: 30, height: 30, cursor: 'pointer',
            fontFamily: 'var(--font-display)', fontSize: 18, lineHeight: 1,
            boxShadow: 'var(--shadow-sketch)',
          }}>×</button>
        </div>

        {/* BODY */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{
            padding: 10,
            border: '1.5px dashed var(--ink-5)', borderRadius: 6,
            background: 'var(--paper-dim)',
            fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5,
          }}>
            Walk the checklist · answer the three questions · sign as verified. Same form is used for dept ack and AP ack — fields shown differ per source.
          </div>

          {/* CHECKLIST */}
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>CHECKLIST</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: passed === total ? 'var(--ink-2)' : 'var(--redline)' }}>
                {passed} of {total} clear
              </span>
            </div>
            <div style={{
              border: '2px solid var(--ink)', borderRadius: 8,
              background: 'var(--paper)',
              padding: '4px 12px',
              boxShadow: 'var(--shadow-sketch)',
            }}>
              {items.map((it, i) => (
                <label key={it.key} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10,
                  padding: '10px 0', cursor: acknowledged ? 'default' : 'pointer',
                  borderBottom: i < items.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
                  opacity: acknowledged ? 0.7 : 1,
                }}>
                  <span style={{
                    width: 22, height: 22, borderRadius: 4,
                    border: '2px solid var(--ink)',
                    background: checks[it.key] ? 'var(--ink)' : 'var(--paper)',
                    color: 'var(--paper)',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700,
                    flexShrink: 0, marginTop: 1,
                  }}>{checks[it.key] ? '✓' : ''}</span>
                  <input type="checkbox" disabled={acknowledged} checked={checks[it.key]} onChange={(e) => setChecks({ ...checks, [it.key]: e.target.checked })} style={{ display: 'none' }}/>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13.5, fontWeight: 700, color: checks[it.key] ? 'var(--ink)' : 'var(--redline)' }}>
                      {it.label}
                    </div>
                    <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11.5, color: 'var(--ink-3)', marginTop: 1 }}>{it.hint}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* QUESTIONS */}
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4, marginBottom: 6 }}>
              QUESTIONS · 3 OF 3
            </div>
            <AckQuestion n={1}
              label="Did you reconcile this payment to the supporting document?"
              placeholder="placeholder · e.g. cross-checked invoice INV-7740 against PO 4421"
              value={answers.q1} onChange={(v) => setAnswers({ ...answers, q1: v })} disabled={acknowledged}/>
            <AckQuestion n={2}
              label="Any exceptions or overrides on this record?"
              placeholder="placeholder · e.g. yellow validation on period · overridden with note"
              value={answers.q2} onChange={(v) => setAnswers({ ...answers, q2: v })} disabled={acknowledged}/>
            <AckQuestion n={3}
              label="Who else reviewed this before you?"
              placeholder="placeholder · e.g. m.harper (L1) · 2026-05-07"
              value={answers.q3} onChange={(v) => setAnswers({ ...answers, q3: v })} disabled={acknowledged}/>
          </div>

          {/* VERIFIED */}
          <label style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 12px',
            border: '2px solid ' + (verified ? 'var(--ink)' : 'var(--ink-5)'),
            borderRadius: 8,
            background: verified ? 'var(--highlight)' : 'var(--paper)',
            cursor: acknowledged ? 'default' : 'pointer',
            boxShadow: verified ? 'var(--shadow-sketch)' : 'none',
            opacity: acknowledged ? 0.85 : 1,
          }}>
            <span style={{
              width: 24, height: 24, borderRadius: 4,
              border: '2px solid var(--ink)',
              background: verified ? 'var(--ink)' : 'var(--paper)',
              color: 'var(--paper)',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700,
              flexShrink: 0,
            }}>{verified ? '✓' : ''}</span>
            <input type="checkbox" disabled={acknowledged} checked={verified} onChange={(e) => setVerified(e.target.checked)} style={{ display: 'none' }}/>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 16 }}>I verify this acknowledgement</div>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11.5, color: 'var(--ink-3)' }}>signed as k.lee · timestamp captured on submit</div>
            </div>
          </label>

          {!acknowledged && blocked.length > 0 && (
            <div style={{
              fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--redline)',
              border: '1.5px dashed var(--redline)', borderRadius: 6,
              padding: '6px 10px',
              background: 'rgba(218,75,75,0.06)',
            }}>
              <b>{blocked.length} item{blocked.length > 1 ? 's' : ''} still open</b> — resolve the checklist or route for someone else to acknowledge.
            </div>
          )}

          {acknowledged && (
            <div style={{
              fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink)',
              border: '2px solid var(--ink)', borderRadius: 8,
              padding: '10px 12px',
              background: 'var(--highlight)',
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>✓</span>
              <div>
                <div><b>Acknowledged</b> · signed as k.lee · 2026-05-07</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)', letterSpacing: 1, marginTop: 2 }}>
                  record written to ack engine · status updated · downstream notified
                </div>
              </div>
            </div>
          )}
          {routed && !acknowledged && (
            <div style={{
              fontFamily: 'var(--font-sketch)', fontSize: 13,
              border: '2px solid var(--ink)', borderRadius: 8,
              padding: '10px 12px',
              background: 'var(--paper-dim)',
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>↗</span>
              <div>
                <div><b>Routed for acknowledgement</b> · sent to next approver in queue</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--ink-3)', letterSpacing: 1, marginTop: 2 }}>
                  email sent · in-app badge raised · k.lee removed as owner
                </div>
              </div>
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
          <span style={{ flex: 1, fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>
            {acknowledged ? 'ack recorded — close when ready'
              : routed ? 'routed — you can still acknowledge if the chk passes'
              : canSubmit ? 'ready to acknowledge'
              : 'checklist · answers · verify required'}
          </span>
          <Button size="md" variant="ghost" disabled={acknowledged || routed} onClick={() => setRouted(true)}>
            <Icon glyph="↗" size={12}/> Route for acknowledgement
          </Button>
          <Button
            size="md"
            variant={acknowledged ? 'ghost' : 'primary'}
            disabled={acknowledged || !canSubmit}
            onClick={() => setAcknowledged(true)}
            style={acknowledged ? {
              background: 'var(--ink)', color: 'var(--paper)',
              borderColor: 'var(--ink)', opacity: 1,
            } : undefined}
          >
            <Icon glyph={acknowledged ? '✓' : '✓'} size={12}/> {acknowledged ? 'Acknowledged' : 'Acknowledge'}
          </Button>
        </div>
      </div>
    </div>
  );
}

function AckQuestion({ n, label, placeholder, value, onChange, disabled }) {
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
        <span style={{
          width: 20, height: 20, borderRadius: '50%',
          border: '2px solid var(--ink)',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700,
          flexShrink: 0,
        }}>{n}</span>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>{label}</span>
      </div>
      <textarea
        value={value}
        readOnly={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={2}
        style={{
          width: '100%', boxSizing: 'border-box',
          fontFamily: 'var(--font-sketch)', fontSize: 13,
          padding: '8px 10px',
          border: '2px solid ' + (disabled ? 'var(--ink-5)' : 'var(--ink)'),
          borderRadius: 6,
          background: disabled ? 'var(--paper-dim)' : 'var(--paper)',
          color: 'var(--ink)',
          resize: 'vertical',
          boxShadow: disabled ? 'none' : 'var(--shadow-sketch)',
        }}
      />
    </div>
  );
}

Object.assign(window, { UML });
