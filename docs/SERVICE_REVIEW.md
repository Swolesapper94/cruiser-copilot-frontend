# January service and electrical review

This comparison applies to the January 1992 HDJ81V-RNPEX, Toyota family 791140, 1HD-T. The model selector identifies the automatic factory application. A comparison, drawing, installed assertion and proposal represent different claims. No selection confirms fitted equipment. Leave service values and ordering locked.

## Inspect a visit

Open the map at `/?assembly=injectors&component=holder` and choose **Review service work**. The matching private atlas also has a **Service plan** tab. The map does not require an owner file. The atlas retains the active drawing and selected cylinder as context, private joint references when available, and inspection links. Each review is transient and scoped to the current context.

1. Choose **C2**, **C5**, **Fuel filter** and **Transfer warning switch → Yes**. Under **Parts**, check two holders, seats, O-rings and clamp sets. The common pipe has six hollow bolts and twelve seal faces. The filter adds one element with a gasket and a switch seal. The drain seal stays separate for inspection.
2. Expand a hardware row and select its part or task. **Steps** shows prerequisites, known tools, materials, source locators and links to the existing exploded parts. **Evidence** separates the position journal, catalog comparison, proposed equipment and unresolved checks.
3. Compare the heated and standard head. Unknown shows both head drawings. Modified withholds the standard element procedure. The comparison never adds heater or mounting hardware to an element change.
4. Add pump replacement. Six nozzle ends now have two referring tasks. The other six ends are at the pump. A single opening is a planning assumption that needs confirmation. An original pump inspection cannot satisfy the post-install timing check.
5. Add radiator replacement and the intercooler proposal. Review the evidence holds. Neither operation generates unverified hardware. An intake part is a context link for a proposed installation.

## Review sourcing in Parts

1. In the private development preview, open **Private preview** to check the evidence status or switch to the pump, diagnosis or original manuals. The injector link opens the map. Choose **Review service work → C2 → Fuel filter → Parts**. Under **Demand by position**, open a row for its references and originating step. **Earlier purchases** appears for relevant dated history. Check different part numbers against the manufacturer's application and revision documentation. A purchase cannot establish an installation, a supersession or current stock.
2. Under **Scope**, add **C5**. With the same switch setting, holder count changes to two. The common return still has twelve positions. Deselect C5 for the original scope. Compare **All holders** and **Clear plan**. Clearing the plan or reloading discards the private draft. Each vehicle has a separate context.
3. **Parts → What needs checking** explains the unresolved positions. **Try seal example** opens an isolated fictional exercise. Compare a kit with four seals against loose packs. The exercise never prices any truck part.
4. For a real comparison, set the pricing date independently of the 1992 application. **Add fitment** requires a documented range, precise component, position, equipment, manufacturer revision, source and inspection reference. Select each additional position covered by the same application and inspection. **Load evidence** replaces parts, applications, kits and offers with a validated private JSON packet. Supplier selections reset. Only matching site decisions carry forward. Use it for scoped alternatives, supersession links and itemized kit contents. The paired backend documents the format in `docs/PARTS_SOURCING.md`. No files are uploaded.
5. Select one supported replacement per position and the number of documented kits. **Add offer** records a dated supplier observation. Select the desired listing explicitly under **Net quantities and supplier comparison**. Price and minimum refer to packs. Available quantity refers to individual units. Enter known freight, taxes and fees for each shipment, including zero only if documented. Mixed currencies, missing amounts or unresolved replacement decisions prevent a full landed total. Check availability and lead time separately.
6. Use **Clear sourcing** before another comparison. Inputs stay in the browser tab. The draft cannot place an order, authorize a repair, change a calibration or write to vehicle history.

### From a no-start finding to a service comparison

Use a training case for the walkthrough. A recorded check belongs to that case. Everything inside **Service plan** is a temporary comparison, including flags, sourcing and time entries.

