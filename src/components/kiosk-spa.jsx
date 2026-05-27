/* global React */
const { Icon, Badge, Button, FieldPair, ChromeTabBar, ChromeToolbar, ReviewerTitleBlock } = window;
const { kindLabel, kindTone } = window;
const { useState: useStateK } = React;

// STAGE 3 · KIOSK SPA — single-page approval app, NO APIO chrome
//   side-by-side: SUMMARY/DETAILS  |  ATTACHMENTS
// =====================================================================
function KioskSpa({ item, onBack, onSubmit }) {
  // wrap the kiosk SPA in browser chrome so it visibly reads as a separate web app,
  // not part of APIO. address bar + tab title sell that this is a standalone URL.
  const url = `https://apio-ack.dallascounty.gov/acknowledge/${item.id}`;
  const tabTitle = `APIO · acknowledge ${item.id}`;
  const checkList = checksFor(item);
  const [checked, setChecked] = useStateK(() => checkList.map(() => false));
  // reset whenever the item changes
  React.useEffect(() => { setChecked(checkList.map(() => false)); /* eslint-disable-next-line */ }, [item.id]);
  const allDone = checked.length > 0 && checked.every(Boolean);
  const remaining = checked.filter(c => !c).length;
  const toggle = (i) => setChecked(prev => prev.map((v, j) => j === i ? !v : v));
  return (
    <div style={{ minHeight: '100vh', background: '#2c2c2e', padding: '8px 8px 0', display: 'flex', flexDirection: 'column' }}>
      <ChromeTabBar
        tabs={[
          { title: tabTitle },
          { title: 'Inbox · Outlook' },
          { title: 'Dallas County HHS' },
        ]}
        activeIndex={0}
      />
      <ChromeToolbar url={url}/>
      <div style={{ flex: 1, background: 'var(--paper)', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      {/* APIO REVIEWER title block + per-item context strip */}
      <ReviewerTitleBlock
        subtitle="reviewing one acknowledgement request"
        right={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.2, textAlign: 'right' }}>
              signed in · m.tran<br/>
              <span style={{ color: 'var(--ink-4)' }}>HHS audit · via county SSO</span>
            </span>
            <Button size="sm" variant="ghost" onClick={onBack}><Icon glyph="←" size={12}/> back to email</Button>
          </div>
        }
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 32px', borderBottom: '1.5px dashed var(--ink-5)', background: 'var(--paper)' }}>
        <Badge tone={kindTone(item.kind)}>{kindLabel(item.kind)}</Badge>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink-3)' }}>{item.id}</span>
        <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-2)' }}>
          {item.subject.replace(/^Acknowledge /i, '')}
        </span>
      </div>

      {/* SIDE-BY-SIDE BODY */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 0, flex: 1, minHeight: 0 }}>
        {/* LEFT — summary + details + checks */}
        <div style={{ padding: '22px 26px', borderRight: '2px dashed var(--ink-5)', overflow: 'auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 4 }}>SUMMARY</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 30, lineHeight: 1.1 }}>
            {item.subject.replace(/^Acknowledge (batch|payment req|new supplier · ?)/i, '')}
          </div>
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-3)', marginTop: 4 }}>{item.source}</div>

          {/* the request meta */}
          <div style={{ marginTop: 14, padding: 12, border: '2px solid var(--ink)', borderRadius: 6, background: 'var(--paper-dim)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6 }}>THE REQUEST</div>
            <FieldPair label="who"  value={item.requester.name + ' · ' + item.requester.role} dashed/>
            <FieldPair label="why"  value={item.purpose} dashed/>
            <FieldPair label="sent" value={item.sentAt} mono dashed/>
            {item.deadline && <FieldPair label="due" value={item.deadline} mono dashed/>}
          </div>

          {/* type-specific body */}
          <div style={{ marginTop: 14 }}>
            {item.kind === 'BATCH' && <BatchBody item={item}/>}
            {item.kind === 'PAYMENT_REQ' && <PaymentReqBody item={item}/>}
            {item.kind === 'SUPPLIER' && <SupplierBody item={item}/>}
          </div>

          {/* checklist · type-specific */}
          <div style={{ marginTop: 18, padding: 14, border: '2px solid var(--ink)', borderRadius: 6, background: 'var(--paper)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
              <span>CHECKLIST · confirm before you acknowledge</span>
              <span>{checked.filter(Boolean).length}/{checkList.length}</span>
            </div>
            <ApprovalChecks checks={checkList} checked={checked} onToggle={toggle}/>
          </div>

          {/* warnings */}
          <div style={{ marginTop: 14, padding: 10, border: '1.5px solid var(--redline)', background: '#fde7e7', borderRadius: 4 }}>
            <Badge tone="red">WARNING</Badge>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, marginTop: 4 }}>
              {item.kind === 'PAYMENT_REQ'
                ? 'Amount is 1.4× the source mean for this fund. Allowed but unusual — confirm before acknowledging.'
                : item.kind === 'SUPPLIER'
                  ? 'First time we are paying this vendor. Acknowledging here unblocks all future payments.'
                  : 'One payment in this batch was flagged CRITICAL · confirm before transmit.' }
            </div>
          </div>

          {/* CTA — read-only approver: just a yes/no decision, no APIO-internal actions */}
          <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap', alignItems: 'center' }}>
            <Button size="lg" variant="primary" onClick={allDone ? onSubmit : undefined} disabled={!allDone}>
              <Icon glyph="✓" size={14}/> acknowledge
            </Button>
            <Button size="lg" variant="danger"><Icon glyph="✗" size={14}/> decline · flag for k.lee</Button>
            {!allDone && (
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>
                tick {remaining} more {remaining === 1 ? 'box' : 'boxes'} above to enable acknowledge →
              </span>
            )}
          </div>
          <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>
            you cannot edit fields, reassign, or open APIO from here. for changes, decline and the preparer will revise.
          </div>
        </div>

        {/* RIGHT — attachments stack, big enough to actually read */}
        <AttachmentsPane item={item}/>
      </div>
      </div>
    </div>
  );
}

function checksFor(item) {
  const { kind } = item;
  if (kind === 'PAYMENT_REQ') {
    const noun = item.goodsOrService === 'service' ? 'service' : 'good';
    return [
      { q: `Did I (or my team) receive the ${noun}?`,                              hint: item.item + (item.receivedAt ? ' · received ' + item.receivedAt : '') },
      { q: `Was the ${noun} in working order / delivered as described?`,           hint: 'spot-check the attachments on the right' },
      { q: `Did I order or contract this ${noun}?`,                                hint: 'order ref ' + (item.orderRef || '—') + ' · ordered by ' + (item.orderedBy || '—') },
    ];
  }
  if (kind === 'BATCH') {
    return [
      { q: 'I reviewed every payment in this batch.',                               hint: item.count + ' payments · $' + item.amount.toLocaleString() },
      { q: 'Total amount and count match the source documentation.',                hint: 'source: ' + item.source },
      { q: 'No payee in this batch is on hold or unverified.',                      hint: 'attachments to the right list payees' },
    ];
  }
  return [
    { q: 'TIN and legal name match the W-9 on file.',                             hint: 'W-9 attached · TIN ' + item.detail.tin },
    { q: 'Remit-to bank info matches the voided check.',                          hint: item.detail.remit },
    { q: 'OFAC / sanctions screen is clear.',                                     hint: 'auto-screened 2026-05-07 · clear' },
  ];
}

function ApprovalChecks({ checks, checked, onToggle }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {checks.map((c, i) => {
        const on = checked[i];
        return (
          <label key={i} style={{
            display: 'grid', gridTemplateColumns: '22px 1fr', gap: 10,
            padding: '6px 0', alignItems: 'flex-start',
            fontFamily: 'var(--font-sketch)', fontSize: 14, cursor: 'pointer',
            userSelect: 'none',
          }}>
            <input
              type="checkbox"
              checked={on}
              onChange={() => onToggle(i)}
              style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            />
            <span aria-hidden="true" style={{
              width: 20, height: 20,
              border: '2px solid var(--ink)', borderRadius: 3, marginTop: 1,
              background: on ? 'var(--ink)' : 'var(--paper)',
              color: on ? 'var(--paper)' : 'transparent',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1,
              transition: 'background 80ms',
            }}>✓</span>
            <div>
              <div style={{ textDecoration: on ? 'line-through' : 'none', textDecorationThickness: '1.5px', textDecorationColor: 'var(--ink-3)' }}>{c.q}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', marginTop: 2 }}>{c.hint}</div>
            </div>
          </label>
        );
      })}
    </div>
  );
}

