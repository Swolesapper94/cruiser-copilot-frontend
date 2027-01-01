# Jess and shop demos

## Review the application

Open [the interactive site review](https://cruiser-copilot.vercel.app/visit-guide) or choose **Test plan** in the shop. It covers Explore, equipment-specific questions, Work, Build, My Project, the sample estimate and the customer’s decision. Responses and comments stay in browser storage. Copy results or save notes to share a report. Use fictional data. A private customer URL grants access to its visit and should stay out of reports.

## How Jess receives the reference

- The instructions in `src/lib/jessPrompt.ts` define behavior. The adapter in `src/lib/jess/catalog.ts` loads the bundled vehicle export, diagnostic tables and profiles. Each new platform supplies a separate pack. The viewer also needs its own compatible assets and registry entry.
- The app sends a question, surface, current component ID, quoted component IDs and a vehicle selection. The server resolves the selection against the matching pack. A changed or missing profile must never silently switch to another vehicle.
- The server builds a graph from the records. Its traversal preserves relationship names, direction and applicability. New records and edges in the supported format appear after a fresh export and build. Only a change in data shape or a new kind of operation needs adapter or tool work.
- The provider can request read-only searches, paths, failure scenarios, inspection topics, manual references and animation targets. The server limits calls and validates returned identifiers. The interface exposes the source, compatible 3D controls and any equipment caveats. Model outages fall back to reference search.
- Exact page IDs use the manual index directly. A locator cannot establish a procedure or specification. The linked checks are summaries. Prices and decisions come from the published visit. The provider receives no private notes, files, access links or price fields from the estimate.

## Deployment

Use server-only variables. Configure a dedicated restricted `JESS_OPENAI_API_KEY` in each environment that should use the model. Without a key, local reference search works. The visits API uses a private Blob store with `BLOB_READ_WRITE_TOKEN` and a separate random 32-byte hex secret for each environment. Use `VISIT_LIVE_KEY` on production and `VISIT_PREVIEW_KEY` on preview. Keep existing keys stable for the life of stored visits. The sample shop receives no real messages, payments or work orders.

The old `/goodes-visit.html` walkthrough is a local and preview fixture. Production builds remove it. The live owner, shop and customer pages use `/?visit=project`, `/workshop` and the generated private portal link.

Run `npm run check:jess` and `npm run check:visits` to verify the graph and simulated visits. The browser suite in `tests/e2e/shop.spec.ts` checks the user paths and saves no production records.
