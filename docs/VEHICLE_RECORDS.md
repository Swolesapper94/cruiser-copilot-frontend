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

Open the injection pump, choose **View component map → Evidence**, then select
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
operating conditions, an incompatible fault or blind practice ends the comparison.
In the running engine select **Instruments → Virtual pump bench** to open
the same calibration layer. Select a compatible **Bench fault** to compare
model movement against the pinned interval. **Restore reference** retains
the point and clears the fault. The readings are simulated. The calculation
scales the midpoint by the change in the animated mechanism. The lost
signal case requires a matching zero-signal observation from the same
series, speed, lever and test conditions.

**Stand only → Simulate a reading** uses an independent deviation slider
for manual ranges at specified pump speeds, including those outside the
animation. On delivery rows, select each of six outlets independently.
Changing the source, variant or point resets the simulated samples.
Neither exercise writes a workshop observation.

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

## Private drawing and position review

Select an existing compatible truck, open **Private factory atlas** and
load the reviewed companion from the owner's device. The client checks
file integrity and vehicle scope before rendering. Keep the companion
outside version control. The checksum does not encrypt the file.
**Build** shows proposed differences and a read-only snapshot. Signed-in
owners can compare current atlas links with a separate authenticated read.
Use **Drawing** to select a box and an independent physical position.
**Holder job** compares one or all six positions and counts common parts
once. **Inspection** tracks evidence requests and progress separately.

Only a deliberate position save adds a journal to a v2 record. Both
clients and the server must support v2 before enabling any real saves.
The journal shares the existing event limit. Export the full record for
recovery. **Legacy export** creates a v1 copy without position evidence,
leaving the current record intact. To reconstruct the full export, retain
the independent journal and revalidate the recombined record against the
v2 schema. Avoid overwriting a newer record with an old export.
Run `npm run check:catalog` for synthetic regression coverage.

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

### Position history and manual recall review

From a selected holder, open Evidence → Open location history. A1–A7 and B1–B7 inspection codes remain independent. A service event for the selected holder can carry its exact position. General component records provide context only. Position evidence is separate for each cylinder and truck, and keeps earlier assertions visible when superseded. Unmapped locations confer no physical identity. No journal entry repopulates the live planner. A kit has no distinct installed-position record in this version.

In Vehicle records choose Review recalls. With no reviews the status is Not checked. Review is read-only until you choose Record recall review and save. Enter the issuer, covered market, campaign if known, reference, result and review dates, reviewer and match basis. Keep full identifiers out of these fields. A potential match is appropriate for incomplete coverage. A confirmed open campaign or scoped negative requires an applicable authoritative result and exact match. A Japanese-market result requires matching vehicle market evidence. A negative is limited to the cited search. Reconcile conflicting reports explicitly. Link dated completion evidence to an open campaign for the same truck and location to document a remedy. Neither that remedy nor service, purchase, delivery or proposal history identifies a replacement.

Full Export retains the linked event history and positions. A legacy copy omits structured reviews, cylinder-specific service and positions. Keep a full backup first. Guest edits stay on this browser. Check the private sync status before closing a signed-in record. If another device saved first, export the unsaved version and review the current truck before resubmitting. Opening a record never converts it. No campaign lookup, identifier submission, automatic authorization, invoice adjustment or manufacturer notification occurs.

## Start a diagnosis for the active truck

1. Sign in and select the truck under **Garage → My vehicles**. Choose
   **Troubleshoot a symptom**. You can also open **Work** on the truck.
2. Check **Active Garage vehicle**. With several trucks, use the vehicle
   selector to switch. A switch clears the previous truck's symptom and notes.
   **Identify another vehicle** still opens the identification steps.
3. Open **Case details** to check the recorded pump and cold advance device.
   Choose **Observed symptom**. For normal cranking without ignition, choose
   **Cranks normally but won’t start → Start visual diagnosis**. If cranking
   speed is uncertain, use **Will not start** and answer the cranking question.
4. In **Checks**, open **Recent history** for the linked truck's previous
   cases and related service. **View workshop timeline** shows the underlying
   entries. History can help you answer whether the trouble followed a repair.
   Reading it supplies no diagnostic answers.

A saved 1HD-T skips engine confirmation. A blank engine needs an explicit
confirmation for this case only. Other engines stay outside the guided 1HD-T
flow. Guest records keep the local confirmation step. The read-only preview
cannot create a private link.

The case uses a snapshot of recorded fields. A full matching model code and
market can carry over. A recorded build month supplies the year without
inventing a day. Transmission type, pump identifier and cold advance status
require compatible fitted or removal evidence at their own targets. A device
observation predating a replaced pump cannot identify the new device. Factory
entries, proposed builds, purchased parts and the selected illustration cannot
verify fitment. Disputed fields stay unresolved. The diagnostic request excludes
record sources, photos, service notes and previous complaint text.

The app rechecks the signed-in Garage before starting. It saves a new case
and links that case vehicle to the selected record. It never updates installed
hardware. If the link fails after creation, check **Garage → Saved cases**
before retrying. A case can exist without a confirmed vehicle link.
