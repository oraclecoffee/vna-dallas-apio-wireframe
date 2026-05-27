/* Page route table — plain JS, no Babel.
   Loaded BEFORE React/Babel so href-link rendering doesn't have to wait. */

window.PAGE_PATHS = {
  springboard: 'APIO.html',
  flow:        'flow.html',
  uml:         'uml.html',
  personas:    'personas.html',
  payee360:    'payee360.html',
  payment360:  'payment360.html',
  batch360:    'batch360.html',
  file360:     'file360.html',
  ap360:       'ap360.html',
  search:      'search.html',
  cancellations: 'ap360.html',
  ingest:      'ingest.html',
  post:        'post.html',
  status:      'status.html',
  validation:  'validation.html',
  batchTemplates: 'batch-templates.html',
  ack:         'ack.html',
  vault:       'vault.html',
  sourceCfg:   'source-config.html',
  reporting:   'reporting.html',
  kiosk:       'kiosk.html',
};

window.pagePath = function (id) { return window.PAGE_PATHS[id] || '#'; };

window.goTo = function (id) {
  const p = window.pagePath(id);
  if (p && p !== '#') window.location.href = p;
};

window.HEADERS = {
  springboard: { title: 'springboard', breadcrumb: ['home'], note: '1.8 — APIO Core + sister apps' },
  flow:        { title: 'end-to-end flow', breadcrumb: ['home', 'flow'], note: '§1.9 · one transaction' },
  uml:         { title: 'system sketch',   breadcrumb: ['home', 'sketch'], note: 'rough component / data-flow diagram' },
  personas:    { title: 'personas',        breadcrumb: ['home', 'people'], note: '8 roles · who touches what' },
  payee360:    { title: 'payee 360',       breadcrumb: ['home', '3.1'], note: 'view-primary · edit secondary' },
  payment360:  { title: 'payment req 360', breadcrumb: ['home', '3.2'], note: 'view-primary · edit secondary' },
  batch360:    { title: 'batch 360',       breadcrumb: ['home', '3.5'], note: 'group · view · edit · transmit' },
  file360:     { title: 'file 360',        breadcrumb: ['home', '3.5a'], note: 'drop · validate · triage · submit' },
  ap360:       { title: 'financials',      breadcrumb: ['home', '3.5b'], note: 'AP review · post to Fusion · adjust' },
  search:      { title: 'search',          breadcrumb: ['home', 'search'], note: 'find payments · payees · batches · files · adjustments' },
  cancellations: { title: 'financials',    breadcrumb: ['home', '3.5b'], note: 'AP review · post to Fusion · adjust' },
  ingest:      { title: 'inbound interface', breadcrumb: ['home', '3.0'], note: 'system-fed sources' },
  post:        { title: 'AP interface',    breadcrumb: ['home', '3.10'], note: 'integration to Fusion · action: Post' },
  status:      { title: 'status tracker',  breadcrumb: ['home', '3.7'], note: 'visibility, embedded into 360s' },
  validation:  { title: 'validation engine', breadcrumb: ['home', '3.8'], note: 'data-driven, severity-tiered' },
  batchTemplates: { title: 'batch templates', breadcrumb: ['home', '3.3b'], note: 'recurring batches · many lines per run' },
  ack:         { title: 'acknowledgements (config)', breadcrumb: ['home', '3.4'], note: 'flat · v0.8' },
  vault:       { title: 'document vault',  breadcrumb: ['home', '3.6'], note: 'tagged storage' },
  sourceCfg:   { title: 'source configuration', breadcrumb: ['home', '3.9'], note: 'data-driven knobs' },
  reporting:   { title: 'reporting & extract', breadcrumb: ['home', '3.11'], note: 'multi-sheet xlsx default' },
  kiosk:       { title: 'email ack flow',  breadcrumb: ['sister app'], note: 'email → SSO → approve' },
};