1. Open **Work → Troubleshoot a symptom**, choose **HDJ81V** and **Cranks normally but won’t start**, then select **Start visual diagnosis**. For this fictional branch only, record **Fuel present → No leaks → Looks OK → Looks OK → Looks OK**. The active check should be **Nozzle pressure**. These are workshop report inputs. Do not perform a live injection or pressure test for the demo.
2. Select **C2** and **C5** only if the report identifies them. Choose **Issue found → Compare C2 + C5 holders**. The planner opens on **Technician**. Without positions, **Compare holder service** opens Scope with no inferred cylinders. An uncertain result keeps the hold and cannot prefill a comparison.
3. Tap the right arrow to **Holder positions**, or use **Voice navigation → Start listening → Next stage**. Voice is optional. Voice navigation never approves work, posts evidence or closes a check. **Read stage** uses an available local English voice. Glove mode enlarges controls. The browser may send speech to its recognition provider.
4. Open **Positions and exceptions**. Choose **C2 · Clamp bolt** under **Find position**. **Flag** adds one reminder to **Visit follow-ups**. **Review** opens the existing Parts decision at C2. C5 stays independent. **Back to stage** returns to the selected work. A flag grants no credit for inspection or reuse.
5. Use **Locate in 3D** to inspect a component in the case, then **Resume service plan**. Click a task title to review its prerequisites under **Steps**. The stage selector groups adjacent tasks in service-plan order and leaves the actual tasks, joint counts, tests and timing evidence intact. Navigation never marks a step done.
6. Choose **Add separate filter service**. In **Scope**, set the comparison head to Standard, switch transfer to Yes and the intake to Original. Under **Labor → Try labor example**, the synthetic combined job is 120 technician-minutes and $240 against $360 separately. Parts can remain on hold. The Technician summary uses the same calculator. Only the existing evidence controls can resolve a Parts hold.
7. Close the planner to resume the same case. Removing a position discards its reminder. Clearing the plan, reloading or changing vehicle or finding clears the private draft. **Reopen** invalidates a previous issue handoff. Reloading a saved case can recover the original reported positions, never the discarded draft.

The server identifies a comparison by the current held check and exact inspection action. It never scans notes for cylinder numbers. A pump supply concern offers filter comparison. Injection timing and applicable cold advance concerns offer pump inspection. A timing guide is linked only when the case supplies that procedure. A suspected pipe leak keeps the stop instruction. The vehicle association comes from the case binding, never from a model string or whichever Garage truck is open. A conflicting application withholds fitment. Neither the finding nor the visit confirms the installed equipment.

Run `npm run check:technician` to compare the stage navigator with the original service graph for all 64 holder subsets, three intake layouts, 13 filter options, ten pump options and four radiator/intercooler selections. The audit checks task identity and order, parent dependencies, cylinder coverage and distinct closure and test stages. The browser checks use the paired local scripted API with fictional cases.

### Mechanic decisions

1. Open **Review service work → Scope**. Select C2 and C5, the original intake pipe, fuel filter, standard head and switch transfer **Yes**. Under **Parts**, there are 20 initial replacement positions. Under **Mechanic decisions**, 15 hardware positions and one refit question are open.
2. Choose **Review position**. Check the part, joint, original rule, applicable equipment, source locators and requesting step. Leave hardware at **Needs inspection** until the renewal rule and condition are known. Document the source, inspection, reviewer, review date and rationale. Review dates must be on or before the pricing date. **Reuse** leaves the site in the plan without a purchase. **Replace** makes it available to **Add fitment**. Mandatory replacement cannot be waived.
3. If one inspection covers more identical sites, tick only the additional positions it actually covers. Apply to the selected positions. Each position keeps a separate decision. Existing exceptions are preserved. **Next open position** moves to the next unresolved decision.
4. For the intake flange, document whether the original pipe will go back on. Yes requires one gasket. No needs a documented exclusion. Unknown or changed intake layouts retain the relevant hold. For pump work answer the opening question independently for the existing and replacement plugs. Keep the switch transfer choice in **Scope**.
5. Under **What needs checking**, review remaining actions. Match each required site and select an applicable offer. Known supplier subtotals and shipments can be visible while the complete visit stays on hold. Check stock separately. Reopening a site or losing its evidence withholds the total. Service, ordering and calibration remain locked.
6. **Clear sourcing** discards the sourcing and review draft. **Clear plan** also removes the task selection. Reload and vehicle changes discard the draft. No decision is written to Garage.

