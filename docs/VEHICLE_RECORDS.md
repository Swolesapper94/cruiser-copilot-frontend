# Private vehicle records

Open **Garage · Saved sessions → My vehicles** or choose **My vehicles** in the
explorer. Select **New** for a separate truck or **Import** to load an exported
`.cruiser.json` file. Save one profile per physical truck, even when the same
model code appears on both plates. Choose **Reference only** to hide the
private layer.

## Follow a record

1. Search for a part number, component, repair or source. Select a component
   on the record to open the exploded diagram. An entry can point to several
   parts and appears once in the vehicle timeline.
2. On the map, choose **Part history** to see the underlying evidence and
   sources. Assembly history includes the child components. A child never
   inherits the assembly's part number or fitment.
3. Open **Fuel tests & specs** on supported fuel components. The diagrams and
   manual tables are reference material. Unknown variants stay unconfirmed.
   A filter changes the comparison view without writing a truck or a case.
4. In a supported case, choose **Vehicle history → Log work → Link to a part**.
   A saved workshop action appears in the case and links back to the map.
   Use **Add evidence** in the private record to document a verified change
   of hardware.

## Reconcile the build with the physical truck

| Question | What to enter |
| --- | --- |
| Which truck is it? | Under **Details**, enter the plate model, build month and original market if documented. Record the installed engine separately. A year or registration date cannot supply the production month. |
| What did Toyota build? | Use **Part history → Add evidence → Factory build** for a build record or confirmed frame-specific parts listing. Include the exact identifier, source and verification date. A generic catalogue candidate stays unverified. |
| What is installed? | Use **Verified fitted** after reading an installed tag, inspecting the part or obtaining a completed work order. Add the identifier, date and source. Record any documented setup, calibration and conditions separately from the identifier. |
| What has changed? | Record **Removed** on the old part with the date and source. A later verified installation establishes the new identifier. Incompatible reports on the same day leave fitment unresolved. |
| What was proposed or bought? | Use the relevant relationship for an order, cancellation, shipment, delivery or approved work. A work log, photo or report is useful history without independently establishing current fitment. |

Verification is an assertion by the person entering the record. This software
does not authenticate a document or infer a calibration from a part number.
The factory and installed columns compare records for the exact selected part.
Conflicting build evidence stays unresolved. Review the underlying sources
before removing an erroneous entry. Diagnostic scores and locked service
values remain independent.

## Explore 1HD-T pump evidence

Open the injection pump, choose **View ontology → Evidence**, then select
a layer. From a running pump or engine, open **Pump calibration → View pump
evidence** to reach the same graph.

| Layer | What it establishes |
| --- | --- |
| Factory build | Look up catalogue examples by model code. Record a factory part only with build evidence for the specific vehicle. |
| Installed pump | Record an inspection of the complete tag, its source and date. A change in fitment leaves previous entries in the vehicle history. |
| Calibration | Select a measurement, manual and variant. The range, test conditions and page apply to the selected reference. The selection lasts for this study only. |
| Bench readings | Enter a reading from a dated report with the full identifier, test plan and revision, speed and conditions. Per-outlet volume requires the outlet and stroke count. |

### Study a test point

Sign in for the private reference library. A guest can also open the original
reviewed JSON locally. The app checks the edition before use and keeps the
reference in memory. Open **Pump calibration**, choose a series explicitly
and use **Run at … engine rpm** on a supported point. In the pump view,
**Connect to engine** carries the shaft position and point into the engine.
Use **Release point** to return to the illustrative controls. A change in
operating conditions or a fault exercise also ends the comparison.

The display preserves the printed interval. Motion uses its midpoint for
one quantity at a time. Pump speed is half engine speed. There is no
interpolation across speeds or between manuals. Each relative scale uses the
same source, test, variant, unit and stroke count. Delivery scales also
respect the visual linkage stops. The stand signal controls metering while
the simulated turbo responds to combustion. Other motions, forces and phase
angles remain illustrative. Never use the animation for pump adjustment.

Only reviewed manual points in the supported speed range with a motion
mapping can drive the model. The graph keeps installed timing, internal
pre-stroke, cold checks and unverified copies separate. The meaning of
“Others” depends on the specific manual. A tag, a training selection and
a shop report each provide different evidence. None automatically selects
a plan, changes a diagnostic score or authorizes a service setting.

## Coverage and storage

The supported families are HDJ80 and HDJ81, including suffixes such as HDJ80R
and HDJ81V. The record retains the plate code, including an optional leading
type prefix. The client can compare the covered 1HD-T references and a
limited set of Japanese model codes. A different installed engine disables
the quick 1HD-T interview and hides 1HD-T numerical reference values. The
schematic remains available for navigation. The family list does not establish
complete parts coverage across years, markets or engines.

After sign-in, profile contents, source links and case associations are
saved to the owner's private garage. Existing browser data remains separate.
Open the garage on another device or return to its tab to refresh. Changes
also refresh periodically. The owner can revoke access from the account menu.
A manual or export already downloaded to a device remains on that device.

Guest profiles, links and case associations stay in the current browser.
A new case requires explicit confirmation of the 1HD-T for a selected truck.
The API receives the family, engine, basic vehicle type, complaint, selected
area and observations. Guest profiles stay local. Workshop
actions entered in a case are saved by the API. Separately opened cases can
share a timeline when explicitly linked to the same profile. Linking
never transfers a session token or alters the underlying vehicle identities.

Use **Export** to save an updated profile before clearing guest data or
switching devices in guest mode. The file contains plain text and may include sensitive
source links. Protect it like any other personal record. Exporting does not
copy attachments, manual tables, case data or credentials. An existing
profile ID cannot be imported over local edits. Keep a backup before replacing
a profile. The standalone file and web app have independent storage.

## Developer checks

The backend graph supplies the part IDs and relationship vocabulary.
`src/components/records/record.ts` validates imports and implements the
comparison rules. `npm run check:records` exercises the rules with synthetic
fixtures. `npm run check:model` checks the graph against the selectable meshes.
Run `npm run check:bench` with synthetic cases or set `PUMP_REVIEW` to
the private reviewed JSON file to verify the entire edition. Browser workflows
live in `tests/e2e/records.spec.ts` and `tests/e2e/pump-evidence.spec.ts`.

To build a private, self-contained offline copy from trusted local files, run

```sh
npm run build:pump-book -- /private/LC80-fuel.json --truck --record /private/vehicle.cruiser.json
```

Keep the resulting `out/vehicle.cruiser.html` out of version control and
public hosting. The file embeds the supplied manual data and initial profile.
Deleting browser data leaves the original file intact. Opening a source link
leaves the offline viewer and may require the owner's account.
