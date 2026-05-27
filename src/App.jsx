/* global React */
const { Sidebar, TopBar, GlobalNav, Springboard, FlowDiagram, Payment360, Batch360, Payee360,
        Kiosk, Ingest, Post, Status, Validation, AckConfig, Vault, SourceCfg, Reporting,
        Button, Icon, Badge,
        TweaksPanel, useTweaks, TweakSection, TweakRadio, TweakToggle, TweakSlider, TweakColor } = window;
const { useState } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "fidelity": "sketch",
  "annotations": "heavy",
  "paymentLayout": "left",
  "density": "regular",
  "showRedlines": true,
  "showTodos": true,
  "paperTone": "warm"
}/*EDITMODE-END*/;

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [page, setPage] = useState('springboard');
  const [pickedPayee, setPickedPayee] = useState(null);
  const [pickedBatch, setPickedBatch] = useState(null);
  const [dept, setDept] = useState('sheriff');

  React.useEffect(() => { window.__dept = dept; }, [dept]);

  const navigate = (id) => { setPage(id); };
  const goPayee = (id) => { setPickedPayee(id); setPage('payee360'); };
  const goBatch = (id) => { setPickedBatch(id); setPage('batch360'); };
  const goPmt = (id) => { setPage('payment360'); /* picking is handled inside Payment360 by user click for now */ };

  const headers = {
    springboard: { title: 'springboard', breadcrumb: ['home'], note: '1.8 — APIO Core + sister apps' },
    flow:        { title: 'end-to-end flow', breadcrumb: ['home', 'flow'], note: '§1.9 · one transaction' },
    payee360:    { title: 'payee 360',   breadcrumb: ['home', '3.1'], note: 'view-primary · edit secondary' },
    payment360:  { title: 'payment req 360', breadcrumb: ['home', '3.2'], note: 'view-primary · edit secondary' },
    batch360:    { title: 'batch 360',   breadcrumb: ['home', '3.5'], note: 'group · view · edit · transmit' },
    ingest:      { title: 'inbound interface', breadcrumb: ['home', '3.0'], note: 'system-fed sources' },
    post:        { title: 'AP interface',     breadcrumb: ['home', '3.10'], note: 'integration to Fusion · action: Post' },
    status:      { title: 'status tracker',   breadcrumb: ['home', '3.7'], note: 'visibility, embedded into 360s' },
    validation:  { title: 'validation engine', breadcrumb: ['home', '3.8'], note: 'data-driven, severity-tiered' },
    ack:         { title: 'acknowledgements (config)', breadcrumb: ['home', '3.4'], note: 'flat · v0.8' },
    vault:       { title: 'document vault',   breadcrumb: ['home', '3.6'], note: 'tagged storage' },
    sourceCfg:   { title: 'source configuration', breadcrumb: ['home', '3.9'], note: 'data-driven knobs' },
    reporting:   { title: 'reporting & extract', breadcrumb: ['home', '3.11'], note: 'multi-sheet xlsx default' },
    kiosk:       { title: 'email ack flow', breadcrumb: ['sister app'], note: 'email → SSO → approve' },
  };

  let body;
  if (page === 'springboard') body = <Springboard go={navigate}/>;
  else if (page === 'flow') body = <FlowDiagram go={navigate}/>;
  else if (page === 'payment360') body = <Payment360 goPayee={goPayee} goBatch={goBatch} dept={dept}/>;
  else if (page === 'batch360') body = <Batch360 pickedId={pickedBatch} onPickedConsumed={() => setPickedBatch(null)} goPmt={goPmt} dept={dept}/>;
  else if (page === 'payee360') body = <Payee360 pickedId={pickedPayee} onPickedConsumed={() => setPickedPayee(null)} dept={dept}/>;
  else if (page === 'kiosk') body = <Kiosk/>;
  else if (page === 'ingest') body = <Ingest/>;
  else if (page === 'post') body = <Post/>;
  else if (page === 'status') body = <Status/>;
  else if (page === 'validation') body = <Validation/>;
  else if (page === 'ack') body = <AckConfig/>;
  else if (page === 'vault') body = <Vault/>;
  else if (page === 'sourceCfg') body = <SourceCfg/>;
  else if (page === 'reporting') body = <Reporting/>;

  // Render exactly one shell tree per page, but ALWAYS render TweaksRoot
  // once at the top level — putting it inside conditional branches causes
  // it to unmount/remount on navigation, which breaks the host toggle.
  let shell;
  if (page === 'springboard') {
    shell = <Springboard go={navigate}/>;
  } else if (page === 'kiosk') {
    // bare — no APIO chrome. this is Outlook + the kiosk SPA, not part of APIO.
    shell = (
      <div style={{ minHeight: '100vh', background: 'var(--paper)' }} data-screen-label="email-ack">
        <main style={{ minHeight: '100vh', overflow: 'auto' }}>
          {body}
        </main>
      </div>
    );
  } else {
    shell = (
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--paper)' }}>
        <GlobalNav onHome={() => navigate('springboard')} page={page}/>
        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
          <Sidebar active={page} onNavigate={navigate} dept={dept} onDept={setDept}/>
          <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }} data-screen-label={page}>
            <TopBar
              {...headers[page]}
              actions={page === 'payment360' ? <>
                <Button size="sm" variant="ghost"><Icon glyph="↓" size={12}/> export</Button>
                <Button size="sm" variant="primary"><Icon glyph="+" size={12}/> new payment</Button>
              </> : null}
            />
            <div style={{ flex: 1, overflow: 'auto' }}>{body}</div>
          </main>
        </div>
      </div>
    );
  }

  return <>
    {shell}
    <TweaksRoot t={t} setTweak={setTweak}/>
  </>;
}

