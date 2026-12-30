# Truck workspace · Phase 4A

The vehicle map and the service planner share a visit. Explore identifies a part. Work offers scope changes. Neither mode treats the rendering as evidence of installed equipment.

The service comparison uses January 1992, Japanese market, HDJ81V-RNPEX, 1HD-T automatic, Toyota catalog 791140. The Classic exterior and body reference are illustrative. The dimensions selector retains its own dated body sources. Confirm each service application separately.

## Quick locations and the Component Map

**Truck** stays at the left of the strip. Swipe, use the mouse wheel or tap the arrows to browse. With a card focused, Left and Right move between assemblies. Home and End go to the first and last cards. Enter opens the focused location. Truck returns to the vehicle and the start of the strip.

The four original shortcuts still locate parts in the engine bay. The remaining cards open the corresponding assembled view, grouped by the same six systems as the drawer. Choosing a group in **Systems** moves the strip to that group without adding work. The illustrated options include alternate configurations. For example, the H151F and A442F cards show different gearbox models and cannot establish the transmission fitted to a vehicle.

Try **Systems → Drivetrain → A442F** in the strip. Choose **View component map** in the inspector. Hover or focus a connected part to trace its path, select it to follow the connection, or choose **List**. **Open in 3D** returns to the hardware. Choose **Map** inside the expanded workspace. Voice accepts “open component map” and “close component map”. Previous bookmarks and voice commands remain compatible.

The strip reads the existing assembly IDs. Each new thumbnail is an offline render of the corresponding model. Run `node scripts/render-locations.mjs` with Playwright Chromium installed to refresh them. Supply one or more assembly IDs after the script name to regenerate just those cards. The five original images retain their custom framing. `npm run check:model` checks for a WebP for every location.

## Controls around the model

- The bottom toolbar stays above **Quick locations** in Explore, Build and Work. Use **− / +** to zoom and the diagonal arrows to expand. On smaller screens the cube and layers icons mark the two ends of the slider.
- Drag the slider between **Assemble** and **Explode** for the truck or an isolated assembly. Select **Panels** or tap a body surface to work on that surface. The slider then controls **Refit** through **Separate**. Choose **View parts** to open its complete exploded assembly.
- In **Panels**, choose a panel and side in the top row. Open a door or tailgate and choose **Look inside**. The RHD and LHD buttons appear in the cabin. **Back outside** keeps the door open. The back arrow returns to the truck.
- **View** groups reset, markers when available, image export and truck settings. On the truck, change paint, steering side or units here. With a panel selected, its approximate dimensions appear here too. Choose **Dimensions** to see the body reference. Escape dismisses the menu before exiting an expanded workspace.

## The two drawers

- **Explore** keeps the 3D model between Systems and Inspector. Pick a system to filter the assembly list. Search covers all systems. Isolating an assembly changes the list to its components. Use **Show whole truck** to return.
- **Inspector** shows the selected location. On the whole truck, the January 1992 catalog baseline stays separate from the dated body reference and the Classic appearance. Changing the reference or paint never changes installed equipment.
- **Work** puts the five service locations above the system groups. Their targets come from the service operations. Choosing one focuses the part. Use the right drawer to choose a position, compare parts, preview work or review the visit. Opening a location never adds it to the visit.
- On desktop, collapse either drawer from its heading. The icon on the remaining rail reopens it. On a phone, tap **Systems** below the truck. The lower drawer expands with the diagonal arrows, collapses with its heading and scrolls independently. Use the mode switch to go back to the same part.

## One-minute walkthrough

