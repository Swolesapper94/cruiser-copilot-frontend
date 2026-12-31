# Cruiser Copilot — frontend

[Workspace review and navigation guide](docs/WORKSPACE_REVIEW.md) · Explore, Build, Work, How it works and Garage

Next.js UI for exploring the 80 Series Land Cruiser, comparing builds and preparing shop requests. The diagnostic workflow covers selected Toyota Land Cruiser 70/80 Series 1HZ and 1HD-T diesel configurations.

This app renders the journey — vehicle identification, symptom interview,
evidence capture, ranked workspace, guided repair, outcome — but it makes none
of the diagnostic decisions itself. Every ranking, gate, locked specification
and recommended test comes from the [`cruiser-copilot-backend`](https://github.com/Swolesapper94/cruiser-copilot-backend)
API. This app is a thin, honest renderer of that API's response.

## Explore, Build and Work

- **Explore** identifies a location on the truck. Open it assembled or exploded. Body and factory references are comparisons. They do not confirm installed equipment or replace a vehicle in Garage.
- **Build** compares visual choices to stock. **Save visual build** stores options and parts prices on this device. **Estimate → Review shop request → Export shop request** creates a private JSON file with request details. Import it from Estimate and recheck fitment and amounts. Review alone sends nothing.
- **Work** starts a symptom or a service plan. A symptom keeps its original location until changed. **Ask shop for pricing** opens Estimate, where the owner chooses what to include. Service proposals transfer as requests for assessment. Private shop rates, practice data and case records stay out of the transfer. Sending a request never authorizes work.

To verify the handoff, choose the LH inner bearing, add an inspection, enter a note and switch to Work. Preview fuel filter service and add it to the plan. Open the pricing request and add the filter explicitly. Check that the preview contains the note and each location once. Leave the request unsent.

The backend's `src/scripts/export-explorer.ts` owns the four public graphs and eleven shared rule modules marked in `.gitattributes`. Change their sources in the paired backend and regenerate the copies. Keep the service workflow's byte comparisons enabled.

## Non-negotiables

1. OEM and community content are shown as separate, labelled groups — never
   distinguished by colour alone.
2. A locked specification is never worked around client-side. If the backend
   says it's locked, no value is shown, full stop.
3. Media is described, never diagnosed. The MVP keeps the file on the device
   and sends only filename, type, size, and the user's written observation.
4. Reduced motion is a first-class mode: every cinematic transition collapses
   to an instant state change, and the current viewpoint is always stated in
   text as well as shown visually.
5. Nothing here ever renders a `confirmed` hypothesis status — the backend
   never emits one in this MVP, and the UI does not add one.

## 1HD-T fuel flow

Open **How it works → Fuel flow** on the home page (`/?view=fuel-flow`) for a read-only tour.
For a case, use **Work → Troubleshoot a symptom** and confirm the correct starting symptom before opening **Fuel flow**.
Select a numbered pipe for a repeating close-up, **All six** for the complete
tour, or a component followed by **View component map** (**Flow map** in a case).
The player supports pause, scrub, restart, speed changes and reduced motion.

- The x-ray trace uses the 3D truck's fitted main tank, filter, pipe and
  injector geometry. Internal passages and bends are illustrative. The trace
  represents supply and delivery only. It cannot measure pressure, identify
  pump outlets or verify the equipment fitted to a specific vehicle.
- Every tour uses the 1HD-T injection order **1 → 4 → 2 → 6 → 3 → 5**
  (RM172E EM-3, A-3 and A-11). Physical labels count from the front.
  The backend exports the sequence. A matching private reference unlocks
  the source link. Signing in cannot change playback order.
- Choose **Animated systems** or **Animate operation** in a supported assembly.
  The player moves the original selectable 3D parts. Use the time slider
  to scrub, the lower slider to separate the assembly, and **Show housings**
  to bring the covers back. **Show trace** adds the functional path on
  supported systems. Reduced-motion users start paused.
- Open [Running 1HD-T](https://cruiser-copilot.vercel.app/?assembly=bottom&trace=running) from **How it works**. Reopening it starts a fresh run in the current viewer.
  Pause, choose a cylinder in firing order, then use the mode selector to
  inspect the crank, valves, timing drive, pump, injectors or turbo at that
  angle. Selecting hardware in the running cutaway opens its detail assembly.
  Select **View component map** to inspect links. **View running engine** restores
  the joined drawing. In the injector section choose one cylinder or follow
  all six, then step through **Pre-lift**, **Main lift** and **Reseat**.
- `engineCycle.ts` derives crank, cam and distributor angles from the public
  cycle and firing order. `engineStage.ts` aligns the original part geometry
  and uses six instances of the same injector. The two wheels share a turbo
  shaft driven by exhaust pulses and regulated by a pressure-actuated bypass. The cylinder strip shows ideal
  180° strokes. Actual valve motion overlaps at gas exchange. Lobe shape,
  injection windows, needle lift, spray and pipe bends are illustrative.
  Six individual pipes connect the delivery holders to the angled injector
  inlets. The center plug and axial leak-off connections stay separate.
  The illustrative outlet sequence follows the pump animation (RM172E
  EM-3, FU-3, FU-16, FU-41). It does not establish physical A–F numbering.
- In [Turbine & compressor](https://cruiser-copilot.vercel.app/?assembly=turbo&trace=boost),
  compare **Light**, **Cruise** and **High**. Each setting shows a settled
  operating point. The bars show relative shaft speed, boost and bypass.
  The model uses illustrative inertia, pressure response and wastegate travel.
  These values cannot be used to set boost or diagnose the actual truck.
- Open the [coupled 1HD-T](https://cruiser-copilot.vercel.app/?assembly=bottom&trace=running&workspace=1) and select **Controls**. From the running pump study choose **Connect to engine**. This keeps the shaft position, speed, temperature and throttle. The turbo takes over from the bench boost slider. The handoff carries no vehicle or case data.
- Tap **Pump → Needle → Burn → Turbo → Signal** to follow a delivery event at one crank position. The last button opens the pump compensator. Use **View running engine** to return. Use **View component map** to inspect the selected component. The part meshes are shared with the exploded views.
- The pump makes one turn per 720 crank degrees. Each one of its six delivery windows drives a pipe and two-stage needle in the 1–4–2–6–3–5 sequence. The timer shifts the start and end together. The governor and compensator limit effective plunger travel until the spill port opens. Exhaust pulses turn the two turbo wheels on a separate shaft. A settled intake signal feeds back to the compensator. The wastegate has its own pressure path.
- **Instruments** compares delivery, needle lift, combustion and exhaust traces against a healthy cycle at the same controls. White markers in **Pump signals** show the healthy reference. For example, a sticking timer can show much the same delivery timing as low housing pressure. Compare pump pressure to timer travel as speed rises. A stuck needle still receives a delivery pulse. Its missing burn weakens the exhaust and can affect boost and metering on all six cylinders. A compression-related misfire can show similar downstream effects while the needle still opens. Toyota RM172E EM-30–31 describes the separate compression check. This example makes no inference about measured pressure.
- [Start blind practice](https://cruiser-copilot.vercel.app/?assembly=bottom&trace=running&workspace=1&practice=1) or choose **Blind practice**. Try an answer, reveal it, compare at the same crank position and open **Fault & tests**. **Next case** excludes the last fault. The exercise runs in memory and never records a real diagnosis. The link starts a fresh draw without putting the fault or cylinder in the URL.
- The ten single-fault exercises cover a stuck injector or severe compression loss on any cylinder, open wastegate, seized turbo, stuck timer, low housing pressure, early governor cutback, loss of compensator pressure, short spill-ring travel and a cold lever that fails to release. The last example is omitted on profiles without the optional ACSD. Unknown fitment remains an example.
- The throttle presets and RPM slider set a steady operating point. The clock is slowed for observation. The model settles mean pressure on each change and integrates relative turbo shaft travel through a cycle. It does not predict real-time spool, speed under load or measured combustion. Port phase, needle delays, burn, pressure, pipe routing and control curves are illustrative. The simulated routing does not specify the installed outlet-to-cylinder connections. Use the correct service data and pump identification for an actual truck.
- [Wiring diagrams](https://cruiser-copilot.vercel.app/?assembly=alternator&component=lamp)
  redraw selected branches from RM172E CH and ST and RM184E W/G 4. Check
  equipment, market and the stated operating condition first. Unknown options
  leave reference alternatives available. Signed-in owners can open their
  manual at the cited page. The dots follow schematic order. **Simulate open**
  interrupts the trace at the selected point and leaves downstream voltage
  unknown. The diagrams cannot establish fitted harness routing or HDJ81V
  applicability. Never infer a wire colour or pin number from a model.
- Open `/?assembly=bottom&trace=cycle` for the 720° crank cycle. The order
  comes from the backend. Each button jumps to a cylinder's firing TDC.
  The crank throws drive the pins and rods through the full stroke.
  Other examples include `/?assembly=alternator&trace=charge`,
  `/?assembly=pump&trace=cam` and `/?assembly=transfer&trace=two`.
  The automatic covers the converter and front pump only. Tooth counts,
  travel, slip and playback speed illustrate operation. Use the correct
  service data for measurements. Changing modes leaves the garage untouched.
- In `src/components/explorer/kinematics.ts`, each pose is solved from
  the current assembly separation. Keep distinct meshes under the same
  part ID when only some pieces move. Add assertions to `scripts/check-flow.ts`
  for shaft speeds, linked endpoints, equipment variants and pose reset.
- The backend exports the public graph with `npx tsx src/scripts/export-explorer.ts
  <frontend-explorer-directory>`. Run `npm run check:flow` to check the
  routes, cylinder sequence, equipment filters and selectable meshes.
- During a case, the server's current check and results color the circuit.
  Shared results apply to the group. A visual mark on one delivery line applies
  only to that line. A delivery hold suppresses pulses without inferring the
  location of a fault. A reported pipe leak stops the trace. Only recorded
  observations update the case. Animation, navigation and scrubbing do not.

Run `npm run check:flow` for geometry, ontology and playback assertions.
The browser scenarios are in `tests/e2e/fuel-flow.spec.ts` and
`tests/e2e/operation.spec.ts`.

## Quick start

This app needs `cruiser-copilot-backend` running (default `http://localhost:4000`).

```bash
# in a sibling checkout of cruiser-copilot-backend
npm ci && npm run dev

# in this repo
npm ci
cp .env.example .env.local   # points at the backend's default port
npm run dev                   # http://127.0.0.1:3000
```

Guest cases work without an account. The backend returns an opaque access
token once per case. The client keeps it in local storage and sends it in
the Authorization header. Signed-in cases use the private garage instead.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (flat config) |
| `npm run test:e2e` | Playwright journey tests (chromium, mobile, reduced motion) |

Playwright needs its browser once: `npx playwright install chromium`. The
Playwright config only starts this frontend (`npm run dev`) — start
`cruiser-copilot-backend` yourself first, since `npm run test:e2e` exercises
the full journey against a real API.

## Layout

```
src/
  app/                    routes: home, /diagnose/[sessionId], /repair/[procedureId]
  components/
    vehicle/               identification wizard + cinematic vehicle stage
    diagnosis/             question card, ranked hypotheses, recommended test,
                           safety gates, conflicts, citations, progress rail
    evidence/              photo/video/measurement capture
    repair/                guided checklist + outcome recorder
  hooks/useReducedMotion.ts
  lib/client/api.ts        authenticated fetch wrapper + contract-version guard
  types/index.ts           public type aliases and local request types
tests/e2e/journey.spec.ts  full MVP journey, reduced-motion, no-confirmation
```

## Diagnostic responses

`src/types/diagnostic.generated.ts` is a type-only export from the paired backend. The API client and `src/types/index.ts` retain their existing names. Requests and local Garage imports remain separate. No server package, token value or catalog lookup is needed at runtime.

Use Node 24 and the lockfiles in both repositories. Set FRONTEND to this checkout and run the following in the backend checkout pinned by PAIRED_BACKEND in service-review.yml.

```sh
npm ci
npm run contract:export -- --check "$FRONTEND/src/types/diagnostic.generated.ts"
```

For a reviewed change, use a new output file in a temporary directory and review its diff. Replace the generated file only with that output. Update PAIRED_BACKEND, then run `npm run typecheck` and `npm run check:contract` here. The paired service workflow separately checks response bytes, catalog parity and browser behavior. Never generate over the existing consumer to make a failing check green.

The client rejects an explicit incompatible version before updating case history. A valid legacy response may omit the version. Keep the current client and backend paired until both sides of an incompatible change are ready. No upgrade to a vehicle profile changes this contract.

## Review and pilot workspace

`/review` provides extraction import, a state-filtered queue, claims beside their
source passages, vehicle scope, duplicate warnings, review decisions and history.
Enter the backend `INGESTION_ADMIN_TOKEN`; it is held in component memory only.
No administrator credential is bundled or stored in browser storage.

`/garage` lists the signed-in owner's cases and repair manuals. Guests see
only the sessions created in this browser. The API needs persistent storage. Sessions can be deleted and a plain-text technician handoff can be
downloaded from the diagnostic workspace. The download contains diagnostic data
but never session access tokens.

## Safety

This tool assists a competent person; it does not replace one. Diesel
injection systems operate at pressures that cause serious injury. Work cold,
support the vehicle properly, and stop when reality stops matching the
procedure.

## Vehicle history

Open **My vehicles** on the map or in the garage to manage HDJ80 and HDJ81
profiles. Use the [vehicle records guide](docs/VEHICLE_RECORDS.md) to compare
documented factory parts with installed equipment, link history to the
exploded diagram and back up private records.

Resume a session and open Vehicle history to record an activity, date, optional
odometer reading in kilometres and notes. Use New case for this vehicle to
share vehicle identity while starting another interview. The timeline combines
linked cases available to the current owner or guest browser. Independent intake starts a new
vehicle, even for identical model codes. Updates to vehicle details affect the
current case only. Handoff exports include the current case history only.

For a same-origin setup with the API on the same machine at 127.0.0.1:4000,
set NEXT_PUBLIC_API_BASE_URL to the empty string at build and startup.

## Interactive vehicle explorer

The home page shows a procedural 80 Series schematic. Select an assembly by
search or by clicking the model. Drag to orbit and scroll or pinch to zoom.
The separation control moves assemblies apart. In isolation it separates the
illustrative pieces within the current assembly. These positions do not
describe fitment, removal order or an exact vehicle configuration.

The **Work → Troubleshoot a symptom** form records the selected area and any viewed component
in the complaint. Only the observed symptom starts the interview. The default
leaves the model code unset. Choose HDJ80 or HDJ81V only if identified, or use
`/identify` for another configuration. WebGL 2 is optional for list navigation.

### Factory comparisons

With no saved truck or active case selected, open **Whole truck → Inspector →
Factory reference**. Compare the HDJ81 automatic with the HDJ80 manual in
the same viewer. A comparison changes the equipment filters and can be shared
with `/?configuration=hdj80-1hdt-manual`. It never writes to Garage. The
HDJ80 uses the existing UK 1992 body illustration by default. Body dimensions
can be changed separately and do not establish a vehicle's trim or market.

The viewer ships with the last checked registry. Opening the picker or a
reference link loads compatible additions from `/api/catalog/v1/registry`.
An incompatible or unavailable API leaves the included profiles usable.
Add supported combinations through the
[backend configuration data](https://github.com/Swolesapper94/cruiser-copilot-backend/blob/main/docs/VEHICLE_CATALOG.md).
For new geometry or timing, update the paired release, regenerate the viewer
exports and run the model, flow, records and browser checks.

### 1HD-T rotary distributor pump

Open `/?assembly=pump` or select Injection pump and Open assembly → Exploded.
The truck and isolated view share one model. Pick any of the thirteen reference groups
in the model or list. Follow the relation buttons, expand the manual citation
for printed and PDF pages, or use Inspect for an individual close-up. The
head and delivery views start facing the six outlets marked A–F in FU-41.
These are position labels. Select a displayed delivery valve or open
`/?assembly=pump&component=delivery&cylinder=2`. Follow the matching pipe
and injector or select **All** to restore the group. The shared delivery
template binds the displayed cylinder paths to the existing animation cycle.
Confirm physical port numbering and routing on the actual installation.
The schematic has no dimensional, assembly-order or calibration authority.

The backend supplies the reference graph and optional HDJ81V catalogue
lookup. The latter uses the full Japanese model code and production month.
A candidate does not establish fitment. The catalogue and session are
independent. Without an API the 3D model and indexed part list still work.

See the [source and applicability notes](https://github.com/Swolesapper94/cruiser-copilot-backend/blob/main/docs/WORKSHOP_ONTOLOGY.md#1hd-t-injection-pump-reference).

### Failure modes and specs

Open `/?assembly=pump`, choose a group or leave the whole pump selected,
then choose **Failure modes & specs**. Filter by symptom or search by part,
test, unit or printed manual page. **Tests & specs** reverses the path from
a check to the modes it can inform. **Show in 3D** highlights the parent
group. Some internal features share a mesh. The model is schematic.

The web application gets check descriptions and locators from the assembly
API. **Load local JSON** accepts an owner's private RM172E reference. It reads
only compatible rows in memory, ignores any supplied replacement graph, and
discards the rows when the dialog closes. The file stays on your device.
Only open files from a trusted source. Format checks cannot certify the
numbers or identify the pump. There is no write to the diagnostic session.

To build an offline HTML file with the same controls and a 3D viewer,
use a trusted, private export that includes the assembly graph snapshot.
With dependencies installed, run the following from this repository.

```sh
npm run build:pump-book -- ../cruiser-copilot-backend/data/manuals/pump-specs.json
```

Open `out/1HD-T-pump.html` in a browser with JavaScript enabled. WebGL 2
enables the optional model. No API or internet connection is required. Both
the JSON and this generated HTML contain private reference data. Keep them
out of Git, web roots and deployments.

### Cloud preview

Install dependencies with `npm ci` in each checkout. Keep both repositories
side by side or set `CRUISER_BACKEND_DIR` to the backend root. From this
checkout run the following.

```sh
npm run build:preview
npm run preview
```

The production build uses a same-origin `/api` rewrite. Only expose port 3000
through an owner-only preview. The launcher binds the API to loopback on 4000
and stops both processes together. Register `npm run preview` as the workspace
wake command. Run the preview build again after frontend or rewrite changes.
The public GitHub repositories contain the source code. A running preview
requires a workspace or host running both services.

### Truck, subsystem and component views

The perspective view opens with the truck assembled in Classic trim. The
**View** menu groups paint, units, steering layout and camera controls. These
previews leave the factory and installed equipment records alone. Select **Explode** to open
the assembly layout. The private edition supports
[photographs with clickable parts](docs/MODEL_FIDELITY.md#private-photo-navigation).

Select **Panels** or tap a surface on the assembled truck to inspect one of
33 [exterior selections](docs/MODEL_FIDELITY.md#picking-exterior-panels). Use
the slider to separate or refit the surface and **View parts** to open its assembly.
For example, open the [right rear quarter](/?panel=quarter&side=rh).

**View → Dimensions** opens a [stock body comparison](/?shell=jp92&elevation=side)
for eight HDJ80 and HDJ81V references. Switch between side, front and rear,
check the linked sources and use **View → Save PNG** to save a dimensioned drawing.
The [model notes](docs/MODEL_FIDELITY.md#body-dimensions) distinguish published
values, estimates and illustrative panel surfaces.

The explorer covers 76 assemblies and 1,207 selectable component groups.
These counts describe the model.
A group can represent several matching pieces, such as the six piston and
rod assemblies. Select **Open assembly → Exploded**, choose a group and use **Inspect**
for a close-up. The assembly slider moves rigid groups along authored paths.
Movement is for visibility and implies no service sequence.

Open a deep link such as `/?assembly=injectors&component=capsule`.
To isolate the third cylinder, open `/?assembly=valvetrain&cylinder=3`.
Each piston and both valves link to the matching injection pipe.
Use **Inspect together** in the timing, oil and wheel-end assemblies to
[open a focused view](docs/MODEL_FIDELITY.md#engine-bottom-end-timing-drive-oil-and-front-axle).
For the [driveline](docs/MODEL_FIDELITY.md#driveline-and-locks), compare
HF2A and HF1A directly in the transfer view. Compare rear carrier types
independently of the front axle and wheel hubs.
For [suspension, steering and brakes](docs/MODEL_FIDELITY.md#suspension-steering-and-brakes),
start at `/?assembly=rearRide&component=seat` and follow the shackle bracket
to the rear brake load valve.
Search also finds interior components. Mechanical links cross assembly
boundaries and the back link retraces a route. Numbered markers identify
groups in the list, independently of any Toyota reference numbers. Use
the expand control for a larger workspace, drag to rotate and right-drag
to pan. **View → Save PNG** renders the current camera to a PNG with a
target long edge of 3200 pixels and a 7.5 megapixel cap. Markers and the
application UI stay out of the export.

### Fuel system explorer

Start at `/?assembly=pipes&component=line3`. Choose **Fuel tests & specs**
for symptoms, hypotheses, tests and alternative explanations. Each check
lists the workshop setting, observations, manual pages and links back to
related hypotheses. **Fuel paths** follows the suction, delivery and two
return paths. **Variants** changes comparisons for this view only.
Optional equipment appears in isolated views while unknown. Select the
matching options to show it on the truck. An explicit exclusion removes
the corresponding hardware, links and checks.

For the pump, use **Failure modes & specs** for internal pump work or
**Wider fuel system** to investigate supply and delivery. Unverified
reference data never changes the diagnostic score. The 80 Series viewer
excludes the PCS-only branch. Filter pump records by market, gearbox,
compensation, cold-start equipment and solenoid rating independently.
The HDJ81V model and month selector displays third-party leads for
the complete holder only. Confirm the actual pump and nozzle before use.

Load the combined private book with **Fuel tests & specs → Load JSON**.
The browser reads the values into memory and uses the public graphs for
navigation. The app does not upload the file. Load only a trusted copy.
Reloading clears these settings. The public snapshots contain neither
the table values nor the owner's records.

To refresh the graphs from the matching backend checkout, run from the
frontend root with dependencies installed in both repositories.

```sh
(cd ../cruiser-copilot-backend && npx tsx src/scripts/export-explorer.ts ../cruiser-copilot-frontend/src/components/explorer)
npm run check:model
```

The model check verifies mesh coverage, finite geometry, independent
separation tracks, pump names, link destinations and assembled mesh bounds
for each stock reference. It cannot certify panel geometry. See [model fidelity and reference capture](docs/MODEL_FIDELITY.md).

The private truck edition accepts the combined fuel book or the older
pump-only book. The older file omits fuel tables outside the pump.

```sh
npm run build:pump-book -- ../cruiser-copilot-backend/data/manuals/fuel-specs.json --truck
```

Open `out/LC80-explorer.html` locally. WebGL 2 is needed to render 3D.
Vehicle selection, the mechanical graph and the included diagnostic references
work offline. Session creation, online catalogue lookup and evidence review
remain in the web app. Never publish this generated file.

### Production hosting and private imports

Deploy this repository as a Next.js project. Set the server build variable
`CRUISER_API_ORIGIN` to the verified HTTPS production origin of the API,
without a path or trailing slash. Vercel serves API calls through a
same-origin rewrite. Only the API project has access to its private store.
Use a separate API for preview deployments and keep production credentials
out of preview builds.

A protected Vercel preview without an API origin serves the public, pinned
`configurationRegistry.json` at `GET /api/catalog/v1/registry`. The
`X-Cruiser-Catalog: paired-export` response header identifies this snapshot.
It follows the preview commit. No Garage, authentication or write endpoints
are provided by this route. With an API origin set, all API requests go to
that backend first. A backend error stays visible to the caller. Production
requires its configured API even if the public export is present.

For the single-owner garage, configure a separate private store on the
production API. Open **Sign in → First time? Use setup code** once and save
a unique password in your password manager. On another device choose
**Sign in**. The explorer automatically loads the active vehicle, its
provisioned photos and manual tables. **Garage · Saved sessions** includes
the repair manuals, which require a live session on each request.
Use **Private garage → Sign out on all devices** to revoke sessions.

Vehicle record changes use revision checks to avoid lost updates. Wait for
**Saved** before closing. If a concurrent edit is rejected, export the
unsaved record before reloading. Browser-only data created before sign-in
stays separate. No automatic migration or deletion occurs.

In guest mode select **My vehicles → Import** on the vehicle map. A plain vehicle
record works as before. A private kit (`cruiser.private.1`) can include
the record, a validated photo pack, and matching private fuel reference
tables. The browser requests the public reference schema to check the
tables. The kit itself stays on the device. Reimport the file after a
reload to restore photos and values without replacing your saved record.
The record remains in that browser's storage until removed. Use a trusted
device and protect local backups. Anyone with the kit can read its contents.

New diagnostic cases send a complaint and selected vehicle information to
the API. Guest case access depends on a separate token held in this
browser. Signed-in cases are associated with the owner on the server. Keep private vehicle imports, source documents and photographs
out of the repository and deployment inputs.

### Private photo and diagram references

With a provisioned truck selected, open **Garage → Reference library**.
Choose **Linked references** on a 3D panel, assembly or component for
its matching photographs and drawings. **Assembly references** offers
broader context when no exact link exists. Search a part name, callout,
or candidate part number with or without its hyphen. Use the selectable
code list for small labels on mobile. Only mapped codes link straight to
a 3D part. Other codes show candidates alongside the diagram's links.

The one-way Drive snapshot is scoped to the existing owner vehicle ID.
Keep the snapshot and media in the private API store, outside both source
repositories and deployment bundles. The authenticated index endpoint
is `GET /api/garage/atlas`. The client validates the index, keeps it in
memory, then requests each selected image from a same-origin authenticated
route. Only explicit clicks open original Drive links. New Drive files
require a reviewed refresh. The garage has no Google refresh token.
Reference links never write service events, fitted equipment or factory
specifications. Run `npm run check:records` to test with synthetic fixtures.

## Explore and teach

Open [the clamp bolt](http://127.0.0.1:3000/?assembly=injectors&component=bolt&view=map) or choose **View component map** from the part inspector. Drag the part in the center to turn it, or drag the background to orbit the connections. **Enlarge part** isolates it. Click a neighboring model to bring it to the center. The **Links** tab shows the connecting parts between assemblies. Select either end of the relationship in the inspector to explore that component. **Parts** lists siblings and parents. **Faults** and **Tests** show relevant failure modes and cited checks. **Open in 3D** returns to the exploded assembly with the focused hardware selected. Hover the model, focus a numbered pin, or expand **Part guide** on a touch device.

The graph borrows the explorer's WebGL context, detailed geometry and material shaders. Each part has its own display scale for legibility. The spacing and size differences in the graph do not represent fitment or physical proportions. With WebGL unavailable, labels and symbols still support navigation. During a case, use **Mark part** on the focused hardware to record observations in the same history as the exploded view.

The 80 Series diagram resolver uses a catalogue group and code together. Unambiguous component matches, multiple positions, related families and drawing-only references are distinct. Signed-in library data is resolved in memory. Neither a component link nor a manual reference proves installed equipment. A manual comparison is temporary and does not edit the truck. The spec tooltip uses explicit bindings in `training.ts` and withholds private numbers in cases.

Under **Work → Troubleshoot a symptom**, choose **Will not start** or **Hard to start**. Answer the cranking question, select a check and save an observation. **Mark part** captures visual condition separately from completion of a workshop check. Returning to a case keeps a pending concern in view. A mark never changes the scoring or grants permission to perform a procedure.

Run `npm run check:training` to exercise every graph target, equipment filtering, private value gates and catalogue ambiguity. `tests/e2e/training.spec.ts` exercises navigation, reload and cranking follow-up against a local API.

### Visual diagnosis in the truck

Choose **Work → Troubleshoot a symptom → Cranks normally but won’t start**, or use [the no-start link](https://cruiser-copilot.vercel.app/?symptom=no-start). Submit only after confirming normal cranking and no eventual start. The general interview reaches the same view via **Will not start → Normal speed → No**.

Follow a projected marker or the checklist to the engine bay, exploded assembly, component map or linked test. The installed view locates an assembly when the detailed part only exists in the exploded model. Colors describe observations at a location. They do not identify a failed part. The server provides route membership, applicability and progress. **Show all checks** also lets you preview bypassed items. Use the equipment section to record verified ACSD fitment for this case. Signed-in manual links open private RM172E pages. The signed-out view uses public page locators.

The renderer reuses the existing WebGL context and a separate picking layer for the highlighted systems. With WebGL disabled, the checklist and labelled component map still work. Run `npm run test:e2e -- visual-diagnosis.spec.ts` against a local backend to check both entry paths, observation history, variant filtering and navigation.

### Electrical training

Choose **How it works → Virtual multimeter** or [open the conventional starter relay](http://127.0.0.1:3000/?assembly=startControl&component=plug12&view=meter). Pick a station. To practice from symptoms, choose **Blind fault** before placing the leads. Select a lead and tap a terminal on the model or its label. Use **Log** to compare the same pair under different switch conditions. **Check diagnosis** grades a selection. **Reveal** ends the blind attempt with an explanation. The log is temporary and the exercise does not add observations to a real case.

The bench uses the backend's exported `motion.meter` rows. They define the variant, source pages, test condition, terminal pair and qualitative outcome. Faults are simulations. Unsupported pairs give no result. A cold rotor range can appear with a matching private reference. Pin locations are illustrative. Verify the installed equipment before applying a procedure. Never check resistance on an energized circuit.

[Site review and mobile comparison](docs/UX_REVIEW.md)

### Phone workspace and case handoff

- **Explore → Expand view** fills the available browser viewport, including on phones without native fullscreen. [Open the workspace](https://cruiser-copilot.vercel.app/?workspace=1) or [start at the running engine](https://cruiser-copilot.vercel.app/?assembly=bottom&trace=running&workspace=1). Systems and Parts open the browser. Inspect or Controls opens the selected part's existing tools. Tap the active button again to put the panel away. Exit keeps the current view and part. The component map reuses the renderer.
- **Diagnosis → Results → Visual results** shows the locations supplied for a matching 80 Series 1HD-T case. Choose Checks to review observations on the active route and saved part marks. Possibilities shows how interview evidence supports or weighs against a hypothesis. Locations are illustrative. A highlighted assembly may stand in for an internal part. Select Exploded to see the detailed model. The model and the bench never turn a possibility into a confirmed failure.
- **Results → Repair guides** opens a reference in the current case. A saved guide also appears in Checks. The current step comes from the authenticated case, including applicability and specification locks. The first unfinished prerequisite takes priority. Preview next and All steps let you read ahead without recording work. Only a successful save advances the guide. Opening an outcome form does not mark the suggested diagnostic test as performed.
- **Work → Repair guide preview** opens the [read-only pump timing guide](https://cruiser-copilot.vercel.app/repair/proc-injection-pump-timing) without accessing any case. The catalog currently contains this one eight-step guide. Placeholder source records cannot establish a timing value. Use a verified factory procedure matched to the actual equipment before any physical work.

Use the local backend and run `npm run test:e2e -- workspace.spec.ts` to exercise the handoffs with test data. The case tests require a local backend on port 4000 or the localhost URL in `TEST_LOCAL_API`. Only the two read-only flows are designed for production checks.

### Injection pump in the garage

Open [the timing animation](https://cruiser-copilot.vercel.app/repair/proc-injection-pump-timing?demo=timing), or choose **Injection pump → Controls → Timing animation** in the full-screen explorer. The standalone preview starts paused. An applicable diagnostic case also offers the animation within its repair guide.

- **Access → Gauge → Lift → Refit** shows the head plug bolt and seal, the axial adapter and dial, the plunger contact and the new gasket on refit. The dial has no numerical calibration. Scrub to inspect a pose. Dragging or zooming takes over camera control until you tap Reset camera.
- Tap the dial to open **Installed pump timing**. Tap hardware to find it in **Exploded**, or choose **View component map**. Select **List** for full-width connections, **Graph** for the 3D view and the relationship above the diagram to return one step. In the guided repair, the head, plunger and timing test can each return you to a specific scene.
- The hand icon turns on larger controls and opens the component map in list mode. Only the glove preference persists in this browser.
- Tap **Voice → Start listening** to opt in on a supported HTTPS browser. Try “step five”, “show the plunger”, “play animation”, “pause”, “next scene”, “open component map”, “show list”, “open one” and “stop listening”. “Next step” previews a guide step. Completion and reopening require an explicit tap. Readout uses an installed English voice and turns off recognition to prevent feedback.
- The browser may process speech remotely. The app sends no audio or transcripts to the backend and stores neither. Listening stops on tab hide, page exit, recognition errors or 60 seconds without a valid command. Some browsers end sessions sooner. Touch navigation remains available.

The inspection references RM172E EM-23, EM-24 and EM-26. This is a partial training animation. Pump housing and pipework are omitted for visibility. It does not demonstrate all access work, crank positioning, BACS or ACSD preparation, adjustment, torque or leak checks. Confirm the exact vehicle, pump variant, verified procedure and all safety prerequisites before physical work. No manual images or private files are bundled.

Run `npm run check:model` for motion and geometry invariants. `npm run test:e2e -- garage-controls.spec.ts` checks the UI with simulated browser recognition events. Physical microphone and OS speech support require separate device testing.

### Camplate and plunger

Open the [1HD-T pump drive](https://cruiser-copilot.vercel.app/?assembly=pump&component=cam&view=drive&workspace=1) or choose **Injection pump → Controls → Camplate → Plunger**. In the pump component map, choose **Animate relationship** from the pump, face camplate, roller ring or plunger. The viewer checks the existing **Drives**, **Driven by** and **Runs on** links and the applicable pump motion route. The 1HD-T example does not establish fitment on a particular vehicle.

- **Pair only** isolates the camplate and plunger group. Try **With rollers → Side** to see the cam profile rise over the rollers, the pin drive the slotted foot and the return springs compress. **Ghost pump** adds a stationary housing and surrounding equipment for context.
- Pause and drag the lift curve or step forward 15° at a time. Starting at the low point, two steps reach the first peak and two more complete the return. One pump turn contains six lifts. The angle starts at an illustrative low point. Never use the display to set crank timing, measure travel or calibrate the pump.
- Tap a part or its label. **Separate** moves the groups along the same axis as the exploded model. Choose **Assemble** for working contact. **View component map** opens the selected component. Choose **Animate relationship** again to resume paused at that angle. **Open exploded pump** locates the selection in the full assembly. Simply closing the viewer leaves the previous workspace intact.
- Voice commands include “animate relationship”, “with rollers”, “side view”, “pause”, “step forward”, “show the plunger” and “open component map”. Reduced motion starts playback paused.

RM172E FU-51 and FU-56–57 inform the arrangement. The model shares geometry with the exploded pump and a motion function with the running engine. The cam profile and relative lift are illustrative. Run `npm run check:model` to verify the mesh against four roller locations over one turn. The read-only `tests/e2e/pair.spec.ts` covers selection, playback, navigation and glove mode.

### Plunger, spill ring and distributor head

Open [1HD-T fuel delivery](https://cruiser-copilot.vercel.app/?assembly=pump&component=plunger&view=metering&workspace=1) or choose **Injection pump → Controls → Fuel delivery**.

- Choose **Spill port → Compare** to pause at mid-lift with a high fuel request. Switch between **Normal** and **Stuck low**. At the same pump angle the normal ring still covers the port, while the stuck ring has already let fuel spill back into the housing. Drag **Fuel request** to see how ring position changes delivery duration while plunger travel stays the same.
- Play **Cutaway** to follow refill (blue), delivery (orange) and spill (purple). **Outlets** highlights one delivery valve at a time over six strokes. **Separate** hides flow while the parts are apart.
- Select a part, then choose **View component map** or **Open exploded pump**. The ring and plunger belong to one exploded assembly. **Spill ring fault & checks → Tests** links to the plunger sliding fit and governor ball pin checks. **Animate fuel delivery** returns to the paused angle. **See camplate drive** shows what moves the plunger.
- Voice commands include “show fuel delivery”, “spill port”, “compare”, “stuck low” and “normal”.

The model follows RM172E FU-3, FU-41, FU-47 and FU-56–57. The flow paths, lift and delivery windows illustrate the mechanism. They do not give calibrated timing, pressure, fuel volume or a cylinder assignment for each physical outlet. The simulated stuck ring is a training example and never records evidence against a truck.

### Centrifugal governor and flyweights

Open the [1HD-T governor](https://cruiser-copilot.vercel.app/?assembly=pump&component=governor&view=governor&workspace=1) or select **Injection pump → Controls → Governor & flyweights**. The pump component map also offers **Animate governor** on the shaft, governor, camplate, plunger and related governor checks.

1. Select **Light pedal**, then **Add throttle**. The pump pauses at the same lift and speed. Watch the adjusting lever pull the spring, the ring move toward the head and the orange delivery band grow.
2. Select **Speed rises**. The throttle stays put. The four flyweights swing out, their heels push the sleeve and the link pivots. The ball pin draws the ring back. The port opens earlier and delivery per stroke falls.
3. Use **Weights → Separate** to inspect the holder, weights and sleeve. Return to **Linkage**, drag one slider at a time or press **Play** to see the effect of speed on rotation. The playback multiplier only changes how slowly you watch.
4. Choose **Spill port** or **Cutaway** to follow the same setting through delivery. **Back to governor** restores the controls. Moving **Fuel request** manually or pressing **Compare** switches to direct ring control.
5. Tap a part to inspect it. **View component map** and **Open exploded pump** use the existing assembly identities. The shaft, camplate and matched plunger set have separate destinations. The four weights, spring, sleeve and link belong to the governor. Their checks cover holder clearance, lever travel, shaft projection, ball pin engagement and specialist bench cutback. Return with **Animate governor** to keep the paused position.

Voice examples include “show governor”, “show flyweights”, “light pedal”, “add throttle”, “speed rises” and “spill port”. With reduced motion, playback starts paused and the presets change immediately.

Toyota RM172E FU-3, FU-31, FU-47, FU-56–59 and FU-61 inform the mechanism. The model balances speed spring tension against flyweight effort about the link pivot. Coil spacing follows the two moving anchors. The end fittings, damper seat and wire diameter stay fixed in size. This is a qualitative demonstration of all-speed governing with independent throttle and speed inputs. The standalone governor view assumes a released boost limit. Entering from boost control retains the selected pressure. Actual engine acceleration, cold-start enrichment, calibration and pump fitment are outside this study. Gear ratio follows the drawing. The controls do not indicate actual RPM, spring force or fuel quantity. Never test high-speed cutback by free-revving a vehicle.

### 1HD-T boost compensator

Open [Boost control](https://cruiser-copilot.vercel.app/?assembly=pump&component=boost&view=boost&workspace=1) or choose **Injection pump → Controls → Boost compensator**. The opening animation raises intake pressure once. Reduced motion starts paused. The pressure, throttle and speed controls are independent.

1. Pick **Close-up**. Compare **Off boost** with **On boost**. These presets hold the plunger at mid-lift and preserve throttle and speed. Blue arrows show pressure on the diaphragm. The clamped rim stays put while the centre and push rod move down against the spring.
2. In **Linkage**, follow the connecting pin and control lever. They change the upper limit on governor travel. At high demand the ring covers the port longer. At light throttle the governor may already be below the limit. The orange band shows the delivery window and stripes show the part withheld by the limiter.
3. Choose **Lost signal**. Intake boost stays high while pressure at the diaphragm falls. This is a training example. It cannot distinguish a hose leak from a diaphragm fault. **Spill port** retains the pressure, speed and throttle settings. **Back to boost control** returns to the linkage.
4. Tap a part and choose **View component map** or **Open exploded pump**. The compensator internals share the boost assembly. The governor and matched plunger set have their own destinations. Use the fault links and **Tests** to inspect pressure retention, response and hysteresis, or spring and shim heights. **Animate boost** returns to the study. Voice commands include “show boost compensator”, “show diaphragm”, “off boost”, “on boost” and “lost signal”.

The reference is the mechanical distributor pump in Toyota's 1HD-T chapter of RM172E (FU-3, FU-30–31, FU-38–39, FU-47, FU-61, FU-65–67 and FU-84–86). The pressure signal comes from the intake. The animation illustrates the response to that signal without simulating turbo spool or airflow. Pump surfaces, lever ratios, spring laws, pressure steps and stroke fractions are illustrative. The model shows steady force balance and omits transient damping.

Keep European and other destination rows separate, including the applicable BACS branch. The BACS sweep instructions and pressure table disagree. Check the vehicle plate, installed pump tag and matching test plan before selecting calibration data. The reference study does not establish the equipment on an individual HDJ80 or HDJ81.

### Hydraulic timing advance

Open [1HD-T automatic advance](https://cruiser-copilot.vercel.app/?assembly=pump&component=timer&view=timer&workspace=1) or choose **Injection pump → Controls → Automatic advance**. **Animate timing advance** opens the same study from the pump component map, including the timer, feed pump, roller ring, camplate and their related tests.

1. Watch the speed sweep in **Ring**. The pump turns once per two crankshaft revolutions. The vane pump supplies housing pressure, shown in blue. Pressure pushes the timer piston against its spring. The cross-drilled sub-piston carries the slide pin and turns the four-roller ring against shaft rotation. Watch the amber index move against the fixed marks.
2. Compare **Low RPM** and **High RPM**. Both pause at the same shaft position. Open **Cam lift** and drag the white cursor. The amber lift curve moves earlier relative to the dashed baseline while peak lift stays the same. The graph covers one of six lifts per pump revolution. It shows mechanical lift, not a measured injector-opening event. The playback multiplier changes viewing speed only.
3. Compare **Low pressure** with **Stuck piston**. Both examples hold the same high speed and lose travel. In the first, pressure cannot overcome spring preload. In the second, pressure is present and the piston is held at its base position. These examples never add diagnostic evidence to a truck.
4. Choose **Piston → Separate** to inspect the covers, spring, slide pin and sub-piston. Select a label or mesh. **View component map** and **Open exploded pump** use the same component identities as the main pump. Follow **Piston binding → Tests → Automatic advance curve** to the manual check. **Animate timing advance** returns to the paused example. Voice commands include “show automatic advance”, “low RPM”, “high RPM”, “low pressure” and “stuck piston”.

Toyota RM172E FU-3, FU-32 and FU-51–52 establish the arrangement. FU-76–78 separate housing pressure and timer travel. Match the BACS equipment for pressure checks and destination for travel checks. FU-78 and A-14 disagree on an intermediate pump speed outside Europe. Confirm the pump tag and applicable test plan before using calibration data.

The 1HD-T study uses illustrative engine speeds, normalized pressure, spring preload and travel, and an idealized cam profile. It omits transient hydraulics, cold-start and load-sensitive corrections. The shape and travel shown do not identify the pump installed on an individual vehicle.

### Cold start and running injection pump

Open **Injection pump → Controls** and choose **Cold start advance** or **Running pump**. The four views follow the same drive shaft, timer, governor and distributor. Pausing or moving between views keeps the shaft position and controls.

1. In [Cold start](https://cruiser-copilot.vercel.app/?assembly=pump&component=acsd&view=cold&workspace=1), choose **Cold idle** and **Warm up**. Look for the wax plunger extending and the lever releasing the timer and fast-idle stop. Compare timer travel and fuel request at the same engine speed. Use **Fuel temp** to inspect intermediate positions.
2. In [Running pump](https://cruiser-copilot.vercel.app/?assembly=pump&component=timer&view=running&workspace=1), choose **Under load**. Raise engine speed at fixed throttle. The shaft turns at half crankshaft speed. The timer shifts cam lift earlier while the governor weights act on fuel demand.
3. Open **Governor** and reduce **Boost**. Switch to **Delivery** and restore boost. Watch the spill ring and the end of the amber delivery window. Drag the white cursor to pause and step through a lift. Each pump revolution has six lifts.
4. Pick a part and use **View component map** or **Open exploded pump**. **Cold advance and fast idle** opens the linked manual check. **Animate cold start** returns to the linkage. Voice commands include “show running pump”, “show cold start”, “cold idle”, “warm up” and “under load”.

Toyota RM172E covers the timer and roller hardware in FU-51, the automatic cold start device (ACSD) in FU-31–32 and FU-68–69, and the 1HD-T temperature and fast-idle checks in FU-90–91. The model treats the cold lever as a minimum timer position so hydraulic advance can take over without adding the same travel twice. A separate stop sets minimum throttle. Unknown ACSD fitment is shown as a training example. A profile without the device omits the cold mechanism and its controls.

Engine speed and boost are independent inputs. The animation speeds up warm-up and slows shaft motion for inspection. Temperature, pressure, fuel quantity, gear geometry and linkage travel are illustrative. Use the installed pump tag, destination and matching test plan for calibration.