function _legacyApprovalChecks_unused() { return null; }

function BatchBody({ item }) {
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6 }}>PAYMENTS IN THIS BATCH</div>
      <div style={{ border: '1.5px dashed var(--ink-5)', borderRadius: 4, overflow: 'hidden' }}>
        {item.contents.map((c, i) => (
          <div key={c.id} style={{ display: 'grid', gridTemplateColumns: '110px 1fr 100px', gap: 10, padding: '8px 12px', borderBottom: i < item.contents.length - 1 ? '1px dashed var(--ink-5)' : 'none', fontFamily: 'var(--font-sketch)', fontSize: 13 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{c.id}</span>
            <div>
              <div style={{ fontWeight: 700 }}>{c.payee}</div>
              <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>{c.fund}</div>
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, textAlign: 'right' }}>${c.amount.toLocaleString()}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 6, fontFamily: 'var(--font-sketch)', fontSize: 13 }}>total · <b>${item.amount.toLocaleString()}</b></div>
    </div>
  );
}

function PaymentReqBody({ item }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px' }}>
      <FieldPair label="payee"     value={item.payee} dashed/>
      <FieldPair label="amount"    value={'$' + item.amount.toLocaleString()} mono dashed/>
      <FieldPair label="item"      value={item.item} dashed/>
      <FieldPair label="received"  value={item.receivedAt} mono dashed/>
      <FieldPair label="ordered by"value={item.orderedBy} dashed/>
      <FieldPair label="order ref" value={item.orderRef} mono dashed/>
    </div>
  );
}