The isolated browser scenario in `tests/e2e/sourcing.spec.ts` uses test-only prices. With matching one-dollar items, one six-dollar shipment and explicit zero tax and fees, the 20 items make a $26 shipment while the visit is on hold. Documented reuse and one priced refit gasket yield $27. Replacing the C2 clamp bolt yields $28 once fitment and pricing are complete. Reuse restores $27. Dropping C5 restores $24. No test prices populate a real plan.

## Scope of technical evidence

- **Holder** — RM172E FU-16, FU-17 and FU-26 cover access and replacement. The internal retaining-nut job remains outside scope. Review actual holder revision and set contents at each position.
- **Filter** — FU-4 and FU-5 distinguish element, transferred warning switch and drain. Confirm existing head and switch. Keep the element gasket inside the unit count.
- **Pump** — FU-28–29 and FU-93–95 cover removal and installation. Check the specific 1HD-T row where a step refers to another engine's pipe procedure. EM-23–26 supplies timing context. Confirm the pump tag, control options, fitted pipe routing and applicable specification. The cold-advance coolant branch is conditional. Retain separate timing, leak and closure checks.
- **Radiator** — CO-4–5 covers coolant service and CO-12 supports inspection. Obtain the matching vehicle removal and installation procedure, cooler, hose, shroud and mounting details before resolving any shared coolant work.
- **Intercooler** — TC-5, TC-8 and TC-9 contextualize the existing intake. A kit bill of materials, instructions, measured route, support design and mechanic review remain outstanding.

The backend owns `src/lib/knowledge/servicePlan.ts`. The paired explorer export copies its pure resolver alongside the public JSON snapshots. The resolver takes comparison choices only. Each invocation covers one hypothetical visit and one opening per physical joint. Grouping retains each occurrence and every requesting step. Start a separate review for a later opening. Target identity alone cannot distinguish opposite ends of a pipe or two seals on a banjo eye.

## Cooling and intake comparison

In the map choose **Radiator → Review service work → Scope → Radiator**, then open **Evidence**. The private atlas opens each confirmed source sheet. The public view names the sheet and original page. The page numbers belong to the illustrated parts index, including its earlier and later drawings.

| Factory context | Source view and page | What to check |
| --- | --- | --- |
| Water pump and fan drive | 1601-0003 p. 20 | Identify coupling and shroud clearance. |
| Radiator and water outlet | 1603-0005 p. 21 and 1603-0009 p. 22 | Compare both views with the actual tank, necks, hoses, mounts and insulators. |
| Automatic cooler circuit | 3514-0002 p. 64 | Follow each line from the transmission. Record any tank connection, external cooler or bypass separately. |
| Manifold | 1701-0005 p. 24 and 1701-0006 p. 25 | Trace the original charge path, hose connection and boost compensator signal. |
| Air cleaner | 1703-0004 p. 27 | Distinguish the compressor inlet from its pressurized outlet. |

Use **Steps** to compare CO-12 §1 cap relief with §2 circuit retention. They share a tester and have separate purposes. Never open a hot cooling system. CO-4 and CO-5 establish coolant service. The HDJ80 fill table does not verify the Japanese HDJ81 configuration. Record heater circuits and obtain the applicable chassis procedure before confirming fluid, removal, torque or restoration requirements.

