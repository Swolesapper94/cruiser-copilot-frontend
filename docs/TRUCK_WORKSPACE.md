# Truck workspace · Phase 4A

The vehicle map and the service planner share a visit. Explore identifies a part. Plan work offers scope changes. Neither mode treats the rendering as evidence of installed equipment.

The service comparison uses January 1992, Japanese market, HDJ81V-RNPEX, 1HD-T automatic, Toyota catalog 791140. Exterior style and body reference are independent illustration controls. The dimensions selector retains its own dated body sources. Confirm each service application separately.

## One-minute walkthrough

Start at **/** on a local frontend paired with the scripted test API. Use a fresh guest window for the demonstration. The exercise supplies fictional inputs only when explicitly selected.

| Time | Action | What to check |
| --- | --- | --- |
| 0–10 s | Select **Plan work → Try estimate example → Pin as A**. Close the service plan. | C2 and the filter make two jobs. A and B each cost $246 in the exercise. |
| 10–20 s | Switch to **Explore**. Tap the hood or **Open hood**. Choose **Injectors** and **C5**. | The selected holder belongs to cylinder 5. The other five positions are independent. |
| 20–30 s | Choose **Inspect holder in 3D → Explode components**. Switch to **Plan work**. | The exploded stack stays put. B still shows two jobs. |
| 30–40 s | Select **Back to engine bay → Preview replacement · Injector holder C5**. Expand **60 min shared**. | A preview shows $282 after the change. Current B stays at $246. Cancel or Escape discards the candidate. |
| 40–50 s | Choose **Add to plan → Review estimate**. | B now has three jobs. Its customer total is $282. A stays pinned at $246. The labor comparison explains the shared work. |
| 50–60 s | Close the planner, choose the C5 plan line, then **Undo**. | The map locates C5. B returns to $246, with A intact. The remove control on the line also removes that job. |

The customer parts charge goes from $36 to $42. Effort goes from 105 to 120 technician-minutes and labor from $210 to $240. The additional $36 consists of $6 for parts and $30 for labor. A standalone C5 replacement has 75 minutes of labor. The example documents one continuous opening, so access, return work, closure and the leak check are already covered for C2. Their 60 minutes are counted once. A different rate, decision or evidence date may prevent a comparison.

Choose **End estimate example** in the full planner to return to the ordinary visit. **Scope → Clear plan** discards both. Customer preview and local PDF remain subject to the existing timing, completeness and privacy checks.

## Interaction and evidence

- The quick locations and the assembly browser offer keyboard access. On a phone, use the bottom sheet to inspect, collapse or resume. A marker points to visible geometry and can disappear as another part occludes it. The list continues to work without WebGL. Use **Inspect hood panel** for the panel and hinge detail. The projection and the whole-truck hit test use the live scene.
- A cylinder is an explicit position. The map associates C5 with `injectors.holder@5`. The enlarged holder is the existing representative assembly. With no position selected, the inspector requests C1–C6. The map never infers a fitted revision from a mesh.
- The filter uses the head and switch evidence from Scope. The pump offers separate inspection and replacement actions. Radiator work keeps cooler routing and procedure holds. **Intake & upgrade** exposes the proposed intercooler. Check the kit revision, instructions, routing, clearance and review requirements. No selection installs equipment.
- The map passes an address and a portal target to the existing planner. `workActions.ts` maps supported job IDs to and from sites. `MapPlan` derives the proposed input and uses the same `reviewScope`, `estimateVisit` and `compareVisit` as the planner. The temporary comparison never updates pinned A. Add, remove and undo change scope only. Undo carries the last inverse action and a scope check. It cannot recover old rates, packets or inspection records.
- The normal and synthetic visits retain separate inputs. A plan cleared or unmounted on account or vehicle change loses its private state. Pricing runs against the existing UTC clock or the exercise date. A hold remains a hold. A price cannot authorize calibration, purchasing or service.
- Shop pricing, mechanic review and physical verification remain separate. Check the pump tag and routing, each holder revision and renewal criteria, filter head and drain, switch transfer, intake refit and actual shared access. Confirm rates, qualifications, tools and dated supplier and selling evidence privately. Keep the full A1–A7 and B1–B7 inspection backlog.

## Reproduction

Follow [Service review](SERVICE_REVIEW.md) for the paired backend, local API, pinned export comparison and browser dependencies. Use synthetic data in a fresh browser context. On a software renderer, run one browser job at a time. The monorepo-style paths in the GitHub workflow refer to a second checkout of the paired backend.

```sh
npm run typecheck
npm run lint
npm run check:model
npm run check:technician
npm run build:preview
npm run test:e2e -- --retries=0 truck-plan.spec.ts
npm run test:e2e -- --retries=0 --repeat-each=3 sourcing.spec.ts -g "clearing a plan"
npm run test:e2e -- --retries=0 estimate.spec.ts service-plan.spec.ts sourcing.spec.ts technician.spec.ts
```

The browser projects use Chromium, a mobile profile and reduced motion. The map tests check real picks, projected positions, preservation of the orbit and zoom, held candidates, reversible scope, the explicit synthetic exercise and the no-WebGL path. The technician check also round-trips supported map edits through the service and labor graphs.