Start at **/** on a local frontend paired with the scripted test API. Use a fresh guest window for the demonstration. The exercise supplies fictional inputs only when explicitly selected.

| Time | Action | What to check |
| --- | --- | --- |
| 0–10 s | Select **Work → Practice examples → Try estimate example → Pin as A**. Close the service plan. | C2 and the filter make two jobs. A and B each cost $246 in the exercise. |
| 10–20 s | Switch to **Explore**. Tap the hood or **Open hood**. Choose **Injectors** and **C5**. | The selected holder belongs to cylinder 5. The other five positions are independent. |
| 20–30 s | Choose **Inspect holder in 3D → Explode components**. Switch to **Work**. | The exploded stack stays put. B still shows two jobs. |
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

## Compare parts in Work • Phase 4B

Start with one of these paths.

* Select a location on the truck, then **Work → Compare parts**. Choose the cylinder explicitly for a holder. Pump inspection and replacement have separate actions. The comparison uses a temporary scope when the job is absent. The confirmation names the job it will add.
* Use the comparison icon on a plan line to review that operation without moving the truck. Use the location button to move to the part.
* In **Review estimate → Parts → Compare parts**, select the physical position. The same comparison is available under **Demand by position**. Use **Parts → Load evidence** to import a reviewed local packet, even on an empty visit. Check equipment in Scope before comparing an application.

The installed visit total includes all currently requested work and applicable adjustments. The difference compares a freshly resolved candidate to live B. Read the product card for the manufacturer, number, revision, evidence, contents, installation requirements and holds. Two supplier offers for a single product stay on one card. Open **Supplier offers** and preview an offer explicitly. A change to an offer used elsewhere lists the affected positions and requires confirmation. Shop costs remain in the private Parts controls. Prices, stock, service readiness and approval are independent.

Review an existing product to remove its choice and keep the demand on hold. Use the X on a job to remove the work instead. Undo reapplies only the previous choice or scope bit against current evidence. Replacing the packet, restoring the estimate or leaving the private context invalidates the corresponding undo. No navigation action, diagram or direct assembly link submits work. An intentional diagnostic handoff can supply initial scope.

### One minute with fictional evidence

1. **0–10 s** — Work → Practice examples → Try parts comparison → Pin as A → Close service plan. C2 and filter start at $246. This is separate from both the private visit and Try estimate example.
2. **10–22 s** — Open the hood → Fuel filter → Compare parts. See the current $246 visit, the $252 genuine example and the $258 drop-in example. The fourth product needs adapter contents, head clearance and revised installation time.
3. **22–35 s** — Preview DEMO-DROP-IN and cancel. Preview DEMO-OEM. The item changes from $2 to $8 and the visit changes by $6. Labor remains 105 technician-minutes and $210 under the fictional bulletin. B stays at $246 until Apply to plan.
4. **35–45 s** — Apply once → Review estimate → Parts → Demand by position → Element with gasket. Confirm DEMO-OEM. Close and Undo. B returns to $246 with the original A still pinned. Ordinary pinned A/B conflict checks still apply when the selected site proof differs.
5. **45–55 s** — Injectors → C5 → Compare parts → preview the standard holder. The candidate adds 15 minutes and $36 including parts. The existing visit covers 60 minutes of common access and closure. The other holder requires checks of the C5 clamp, bolt and washer. C2 is unchanged.
6. **55–60 s** — Cancel → Back → Truck → Intake & upgrade → Compare parts. Inspect the proposed route and unresolved kit requirements. No installation or gain has been assumed.

### Real evidence

A reviewed `cruiser.sourcing.1` file uses a single applicable root and directed manufacturer or catalog links. Use the same application for explicitly covered identical sites only. Give each supplier observation a distinct ID and the same product ID for the same revision. The optional sourced origin, purpose and application-specific installation findings are documented in the paired backend's `docs/PARTS_SOURCING.md`. The ordinary-import test is a fictional format example. A packet does not change vehicle history or assert installation.

The reference remains January 1992, Japanese HDJ81V-RNPEX, 1HD-T automatic, catalog 791140. The owner and mechanic must verify the installed revisions by cylinder, clamp renewal basis, filter head, heater, switch, drain, intake and signal route. Retain the pump tag, cold-start controls, mount discrepancy, radiator and cooler routing checks. Intercooler review still requires exact application, kit list, revision, instructions, supports, clearances, airflow and test procedure. The shop supplies dated supplier, retail, rate, time, resource, tax and shared-access evidence. A priced draft never permits service, calibration or ordering.

## Compare intercooler routes in Work

1. From the whole truck choose **Work → Practice examples → Try parts comparison → Pin as A →
   Close service plan**. This opts into a fictional $246 visit. For an ordinary
   estimate skip the example and use the same Work controls.
2. Choose **Open hood → Intake & upgrade → Compare parts**. The Intercooler
   entry in Systems also selects the intake. On a phone, expand the Work sheet
   or scroll within it. Keep the truck in view.
3. Choose **Top mount**. Teal highlights the hood and intake. Only the parts
   exercise supplies paired bench readings at 3,000 rpm. The fictional changes
   are +6 hp, +14 N·m and +4 g/s. Expand the test basis to see measurement
   points and conditions. The current $36 parts and $210 labor (105 minutes)
   remain separate from the unpriced proposal. The baseline is a paired
   measurement, never the saved A estimate.
4. Switch to **Front mount**. Amber highlights the front cooling stack. All
   three readings become Unknown. Expand **Fitment & installation checks**.
   Cancel, Escape, leaving this location or switching to Explore discards the
   preview. No kit is modeled and highlights cannot verify clearance.
5. Choose a route and **Add proposal to plan → Review estimate → Scope**.
   Check the proposed location. Close the planner and use **Undo** to restore
   the previous route and scope. **Review estimate → End estimate example**
   returns to the private visit. Neither printing nor purchasing is authorized
   by a proposed installation.

Before relying on this comparison the owner must identify the installed intake,
boost signal and cooling layout. The shop needs manufacturer application and
revision, instructions, component and hardware lists, bracket support and
clearances through movement, cooling airflow, pipe crossings, ducting, shared
intake access and the leak/boost test method. The estimator needs verified
offers, selling prices and attributable labor. The test operator needs paired
measurements with the same configuration, load, RPM, measurement points,
units, test conditions, method, dates and source. Pricing and measured results
do not validate each other.

### Evidence at the selected location

Open hood → Find Injectors → C2 → C2 · Nozzle holder · Evidence. Compare As built, As maintained and As planned. Switch to Work, preview the C2 replacement and explicitly add it. Choose C5. The C2 replacement stays in the plan while C5 has its own history and work status. Return to Explore or use the holder position buttons without WebGL.

With a practice vehicle record, open location history. Use Add evidence → Work recorded to log a service against the selected holder. A sourced installation needs a separate Add position evidence → Verified installed → Preview entry → Save position entry. Use Verified removal to record a removal. The date, original identifier, source location and reviewer belong to that cylinder. Select the prior records when correcting a disagreement. Open Review recalls to see dated results and outstanding checks. The example estimate hides the private location record.

Return to the same map. Work → Intake & upgrade → Compare parts → Top mount → HPD IK-801HZ-T shows a temporary proposal. Add proposal to plan changes B. Check Scope → Intake pipe comparison, then close the plan and Undo. The intake evidence and previous jobs remain unchanged. A photographed pipe cannot establish kit installation. The Texas inspection card in INTERCOOLER_PREVIEW.md remains applicable.

### Front differential to Birfield on a phone

In Explore open **Front axle and differential** and select **Animate operation** (or open `/?assembly=frontAxle&trace=front-left`).
In the operating trace compare **Turning left · open** with **Locked · equal output speeds**, then close the trace.
Expand **Service study** in the inspector under the model. Choose **Ring gear** (SA-42),
then **Follow the front axle → Birfield**. The viewer separates through the inner race
(SA-27). **Refit** steps back one group at a time, **Reassemble** brings the selected
assembly back to zero. The steps are for visual study. Use the applicable Toyota manual
for actual workshop procedures and verify the differential variant separately.