Select two holders and **Original 1HD-T pipe**. FU-16 §1 and FU-26 §4 point to EM-34 §6 and EM-38 §3. Count one access joint per visit, with three pipe bolts, a new gasket on original refit and one clamp bolt to loosen. TC-10 §2 and TC-15 §11 identify the boost signal connection. Unknown or changed pipework withholds these counts. The adjacent 1PZ and 1HZ instructions do not apply.

**Intercooler proposal** compares a front route with bonnet clearance for a top route. TC-8 describes the factory inspection. Neither proposed layout creates installed parts. A kit replacing the original pipe may remove the original refit task. Confirm scope before counting any shared work.

### Outstanding evidence

- [ ] Match the radiator label, ports, supports, cooler routing, shroud and heater arrangement with photographs. Obtain the applicable radiator removal and installation pages and component breakdown.
- [ ] Identify the exact kit, instructions, vehicle application and parts list. Record pipe diameters, clearances through engine movement, brackets, ducts and mounting points.
- [ ] Have a mechanic review coolant handling, automatic cooler interfaces, combined work order, boost signal routing, supports and the post-install leak check.
- [ ] Run the [private replay](JANUARY_ACCEPTANCE.md) with the independent inputs. Keep the pump tag, physical fitment and kit approval separate from software acceptance.

## Electrical references

Open **Wiring diagrams → Terminals & checks** on the alternator or starter. Choose the appropriate branch and a terminal reference. **Locate in 3D** and **Terminal map** reuse the existing component IDs. The meter, animated trace and simulated open remain separate controls.

- Compare L with S, IG and B using CH-3 and the charging inspection references. IGN and CHG have different roles. Confirm actual wiring before identifying a junction.
- ST-13 and ST-14 separate the start request, conventional and converter circuits. ST-26 distinguishes the starter relay coil ST/E and switched contacts B/MG. ST-28 uses the timer harness view. ST-29 distinguishes converter coil e/g from contact E. ST-30 covers the hold warning relay.
- Return-path labels identify functional endpoints. Japanese connector assignments, splices, physical earth codes and loom routing still need matching evidence. Toyota 67336 and 67379 remain cover leads. Never bridge an interlock, battery bank or relay. Starter voltage cannot establish alternator voltage.

## Compare two customer drafts

Open [the holder](/?assembly=injectors&component=holder) on the local paired site and select **Review service work → Estimate**. The same section is available inside **Service plan** in an authorized atlas. Changes stay in this planner instance. Closing a preview preserves the visit. Clearing the plan, switching vehicles or access, or reloading discards it. A saved document is a local copy under your control.

### Reproduce the fictional visit

1. Select **Try estimate example**. This opens an isolated example with no truck packet. The banner identifies the synthetic date. **Scope** shows C2, original intake, standard filter and switch transfer Yes. **Parts → Mechanic decisions** shows the documented pretend reuse and the single refit gasket. **Labor** uses the 3C task breakdown. The seal and labor exercises in a private visit never feed its customer figures.
2. In **Estimate**, read the 18 positions, $24 private landed cost, $36 retail parts, 105 minutes, $210 labor and $246 total. Choose **Pin as A**. The pin is frozen.
3. Select **Scope → C5 → Estimate**. Read A, B and the signed difference. Each additional holder has its own holder, seat and O-ring. The 12 return seals and intake gasket already belong to the visit. The extra three pieces add $6. The second holder adds 15 minutes and $30 because both jobs use the same documented access, return, closure and test. B totals $282, up $36. Standalone C5 labor is $150. The three jobs separately require 180 minutes and $360 labor. Combined labor uses 120 minutes and $240. The $120 difference is already reflected in the charge. There is no separate-parts savings claim.
4. Use **Preview A** or **Preview B**. Check the date, revision, work and exclusions. Use **Print draft** or **Save PDF** only in the sanitized preview. The browser can save a local PDF. No file is automatically sent. **Close preview** returns to the visit.
5. In **Parts → Mechanic decisions → Review position**, choose **Clamp bolt · C2** and change **Hardware decision** to **Replace**. This example includes alternate evidence. **Estimate** now shows 22 units, $28 landed, $44 retail and $284 total. Restore **Reuse** at that position.
6. Choose **Labor → Try C5 at $150/h → Estimate**. Labor becomes $247.50 and B becomes $289.50. The differing rate basis withholds the delta. Select **Labor → Restore C5 rate**, then **Scope → C5** to deselect it. **Estimate** returns to $246. Add C5 again and choose **Restore A** to return explicitly.
7. To exercise a hold, open any selling line and blank its price. A customer preview loses all amounts and both output actions. Restoring the documented price restores the result. **Parts → Pricing date** beyond January 14, 2026 also holds this example because its rate expires. **End estimate example** resumes the original private plan. **Clear plan** clears both.

