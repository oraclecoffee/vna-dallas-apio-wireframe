/* global React */
const { Icon, Badge, Card, Button, Placeholder, MarginNote, Field,
        QueueTabs, QUEUES, StatusPill, SketchTable, RecordTabs, FieldPair,
        STATUS, fmtMoney, DEPT_LABEL, sourceCodesForDept } = window;
const { useState: useStateF, useEffect: useEffectF } = React;

// =====================================================================
// FILE 360 — high-volume inbound submissions.
//
// Mental model: a "file" IS a batch from the moment validation passes.
// Same downstream as Batch 360 (ack → submit → transmit to fusion).
// What's different upstream:
//   1. starts with a file landing (drag-drop / svc-acct push)
//   2. validation runs ON THE WHOLE FILE
//   3. failed lines = kickouts → batcher drills into each one (popup)
//      to fix it, drop it, or send for repair
//   4. once kickouts are zero, batcher acknowledges and submits
//   5. optional: route to secondary acknowledger before submit
// =====================================================================

// sample files — each represents one inbound drop. Seeded so every
// (department × queue) cell has at least one row in the demo.
const FILES = [
  // ---- Treasurer (JURY) ----
  { id: 'F-7821', filename: 'JURY_20260507.csv',     source: 'JURY',    dept: 'Treasurer', sizeKB: 38,  received: '2026-05-07 06:14', rows: 142, total: 5680.00,  kickouts: 0, validated: 142, status: 'Validating',       sha: '9a3b2f...e21c', dropper: 'tyler-jms-svc' },
  { id: 'F-7807', filename: 'JURY_20260506.csv',     source: 'JURY',    dept: 'Treasurer', sizeKB: 37,  received: '2026-05-06 06:12', rows: 138, total: 5520.00,  kickouts: 0, validated: 138, status: 'BatchAckPending',  sha: '4321ee...91aa', dropper: 'tyler-jms-svc' },
  { id: 'F-7810', filename: 'JURY_20260503.csv',     source: 'JURY',    dept: 'Treasurer', sizeKB: 36,  received: '2026-05-03 06:11', rows: 142, total: 5680.00,  kickouts: 0, validated: 142, status: 'Transmitted',      sha: '55c0e1...7f0a', dropper: 'tyler-jms-svc' },
  { id: 'F-7790', filename: 'JURY_20260428.csv',     source: 'JURY',    dept: 'Treasurer', sizeKB: 35,  received: '2026-04-28 06:09', rows: 140, total: 5600.00,  kickouts: 0, validated: 140, status: 'Cleared',          sha: '7710bc...d8e2', dropper: 'tyler-jms-svc' },
  { id: 'F-7777', filename: 'JURY_20260427.csv',     source: 'JURY',    dept: 'Treasurer', sizeKB: 4,   received: '2026-04-27 06:10', rows: 8,   total: 320.00,   kickouts: 2, validated: 6,   status: 'KickoutsPending',  sha: 'ff01ab...2cd0', dropper: 'tyler-jms-svc' },

  // ---- Constables (CON-1) ----
  { id: 'F-7820', filename: 'CON-1_servicefees.csv', source: 'CON-1',   dept: 'Constable', sizeKB: 6,   received: '2026-05-07 09:02', rows: 14,  total: 1820.00,  kickouts: 0, validated: 14,  status: 'Validated',        sha: '4d11a0...77f9', dropper: 'k.lee' },
  { id: 'F-7817', filename: 'CON-1_writs_0506.csv',  source: 'CON-1',   dept: 'Constable', sizeKB: 5,   received: '2026-05-06 11:14', rows: 8,   total: 760.00,   kickouts: 0, validated: 8,   status: 'BatchAckPending',  sha: '88ab21...1f9e', dropper: 'd.brooks' },
  { id: 'F-7811', filename: 'CON-1_writs_0504.csv',  source: 'CON-1',   dept: 'Constable', sizeKB: 7,   received: '2026-05-04 10:55', rows: 12,  total: 1140.00,  kickouts: 0, validated: 12,  status: 'Transmitted',      sha: 'aa9eb0...c01d', dropper: 'd.brooks' },
  { id: 'F-7785', filename: 'CON-1_writs_apr.csv',   source: 'CON-1',   dept: 'Constable', sizeKB: 8,   received: '2026-04-25 09:30', rows: 18,  total: 1710.00,  kickouts: 0, validated: 18,  status: 'Cleared',          sha: '0099ab...e2ff', dropper: 'd.brooks' },

  // ---- JP (JP-3) ----
  { id: 'F-7822', filename: 'JP-3_refunds_0507.csv', source: 'JP-3',    dept: 'JP',        sizeKB: 5,   received: '2026-05-07 08:40', rows: 6,   total: 1560.00,  kickouts: 0, validated: 6,   status: 'Validated',        sha: 'cc11dd...2233', dropper: 'd.brooks' },
  { id: 'F-7816', filename: 'JP-3_refunds_0506.csv', source: 'JP-3',    dept: 'JP',        sizeKB: 4,   received: '2026-05-06 10:11', rows: 5,   total: 1200.00,  kickouts: 0, validated: 5,   status: 'BatchAckPending',  sha: '7799cc...8a01', dropper: 'd.brooks' },
  { id: 'F-7809', filename: 'JP-3_refunds_0503.csv', source: 'JP-3',    dept: 'JP',        sizeKB: 4,   received: '2026-05-03 10:05', rows: 4,   total: 925.00,   kickouts: 0, validated: 4,   status: 'Posted',           sha: '3344ee...77a2', dropper: 'd.brooks' },
  { id: 'F-7770', filename: 'JP-3_refunds_apr.csv',  source: 'JP-3',    dept: 'JP',        sizeKB: 6,   received: '2026-04-22 10:14', rows: 7,   total: 1450.00,  kickouts: 0, validated: 7,   status: 'Cleared',          sha: '2211ff...44b3', dropper: 'd.brooks' },
  { id: 'F-7806', filename: 'JP-3_refunds_dup.csv',  source: 'JP-3',    dept: 'JP',        sizeKB: 3,   received: '2026-05-06 10:01', rows: 3,   total: 720.00,   kickouts: 1, validated: 2,   status: 'KickoutsPending',  sha: 'b2c3d4...5e6f', dropper: 'd.brooks' },

  // ---- HHS (HHS-RNT, HHS-GRT) ----
  { id: 'F-7819', filename: 'HHS_RNT_20260507.xlsx', source: 'HHS-RNT', dept: 'HHS',       sizeKB: 118, received: '2026-05-07 22:08', rows: 72,  total: 84200.00, kickouts: 0, validated: 72,  status: 'Validated',        sha: 'b4e201...0a99', dropper: 'kinetech-svc' },
  { id: 'F-7818', filename: 'HHS_RNT_20260506.xlsx', source: 'HHS-RNT', dept: 'HHS',       sizeKB: 124, received: '2026-05-06 22:01', rows: 78,  total: 92450.00, kickouts: 5, validated: 73,  status: 'KickoutsPending',  sha: '7f01c8...b3a4', dropper: 'kinetech-svc' },
  { id: 'F-7815', filename: 'HHS_GRT_q2.csv',        source: 'HHS-GRT', dept: 'HHS',       sizeKB: 4,   received: '2026-05-06 14:22', rows: 1,   total: 25000.00, kickouts: 0, validated: 1,   status: 'BatchAckPending',  sha: '11a0d2...4ce0', dropper: 'k.lee', secondaryAck: false },
  { id: 'F-7795', filename: 'HHS_GRT_apr.csv',       source: 'HHS-GRT', dept: 'HHS',       sizeKB: 4,   received: '2026-05-04 14:00', rows: 1,   total: 25000.00, kickouts: 0, validated: 1,   status: 'Posted',           sha: '2210af...c901', dropper: 'r.ortiz' },
  { id: 'F-7780', filename: 'HHS_RNT_20260422.xlsx', source: 'HHS-RNT', dept: 'HHS',       sizeKB: 98,  received: '2026-04-22 22:04', rows: 38,  total: 41100.00, kickouts: 0, validated: 38,  status: 'Cleared',          sha: 'aa9234...e110', dropper: 'kinetech-svc' },

  // ---- Sheriff (505O / 505B) — previously empty, now covers every queue ----
  { id: 'F-7823', filename: '505B_bonds_0507.csv',   source: '505B',    dept: 'Sheriff',   sizeKB: 9,   received: '2026-05-07 09:14', rows: 16,  total: 12400.00, kickouts: 0, validated: 16,  status: 'Validating',       sha: 'd00b1f...20af', dropper: 'qb-svc' },
  { id: 'F-7814', filename: '505O_bonds_0506.csv',   source: '505O',    dept: 'Sheriff',   sizeKB: 11,  received: '2026-05-06 09:18', rows: 22,  total: 18750.00, kickouts: 3, validated: 19,  status: 'KickoutsPending',  sha: '6a7b8c...12fa', dropper: 'peachtree-svc' },
  { id: 'F-7812', filename: '505B_bonds_0505.csv',   source: '505B',    dept: 'Sheriff',   sizeKB: 8,   received: '2026-05-05 09:30', rows: 14,  total: 9200.00,  kickouts: 0, validated: 14,  status: 'BatchAckPending',  sha: 'f1e2d3...0b4a', dropper: 'qb-svc', secondaryAck: true, primaryAckBy: 'k.lee', primaryAckAt: '2026-05-05 11:20' },
  { id: 'F-7808', filename: '505O_bonds_0503.csv',   source: '505O',    dept: 'Sheriff',   sizeKB: 10,  received: '2026-05-03 09:12', rows: 20,  total: 17500.00, kickouts: 0, validated: 20,  status: 'Transmitted',      sha: '9988aa...bbcc', dropper: 'peachtree-svc' },
  { id: 'F-7775', filename: '505O_bonds_apr.csv',    source: '505O',    dept: 'Sheriff',   sizeKB: 12,  received: '2026-04-20 09:02', rows: 24,  total: 21300.00, kickouts: 0, validated: 24,  status: 'Cleared',          sha: 'ccddee...ff00', dropper: 'peachtree-svc' },
  { id: 'F-7794', filename: '505B_bonds_paid.csv',   source: '505B',    dept: 'Sheriff',   sizeKB: 8,   received: '2026-04-30 09:25', rows: 13,  total: 8800.00,  kickouts: 0, validated: 13,  status: 'Paid',             sha: '441122...88cd', dropper: 'qb-svc' },

  // ---- DA (DA-SEZ) — small but covers a couple queues so 'all departments' is rich ----
  { id: 'F-7813', filename: 'DA_SEZ_retainer.csv',   source: 'DA-SEZ',  dept: 'DA',        sizeKB: 2,   received: '2026-05-06 11:48', rows: 1,   total: 8800.00,  kickouts: 0, validated: 1,   status: 'BatchAckPending',  sha: '88c1a3...d220', dropper: 'k.lee', secondaryAck: true, primaryAckBy: 'k.lee', primaryAckAt: '2026-05-06 12:30' },
  { id: 'F-7796', filename: 'DA_SEZ_prior.csv',      source: 'DA-SEZ',  dept: 'DA',        sizeKB: 2,   received: '2026-05-01 11:11', rows: 2,   total: 14200.00, kickouts: 0, validated: 2,   status: 'Cleared',          sha: '11ee22...ff33', dropper: 'k.lee' },
];

