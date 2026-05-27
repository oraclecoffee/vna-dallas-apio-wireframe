/* global React */
const { Icon, Badge, Button, FieldPair, ChromeTabBar, ChromeToolbar } = window;
const { useState: useStateK } = React;

// EMAIL ACK FLOW — NOT part of APIO.
//   stage 1   OUTLOOK INBOX     (real email client, ack email is one of many)
//   stage 2   OUTLOOK READ      (read the ack email · OG link preview card)
//   stage 3   KIOSK SPA         (single-page approval app · summary | attachments)
//   stage 4   DONE
// =====================================================================

const ACK_ITEMS = [
  {
    id: 'ack-771',
    kind: 'BATCH',
    subject: 'Acknowledge batch B-3041 · 505B + DA-SEZ',
    requester: { name: 'k.lee', role: 'HHS preparer', email: 'k.lee@dallascounty.gov' },
    sentAt: '2026-05-06 14:22',
    amount: 9550, count: 2, source: 'Sheriff + DA',
    purpose: 'release seized funds + bond refunds',
    deadline: '2026-05-08 17:00',
    contents: [
      { id: 'PMT-50412', payee: 'Lone Star Bail Bonds', amount: 1500, fund: '505B Sheriff' },
      { id: 'PMT-50418', payee: 'Lopez, Maria',         amount: 8050, fund: 'DA Special Evidence Z' },
    ],
  },
  {
    id: 'ack-768',
    kind: 'PAYMENT_REQ',
    subject: 'Acknowledge payment req PMT-50412 · $1,500',
    requester: { name: 'k.lee', role: 'HHS preparer', email: 'k.lee@dallascounty.gov' },
    sentAt: '2026-05-06 13:40',
    amount: 1500, source: '505B Sheriff',
    purpose: 'bond refund — case 24-CR-1188',
    payee: 'Lone Star Bail Bonds',
    goodsOrService: 'good',
    item: '1× surety bond release (case 24-CR-1188)',
    receivedAt: '2026-05-04', orderedBy: 'k.lee', orderRef: 'AUTH-50412',
  },
  {
    id: 'ack-770',
    kind: 'SUPPLIER',
    subject: 'Acknowledge new supplier · Trinity Press Co.',
    requester: { name: 'auto · ingest', role: 'AIS feed', email: 'noreply@apio.dallascounty.gov' },
    sentAt: '2026-05-07 09:11',
    source: 'Special Funds 12',
    purpose: 'first payment to this vendor — needs acknowledgement before any payments transmit',
    detail: { tin: '74-***0009', address: '418 N Beckley Ave, Dallas TX', remit: 'ACH · Frost Bank · ***4421' },
  },
];

// non-ack emails to make the inbox feel real
const OTHER_MAIL = [
  { from: 'IT helpdesk',         subject: 'Mailbox quota at 87%',                          when: '14:55', read: false, body: 'Heads up — your mailbox is at 87% of quota. Archive or delete to free space.' },
  { from: 'Cynthia Park',        subject: 'Re: Q3 close calendar',                          when: '11:04', read: true,  body: 'Thanks — pencilling those dates in. I\'ll forward to the GL team.' },
  { from: 'Microsoft Teams',     subject: 'You missed a call from k.lee',                   when: '09:31', read: true,  body: 'k.lee tried to reach you at 9:18 AM.' },
  { from: 'Dallas County HR',    subject: 'Annual benefits enrollment opens Monday',        when: 'Wed',   read: true,  body: 'Reminder: annual benefits enrollment window opens Monday and runs for two weeks.' },
  { from: 'Calendar',            subject: 'Decline: AP review (recurring)',                 when: 'Wed',   read: true,  body: 'Roberto Ortiz declined the recurring AP review.' },
  { from: 'Wells Fargo Ops',     subject: 'Positive-pay file uploaded for 2026-05-05',      when: 'Tue',   read: true,  body: 'Positive-pay file received and processed without exception.' },
];

function kindLabel(k) { return k === 'PAYMENT_REQ' ? 'PAYMENT REQ' : k; }
function kindTone(k)  { return k === 'BATCH' ? 'ink' : k === 'SUPPLIER' ? 'red' : 'hl'; }

function Kiosk() {
  const [stage, setStage] = useStateK('inbox'); // inbox | read | login | spa | sso | done
  const [item, setItem]   = useStateK(null);
  const [openOther, setOpenOther] = useStateK(null);

  const openAck = (it) => { setItem(it); setOpenOther(null); setStage('read'); };
  const goLogin = ()   => setStage('login');

  if (stage === 'login' && item) return <KioskLogin item={item} onCancel={() => setStage('read')} onSignedIn={() => setStage('spa')}/>;
  if (stage === 'sso'  && item)  return <SsoStep item={item} onCancel={() => setStage('spa')} onAuthed={() => setStage('done')}/>;
  if (stage === 'spa'  && item)  return <KioskSpa item={item} onBack={() => setStage('read')} onSubmit={() => setStage('sso')}/>;
  if (stage === 'done' && item)  return <Done item={item} onBack={() => { setItem(null); setStage('inbox'); }}/>;

  return (
    <Outlook
      ackItems={ACK_ITEMS}
      otherMail={OTHER_MAIL}
      openItem={item}
      openOther={openOther}
      onOpenAck={openAck}
      onOpenOther={(o) => { setOpenOther(o); setItem(null); }}
      onClickOgLink={goLogin}
    />
  );
}


Object.assign(window, { Kiosk, kindLabel, kindTone });