function TweaksRoot({ t, setTweak }) {
  // apply tweaks via document.documentElement style
  React.useEffect(() => {
    const root = document.documentElement;
    if (t.paperTone === 'cool') {
      root.style.setProperty('--paper', '#f7f8fb');
      root.style.setProperty('--paper-dim', '#eef0f5');
    } else if (t.paperTone === 'gridpaper') {
      root.style.setProperty('--paper', '#fbfaf6');
      root.style.setProperty('--paper-dim', '#f3f1ea');
      document.body.style.backgroundImage = 'var(--grid-paper)';
    } else {
      root.style.setProperty('--paper', '#fbfaf6');
      root.style.setProperty('--paper-dim', '#f3f1ea');
      document.body.style.backgroundImage = '';
    }
    if (t.fidelity === 'tidy') {
      root.style.setProperty('--font-sketch', '"Inter", system-ui, sans-serif');
      root.style.setProperty('--font-display', '"Caveat", cursive');
    } else {
      root.style.setProperty('--font-sketch', '"Comic Sans MS", "Comic Neue", "Chalkboard SE", system-ui, sans-serif');
      root.style.setProperty('--font-display', '"Caveat", "Comic Sans MS", "Comic Neue", cursive');
    }
    // density
    const dens = t.density === 'compact' ? 0.85 : t.density === 'comfy' ? 1.15 : 1;
    root.style.setProperty('--space-3', (12 * dens) + 'px');
    root.style.setProperty('--space-4', (16 * dens) + 'px');
    root.style.setProperty('--space-5', (24 * dens) + 'px');
    // toggle annotations visibility via CSS
    let s = document.getElementById('twk-overrides');
    if (!s) { s = document.createElement('style'); s.id = 'twk-overrides'; document.head.appendChild(s); }
    const hideAnn = t.annotations === 'none';
    const lightAnn = t.annotations === 'light';
    s.textContent = `
      ${hideAnn ? '.margin-note, [data-redline], [data-todo] { display: none !important; }' : ''}
      ${lightAnn ? '.margin-note:nth-of-type(n+2) { display: none !important; }' : ''}
      ${!t.showRedlines ? '[data-redline] { display: none !important; }' : ''}
      ${!t.showTodos ? '[data-todo] { display: none !important; }' : ''}
    `;
  }, [t]);

  // expose paymentLayout globally so Payment360 detail can read it as default
  React.useEffect(() => { window.__tweakPaymentLayout = t.paymentLayout; }, [t.paymentLayout]);

  return (
    <TweaksPanel title="Tweaks">
      <TweakSection label="Fidelity"/>
      <TweakRadio label="Hand" value={t.fidelity} options={['sketch','tidy']} onChange={(v) => setTweak('fidelity', v)}/>
      <TweakRadio label="Paper" value={t.paperTone} options={['warm','cool','gridpaper']} onChange={(v) => setTweak('paperTone', v)}/>
      <TweakRadio label="Density" value={t.density} options={['compact','regular','comfy']} onChange={(v) => setTweak('density', v)}/>

      <TweakSection label="Annotations"/>
      <TweakRadio label="Volume" value={t.annotations} options={['heavy','light','none']} onChange={(v) => setTweak('annotations', v)}/>
      <TweakToggle label="Show redlines" value={t.showRedlines} onChange={(v) => setTweak('showRedlines', v)}/>
      <TweakToggle label="Show TODOs" value={t.showTodos} onChange={(v) => setTweak('showTodos', v)}/>

      <TweakSection label="Payment Req 360"/>
      <TweakRadio label="Layout" value={t.paymentLayout} options={['left','right','stacked','tabs']} onChange={(v) => setTweak('paymentLayout', v)}/>
    </TweaksPanel>
  );
}

window.App = App;