// per-file kickout details (the failing lines)
const KICKOUTS = {
  'F-7818': [
    { ln: 12, payeeName: 'Pine Valley Apts',    payeeId: 'PAY-00910', amount: 1850.00, period: '04/26', desc: 'rent assist · case mgr K.Lee', field: 'tin',        err: 'TIN format invalid (got "55-1234567x")',      sev: 'CRITICAL' },
    { ln: 27, payeeName: 'Casa Bella Apts',     payeeId: 'PAY-00207', amount: 1100.00, period: '04/26', desc: 'rent assist · case mgr R.Ortiz', field: 'gl_combo',   err: 'GL combination 51080-100 inactive',           sev: 'CRITICAL' },
    { ln: 41, payeeName: 'Bluebonnet Apts LLC', payeeId: 'PAY-00203', amount: 1145.00, period: '04/26', desc: 'rent assist · case mgr K.Lee', field: 'amount',     err: 'amount 4.2× source mean for this payee',      sev: 'WARNING' },
    { ln: 53, payeeName: 'Live Oak Properties', payeeId: 'PAY-00208', amount:  980.00, period: '04/26', desc: 'rent assist · case mgr K.Lee', field: 'payee_ack',  err: 'payee in PayeeAckPending (blocker)',          sev: 'CRITICAL' },
    { ln: 66, payeeName: 'Magnolia Heights',    payeeId: 'PAY-00911', amount: 1250.00, period: '04/26', desc: 'rent assist · case mgr R.Ortiz', field: 'addr',       err: 'no remit-to address on file',                 sev: 'CRITICAL' },
  ],
  'F-7814': [
    { ln:  4, payeeName: 'Lone Star Bail Bonds', payeeId: 'PAY-00102', amount: 1500.00, period: 'case 24-CR-1188', desc: 'bond refund', field: 'gl_combo', err: 'GL combination 50220-505 inactive', sev: 'CRITICAL' },
    { ln:  9, payeeName: 'Aabbott Surety Co.',   payeeId: 'PAY-00118', amount: 4250.00, period: 'case 25-CR-2210', desc: 'bond refund', field: 'amount',   err: 'amount 3.1× source mean for this payee', sev: 'WARNING' },
    { ln: 17, payeeName: 'Texas Surety Group',   payeeId: 'PAY-00127', amount: 2100.00, period: 'case 25-CR-0042', desc: 'bond refund', field: 'tin',      err: 'TIN check digit fails', sev: 'CRITICAL' },
  ],
  'F-7777': [
    { ln: 3, payeeName: 'Maria Hernandez', payeeId: 'PAY-00404', amount: 40.00, period: 'duty 2026-04-27', desc: 'juror per diem', field: 'addr', err: 'remit-to address scrubbed by 1099 hold', sev: 'CRITICAL' },
    { ln: 6, payeeName: 'Brandon Park',    payeeId: 'PAY-00405', amount: 40.00, period: 'duty 2026-04-27', desc: 'juror per diem', field: 'payee_ack', err: 'payee in PayeeAckPending (blocker)', sev: 'CRITICAL' },
  ],
  'F-7806': [
    { ln: 2, payeeName: 'Aaron Whitaker', payeeId: 'PAY-00501', amount: 285.00, period: 'case 25-CV-0900', desc: 'court fee refund', field: 'tin', err: 'duplicate of PMT-50431 already in Fusion · merge needed', sev: 'CRITICAL' },
  ],
};