function SupplierBody({ item }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px' }}>
      <FieldPair label="tin"     value={item.detail.tin} mono dashed/>
      <FieldPair label="address" value={item.detail.address} dashed/>
      <FieldPair label="remit"   value={item.detail.remit} mono dashed/>
      <FieldPair label="ofac"    value="✓ cleared 2026-05-07" mono dashed/>
    </div>
  );
}

// RIGHT PANE — attachments rendered as scanned-image-looking blocks
function AttachmentsPane({ item }) {
  const atts = attachmentsFor(item);
  const [active, setActive] = useStateK(0);
  return (
    <div style={{ background: 'var(--paper-dim)', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderBottom: '2px solid var(--ink)', background: 'var(--paper)' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>ATTACHMENTS · {atts.length}</span>
        <div style={{ display: 'flex', gap: 6, marginLeft: 6 }}>
          {atts.map((a, i) => (
            <button key={i} onClick={() => setActive(i)} style={{
              padding: '4px 10px',
              border: '2px ' + (i === active ? 'solid var(--ink)' : 'dashed var(--ink-4)'),
              background: i === active ? 'var(--ink)' : 'var(--paper)',
              color: i === active ? 'var(--paper)' : 'var(--ink)',
              borderRadius: 4, cursor: 'pointer',
              fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 0.8,
            }}>{String(i + 1).padStart(2, '0')} · {a.kind}</button>
          ))}
        </div>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>page 1 of 1</span>
      </div>
      <div style={{ padding: 22, overflow: 'auto', flex: 1 }}>
        <ScannedAttachment att={atts[active]}/>
      </div>
    </div>
  );
}

function attachmentsFor(item) {
  if (item.kind === 'BATCH') return [
    { kind: 'BATCH PDF',  no: item.id + '-cover' },
    { kind: 'SOURCE LIST', no: item.id + '-src' },
    { kind: 'AUTH',       no: item.id + '-auth' },
  ];
  if (item.kind === 'PAYMENT_REQ') return [
    { kind: 'RECEIPT', no: 'R-' + item.id.slice(-3) },
    { kind: 'AUTH',    no: 'A-' + item.id.slice(-3) },
    { kind: 'INVOICE', no: 'INV-' + item.id.slice(-3) },
  ];
  return [
    { kind: 'W-9',         no: 'W9-' + item.id.slice(-3) },
    { kind: 'VOIDED CHK',  no: 'VC-' + item.id.slice(-3) },
    { kind: 'OFAC SCREEN', no: 'OF-' + item.id.slice(-3) },
  ];
}

function ScannedAttachment({ att }) {
  // crude scanned-image look: paper, fuzzy lines, fake table, signature scribble
  const seed = (att.kind + att.no).split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = (i) => ((seed * (i + 7) * 9301 + 49297) % 233280) / 233280;
  const lines = Array.from({ length: 16 }, (_, i) => ({
    w: 30 + rnd(i) * 60,
    o: 0.5 + rnd(i + 30) * 0.4,
    gap: rnd(i + 60) > 0.85,
  }));
  const tilt = ((seed % 7) - 3) * 0.12;
  return (
    <div style={{
      maxWidth: 560, margin: '0 auto',
      padding: 14,
      background: '#ece8dc',
      borderRadius: 4,
      boxShadow: '3px 4px 0 var(--ink-5), 0 0 0 1px var(--ink-4)',
      transform: `rotate(${tilt}deg)`,
      position: 'relative',
    }}>
      {/* tape */}
      <div style={{ position: 'absolute', top: -8, left: '50%', transform: 'translateX(-50%) rotate(-3deg)', width: 70, height: 16, background: 'rgba(244,228,140,0.7)', borderLeft: '1px dashed var(--ink-4)', borderRight: '1px dashed var(--ink-4)' }}/>
      <div style={{ position: 'relative', background: 'linear-gradient(180deg, #fbf8ee 0%, #f4efe0 100%)', border: '1px solid #c8c1a8', padding: '24px 28px 28px', minHeight: 460, filter: 'contrast(0.95)' }}>
        {/* letterhead */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 18 }}>
          <div style={{ width: 56, height: 40, background: 'repeating-linear-gradient(45deg, #6b6655 0 3px, transparent 3px 6px), #9c9684', opacity: 0.55, borderRadius: 2 }}/>
          <div style={{ flex: 1 }}>
            <div style={{ height: 11, width: '60%', background: '#3d3a30', opacity: 0.7, borderRadius: 1, marginBottom: 4 }}/>
            <div style={{ height: 6, width: '40%', background: '#3d3a30', opacity: 0.45, borderRadius: 1, marginBottom: 3 }}/>
            <div style={{ height: 6, width: '32%', background: '#3d3a30', opacity: 0.4, borderRadius: 1 }}/>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-end' }}>
            <div style={{ height: 7, width: 80, background: '#3d3a30', opacity: 0.55 }}/>
            <div style={{ height: 6, width: 60, background: '#3d3a30', opacity: 0.4 }}/>
          </div>
        </div>
        <div style={{ height: 1, background: '#3d3a30', opacity: 0.5, marginBottom: 14 }}/>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {lines.map((l, i) => (
            <React.Fragment key={i}>
              <div style={{ height: 5, width: l.w + '%', background: '#3d3a30', opacity: l.o * 0.6, borderRadius: 1 }}/>
              {l.gap && <div style={{ height: 6 }}/>}
            </React.Fragment>
          ))}
        </div>
        <div style={{ marginTop: 16, padding: 10, border: '1px solid #b3ac95', background: 'rgba(255,255,255,0.35)', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', rowGap: 6, columnGap: 10 }}>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} style={{ height: 5, width: (50 + rnd(i + 90) * 45) + '%', background: '#3d3a30', opacity: 0.45 + rnd(i + 120) * 0.25, borderRadius: 1 }}/>
          ))}
        </div>
        <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ height: 6, width: 90, background: '#3d3a30', opacity: 0.4, marginBottom: 4 }}/>
            <svg width="120" height="26" viewBox="0 0 120 26" style={{ opacity: 0.65 }}>
              <path d="M2 18 q 8 -14 16 -2 t 16 4 q 10 -10 22 -2 t 24 -4 q 10 6 28 2" stroke="#222" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
            </svg>
            <div style={{ height: 1, width: 130, background: '#3d3a30', opacity: 0.5 }}/>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-end' }}>
            <div style={{ height: 8, width: 80, background: '#3d3a30', opacity: 0.55 }}/>
            <div style={{ height: 12, width: 110, background: '#222', opacity: 0.7 }}/>
          </div>
        </div>
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'repeating-linear-gradient(115deg, rgba(0,0,0,0.04) 0 1px, transparent 1px 4px)', mixBlendMode: 'multiply' }}/>
        <div style={{ position: 'absolute', top: 10, right: 10, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', background: 'rgba(255,255,255,0.7)', padding: '2px 6px', border: '1px solid var(--ink-4)', borderRadius: 2, letterSpacing: 1.3 }}>
          {att.kind} · {att.no}
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// DONE
// =====================================================================
function Done({ item, onBack }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ padding: 48, maxWidth: 720, textAlign: 'center' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          width: 80, height: 80, borderRadius: '50%',
          border: '3px solid var(--ink)', background: 'var(--highlight)',
          fontFamily: 'var(--font-display)', fontSize: 50,
          boxShadow: 'var(--shadow-sketch-lg)',
        }}>✓</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 38, marginTop: 18 }}>acknowledged</div>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 15, color: 'var(--ink-3)', marginTop: 6 }}>
          {item.subject} · {item.id}
        </div>
        <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, marginTop: 18 }}>
          The requester ({item.requester.name}) has been notified. You can close this tab.
        </div>
        <div style={{ marginTop: 26, display: 'flex', gap: 10, justifyContent: 'center' }}>
          <Button size="lg" variant="primary" onClick={onBack}><Icon glyph="←" size={14}/> back to inbox</Button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { KioskSpa, Done });
