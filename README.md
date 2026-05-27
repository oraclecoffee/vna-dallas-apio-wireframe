# APIO — Dallas County Payment Operations (Wireframe)

Interactive wireframe / hi-fi prototype for **APIO Core** — the Dallas County payment-ops application replacing the legacy Fusion AP flows.

## Run it

No build step. Just open the entry point in a browser:

```bash
open APIO.html        # macOS
# or just double-click APIO.html
```

The prototype is plain HTML + in-browser Babel (React 18). All assets are local.

## What's in here

| Path | Purpose |
|---|---|
| `APIO.html` | **Entry point.** Springboard → Login → APIO Reviewer side-by-side. |
| `ack.html`, `ap360.html`, `batch360*.html`, `payment360.html`, `payee360.html`, `file360.html` | Individual screens (also reachable from the springboard). |
| `batch-template*.html` | Batch template builder screens. |
| `src/Shell.jsx` | Top-level shell, department switcher, navigation. |
| `src/App.jsx` | Root app + routing between screens. |
| `src/data.jsx` | Seed data — sources, payments, batches, departments. |
| `src/components/*` | Per-screen React components. |
| `fonts/` | Self-hosted display, mono, and sketch fonts. |
| `docs/` | Requirements + flow documents. |

## Departments modeled

Sheriff's Office · HHS · Constables · JPs · Treasurer · **Special Funds** (restitution / court business / Chapter 19 / law library / SF-12 legacy macro)

## Apps in the springboard

- **APIO Core** — primary, in build
- **Email Ack Flow** — kiosk SPA prototype (sketch)
- **Administrator**, **Data Manager**, **AP Automation** — on hold / out of scope

## Status

Wireframe / clickable prototype. Not production code.
