# Reviewing the January work

Use the paired Garage API and the existing owner-scoped edition. A public checkout contains review logic, service locators and synthetic checks. Artwork, raw catalog rows, original manual values and the owner record stay outside Git. The private comparison runs locally in memory. The offline file is sensitive even though it requires the matching vehicle.

## Independent verification

Use the repository lockfiles and a supported Node version. Node 24 works for both projects. Run the following commands in the frontend checkout.

```sh
npm ci
npm run typecheck
npm run lint
npm run check:model
npm run check:records
npm run check:training
npm run check:flow
npm run check:bench
npm run check:catalog
npm run build
```

Run backend typecheck, lint, test, evaluate and build in the companion checkout. Generate vehicle and fuel exports into a temporary directory with the backend's local tsx and compare both files byte for byte with the explorer JSON. Keep the public example mount selector and its tests intact.

The synthetic catalog test exercises station isolation, legacy export, conflicts, the shared operation, 21 review outcomes, 25 sites, 86 placeholder alternatives, changeover handling, control holds and equipment filters. The console explicitly reports skipped private checks. Synthetic rows cannot prove that the original data were reconciled.

For an authorized offline replay set these environment variables locally. Keep them and the resulting private output off hosted runners.

| Variable | Local input |
| --- | --- |
| CATALOG_REVIEW | Reviewed .cruiser-atlas.json file, original or extended edition |
| P | Owner's private kit with the matching record |
| A | Matching private atlas export |
| W | Directory containing the original comparison benchmark |
| B | Companion backend root with the private reviewed fuel references installed |
| PUMP_REVIEW | Optional private pump reference for check:bench |

Run check:catalog again with the five catalog inputs. It verifies the owner key, original totals and changeovers, repeated reconciliation, assignment of inspection fields, conflicting profile filters and the printed and PDF locators for the four joints. Use the extended edition to exercise the valve hardware table. Run check:bench separately with the private pump reference. Never put a vehicle identifier into a URL or commit a real fixture.

## Hands-on review

1. Open the existing HDJ81 in the map. Choose **Private factory atlas**, select the reviewed edition and open **Build**. Compare both profiles before following any drawing. Closing the comparison requires no vehicle save.
2. Under **Drawing**, select **2201 · Injectors** and cylinder 2. Compare the two shim boxes, then use **Holder job** to compare one cylinder with all six. Expand the individual joint for its mating faces, drawing locations and service lock. Only the complete holder accepts holder history. Keep demonstration changes confined to a disposable test vehicle.
3. Open **5251 · Mounts**. Compare both sides and switch on the modified stack. The January right-hand overlap remains open. **Inspection** keeps the evidence checklist separate from fitment.
4. Use **3512 · Valve body** for the early hydraulic stack, lettered set hardware and separate service joints. Use **3608 · Transfer** for part-time and full-time drawing comparisons. The transfer index maps the previous broad group to mechanism context. Three electrical control targets still need separate evidence. Check **A5**. A comparison selection never confirms installed equipment.
5. Use **8301 · Instruments** or **8401 · Relays** for the early cluster and relay shapes. In 3D use **Inspect together** to see the instrument face, relay sockets, valve body stack, pickup or transfer extensions. References illustrate relationships. Do not use the geometry as a measuring, wiring or drilling template.

Automated browser suites live in tests/e2e. Run records, injector, training, practice, garage-controls, pump-evidence, pump-internals, feedback, driveline, electrical and body against a local test server. Hosted CI alone cannot verify owner snapshots, physical inspections or service readiness.

## Private replay from local files

Use a private workstation with the two pinned checkouts and their dependencies installed. Keep all inputs outside Git and hosted runners. Use absolute paths for the variables above. The two original PDFs may stay in a locally synced, private folder. Set `CRUISER_ENGINE_PDF` and `CRUISER_CHASSIS_PDF` to those files, or use the existing backend defaults `data/manuals/engine.pdf` and `data/manuals/chassis.pdf`.

Run `npm run check:private` in the frontend. This checks input structure and the edition digest and vehicle binding. It runs the catalog, pump and manual stream tests independently when each has its own inputs. A missing, blocked or failed check returns a nonzero status. Child output stays suppressed to avoid disclosing private data. The hosted workflow exercises the refusal to run with CI enabled, using no private files.

| Input | What qualifies | What still needs verification |
| --- | --- | --- |
| P | Owner kit, or the project's original offline HTML containing a valid private record | The offline reader parses the inert JSON only. It never executes the page. Check the owner's identity against both atlases. |
| A | Original private reference index JSON for the same vehicle | An illustrated PDF cannot supply its saved component links. |
| CATALOG_REVIEW | Accepted, owner-bound reviewed edition | A newly generated JSON or the illustrated parts index cannot pass the digest check. |
| W | Folder with the independently saved Review_baseline.json | Do not calculate expected totals from the implementation under test. |
| B | Companion backend checkout with reviewed data/manuals/fuel-specs.json | Extracted manual text cannot establish the reviewed facts or page locators. |
| PUMP_REVIEW | Independently reviewed 101-observation stand edition | An embedded pump snapshot or a workshop table cannot replace the reviewed edition. |
| Engine and chassis PDFs | Original matching RM172E and RM184E files | Both must pass the existing 169-row checked stream replay. File names alone do not establish edition. |

The seven new source links must resolve to their original pages on the same current, in-frame January sheets. Archived, ambiguous, mismatched or missing entries stay closed. A green public job or successful input check alone cannot certify this private replay.
