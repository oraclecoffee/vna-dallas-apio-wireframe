/* global React */
const { Icon, Badge, Button, ChromeTabBar, ChromeToolbar } = window;
const { kindLabel, kindTone } = window;
const { useState: useStateL } = React;

// STAGE 2.5 · APIO REVIEWER LOGIN
//   - sits between Outlook click-thru and the side-by-side review SPA
//   - branded "APIO Reviewer" (the read-only acknowledgement app)
//   - sketch fidelity — this is APIO's own login, not Microsoft chrome
//   - shows the user *what* they're about to review so they don't sign in blind
// =====================================================================
function KioskLogin({ item, onCancel, onSignedIn }) {
  const [email, setEmail] = useStateL('m.tran@dallascounty.gov');
  const [pwd, setPwd]     = useStateL('');
  const [signing, setSigning] = useStateL(false);
  const url = `https://apio-ack.dallascounty.gov/sign-in?next=/acknowledge/${item.id}`;
  const tabTitle = `Sign in · APIO Reviewer`;

  React.useEffect(() => {
    if (!signing) return;
    const t = setTimeout(onSignedIn, 650);
    return () => clearTimeout(t);
  }, [signing, onSignedIn]);

  const submit = (e) => {
    e && e.preventDefault();
    if (email && pwd) setSigning(true);
  };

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
      <div style={{ flex: 1, background: 'var(--paper)', overflow: 'auto' }}>
        {/* ============== APIO REVIEWER TITLE BLOCK ============== */}
        <ReviewerTitleBlock subtitle="sign in to review an acknowledgement request"/>

        {/* ============== TWO-COLUMN: CONTEXT  |  SIGN-IN ============== */}
        <div style={{
          maxWidth: 1100, margin: '0 auto', padding: '34px 32px 60px',
          display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: 36, alignItems: 'start',
        }}>
          {/* LEFT — "you were invited to review" context card */}
          <InviteCard item={item}/>

          {/* RIGHT — sign-in card */}
          <form onSubmit={submit} style={{
            border: '2px solid var(--ink)', borderRadius: 8,
            background: 'var(--paper)', padding: '26px 28px 24px',
            boxShadow: 'var(--shadow-sketch-lg)',
            transform: 'rotate(0.18deg)',
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>SIGN IN</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 30, lineHeight: 1.1, marginTop: 2 }}>
              who are you?
            </div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)', marginTop: 4 }}>
              we just need to know it's actually you before showing the file. <br/>
              county SSO — same login you use for everything else.
            </div>

            {/* SSO BUTTON */}
            <button type="button" onClick={() => setSigning(true)} disabled={signing} style={{
              marginTop: 18, width: '100%',
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 14px',
              border: '2px solid var(--ink)', borderRadius: 6,
              background: 'var(--paper-dim)',
              fontFamily: 'var(--font-sketch)', fontSize: 14,
              cursor: signing ? 'default' : 'pointer',
              boxShadow: 'var(--shadow-sketch)',
            }}>
              <span aria-hidden="true" style={{
                width: 26, height: 26,
                border: '2px solid var(--ink)', borderRadius: 4,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-display)', fontSize: 16, background: 'var(--paper)',
              }}>DC</span>
              <span style={{ flex: 1, textAlign: 'left' }}>
                <b>continue with Dallas County SSO</b>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 1 }}>opens login.microsoftonline.com</div>
              </span>
              <Icon glyph="→" size={14}/>
            </button>

            {/* divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '18px 0 14px' }}>
              <div style={{ flex: 1, borderTop: '1.5px dashed var(--ink-5)' }}/>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>OR · USE A LOCAL ACCOUNT</span>
              <div style={{ flex: 1, borderTop: '1.5px dashed var(--ink-5)' }}/>
            </div>

            {/* local sign-in fields */}
            <SketchField label="email" value={email} onChange={setEmail} type="email" autoComplete="username"/>
            <div style={{ height: 10 }}/>
            <SketchField label="password" value={pwd} onChange={setPwd} type="password" autoComplete="current-password" placeholder="•••••••••"/>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-sketch)', fontSize: 13, cursor: 'pointer' }}>
                <span aria-hidden="true" style={{
                  width: 16, height: 16, border: '2px solid var(--ink)', borderRadius: 3, display: 'inline-block',
                }}/>
                remember me on this device
              </label>
              <a href="#" onClick={(e) => e.preventDefault()} style={{
                fontFamily: 'var(--font-sketch)', fontSize: 13,
                color: 'var(--ink-2)', textDecoration: 'underline', textDecorationStyle: 'dashed',
              }}>forgot password?</a>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20, alignItems: 'center' }}>
              <Button size="lg" variant="primary" onClick={submit} disabled={!pwd || signing}>
                {signing ? <><span style={spinnerStyle}/> signing in…</> : <>sign in <Icon glyph="→" size={12}/></>}
              </Button>
              <Button size="md" variant="ghost" onClick={onCancel}>cancel · back to email</Button>
            </div>

            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px dashed var(--ink-5)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', lineHeight: 1.6 }}>
              by signing in you accept the county's <a href="#" onClick={(e)=>e.preventDefault()} style={{ color: 'var(--ink-2)' }}>acceptable-use policy</a>.<br/>
              every action on this page is logged · audit feed → APIO core.
            </div>
          </form>
        </div>
      </div>
      <style>{`@keyframes apio-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ============================================================================
// APIO REVIEWER — reusable title block
//   sits at the top of both the login page and the side-by-side SPA.
//   distinct, branded, makes clear this is APIO Reviewer (not full APIO).
// ============================================================================
function ReviewerTitleBlock({ subtitle, right }) {
  return (
    <div style={{
      borderBottom: '2px solid var(--ink)',
      background: 'var(--paper-dim)',
      padding: '20px 32px 18px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* faint grid paper bleed on the right */}
      <div aria-hidden="true" style={{
        position: 'absolute', top: 0, right: 0, bottom: 0, width: 280,
        backgroundImage: 'linear-gradient(var(--ink-5) 1px, transparent 1px), linear-gradient(90deg, var(--ink-5) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
        opacity: 0.18,
        maskImage: 'linear-gradient(90deg, transparent, black 60%)',
        WebkitMaskImage: 'linear-gradient(90deg, transparent, black 60%)',
      }}/>
      <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* mark — APIO monogram */}
          <span aria-hidden="true" style={{
            width: 52, height: 52, flexShrink: 0,
            border: '2.5px solid var(--ink)', borderRadius: 8,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontSize: 30, lineHeight: 1,
            background: 'var(--paper)',
            boxShadow: 'var(--shadow-sketch)',
            transform: 'rotate(-2deg)',
          }}>A</span>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.5 }}>DALLAS COUNTY · ACKNOWLEDGEMENT</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 38, lineHeight: 1.05, whiteSpace: 'nowrap' }}>APIO Reviewer</div>
            {subtitle && (
              <div style={{ marginTop: 4, fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-2)' }}>
                {subtitle}
              </div>
            )}
          </div>
        </div>
        {right && <div>{right}</div>}
      </div>
    </div>
  );
}

// ============================================================================
// INVITE CARD — "you were invited to review this"
// ============================================================================
function InviteCard({ item }) {
  const summary = item.subject.replace(/^Acknowledge (batch|payment req|new supplier · ?)/i, '');
  return (
    <div style={{
      border: '2px solid var(--ink)', borderRadius: 8,
      background: 'var(--paper)',
      padding: '22px 24px',
      boxShadow: 'var(--shadow-sketch-lg)',
      transform: 'rotate(-0.25deg)',
      position: 'relative',
    }}>
      {/* paperclip tape */}
      <div aria-hidden="true" style={{
        position: 'absolute', top: -10, left: 28, width: 80, height: 18,
        background: 'rgba(244,228,140,0.75)',
        border: '1px dashed var(--ink-4)',
        transform: 'rotate(-4deg)',
      }}/>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.4 }}>YOU WERE INVITED TO REVIEW</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
        <Badge tone={kindTone(item.kind)}>{kindLabel(item.kind)}</Badge>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--ink-3)' }}>{item.id}</span>
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, lineHeight: 1.15, marginTop: 8 }}>
        {summary}
      </div>

      <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '90px 1fr', rowGap: 8, columnGap: 12, fontFamily: 'var(--font-sketch)', fontSize: 13 }}>
        <span style={lblStyle}>from</span>
        <span>{item.requester.name} <span style={{ color: 'var(--ink-3)' }}>· {item.requester.role}</span></span>

        <span style={lblStyle}>sent</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{item.sentAt}</span>

        {item.deadline && <>
          <span style={lblStyle}>due</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{item.deadline}</span>
        </>}

        <span style={lblStyle}>why</span>
        <span>{item.purpose}</span>
      </div>

      <div style={{ marginTop: 16, padding: '10px 12px', border: '1.5px dashed var(--ink-4)', borderRadius: 4, background: 'var(--paper-dim)' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 4 }}>WHAT HAPPENS AFTER YOU SIGN IN</div>
        <ol style={{ margin: 0, paddingLeft: 18, fontFamily: 'var(--font-sketch)', fontSize: 13, lineHeight: 1.6 }}>
          <li>see a side-by-side of the request and its attachments</li>
          <li>tick off the checklist for this kind of request</li>
          <li>acknowledge — or decline + flag for the preparer</li>
        </ol>
      </div>

      <div style={{ marginTop: 14, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>
        you cannot edit any field from APIO Reviewer. for changes, decline and the preparer will revise.
      </div>
    </div>
  );
}

// ============================================================================
// Sketch input field
// ============================================================================
function SketchField({ label, value, onChange, type = 'text', placeholder, autoComplete }) {
  return (
    <label style={{ display: 'block' }}>
      <span style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 4 }}>{label}</span>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%', boxSizing: 'border-box',
          padding: '10px 12px',
          border: '2px solid var(--ink)', borderRadius: 5,
          background: 'var(--paper)',
          fontFamily: 'var(--font-sketch)', fontSize: 15, color: 'var(--ink)',
          outline: 'none',
        }}
      />
    </label>
  );
}

const lblStyle = {
  fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)',
  letterSpacing: 1.3, textTransform: 'uppercase', paddingTop: 2,
};

const spinnerStyle = {
  display: 'inline-block', width: 12, height: 12,
  border: '2px solid currentColor', borderTopColor: 'transparent',
  borderRadius: '50%', animation: 'apio-spin 0.7s linear infinite',
  marginRight: 6, verticalAlign: -1,
};

Object.assign(window, { KioskLogin, ReviewerTitleBlock });
