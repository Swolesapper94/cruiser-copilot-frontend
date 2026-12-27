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