// queue routing for a file
function fileQueue(f) {
  if (f.status === 'Validating' || f.status === 'Validated') return 'today';
  if (f.status === 'KickoutsPending') return 'needsAttention';
  if (f.status === 'BatchAckPending') return 'verification';
  if (['Transmitted','Posted','Received'].includes(f.status)) return 'apReview';
  if (['Paid','Cleared','CheckPrinted','Mailed'].includes(f.status)) return 'settled';
  return 'today';
}

function filterFilesByDept(files, dept) {
  const codes = sourceCodesForDept(dept);
  if (!codes) return files;
  return files.filter(f => codes.has(f.source));
}

// =====================================================================
// FILE 360 — list view (drop zone + queue + table)
// =====================================================================
function File360({ pickedId, onPickedConsumed, goPmt, dept }) {
  const [queue, setQueue] = useStateF('today');
  const [picked, setPicked] = useStateF(null);
  const [extra, setExtra] = useStateF([]); // synthetic drop-zone uploads
  const [showUpload, setShowUpload] = useStateF(false);

  useEffectF(() => {
    if (pickedId) {
      const f = [...extra, ...FILES].find(x => x.id === pickedId);
      if (f) { setPicked(f); onPickedConsumed && onPickedConsumed(); }
    }
  }, [pickedId]);

  if (picked) return <FileRecord f={picked} onBack={() => setPicked(null)} goPmt={goPmt}/>;

  const allFiles = [...extra, ...FILES];
  const scoped = filterFilesByDept(allFiles, dept);
  const counts = QUEUES.reduce((acc, q) => {
    acc[q.id] = scoped.filter(f => fileQueue(f) === q.id).length;
    return acc;
  }, {});
  const rows = scoped.filter(f => fileQueue(f) === queue);

  return (
    <div>
      {/* upload action row — above queue tabs, right-aligned */}
      <div style={{ padding: '14px 28px 8px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
          high-volume path — a file becomes a batch as soon as validation passes
        </span>
        <span style={{ marginLeft: 'auto' }}/>
        <Button size="md" variant="primary" onClick={() => setShowUpload(true)}>
          <Icon glyph="↑" size={14}/> upload file
        </Button>
      </div>

      <QueueTabs active={queue} onChange={setQueue} counts={counts} onSearch={() => alert('historical file search')}/>
      <div style={{ padding: '10px 28px 0', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.5 }}>
        {rows.length} files · {DEPT_LABEL[dept] || 'all departments'}
      </div>
      <SketchTable
        columns={[
          { key: 'id',       label: 'file id',    w: '90px',  render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.id}</span> },
          { key: 'filename', label: 'filename',   w: '1.6fr', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.filename}</span> },
          { key: 'source',   label: 'source · dept', w: '210px', render: (r) => (
            <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <Badge>{r.source}</Badge>
              {window.DeptPill && <window.DeptPill source={r.source} size="sm"/>}
            </span>
          )},
          { key: 'rows',     label: 'lines',      w: '70px',  render: (r) => <span style={{ fontFamily: 'var(--font-mono)' }}>{r.rows}</span> },
          { key: 'total',    label: 'total',      w: '120px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtMoney(r.total)}</span> },
          { key: 'received', label: 'received',   w: '140px', render: (r) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.received}</span> },
          { key: 'status',   label: 'status',     w: '180px', render: (r) => (
              <span style={{ display: 'flex', gap: 6 }}>
                <StatusPill code={r.status}/>
                {r.kickouts > 0 && <Badge tone="red" dashed>{r.kickouts} kickout{r.kickouts > 1 ? 's' : ''}</Badge>}
              </span>
            ) },
        ]}
        rows={rows}
        onPick={setPicked}
        empty="no files in this queue — use ‘upload file’ above to drop one"
      />

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onDropped={(synth) => { setExtra([synth, ...extra]); setQueue('today'); setShowUpload(false); }}
        />
      )}
    </div>
  );
}