### Enter real evidence privately

- Use **Scope** for service, position, equipment and routing, **Parts** for documented mechanic decisions, fitment, kits, dated offers and shipment terms, and **Labor** for supported time, rate and sharing evidence. Resolve evidence conflicts at their source. Viewing a part or photograph never adds work.
- Under **Estimate → Pricing and charges**, document the policy, source revision, reviewer, validity, currency, freight, fee, tax basis and discount. Amounts require explicit values, including zero. Excluded amounts must stay blank. The supported tax base is customer parts plus combined labor, passed freight and fee less discount, rounded once half up in minor units. Use whole basis points. Keep other tax structures unresolved.
- Expand each selling line to check the exact manufacturer revision, steps, positions, pack size and surplus. Enter the documented unit, selling price, source, revision, dates and reviewer or explicitly document a waiver or inclusion. Do not sell kit-covered positions twice. A supplier offer is evidence of cost only.
- Check **Fitment, equipment and service checks**, **Evidence** and the outstanding inspection prompts. Missing tools or skills need attention even on a priced estimate. Explicit confirmed labor-only inspection requires a documented unopened pump plug and no required parts. The radiator and intercooler evidence holds still apply.
- The private screen retains A when B changes. A stale A is historical. Reconcile a changed price, rate, date or revision, or choose **Recalculate and replace A** to pin the reviewed B as a new version. Never use a historical draft to authorize work. The earliest applicable expiry governs. A local saved copy does not update.
- Run the paired browser test with Playwright and Poppler (pdftotext and pdfinfo) installed. Use a throwaway synthetic API and a fresh browser context. The test checks private markers, the printable frame and its accessibility tree, metadata, downloaded PDF text, zero writes and access isolation.

## Acceptance

Run [January acceptance](JANUARY_ACCEPTANCE.md) and the backend tests. The public **Service review** workflow compares all seven exports with the pinned backend revision and exercises Chromium, mobile and reduced motion against a local server. Advance the pin alongside a reviewed backend export. Keep owner kits, personal records, photos, manuals, raw atlas and benchmark outside Git and hosted runners.

Public tests cover cross-date conflicts and explicit supersession, side-specific mount comparison across the January overlap, independent cylinder history, quantity agreement with the holder job, filter options, closed service gates and shared work. An installed match never selects a unique factory mount at an overlap. An installed discrepancy never rewrites factory history. A report can create a conflict without verifying an installation.

The parts draft remains independent of the labor and customer calculations. Performance estimates stay outside the service planner. Physical inspection, documented fitment and private acceptance remain independent of public CI.

## Labor in the same service plan

Use the January comparison, including on desktop or mobile without a private profile. Start from the injector holder at /?assembly=injectors&component=holder. Use a test session when presenting. Opening the service planner waits for the Garage to finish loading the vehicle. A vehicle change replaces the planner. The underlying records remain unchanged.

