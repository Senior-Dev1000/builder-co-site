# Bridge Pyre

A web app for the **Bridge Pyre** method: turning a construction firm's scattered cost records into forecastable data.

It follows the framework's six stages. Each stage has its own tools and a gate you can't get past until every box is ticked:

| Stage | Question | What the app gives you |
|---|---|---|
| 00 Get ready | Are we set up to start? | Mandate: steward and protected hours, pilot project, definition of cost data, access sign-off |
| 01 Find it | What cost data do we have, and where? | Informal Data Inventory Register, covering all four source kinds (tacit, analogue, fragmented, implicit), with at-risk flags and a check that each holder is a named person |
| 02 Capture it | How do we get it into a computer? | Capture log: status, capture file, written deferrals, interview transcription, and a "never delete first" guard; a fixed interview question sheet |
| 03 Clean it | Is it consistent enough to compare? | Master dataset: CSV import and export, duplicate removal, fixes for units, currency and dates, item-label merging, missing-value %, a random 30-row sample signed by the validator (not the Steward), and a full change log with no silent corrections |
| 04 Store it | Can the right people find it, and trust it? | Rate search with a timed findability test, labelling against your classification, a role permission matrix, an audit trail with reviewer sign-off, and a rulebook (template, issue, download) |
| 05 Use it | Does it forecast better than what we do now? | Held-back back-test against **your own** baseline, a rate forecaster and rate-library export, element-level feature importance fed back to Stage 01, estimator sign-off, a drift log, and a next-cycle trigger |

Where the app can check a gate box against the data, it does. A box whose evidence fails can't be ticked, and a ticked box whose evidence later breaks is flagged. Stage 05 loops back into Stage 01, carrying your data over.

Also included: a glossary and method page, a printable one-page gate checklist, settings for the things the framework tells you to set yourself (classification, currency, units, escalation, location factors, gate thresholds), a JSON backup and restore, and a **sample firm** so you can try every stage.

## Run it

```bash
cd bridge-pyre
npm install
npm run dev      # http://localhost:8080
npm test         # unit tests for the data and gate logic
npm run build    # static site in dist/
```

## Tech

React 18, TypeScript, Vite, Tailwind CSS, React Router, Zustand and lucide-react. This is the same stack Lovable generates. Data is saved in the browser (localStorage) so it runs with no backend. `supabase/schema.sql` has the same model as database tables for when the team needs one shared repository.

```
src/lib/framework.ts   stage text, gates, source kinds, roles, glossary (edit wording here)
src/lib/gates.ts       evidence checks behind each gate box
src/lib/data.ts        cleaning, CSV, search, forecasting, back-test (pure functions, tested)
src/lib/store.ts       app state, audit log, change log, cycles
src/lib/demo.ts        sample firm
src/pages/*            one page per stage tool, plus overview, glossary, print, settings
```

## Using it with Lovable

1. Put this folder at the root of its own GitHub repo, for example by copying `bridge-pyre/` into a new repo. Lovable expects the app at the repo root.
2. In Lovable, connect GitHub and bring in that repo. The exact steps for importing an existing repo change from time to time, so check Lovable's current GitHub docs.
3. To share data across a team, connect Supabase in Lovable, run `supabase/schema.sql`, then ask Lovable to "replace the Zustand persist storage in src/lib/store.ts with Supabase tables from supabase/schema.sql".

## Using it with Floot

Floot builds apps from prompts inside its own platform. If it can't import this code directly, paste it this README and the stage table as the spec, plus `src/lib/framework.ts` (all the method's wording) and `src/lib/gates.ts` (the gate rules).

## Notes on the forecast model

The built-in model is deliberately simple and transparent. For each item it takes the median of comparable rates from the training projects, normalised by location factor and escalated to the target date. Unpriced rows count as error. It exists so the Stage 05 benchmark works from day one. Swap in your analyst's or vendor's model and keep the same benchmark against your own baseline.