// =====================================================================
// UPLOAD MODAL — popped by the 'upload file' action button
// =====================================================================
function UploadModal({ onClose, onDropped }) {
  const [hot, setHot] = useStateF(false);
  const acceptedSources = ['JURY', 'HHS-RNT', 'HHS-GRT', '505O', '505B', 'CON-1', 'JP-3', 'DA-SEZ'];

  const synth = (name) => {
    const id = 'F-' + (7900 + Math.floor(Math.random() * 80));
    const src = acceptedSources[Math.floor(Math.random() * acceptedSources.length)];
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `2026-05-07 ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    return {
      id, filename: name || `${src}_drop_${pad(now.getMinutes())}.csv`,
      source: src, dept: '(detecting…)', sizeKB: 12 + Math.floor(Math.random() * 80),
      received: stamp, rows: 1 + Math.floor(Math.random() * 60), total: Math.floor(Math.random() * 50000),
      kickouts: 0, validated: 0, status: 'Validating',
      sha: Math.random().toString(16).slice(2, 8) + '...' + Math.random().toString(16).slice(2, 6),
      dropper: 'k.lee (manual)',
    };
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(26,26,26,0.55)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
      }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{
        background: 'var(--paper)',
        border: '2px solid var(--ink)', borderRadius: 10,
        boxShadow: 'var(--shadow-sketch-lg)',
        width: 'min(640px, 100%)',
      }}>
        {/* header */}
        <div style={{ padding: '14px 18px', borderBottom: '2px solid var(--ink)', background: 'var(--paper-dim)', display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>UPLOAD FILE</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>drop a payment file</span>
          <span style={{ marginLeft: 'auto' }}>
            <Button size="sm" variant="ghost" onClick={onClose}><Icon glyph="✗" size={12}/> close</Button>
          </span>
        </div>

        {/* body — drop zone */}
        <div style={{ padding: 18 }}>
          <div
            onDragOver={(e) => { e.preventDefault(); setHot(true); }}
            onDragLeave={() => setHot(false)}
            onDrop={(e) => {
              e.preventDefault(); setHot(false);
              const name = e.dataTransfer.files?.[0]?.name;
              onDropped && onDropped(synth(name));
            }}
            onClick={() => onDropped && onDropped(synth(null))}
            style={{
              border: '2px dashed var(--ink-3)', borderRadius: 8,
              background: hot ? 'var(--highlight)' : 'var(--hatch-fill), var(--paper)',
              padding: '38px 24px',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
              cursor: 'pointer',
              transition: 'background 100ms',
            }}
          >
            <Icon glyph="↓" size={42}/>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, lineHeight: 1 }}>drag drop file here</div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>
              or click to pick · CSV / XLSX · source auto-detected from mapping rules
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-4)', letterSpacing: 1.2, marginTop: 6, textAlign: 'center' }}>
              ACCEPTS: {acceptedSources.join(' · ')}
            </div>
          </div>

          {/* alternatives */}
          <div style={{ marginTop: 16, padding: 14, border: '1.5px dashed var(--ink-5)', borderRadius: 8, background: 'var(--paper-dim)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6 }}>
              ALSO ACCEPTED VIA — no manual upload needed
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, fontFamily: 'var(--font-sketch)', fontSize: 12 }}>
              <div><Icon glyph="→" size={11}/> SFTP <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>/inbound/&lt;src&gt;/</span></div>
              <div><Icon glyph="→" size={11}/> REST <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>POST /api/files</span></div>
              <div><Icon glyph="→" size={11}/> email <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>inbound@apio</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// FILE RECORD — drop-validate-triage-ack-submit center
// =====================================================================
function FileRecord({ f, onBack, goPmt }) {
  const [tab, setTab] = useStateF('detail');
  const [popup, setPopup] = useStateF(null); // active kickout being triaged
  const [ackOpen, setAckOpen] = useStateF(false);
  // local triage state — start with file's kickouts; user can resolve/drop
  const initialKicks = (KICKOUTS[f.id] || []).map((k) => ({ ...k, state: 'open' }));
  const [kicks, setKicks] = useStateF(initialKicks);

  const openCount = kicks.filter(k => k.state === 'open' && k.sev === 'CRITICAL').length;

  return (
    <div>
      <div style={{ padding: '10px 28px 0', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Button size="sm" variant="ghost" onClick={onBack}><Icon glyph="←" size={12}/> back to queue</Button>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>›</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{f.id}</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--ink-3)' }}>
          file 360 · drop · validate · triage · submit
        </span>
      </div>

      <div style={{ padding: '12px 28px 14px', display: 'flex', gap: 18, alignItems: 'flex-start', borderBottom: '2px dashed var(--ink-5)' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700 }}>{f.filename}</h2>
            <Badge>{f.source}</Badge>
            {window.DeptPill && <window.DeptPill source={f.source} size="sm"/>}
            <StatusPill code={f.status}/>
            {openCount > 0 && <Badge tone="red" dashed>{openCount} open kickout{openCount > 1 ? 's' : ''}</Badge>}
            {f.secondaryAck && <Badge dashed tone="hl">2nd-ack route</Badge>}
          </div>
          <div style={{ display: 'flex', gap: 22, marginTop: 6, fontFamily: 'var(--font-sketch)', fontSize: 14, color: 'var(--ink-2)', flexWrap: 'wrap' }}>
            <span><b>{f.rows} lines</b></span>
            <span>· {fmtMoney(f.total)}</span>
            <span>· {f.sizeKB} KB</span>
            <span>· received {f.received}</span>
            <span>· from {f.dropper}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <Button size="sm" variant="ghost"><Icon glyph="↓" size={12}/> raw file</Button>
          <Button size="sm" variant="ghost"><Icon glyph="✗" size={12}/> reject file</Button>
        </div>
      </div>

      <div style={{ padding: '12px 28px 0' }}>
        <FileGateBar f={f} openCount={openCount}/>
      </div>

      <RecordTabs active={tab} onChange={setTab}/>

      {tab === 'detail' && (
        <FileDetail f={f} kicks={kicks} setKicks={setKicks} setPopup={setPopup} openCount={openCount} goPmt={goPmt}/>
      )}
      {tab === 'documents' && <FileDocs f={f}/>}
      {tab === 'supplemental' && <FileSupp f={f}/>}

      {popup && (
        <TriagePopup
          k={popup}
          onClose={() => setPopup(null)}
          onResolve={(updated) => {
            setKicks(kicks.map(x => x.ln === popup.ln ? { ...x, ...updated, state: 'fixed' } : x));
            setPopup(null);
          }}
          onDrop={() => {
            setKicks(kicks.map(x => x.ln === popup.ln ? { ...x, state: 'dropped' } : x));
            setPopup(null);
          }}
        />
      )}

      {/* ACKNOWLEDGEMENT MODAL */}
      {ackOpen && (
        <window.AckModal
          title={`Acknowledge ${f.filename}`}
          subtitle={`FILE ACK · ${f.source}`}
          context={{
            id: f.id,
            source: f.source,
            dept: window.deptForSource && window.deptForSource(f.source)?.short,
            count: f.validated,
            total: f.total,
          }}
          questions={[
            `I validated the ${f.validated} transaction${f.validated > 1 ? 's' : ''} in this file`,
            'I acknowledge the totals and GL combinations are correct',
            'I am authorized to acknowledge for this source',
          ]}
          onClose={() => setAckOpen(false)}
        />
      )}
    </div>
  );
}

// =====================================================================
// FILE GATE BAR — the 9-step pipeline for a file, drawn as a strip
// =====================================================================
function FileGateBar({ f, openCount }) {
  const gates = [
    { id: 'rcv',  label: 'received' },
    { id: 'val',  label: 'validated' },
    { id: 'tri',  label: 'triaged' },
    { id: 'ack',  label: 'file ack' },
    { id: '2nd',  label: '2nd ack', optional: !f.secondaryAck },
    { id: 'sub',  label: 'submitted' },
    { id: 'post', label: 'posted' },
    { id: 'paid', label: 'paid' },
    { id: 'clr',  label: 'cleared' },
  ];
  // Map status → which gate index we've reached
  const order = {
    Validating: 0, Validated: 1, KickoutsPending: 1,
    BatchAckPending: 2, Acknowledged: f.secondaryAck ? 3 : 4,
    Transmitted: 5, Posted: 6, Paid: 7, Cleared: 8,
  };
  let reached = order[f.status] ?? 0;
  // when there are open kickouts, the gate marker stays at "validated"
  const blocked = openCount > 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 0', flexWrap: 'wrap' }}>
      {gates.map((g, i) => {
        if (g.optional) return null;
        const done = i < reached;
        const cur = i === reached;
        const pending = i > reached;
        return (
          <React.Fragment key={g.id}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '3px 9px',
              border: '1.5px ' + (done ? 'solid' : pending ? 'dashed' : 'solid') + ' var(--ink' + (pending ? '-4' : '') + ')',
              background: cur && blocked ? '#fde7e7' : cur ? 'var(--highlight)' : done ? 'var(--ink)' : 'var(--paper)',
              color: done ? 'var(--paper)' : 'var(--ink)',
              borderRadius: 4,
              fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 0.5,
              opacity: pending ? 0.55 : 1,
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 11 }}>{done ? '✓' : cur && blocked ? '!' : i + 1}</span>
              <span>{g.label}</span>
            </div>
            {i < gates.length - 1 && <span style={{ width: 8, height: 1.5, background: i < reached ? 'var(--ink)' : 'var(--ink-5)' }}/>}
          </React.Fragment>
        );
      })}
      {blocked && (
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--redline)', marginLeft: 10 }}>
          stuck at triage — {openCount} critical kickout{openCount > 1 ? 's' : ''}
        </span>
      )}
    </div>
  );
}

// =====================================================================
// FILE DETAIL — left: validation report + line list; right: ack + submit
// =====================================================================
function FileDetail({ f, kicks, setKicks, setPopup, openCount, goPmt }) {
  // build "lines" — synthetic — kickouts are real; rest are clean
  const cleanCount = f.rows - kicks.length;
  const lines = [
    ...kicks,
    ...Array.from({ length: Math.min(cleanCount, 6) }, (_, i) => ({
      ln: 100 + i,
      payeeName: ['Bluebonnet Apts LLC', 'Cedar Park Estates', 'Pine Hollow Apts', 'Sunset Grove LP', 'Heritage Pointe', 'Elm Creek Plaza'][i % 6],
      payeeId: 'PAY-00' + (200 + i),
      amount: [1145, 980, 1100, 1250, 1075, 1320][i % 6],
      desc: 'rent assist · case mgr K.Lee · 04/26',
      state: 'clean',
    })),
  ];
  const hidden = Math.max(0, cleanCount - 6);

  return (
    <div style={{ padding: 24, display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, position: 'relative' }}>
      {/* LEFT */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* Validation summary */}
        <Card tilt={-0.2} style={{ padding: 18 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
            VALIDATION · §3.8 · per-line rules
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
            <StatBox big={f.rows}             label="lines in file"/>
            <StatBox big={f.validated}        label="passed"/>
            <StatBox big={kicks.filter(k => k.state === 'open').length} label="open kickouts" tone={openCount > 0 ? 'red' : 'ink'}/>
            <StatBox big={kicks.filter(k => k.state === 'fixed' || k.state === 'dropped').length} label="triaged"/>
          </div>
          {kicks.length > 0 && (
            <div style={{ marginTop: 14, fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)' }}>
              click any kicked-out line below to triage it — fix in place, drop the line, or return to source.
            </div>
          )}
        </Card>

        {/* Line list */}
        <Card tilt={0.2} style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{
            padding: '10px 16px', borderBottom: '2px solid var(--ink)', background: 'var(--paper-dim)',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>
              LINES · {f.rows} total · showing {lines.length}{hidden > 0 ? ` (+${hidden} clean hidden)` : ''}
            </span>
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
              <Badge dashed>showing all kickouts</Badge>
              <Badge dashed>+ sample of clean</Badge>
            </span>
          </div>
          {lines.map((ln, i) => {
            const isKick = ln.state !== 'clean';
            const open = ln.state === 'open';
            const fixed = ln.state === 'fixed';
            const dropped = ln.state === 'dropped';
            return (
              <div key={i} onClick={() => isKick && open && setPopup(ln)} style={{
                padding: '10px 16px',
                borderBottom: i < lines.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
                display: 'grid', gridTemplateColumns: '60px 110px 1fr 100px 130px', gap: 12, alignItems: 'center',
                cursor: isKick && open ? 'pointer' : 'default',
                background: open ? '#fde7e7' : fixed ? 'rgba(247,217,89,0.25)' : dropped ? 'var(--paper-dim)' : 'transparent',
                opacity: dropped ? 0.5 : 1,
                textDecoration: dropped ? 'line-through' : 'none',
              }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>ln {ln.ln}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{ln.payeeId}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ln.payeeName}</div>
                  {isKick ? (
                    <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: open ? 'var(--redline)' : 'var(--ink-3)', marginTop: 2 }}>
                      <b>{ln.field}</b> — {ln.err}
                    </div>
                  ) : (
                    <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 11, color: 'var(--ink-3)', marginTop: 2 }}>{ln.desc}</div>
                  )}
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, textAlign: 'right' }}>{fmtMoney(ln.amount)}</span>
                <span style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                  {open && <Badge tone={ln.sev === 'CRITICAL' ? 'red' : 'hl'} dashed>{ln.sev}</Badge>}
                  {fixed && <Badge tone="hl">fixed</Badge>}
                  {dropped && <Badge dashed>dropped</Badge>}
                  {!isKick && <Badge dashed>clean</Badge>}
                </span>
              </div>
            );
          })}
          {hidden > 0 && (
            <div style={{ padding: 12, textAlign: 'center', fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', borderTop: '1.5px dashed var(--ink-5)' }}>
              … {hidden} more clean lines not shown — open raw file to inspect
            </div>
          )}
        </Card>

        {/* Mapping note */}
        <div style={{ padding: 12, border: '2px dashed var(--ink-3)', borderRadius: 8, background: 'var(--paper-dim)' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>MAPPING APPLIED</div>
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, marginTop: 4 }}>
            <Icon glyph="→" size={12}/> source {f.source} · map v3 · 14 cols → payment_req shape
          </div>
          <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', marginTop: 2 }}>
            maps live in Data Manager · APIO Core just executes them
          </div>
        </div>
      </div>

      {/* RIGHT — ack + submit */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* TRIAGE STATUS — what's blocking ack */}
        <Card tilt={0.3} style={{ padding: 18, position: 'relative' }}>
          <div className="tape"/>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 8, marginTop: 6 }}>
            TRIAGE · §3.8
          </div>
          {kicks.length === 0 ? (
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>
              <Icon glyph="✓" size={14}/> no kickouts — file validated clean.
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 28 }}>{kicks.filter(k => k.state === 'open').length}</span>
                <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: 'var(--ink-3)' }}>open · {kicks.filter(k => k.state !== 'open').length} resolved</span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Button size="sm" variant="ghost">batch-fix all warnings</Button>
                <Button size="sm" variant="ghost">return file to source</Button>
              </div>
            </div>
          )}
        </Card>

        {/* ACK */}
        <Card tilt={-0.3} style={{ padding: 18 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
            ACKNOWLEDGEMENT · LEVEL C · §3.4
          </div>
          <FieldPair label="recipient list" value="k.lee, m.tran, audit-pool@dallas" mono dashed/>
          <FieldPair label="status" value={
            f.status === 'BatchAckPending'
              ? (f.secondaryAck
                  ? `primary ack'd by ${f.primaryAckBy} at ${f.primaryAckAt} · awaiting 2nd`
                  : 'pending — anyone on list can ack')
              : openCount > 0
                ? 'blocked — fix kickouts first'
                : 'ready to acknowledge'
          } dashed/>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <Button size="md" variant="primary" disabled={openCount > 0} onClick={() => setAckOpen(true)}>
              <Icon glyph="✓" size={14}/> {f.secondaryAck && f.primaryAckBy ? 'give 2nd ack' : 'acknowledge file'}
            </Button>
            <Button size="md" variant="ghost" disabled={openCount > 0} onClick={() => setAckOpen(true)}>
              route to 2nd ack
            </Button>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--ink-3)', marginTop: 10 }}>
            ack the file = ack every line in it (no per-line ack on the high-volume path)
          </div>
        </Card>

        {/* HAND-OFF — submit happens in Financials, not here */}
        <Card style={{ padding: 18 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
            HAND-OFF · WHAT HAPPENS AFTER ACK
          </div>
          {openCount > 0 && (
            <div style={{ border: '2px solid var(--redline)', borderRadius: 6, padding: 10, marginBottom: 12, background: '#fde7e7' }}>
              <Badge tone="red">BLOCKED</Badge>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, marginTop: 6 }}>
                {openCount} line{openCount > 1 ? 's are' : ' is'} still kicked out — fix or drop before this file can move on.
              </div>
            </div>
          )}
          {f.status === 'BatchAckPending' && openCount === 0 && (
            <div style={{ border: '2px dashed var(--ink-3)', borderRadius: 6, padding: 10, marginBottom: 12, background: 'var(--paper-dim)' }}>
              <Badge dashed>WAITING ON ACK</Badge>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, marginTop: 6 }}>
                acknowledge the file above to hand it off to <b>Financials</b>.
              </div>
            </div>
          )}
          <div style={{
            border: '2px solid var(--ink)', borderRadius: 6,
            padding: 12,
            background: 'var(--paper-dim)',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>↦</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1.1 }}>Goes to Financials</div>
              <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 12, color: 'var(--ink-3)', marginTop: 2 }}>
                AP clerk picks up the batch · reviews · acknowledges · posts to Fusion
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => window.goTo && window.goTo('ap360')}>open Financials →</Button>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 10, letterSpacing: 1.2 }}>
            submit to Fusion lives in Financials · file 360 is upstream of that gate
          </div>
        </Card>

        {/* AP-SIDE OBSERVATION */}
        <Card tilt={-0.2} style={{ padding: 18 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
            AP-SIDE OBSERVATION
          </div>
          {[
            { l: 'received by fusion', done: ['Transmitted','Posted','Paid','Cleared'].includes(f.status) },
            { l: 'posted',             done: ['Posted','Paid','Cleared'].includes(f.status) },
            { l: 'paid',               done: ['Paid','Cleared'].includes(f.status) },
            { l: 'cleared bank',       done: f.status === 'Cleared' },
          ].map((s) => (
            <div key={s.l} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '3px 0' }}>
              <span style={{
                width: 18, height: 18, borderRadius: 3,
                border: '2px solid var(--ink)',
                background: s.done ? 'var(--ink)' : 'var(--paper)',
                color: 'var(--paper)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-display)', fontSize: 12,
              }}>{s.done ? '✓' : ''}</span>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13, color: s.done ? 'var(--ink)' : 'var(--ink-4)' }}>{s.l}</span>
            </div>
          ))}
        </Card>
      </div>

      {/* AUDIT TIMELINE — full width */}
      <div style={{ gridColumn: '1 / -1', marginTop: 8 }}>
        <FileAuditTimeline f={f} kicks={kicks}/>
      </div>
    </div>
  );
}

