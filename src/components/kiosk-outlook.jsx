/* global React */
const { Badge } = window;
const { kindLabel, kindTone } = window;

// STAGE 1 + 2 · OUTLOOK SHELL — looks like Outlook web
// =====================================================================
function Outlook({ ackItems, otherMail, openItem, openOther, onOpenAck, onOpenOther, onClickOgLink }) {
  // unified inbox list, ack items first
  const merged = [
    ...ackItems.map(a => ({ kind: 'ack', a, when: a.sentAt.split(' ')[1], sortKey: a.sentAt })),
    ...otherMail.map(o => ({ kind: 'other', o, when: o.when, sortKey: o.when })),
  ];

  return (
    <div style={{
      fontFamily: 'Segoe UI, -apple-system, system-ui, sans-serif',
      color: '#242424',
      background: '#faf9f8',
      minHeight: '100vh',
      display: 'grid',
      gridTemplateRows: '48px 1fr',
    }}>
      {/* top app bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 18,
        padding: '0 18px',
        background: '#0078d4', color: 'white',
        borderBottom: '1px solid #005a9e',
      }}>
        <span style={{ display: 'inline-flex', width: 22, height: 22, borderRadius: 3, background: 'white', color: '#0078d4', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>O</span>
        <span style={{ fontSize: 14, fontWeight: 600 }}>Outlook</span>
        <input placeholder="Search"
          style={{ flex: 1, maxWidth: 520, padding: '6px 12px', borderRadius: 4, border: 'none', fontSize: 13, marginLeft: 12 }}/>
        <span style={{ marginLeft: 'auto', fontSize: 13 }}>m.tran@dallascounty.gov</span>
        <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#a9a4f1', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#1a1a1a', fontWeight: 700 }}>MT</span>
      </div>

      {/* 3-pane layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '210px 380px 1fr', minHeight: 0 }}>
        {/* folders */}
        <div style={{ background: '#faf9f8', borderRight: '1px solid #edebe9', padding: '12px 8px', fontSize: 13 }}>
          <button style={{ width: '100%', textAlign: 'left', padding: '6px 10px', background: '#0078d4', color: 'white', border: 'none', borderRadius: 3, fontWeight: 600, marginBottom: 12, cursor: 'pointer' }}>+ New mail</button>
          {[
            { name: 'Inbox',   count: ackItems.length + otherMail.filter(m => !m.read).length, active: true },
            { name: 'Drafts',  count: 2 },
            { name: 'Sent',    count: 0 },
            { name: 'Deleted', count: 41 },
            { name: 'Junk',    count: 0 },
            { name: 'Archive', count: 0 },
          ].map((f) => (
            <div key={f.name} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '6px 10px',
              background: f.active ? '#deecf9' : 'transparent',
              borderRadius: 3, cursor: 'pointer',
              fontWeight: f.active ? 600 : 400,
            }}>
              <span>{f.name}</span>
              {f.count > 0 && <span style={{ color: '#605e5c', fontSize: 12 }}>{f.count}</span>}
            </div>
          ))}
          <div style={{ marginTop: 18, fontSize: 11, color: '#605e5c', letterSpacing: 0.5, padding: '0 10px' }}>FOLDERS</div>
          {['APIO acks', 'Vendors', 'Personal'].map(f => (
            <div key={f} style={{ padding: '6px 10px', cursor: 'pointer', color: '#323130' }}>{f}</div>
          ))}
        </div>

        {/* message list */}
        <div style={{ background: 'white', borderRight: '1px solid #edebe9', overflow: 'auto' }}>
          <div style={{ padding: '10px 14px', borderBottom: '1px solid #edebe9', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>Inbox</span>
            <span style={{ fontSize: 12, color: '#605e5c' }}>· Filter: All</span>
            <span style={{ marginLeft: 'auto', fontSize: 12, color: '#605e5c' }}>By: Date ↓</span>
          </div>
          {merged.map((m, i) => {
            const id = m.kind === 'ack' ? m.a.id : ('other-' + i);
            const active = m.kind === 'ack'
              ? (openItem && openItem.id === m.a.id)
              : (openOther && openOther === m.o);
            const unread = m.kind === 'ack' || (m.o && !m.o.read);
            return (
              <div key={id}
                onClick={() => m.kind === 'ack' ? onOpenAck(m.a) : onOpenOther(m.o)}
                style={{
                  padding: '10px 14px',
                  borderBottom: '1px solid #f3f2f1',
                  borderLeft: active ? '3px solid #0078d4' : '3px solid transparent',
                  background: active ? '#eff6fc' : 'white',
                  cursor: 'pointer',
                  display: 'flex', gap: 10,
                }}>
                <span style={{
                  width: 30, height: 30, borderRadius: '50%',
                  background: m.kind === 'ack' ? '#fef3a3' : '#cbe6fb',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700, color: '#1a1a1a', flexShrink: 0,
                }}>{m.kind === 'ack' ? 'AP' : (m.o.from || '').slice(0, 2).toUpperCase()}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: unread ? 700 : 500, color: unread ? '#0078d4' : '#1a1a1a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.kind === 'ack' ? 'APIO · finance' : m.o.from}
                    </span>
                    <span style={{ fontSize: 11, color: '#605e5c', flexShrink: 0 }}>{m.when}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: unread ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.kind === 'ack' ? m.a.subject : m.o.subject}
                  </div>
                  <div style={{ fontSize: 12, color: '#605e5c', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.kind === 'ack'
                      ? `Action required — review and acknowledge. (${kindLabel(m.a.kind).toLowerCase()})`
                      : (m.o.body || '').slice(0, 80) }
                  </div>
                  {m.kind === 'ack' && (
                    <div style={{ marginTop: 4, display: 'flex', gap: 4 }}>
                      <span style={{ fontSize: 10, padding: '1px 6px', background: '#fef3a3', borderRadius: 2, fontWeight: 600 }}>{kindLabel(m.a.kind)}</span>
                      <span style={{ fontSize: 10, padding: '1px 6px', background: '#deecf9', borderRadius: 2 }}>Action req</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* reading pane */}
        <div style={{ background: 'white', overflow: 'auto', padding: 0 }}>
          {openItem
            ? <ReadingPane item={openItem} onClickOgLink={onClickOgLink}/>
            : openOther
              ? <PlainReadingPane mail={openOther}/>
              : <EmptyReadingPane/>
          }
        </div>
      </div>
    </div>
  );
}

function EmptyReadingPane() {
  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#605e5c', fontSize: 14, padding: 40, textAlign: 'center' }}>
      <div>
        <div style={{ fontSize: 38, marginBottom: 8 }}>✉</div>
        Select an item to read.<br/>
        <span style={{ fontSize: 12 }}>The <b>APIO · finance</b> messages with the yellow APIO badge are the ones requiring acknowledgement.</span>
      </div>
    </div>
  );
}

function PlainReadingPane({ mail }) {
  return (
    <div style={{ padding: 22, fontSize: 14, color: '#242424' }}>
      <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>{mail.subject}</div>
      <div style={{ fontSize: 12, color: '#605e5c', marginBottom: 16 }}>{mail.from} · {mail.when}</div>
      <div style={{ lineHeight: 1.55 }}>{mail.body}</div>
    </div>
  );
}

// STAGE 2 — reading pane for the ack email
function ReadingPane({ item, onClickOgLink }) {
  const r = item.requester;
  return (
    <div style={{ padding: '20px 28px 32px', maxWidth: 760, color: '#242424' }}>
      <div style={{ fontSize: 22, fontWeight: 600, marginBottom: 10 }}>{item.subject}</div>

      {/* envelope chips */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 14, borderBottom: '1px solid #edebe9' }}>
        <span style={{ width: 36, height: 36, borderRadius: '50%', background: '#fef3a3', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>AP</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13 }}><b>APIO · finance</b> &lt;noreply@apio.dallascounty.gov&gt;</div>
          <div style={{ fontSize: 12, color: '#605e5c' }}>To: ack-recipients · {r.name} requested</div>
        </div>
        <span style={{ fontSize: 12, color: '#605e5c' }}>{item.sentAt}</span>
        <button style={{ padding: '6px 10px', border: '1px solid #d2d0ce', background: 'white', borderRadius: 3, fontSize: 12, cursor: 'pointer' }}>↩ Reply</button>
      </div>

      {/* email body — prose */}
      <div style={{ marginTop: 18, fontSize: 14, lineHeight: 1.6 }}>
        <p style={{ margin: '0 0 12px' }}>Hi M.,</p>
        <p style={{ margin: '0 0 12px' }}>
          <b>{r.name}</b> ({r.role}) is requesting your acknowledgement for the following.
          Anyone on the recipient list may acknowledge — <b>first click wins</b>.
        </p>

        {/* SUMMARY — what they're acknowledging */}
        <Summary item={item}/>

        {item.deadline && (
          <p style={{ margin: '14px 0 12px' }}>
            Please review by <b style={{ background: '#fef3a3', padding: '0 4px' }}>{item.deadline}</b>.
            After that, the request stalls and we will re-send.
          </p>
        )}

        {/* OG LINK CARD — the "graphic preview" of the kiosk link */}
        <div style={{ margin: '20px 0 14px' }}>
          <div style={{ fontSize: 12, color: '#0078d4', marginBottom: 6, wordBreak: 'break-all' }}>
            https://apio-ack.dallascounty.gov/acknowledge/{item.id}
          </div>
          <button onClick={onClickOgLink} style={{
            display: 'block', width: '100%', maxWidth: 560,
            border: '1px solid #d2d0ce', borderRadius: 6, overflow: 'hidden',
            background: 'white', cursor: 'pointer', textAlign: 'left', padding: 0,
          }}>
            <OgGraphic item={item}/>
            <div style={{ padding: '12px 14px', borderTop: '1px solid #edebe9' }}>
              <div style={{ fontSize: 11, color: '#605e5c', textTransform: 'uppercase', letterSpacing: 0.6 }}>apio-ack.dallascounty.gov</div>
              <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>Acknowledge {kindLabel(item.kind).toLowerCase()} · {item.id}</div>
              <div style={{ fontSize: 12, color: '#605e5c', marginTop: 2 }}>
                Read-only review · SSO via Dallas County Identity · click to see attachments and acknowledge or decline.
              </div>
            </div>
          </button>
        </div>

        <p style={{ margin: '10px 0', fontSize: 13 }}>
          You can also <a style={{ color: '#0078d4' }} onClick={onClickOgLink} href="#">open the acknowledgement page →</a>.
        </p>

        <p style={{ margin: '20px 0 0', fontSize: 12, color: '#605e5c', borderTop: '1px solid #edebe9', paddingTop: 12 }}>
          — APIO finance ext-4400 · ref #{item.id}<br/>
          You are receiving this because you are on the acknowledgement recipient list for {item.source}.
        </p>
      </div>
    </div>
  );
}

function Summary({ item }) {
  const wrap = {
    margin: '8px 0',
    padding: '12px 14px',
    borderLeft: '3px solid #0078d4',
    background: '#f3f9fd',
    fontSize: 13, lineHeight: 1.6,
    borderRadius: 2,
  };
  if (item.kind === 'BATCH') return (
    <div style={wrap}>
      <div style={{ fontSize: 11, color: '#605e5c', letterSpacing: 0.5, marginBottom: 4 }}>WHAT YOU'RE ACKNOWLEDGING</div>
      <div><b>Batch</b> · {item.subject.replace(/^Acknowledge batch /, '')}</div>
      <div>Source: {item.source} · {item.count} payments · <b>${item.amount.toLocaleString()}</b> total</div>
      <div>Purpose: {item.purpose}</div>
      <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
        {item.contents.map(c => <li key={c.id}>{c.id} · {c.payee} · ${c.amount.toLocaleString()} · {c.fund}</li>)}
      </ul>
    </div>
  );
  if (item.kind === 'PAYMENT_REQ') return (
    <div style={wrap}>
      <div style={{ fontSize: 11, color: '#605e5c', letterSpacing: 0.5, marginBottom: 4 }}>WHAT YOU'RE ACKNOWLEDGING</div>
      <div><b>Payment request</b> · {item.subject.replace(/^Acknowledge payment req /, '')}</div>
      <div>Payee: <b>{item.payee}</b> · Amount: <b>${item.amount.toLocaleString()}</b></div>
      <div>Item: {item.item}</div>
      <div>Fund: {item.source} · Purpose: {item.purpose}</div>
    </div>
  );
  return (
    <div style={wrap}>
      <div style={{ fontSize: 11, color: '#605e5c', letterSpacing: 0.5, marginBottom: 4 }}>WHAT YOU'RE ACKNOWLEDGING</div>
      <div><b>New supplier</b> · {item.subject.replace(/^Acknowledge new supplier · /, '')}</div>
      <div>TIN {item.detail.tin} · {item.detail.address}</div>
      <div>Remit: {item.detail.remit}</div>
    </div>
  );
}

// the OG-card "image" — a tiny illustrated preview, not a real screenshot
function OgGraphic({ item }) {
  const tone = kindTone(item.kind);
  const bg = tone === 'red' ? '#f3d3d1' : tone === 'hl' ? '#fde58a' : '#1a1a1a';
  const fg = tone === 'ink' ? '#fbfaf6' : '#1a1a1a';
  return (
    <div style={{ height: 168, background: bg, color: fg, position: 'relative', padding: 22, fontFamily: '"Comic Sans MS", "Comic Neue", sans-serif' }}>
      <div style={{ fontSize: 11, letterSpacing: 1.5, opacity: 0.7 }}>APIO · ACKNOWLEDGEMENT KIOSK</div>
      <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>
        {kindLabel(item.kind)} · {item.id}
      </div>
      <div style={{ fontSize: 14, marginTop: 6, opacity: 0.85 }}>
        {item.amount != null ? '$' + item.amount.toLocaleString() : item.detail?.tin || ''}
        {item.count ? ' · ' + item.count + ' payments' : ''}
      </div>
      <div style={{ position: 'absolute', right: 18, bottom: 14, padding: '8px 14px', border: '2px solid ' + fg, borderRadius: 4, fontSize: 14, fontWeight: 700 }}>
        ✓ acknowledge →
      </div>
      <div style={{ position: 'absolute', right: 18, top: 16, fontSize: 11, opacity: 0.6, letterSpacing: 1 }}>SSO</div>
    </div>
  );
}


Object.assign(window, { Outlook });
