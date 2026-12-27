# January service and electrical review

This comparison applies to the January 1992 HDJ81V-RNPEX, Toyota family 791140, 1HD-T. The model selector identifies the automatic factory application. A comparison, drawing, installed assertion and proposal represent different claims. No selection confirms fitted equipment. Leave service values and ordering locked.

## Inspect a visit

Open the map at `/?assembly=injectors&component=holder` and choose **Review service work**. The matching private atlas also has a **Service plan** tab. The map does not require an owner file. The atlas adds the active drawing, selected cylinder, private joint references when available, and inspection links. Each review is transient and scoped to the current context.

1. Choose **C2**, **C5**, **Fuel filter** and **Transfer warning switch → Yes**. Under **Parts**, check two holders, seats, O-rings and clamp sets. The common pipe has six hollow bolts and twelve seal faces. The filter adds one element with a gasket and a switch seal. The drain seal stays separate for inspection.
2. Expand a hardware row and select its part or task. **Steps** shows prerequisites, known tools, materials, source locators and links to the existing exploded parts. **Evidence** separates the position journal, catalog comparison, proposed equipment and unresolved checks.
3. Compare the heated and standard head. Unknown shows both head drawings. Modified withholds the standard element procedure. The comparison never adds heater or mounting hardware to an element change.
4. Add pump replacement. Six nozzle ends now have two referring tasks. The other six ends are at the pump. A single opening is a planning assumption that needs confirmation. An original pump inspection cannot satisfy the post-install timing check.
5. Add radiator replacement and the intercooler proposal. Review the evidence holds. Neither operation generates unverified hardware. An intake part is a context link for a proposed installation.

## Scope of technical evidence

- **Holder** — RM172E FU-16, FU-17 and FU-26 cover access and replacement. The internal retaining-nut job remains outside scope. Review actual holder revision and set contents at each position.
- **Filter** — FU-4 and FU-5 distinguish element, transferred warning switch and drain. Confirm existing head and switch. Keep the element gasket inside the unit count.
- **Pump** — FU-28–29 and FU-93–95 cover removal and installation. Check the specific 1HD-T row where a step refers to another engine's pipe procedure. EM-23–26 supplies timing context. Confirm the pump tag, control options, fitted pipe routing and applicable specification. The cold-advance coolant branch is conditional. Retain separate timing, leak and closure checks.
- **Radiator** — CO-4–5 covers coolant service and CO-12 supports inspection. Obtain the matching vehicle removal and installation procedure, cooler, hose, shroud and mounting details before resolving any shared coolant work.
- **Intercooler** — TC-5, TC-8 and TC-9 contextualize the existing intake. A kit bill of materials, instructions, measured route, support design and mechanic review remain outstanding.

The backend owns `src/lib/knowledge/servicePlan.ts`. The paired explorer export copies its pure resolver alongside the public JSON snapshots. The resolver takes comparison choices only. Each invocation covers one hypothetical visit and one opening per physical joint. Grouping retains each occurrence and every requesting step. Start a separate review for a later opening. Target identity alone cannot distinguish opposite ends of a pipe or two seals on a banjo eye.

## Electrical references

Open **Wiring diagrams → Terminals & checks** on the alternator or starter. Choose the appropriate branch and a terminal reference. **Locate in 3D** and **Terminal ontology** reuse the existing component IDs. The meter, animated trace and simulated open remain separate controls.

- Compare L with S, IG and B using CH-3 and the charging inspection references. IGN and CHG have different roles. Confirm actual wiring before identifying a junction.
- ST-13 and ST-14 separate the start request, conventional and converter circuits. ST-26 distinguishes the starter relay coil ST/E and switched contacts B/MG. ST-28 uses the timer harness view. ST-29 distinguishes converter coil e/g from contact E. ST-30 covers the hold warning relay.
- Return-path labels identify functional endpoints. Japanese connector assignments, splices, physical earth codes and loom routing still need matching evidence. Toyota 67336 and 67379 remain cover leads. Never bridge an interlock, battery bank or relay. Starter voltage cannot establish alternator voltage.

## Acceptance

Run [January acceptance](JANUARY_ACCEPTANCE.md) and the backend tests. The public **Service review** workflow compares all three exports with the pinned backend revision and exercises Chromium, mobile and reduced motion against a local server. Advance the pin alongside a reviewed backend export. Keep owner kits, personal records, photos, manuals, raw atlas and benchmark outside Git and hosted runners.

Public tests cover cross-date conflicts and explicit supersession, side-specific mount comparison across the January overlap, independent cylinder history, quantity agreement with the holder job, filter options, closed service gates and shared work. An installed match never selects a unique factory mount at an overlap. An installed discrepancy never rewrites factory history. A report can create a conflict without verifying an installation.

The model does not calculate pricing, labor or performance. Physical inspection, documented fitment and private acceptance remain independent of public CI.
