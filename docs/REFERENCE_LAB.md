# Cruiser Copilot · tracing the transmission and combination meter

The lab uses the existing vehicle graph, variant filters, parts, inspection controls and engine clock. It records no evidence of installation. A successful trace is a reference exercise and cannot identify hardware in a vehicle.

## Three checks to run

1. **A442F automatic → Trace valve body.** Select D and switch from Gear 2 to O/D. The manual valve stays in D. In second, C0, C1 and B2 apply and F0 reacts. In overdrive, C1, C2 and B0 apply. Switch to L and follow B3. Amber follows supply and the applied clutches or brakes. Blue identifies one-way clutch action. Tap the selector drawing to isolate the manual valve, or tap a clutch to inspect it. View component map opens the existing valve network. Separate the assembly to see the same objects on the trace.
2. **Combination meter → Run cluster with 1HD-T.** Change engine RPM. Only the tachometer follows the command. Select Coolant · sender open and follow Trace. Restore path, close the diagram and confirm the exercise resets. Use Links to open the selected component in the ontology or Part to isolate it in 3D. Repeat with the oil sender. Low indicated oil pressure on a real engine calls for stopping and checking pressure.
3. **Wiring diagrams.** Select Instrument · voltmeter and follow GAUGE through the connectors and meter board to the receiver and functional return. Select a component, then View component map or Open in 3D. Compare Starter relay · timer return on a changeover profile with the starter branch on a conventional profile. The timer return is suppressed for conventional starters. Use Japan · HDJ81V wiring evidence to see the source boundary.

The seven cluster exercises cover a running reference, a persistent charge warning, open and test-load responses for two senders, and a voltmeter comparison. A test load is a separate key-on example. Only the two documented sender opens have a defined response that can be restored from the linked diagram. Other simulated breaks stay local to the diagram. The exercise supplies no actual voltage, oil pressure, temperature or road speed. The pump stand does not drive the cluster.

## Evidence for this increment

| Reference | What it supports | What stays unresolved |
| --- | --- | --- |
| Toyota RM184E AT-5 through AT-7 and AT-32 | Twelve steady-state early A442F rows, one-way elements, manual valve and linkage | Internal flow paths, shift transients, calibration and travel in millimetres |
| [Toyota ATH021F](https://files.landcruiserworkshop.com/manuals/ATH021F.pdf), January 1990, cover and diagram 2 | Shared schematic identifying the manual valve (34), shift valves (39, 41, 43), pump (61) and strainer (62) | A440F-only drawings cannot establish A442F flow. HDJ80 reference applicability does not establish a fitted Japanese unit |
| Toyota RM184E BE-49 to BE-51, BE-56, BE-60, BE-62 | Diesel tachometer example, four housings in BE-50, coolant and oil receiver test direction, voltmeter comparison | Terminal population, market-specific connections, instrument scale, sender calibration |
| Toyota RM172E CH-2, CH-3, CH-6 and ST-13, ST-14 | Charge lamp conditions and two different starter relay returns | Actual alternator fault, fitted starting arrangement or physical ground |
| [Japanese publication covers, photo 10](https://auctions.yahoo.co.jp/jp/auction/o1180317389) | 67336, October 1989 and supplement 67379, August 1991. Both show S-HDJ81V | No inside pages or complete amendment sequence verified. No Japanese pin, colour, ground, fuse position or rating inferred |

## Implementation and checks

- The backend builds routes, range states and source locators in knowledge/motion.ts and knowledge/circuits.ts. The existing part definitions and reciprocal links live in body.ts and driveline.ts. The front end consumes the exported graph. Avoid editing generated JSON by hand.
- The movement of the manual valve and the lines between components are schematic. The model does not move individual shift spools or show oil inside unverified bores. Early hydraulic states are unavailable for incompatible gearbox profiles. Pressures are never synthesized from selector position.
- In the frontend explorer, HydraulicControls and kinematics share the selected route. ClusterPanel and ClusterFace take their state from clusterSignals and the existing running engine. WiringLab shares a sender exercise only when the selected circuit matches. The guest viewer uses these same components.
- Backend checks include npm test, npm run evaluate, typecheck, lint and build. Frontend checks include typecheck, lint, build, check:flow, check:model, check:records, check:training, check:bench and check:catalog. Private comparisons require the matching local reference files. No private input ships in the code package.
- tests/e2e/reference-lab.spec.ts verifies the hydraulic and cluster journeys in the application, including opening the ontology, preserving selection, sender restoration and avoiding vehicle writes. A green suite validates the implementation against the chosen sources. It cannot establish vehicle fitment.