function StatBox({ big, label, tone }) {
  const isRed = tone === 'red';
  return (
    <div style={{
      border: '1.5px ' + (isRed ? 'solid var(--redline)' : 'dashed var(--ink-5)'),
      borderRadius: 6, padding: '8px 10px',
      background: isRed ? '#fde7e7' : 'var(--paper)',
    }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: isRed ? 'var(--redline)' : 'var(--ink)', lineHeight: 1 }}>{big}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: 1.2, color: 'var(--ink-3)', marginTop: 2 }}>{label.toUpperCase()}</div>
    </div>
  );
}

// =====================================================================
// TRIAGE POPUP — drill into one kicked-out line, fix it in place
// =====================================================================
function TriagePopup({ k, onClose, onResolve, onDrop }) {
  const [val, setVal] = useStateF(suggestedFix(k));
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(26,26,26,0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: 'var(--paper)',
        border: '2px solid var(--ink)', borderRadius: 10,
        boxShadow: 'var(--shadow-sketch-lg)',
        width: 'min(680px, 100%)', maxHeight: '90vh', overflow: 'auto',
      }}>
        {/* header */}
        <div style={{ padding: '14px 18px', borderBottom: '2px solid var(--ink)', background: 'var(--paper-dim)', display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>TRIAGE · LINE {k.ln}</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>{k.payeeName}</span>
          <Badge tone={k.sev === 'CRITICAL' ? 'red' : 'hl'} dashed>{k.sev}</Badge>
          <span style={{ marginLeft: 'auto' }}>
            <Button size="sm" variant="ghost" onClick={onClose}><Icon glyph="✗" size={12}/> close</Button>
          </span>
        </div>

        {/* body */}
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* the failing rule */}
          <div style={{
            border: '2px solid var(--redline)', borderRadius: 6,
            background: '#fde7e7', padding: '10px 12px',
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>
              FAILED RULE · {k.field}
            </div>
            <div style={{ fontFamily: 'var(--font-sketch)', fontSize: 14, marginTop: 4 }}>{k.err}</div>
          </div>

          {/* current values — what we got from the file */}
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6 }}>FROM FILE</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 18px' }}>
              <FieldPair label="payee id"     value={k.payeeId} mono dashed/>
              <FieldPair label="payee name"   value={k.payeeName} dashed/>
              <FieldPair label="amount"       value={fmtMoney(k.amount)} mono dashed/>
              <FieldPair label="period"       value={k.period} mono dashed/>
              <FieldPair label="description"  value={k.desc} dashed style={{ gridColumn: '1 / -1' }}/>
            </div>
          </div>

          {/* the fix-it field */}
          <div style={{ borderTop: '2px dashed var(--ink-5)', paddingTop: 14 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 6 }}>
              FIX · update {k.field} for this line
            </div>
            <Field
              label={fixLabel(k.field)}
              value={val}
              onChange={setVal}
              helper={fixHelper(k.field)}
            />
          </div>

          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--ink-3)' }}>
            this fix applies to THIS line only · for systemic fixes (bad map, dead GL) — flag to admin
          </div>
        </div>

        {/* footer actions */}
        <div style={{
          padding: 14, borderTop: '2px solid var(--ink)', background: 'var(--paper-dim)',
          display: 'flex', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <Button size="sm" variant="ghost" onClick={() => alert('opens full payment-req 360 in new tab')}>
              open full pmt-req →
            </Button>
            <Button size="sm" variant="ghost">flag to admin</Button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <Button size="md" variant="danger" onClick={onDrop}>
              <Icon glyph="✗" size={12}/> drop this line
            </Button>
            <Button size="md" variant="primary" onClick={() => onResolve({ fix: val })}>
              <Icon glyph="✓" size={14}/> fix & re-validate
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function fixLabel(field) {
  return ({
    tin:       'corrected TIN',
    gl_combo:  'new GL combination',
    amount:    'amount override (with justification)',
    payee_ack: 'acknowledge payee (unblocks line)',
    addr:      'remit-to address',
  })[field] || 'corrected value';
}

function fixHelper(field) {
  return ({
    tin:       'format: 9 digits · accepts both EIN (xx-xxxxxxx) and SSN (xxx-xx-xxxx)',
    gl_combo:  'use the source-default GL or pick one from the active list',
    amount:    'keep within source policy · justification recorded in audit log',
    payee_ack: 'this will trigger a payee-ack request to the recipient list',
    addr:      'will write back to payee master if no override exists',
  })[field] || '';
}

function suggestedFix(k) {
  return ({
    tin:       '55-1234567',
    gl_combo:  '51080-200',
    amount:    String(k.amount),
    payee_ack: 'ack',
    addr:      '— pull from payee 360 —',
  })[k.field] || '';
}

// =====================================================================
// AUDIT TIMELINE — events on this file
// =====================================================================
function FileAuditTimeline({ f, kicks }) {
  const events = buildFileEvents(f, kicks);
  return (
    <Card tilt={-0.15} style={{ padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>AUDIT TIMELINE</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-4)' }}>· immutable · per-file</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{events.length} events</span>
        <Button size="sm" variant="ghost"><Icon glyph="↓" size={12}/> export csv</Button>
      </div>
      <div>
        {events.map((e, i) => (
          <div key={i} style={{
            display: 'grid',
            gridTemplateColumns: '110px 24px 90px 130px 1fr',
            gap: 12, alignItems: 'flex-start',
            padding: '10px 0',
            borderBottom: i < events.length - 1 ? '1.5px dashed var(--ink-5)' : 'none',
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)' }}>{e.time}</span>
            <span style={{
              width: 16, height: 16, borderRadius: '50%',
              border: '2px solid var(--ink)',
              background: e.tone === 'red' ? 'var(--redline)' : e.tone === 'hl' ? 'var(--highlight)' : 'var(--ink)',
              marginTop: 2, justifySelf: 'center',
            }}/>
            <Badge dashed>{e.module}</Badge>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 }}>{e.kind}</span>
            <div>
              <span style={{ fontFamily: 'var(--font-sketch)', fontSize: 13 }}>{e.msg}</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)' }}>{e.actor}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function buildFileEvents(f, kicks) {
  const day = f.received.split(' ')[0];
  const tm  = f.received.split(' ')[1] || '09:00';
  const all = [
    { time: f.received, module: '3.0', kind: 'DROP',     msg: `${f.filename} received · ${f.sizeKB} KB · sha256:${f.sha}`, actor: f.dropper },
    { time: day + ' ' + bump(tm, 0, 2), module: '3.0',   kind: 'MAP',      msg: `mapping applied · ${f.source} v3 · ${f.rows} lines parsed`, actor: 'svc-acct' },
    { time: day + ' ' + bump(tm, 0, 4), module: '3.8',   kind: 'VALIDATE', msg: `per-line validation · ${f.validated} pass · ${f.kickouts} fail`, actor: 'svc-acct', tone: f.kickouts > 0 ? 'hl' : undefined },
    f.kickouts > 0
      ? { time: day + ' ' + bump(tm, 0, 5), module: '3.8', kind: 'KICKOUTS', tone: 'red', msg: `${kicks.filter(k => k.sev === 'CRITICAL').length} CRITICAL · ${kicks.filter(k => k.sev === 'WARNING').length} WARNING · awaiting triage`, actor: 'svc-acct' }
      : null,
    f.status === 'BatchAckPending'
      ? { time: '—', module: '3.4', kind: 'AWAITING', tone: 'hl', msg: f.secondaryAck && f.primaryAckBy ? `primary ack'd by ${f.primaryAckBy} — awaiting 2nd ack` : 'file ack pending · recipient list notified', actor: f.secondaryAck && f.primaryAckBy ? f.primaryAckBy : '—' }
      : null,
    ['Transmitted','Posted','Paid','Cleared'].includes(f.status)
      ? { time: day + ' 14:02', module: '3.4',   kind: 'ACK',      msg: 'file acknowledged · ready to submit',                                                actor: 'm.tran' }
      : null,
    ['Transmitted','Posted','Paid','Cleared'].includes(f.status)
      ? { time: day + ' 14:02', module: '3.10',  kind: 'SUBMIT',   msg: `FBDI zip built · ${f.id}_FBDI.zip · POST erpintegrations`,                            actor: '3.10 svc-acct' }
      : null,
    ['Transmitted','Posted','Paid','Cleared'].includes(f.status)
      ? { time: day + ' 14:02', module: 'Fusion', kind: 'RECEIVE', msg: `${f.validated} of ${f.rows} invoice rows accepted into AP`,                          actor: 'fusion gateway' }
      : null,
    ['Posted','Paid','Cleared'].includes(f.status)
      ? { time: day + ' 14:09', module: 'Fusion', kind: 'POST',    msg: 'invoices posted · GL combinations valid',                                            actor: 'fusion AP' }
      : null,
    ['Paid','Cleared'].includes(f.status)
      ? { time: day + ' 16:30', module: 'Fusion', kind: 'PAY',     msg: 'PPR completed · ' + (f.source.startsWith('JURY') ? 'ACH issued' : 'check printed') + ' · ' + f.validated + ' lines', actor: 'fusion treasury' }
      : null,
    f.status === 'Cleared'
      ? { time: '+3d 09:01',   module: '3.7',    kind: 'CLEAR',    msg: 'bank recon · all lines cleared',                                                     actor: 'recon job' }
      : null,
  ].filter(Boolean);
  return all;
}

function bump(hhmm, h, m) {
  const [H, M] = hhmm.split(':').map(Number);
  const t = (H * 60 + M + (h * 60) + m);
  const HH = String(Math.floor(t / 60) % 24).padStart(2, '0');
  const MM = String(t % 60).padStart(2, '0');
  return HH + ':' + MM;
}

// =====================================================================
// DOCS + SUPP TABS — light reuse
// =====================================================================
function FileDocs({ f }) {
  return (
    <div style={{ padding: 28 }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 14 }}>
        FILE-LEVEL ATTACHMENTS · RAW FILE, MAPPING SNAPSHOT, VALIDATION LOG
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18 }}>
        <Card tilt={-0.3} style={{ minHeight: 200 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>RAW FILE</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, marginTop: 4 }}>{f.filename}</div>
          <Placeholder height={120} style={{ marginTop: 10 }}>[ raw bytes — {f.sizeKB} KB ]</Placeholder>
        </Card>
        <Card tilt={0.4} style={{ minHeight: 200 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>MAPPING SNAPSHOT</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, marginTop: 4 }}>{f.source}-map-v3.json</div>
          <Placeholder height={120} style={{ marginTop: 10 }}>[ map ]</Placeholder>
        </Card>
        <Card tilt={-0.2} style={{ minHeight: 200 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3 }}>VALIDATION LOG</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, marginTop: 4 }}>{f.id}-validation.txt</div>
          <Placeholder height={120} style={{ marginTop: 10 }}>[ log ]</Placeholder>
        </Card>
      </div>
    </div>
  );
}

function FileSupp({ f }) {
  return (
    <div style={{ padding: 28 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 14 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>supplemental data</span>
        <Badge dashed>reporting + extract only</Badge>
      </div>
      <Card style={{ maxWidth: 720 }} tilt={-0.2}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: 1.3, marginBottom: 10 }}>
          FILE-LEVEL FIELDS · {f.source}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px' }}>
          <FieldPair label="run cycle"   value="2026-05-W2" mono dashed/>
          <FieldPair label="origin host" value={f.dropper === 'kinetech-svc' ? 'kinetech.prod.aws' : 'apio-ftp'} mono dashed/>
          <FieldPair label="schema rev"  value={f.source + '-v3'} mono dashed/>
          <FieldPair label="legacy ref"  value="—" mono dashed/>
        </div>
      </Card>
    </div>
  );
}

Object.assign(window, { File360, FILES });
