/* global React */
const { ChromeTabBar, ChromeToolbar } = window;
const { useState: useStateK } = React;

// SSO STEP — Microsoft-style step-up auth before recording acknowledgement.
// =====================================================================
function SsoStep({ item, onCancel, onAuthed }) {
  const [step, setStep] = useStateK('pwd');
  const [pwd, setPwd] = useStateK('');
  const code = React.useMemo(() => 10 + (item.id.charCodeAt(item.id.length - 1) % 80), [item.id]);
  React.useEffect(() => {
    if (step === 'verifying') { const t = setTimeout(onAuthed, 1100); return () => clearTimeout(t); }
  }, [step, onAuthed]);
  const url = step === 'verifying'
    ? `https://apio-ack.dallascounty.gov/acknowledge/${item.id}/finalize`
    : `https://login.microsoftonline.com/dallascounty.gov/...&action=acknowledge&id=${item.id}`;
  return (
    <div style={{ minHeight: '100vh', background: '#2c2c2e', padding: '8px 8px 0', display: 'flex', flexDirection: 'column' }}>
      <ChromeTabBar tabs={[{ title: step === 'verifying' ? `APIO · acknowledge ${item.id}` : 'Sign in to your account' }, { title: 'Inbox · Outlook' }]} activeIndex={0}/>
      <ChromeToolbar url={url}/>
      <div style={{ flex: 1, background: '#fff', overflow: 'auto', display: 'flex', justifyContent: 'center', padding: '60px 20px' }}>
        <div style={{ width: 440, background: 'white', boxShadow: '0 2px 6px rgba(0,0,0,0.2)', padding: '44px 44px 32px', fontFamily: 'Segoe UI, system-ui, sans-serif', color: '#1b1b1b' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 }}>
            <svg width="20" height="20" viewBox="0 0 20 20"><rect x="0" y="0" width="9" height="9" fill="#f25022"/><rect x="11" y="0" width="9" height="9" fill="#7fba00"/><rect x="0" y="11" width="9" height="9" fill="#00a4ef"/><rect x="11" y="11" width="9" height="9" fill="#ffb900"/></svg>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Microsoft</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', border: '1px solid #e1dfdd', marginBottom: 20, background: '#faf9f8' }}>
            <span style={{ width: 28, height: 28, background: '#0a3d62', color: 'white', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12 }}>DC</span>
            <div style={{ fontSize: 12 }}><div style={{ fontWeight: 600 }}>Dallas County · Identity</div><div style={{ color: '#605e5c' }}>Confirming a financial action in APIO</div></div>
          </div>
          {step === 'pwd' && <PwdStep item={item} pwd={pwd} setPwd={setPwd} onCancel={onCancel} onSubmit={() => { if (pwd.length >= 1) setStep('push'); }}/>}
          {step === 'push' && <PushStep item={item} code={code} onApprove={() => setStep('verifying')} onDeny={onCancel}/>}
          {step === 'verifying' && <VerifyingStep/>}
        </div>
      </div>
    </div>
  );
}

function PwdStep({ item, pwd, setPwd, onCancel, onSubmit }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', border: '1px solid #d2d0ce', marginBottom: 22, fontSize: 13, width: 'fit-content' }}>
        <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#a9a4f1', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>MT</span>
        m.tran@dallascounty.gov
      </div>
      <div style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Enter password</div>
      <div style={{ fontSize: 13, marginBottom: 14 }}>Confirm it's you before APIO records the acknowledgement of <b>{item.id}</b>.</div>
      <input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} placeholder="Password" autoFocus
        style={{ width: '100%', padding: '8px 10px', border: '1px solid #605e5c', fontSize: 14, fontFamily: 'inherit', boxSizing: 'border-box' }}/>
      <a style={{ fontSize: 13, color: '#0067b8', cursor: 'pointer', display: 'inline-block', marginTop: 6 }}>Forgot my password</a>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 28 }}>
        <button type="button" onClick={onCancel} style={msBtnSecondary}>Cancel</button>
        <button type="submit" disabled={pwd.length < 1} style={{ ...msBtnPrimary, opacity: pwd.length < 1 ? 0.5 : 1 }}>Sign in</button>
      </div>
    </form>
  );
}

function PushStep({ item, code, onApprove, onDeny }) {
  return (
    <div>
      <div style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Approve sign-in request</div>
      <div style={{ fontSize: 13, marginBottom: 18 }}>Open <b>Microsoft Authenticator</b> and enter the number shown. APIO will then record your acknowledgement of <b>{item.id}</b>.</div>
      <div style={{ margin: '0 auto 18px', width: 'fit-content', padding: '14px 36px', border: '2px solid #0067b8', background: '#f3f9fd', textAlign: 'center' }}>
        <div style={{ fontSize: 11, color: '#605e5c', letterSpacing: 1, marginBottom: 4 }}>NUMBER</div>
        <div style={{ fontSize: 56, fontWeight: 700, color: '#0067b8' }}>{code}</div>
      </div>
      <div style={{ fontSize: 12, color: '#605e5c' }}>Sent to: <b>iPhone · "M's iPhone"</b> · just now</div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
        <button onClick={onDeny} style={msBtnSecondary}>Cancel</button>
        <button onClick={onApprove} style={msBtnPrimary}>Simulate approval ✓</button>
      </div>
      <div style={{ marginTop: 10, fontFamily: '"Caveat", cursive', fontSize: 14, color: '#605e5c', textAlign: 'right' }}>↑ prototype shortcut — in production this resolves when you tap your phone.</div>
    </div>
  );
}

function VerifyingStep() {
  return (
    <div style={{ textAlign: 'center', padding: '20px 0' }}>
      <div style={{ display: 'inline-block', width: 28, height: 28, border: '3px solid #d2d0ce', borderTopColor: '#0067b8', borderRadius: '50%', animation: 'apio-spin 0.8s linear infinite', marginBottom: 14 }}/>
      <style>{`@keyframes apio-spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ fontSize: 16, fontWeight: 600 }}>Recording acknowledgement…</div>
    </div>
  );
}

const msBtnPrimary = { padding: '6px 18px', minWidth: 108, height: 32, background: '#0067b8', color: 'white', border: '1px solid #0067b8', fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' };
const msBtnSecondary = { padding: '6px 14px', minHeight: 32, background: 'white', color: '#1b1b1b', border: '1px solid #8a8886', fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' };


Object.assign(window, { SsoStep });
