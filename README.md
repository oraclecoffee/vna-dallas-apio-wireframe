# APIO — Dallas County Payment Operations (Wireframe)

Interactive wireframe / hi-fi prototype for **APIO Core** — the Dallas County payment-ops application replacing the legacy Fusion AP flows.

## Repository Info

- **GitHub Remote:** [vna-dallas-apio-wireframe](https://github.com/oraclecoffee/vna-dallas-apio-wireframe.git)

## Run it

### Option 1: Direct File Launch
Double-click `APIO.html` or run:
```bash
open APIO.html        # macOS
```
*Note: Due to modern browser security policies (CORS), some browsers (like Chrome or Firefox) may restrict loading local component assets (`.jsx` files) when loaded directly via the `file://` protocol.*

### Option 2: Local Web Server (Recommended)
To run the prototype with full browser support, run a simple local web server from this directory:

**Using Python:**
```bash
python3 -m http.server 8000
```
Then navigate to [http://localhost:8000/APIO.html](http://localhost:8000/APIO.html).

**Using Node.js:**
```bash
npx serve .
# or
npm install -g serve && serve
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

## Troubleshooting

### Git Push HTTP 400 Error
If you run into an HTTP 400 error (`RPC failed; HTTP 400 curl 22`) when pushing large files (such as embedded screenshots/documentation assets) over HTTPS:
```bash
git config http.postBuffer 524288000
```
This increases the HTTP POST buffer size to 500MB, allowing Git to successfully upload all binary components.

## Status

Wireframe / clickable prototype. Not production code.

