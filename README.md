# ResourceLab — Operating Systems Project

**Official title:** Deadlock Detection, Avoidance and Resource Allocation Simulator

Bahauddin Zakariya University, Multan • Department of Computer Engineering  
BS Computer Engineering, 5th Semester • Operating Systems

**Submitted by**
- Muhammad Hammad Ali — 2024-CPE-02
- Luqman Sultan — 2024-CPE-20

## Run the application

1. Extract the ZIP completely.
2. Open the `ResourceLab-OS` folder.
3. Double-click `index.html` in a modern browser (Chrome, Edge or Firefox).

The app is fully client-side. No npm install, backend, database, paid APIs or internet connection is necessary. You can also use VS Code Live Server if desired.

## Features

- Configurable 1–10 processes and 1–6 resource types, each with multiple instances.
- Allocation, Max, Need, Request, Total and Available shown in the interface.
- **Avoidance mode:** checks Need and Available; tentatively grants a request and commits only if the resulting state is safe.
- **Detection mode:** grants valid available requests even if unsafe; records unavailable requests and detects deadlocked resource holders.
- Separate safety and detection status indicators; unsafe is not automatically a deadlock.
- Request, release, retry/cancel pending request, completion and termination/recovery.
- Step-by-step algorithm walkthroughs, hypothetical Work vectors and completion sequences.
- Resource usage bars, state badges, event log, reset, JSON import/export and log download.
- Five built-in scenarios, including textbook safe, unsafe-but-not-deadlocked, circular wait, multiple-instance deadlock and zero allocation.

## Folder structure

```text
ResourceLab-OS/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── core/
│   │   ├── vector.js
│   │   ├── model.js
│   │   ├── banker.js
│   │   ├── detection.js
│   │   └── simulator.js
│   ├── data/
│   │   └── scenarios.js
│   ├── ui/
│   │   ├── dashboard.js
│   │   └── scenario-editor.js
│   └── app.js
├── examples/
│   └── deadlock.json
├── tests/
│   ├── engine.test.cjs
│   └── browser-smoke.py
├── docs/
│   ├── ALGORITHMS.md
│   └── DEMO_GUIDE.md
└── README.md
```

### File responsibilities

| File | Purpose |
| --- | --- |
| vector.js | Vector arithmetic, component-wise comparison and cloning |
| model.js | State validation, Available and Need calculations |
| banker.js | Pure safety algorithm, safe sequence and trace |
| detection.js | Pure multiple-instance deadlock detection and trace |
| simulator.js | Transaction management, requests, release, completion, termination and logs |
| scenarios.js | Independent preset data |
| dashboard.js | Display matrices, statuses, resource bars, traces and logs |
| scenario-editor.js | Custom scenario dimensions and editable input grid |
| app.js | Application controller: binds user events to simulator and UI |
| style.css | Responsive dark-theme interface |
| engine.test.cjs | Automated tests using Node's built-in test runner |

The modules use encapsulated classic scripts loaded in dependency order, so the browser can open the HTML directly without an ES module server. The simulator state belongs to a single Simulator instance. Core logic never depends on the DOM.

### Execution flow

```text
User controls / scenario editor
           |
        app.js
           |
      Simulator
      /       \
   Model     Banker / Detection
      \       /
       validated state + trace
                 |
          dashboard.js
```

## Run tests

With Node.js 18+ installed, open the extracted folder in a terminal:

```bash
node --test tests/engine.test.cjs
```

The 18 engine tests verify matrix derivation, valid grants, unsafe and unavailable requests, rollback, deadlock detection, zero-allocation waiters, recovery, release, completion, reset, invalid input and resource conservation. There are no package dependencies.

Optional browser smoke test (requires Playwright for Python and an installed Chromium browser):

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/browser-smoke.py
```

You can set CHROMIUM_PATH to use an existing Chromium executable. The browser script is supplied for reproducible UI checks; Chromium was not installed in the project generation environment, so it was not run successfully there.

## Operating assumptions

- All resource instances of a type are interchangeable and reusable.
- Maximum claims are fixed while a process remains active; each claim is at most the total capacity.
- Every process has one outstanding additional Request vector. Submitting a new valid request replaces any prior outstanding vector if blocked in detection mode, or clears it if granted. Cancellation explicitly clears it.
- Avoidance rejection does not modify any matrices, including existing pending requests. Changing policy does not reset or repair the current state.
- Detection mode does not enforce safety. It permits the system to enter unsafe states.
- Waiting requests are not granted automatically: select the process and use Retry pending.
- The detection algorithm excludes processes holding no resources from the deadlocked holding set; those processes can still be waiting.
- Completion is user-controlled; a process may finish before reaching its maximum claim, as Max is only a declared upper bound. Cancel or grant outstanding requests first.
- Termination is a manual recovery strategy; released resources become available immediately. This is not an optimal victim-selection algorithm.
- Work vectors and sequences in analysis are hypothetical and do not change actual simulation state.
- State is in memory until reset/reload. Export state to save a scenario and import it later.
- This is an educational model, not an OS kernel or real process scheduler. It assumes resources are released at completion and outstanding requests describe current waits.

See the `docs` folder for algorithm explanations and a presentation walkthrough.