1. Choose **Review service work → Scope → C2 → Fuel filter**. Select **Original 1HD-T pipe**, **Standard** and **Transfer warning switch → Yes**. Leave pump work off.
2. **Labor → Try labor example** shows a clearly labeled synthetic visit. C2 takes 75 technician-minutes and the filter takes 30. Combined labor is 105 minutes and $210. Parts remain on hold. All monetary figures in this section are fictional.
3. **Scope → C5 → Labor** adds 15 technician-minutes at $120 per hour. Together the jobs take 120 minutes and cost $240. Separately they take 180 minutes and cost $360. Expand **C5 · add 15 min · $30.00**. C5 alone is $150. The other $120 covers an hour of access, common return work, closure and checking already present for C2. Removing C5 subtracts $30. Only a reviewed continuous visit supports sharing.
4. Expand **Holder at C5** in Work sequence, then choose **Step · Holder at C5**. The existing Steps section links to the underlying components. Inspect Evidence and return to Labor. **Try C5 at $150/h** changes just this task to $37.50 and the visit to $247.50. **Restore C5 rate → Scope → C5 → Labor** restores the original 105 minutes and $210. All holders plus the filter total 180 minutes and $360.
5. **Return to private labor → Enter time, rates or shared work** opens the separate in-memory editor. Use **Evidence for** to choose the shop rate, step time, skill rate, task rate or applicable work review. Enter a source, locator and revision, reviewer, date and reason. Confirm qualifications and resources only with evidence. For a time covering several steps, select the included steps on the first entry. Save using **Apply labor evidence**. When changing the active task, apply any edits before leaving the form.
6. Use the **Pricing date** in Parts for both sides. Missing or stale labor rates leave supported effort visible. Per-step arithmetic uses whole technician-minutes multiplied by the hourly rate in minor units and divided by 60. Round once per billed occurrence, half up. See the companion backend's docs/SERVICE_LABOR.md for scope, evidence, coverage, rate precedence and comparison rules.
7. In Parts, inspect **Mechanic decisions**. Synthetic charges never establish reuse, compatibility or fitment. **Try seal example → Example kit → No kit** changes the independent exercise from $66 to $42. **Scope → Clear plan**, reload or switching vehicles discards private visit inputs. No labor approval, service permission or ordering action exists.

### Other demo paths

| Use case | Start path | What to show |
|---|---|---|
| Visual diagnosis | /?symptom=no-start | Start visual diagnosis → Engine bay → Locate Injection pipes → Return to current check → View linked test → Return to starting node → Open in 3D. Review the fuel-delivery evidence before trying a simulated result. |
| Pump and running engine | /?assembly=pump&component=timer&view=running&workspace=1 | Under load → Governor → Delivery → Pump → Connect to engine. Use Instruments for the virtual bench and trace a cylinder to its needle. |
| Concealed fault | /?assembly=bottom&trace=running&workspace=1&practice=1 | Inspect traces, choose a diagnosis, Reveal → Compare healthy → Show fault → Next case → End practice. |
| Manual comparison only | /?assembly=manual&trace=reverse-manual | Reverse gear → stage 5 → Reverse idler and shaft. Inspect the graph, then follow the mainshaft at stage 6. Toggle Show housings to locate the support. RM184E MT-3, MT-13, MT-48 and MT-52 support the arrangement. Tooth counts, dimensions and resulting speeds are illustrative. The January automatic baseline stays separate. |

## Plan from the truck

The [truck workspace walkthrough](TRUCK_WORKSPACE.md) covers the shared Explore and Work views, the C5 example, the keyboard path and private estimate controls.

### Shared supplier selections

In **Parts → Net quantities and supplier comparison**, selecting, replacing or clearing an offer asks once when it changes more than one purchasing position. The confirmation names the affected physical sites. A kit uses its allocated positions. The loose line excludes those positions. Canceling keeps the visit unchanged. The individual product comparison still previews and requires its own site-specific confirmation.

The regression in `sourcing.spec.ts` uses two fictional, dated holder offers with C2 and C5 uncovered. Previously the first selection took effect with no prompt because the selector checked for an existing resolved offer. The test also exercises a split between a kit and a loose holder, both holders in a kit, and the twelve separate return seals.
