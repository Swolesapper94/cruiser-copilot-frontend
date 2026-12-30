# Land Cruiser 80 model fidelity and reference capture

## How much detail is achievable?

Zoom, anti-aliasing and a larger export improve the picture immediately.
Reading a bolt pattern, seeing inside a housing or measuring a shaft requires
geometry that contains those features. The stock vehicle has a metric exterior envelope and axle locations. Local
component views use independent illustrative geometry. Use a matched service
drawing or the actual truck for repair and fabrication dimensions.

| View | Working reference | What a higher-fidelity version needs |
| --- | --- | --- |
| Complete truck | Reference-specific length, width, height, wheelbase, tracks and tyres | Confirmed variant, stock or modified stance, square side, front, back and corner photographs, wheelbase and track measurements |
| Chassis and driveline | RM184E frame datums, transmission and transfer-case families | Transmission and axle codes, steering side, transfer type, suspension changes and measured mount locations |
| Engine bay | RM172E engine, fuel, cooling, charging and starting sections | Top and both side views with visible hose paths, wiring, accessory brackets and engine mounts |
| Pump | VE component groups and outlet locations | Fitted pump tag, matched Toyota and pump-maker part listings, calibration sheet and measured interfaces |
| Injectors | RM172E FU-18 two-stage stack and FU-19 through FU-26 inspection references | Holder and nozzle identifiers, a known-scale view of an already removed sample, section drawing or licensed CAD for internal shapes |
| Wheel and brake | Representative wheel end and one front disc brake | Wheel offset, tyre markings, rotor and caliper identification, wheel-end configuration |

### Operating and separating the running gear

1. Choose **How it works → Axles & hubs → Front differential**. Change the operating mode to compare an open carrier in a turn with a locked example. The wheel speeds, gear tooth counts and joint motion illustrate the mechanism. They do not identify a fitted gear ratio or locker.
2. Close the trace. In **Service study**, pick the ring gear or step through one group at a time. Refit reverses a step. Reassemble returns the model to its starting position. Change equipment in Variants when the model shows a different example.
3. Use **Follow the front axle → Birfield** to inspect the knuckle and **See how it works** for steering under drive. The displayed order is for viewing. Consult the applicable Toyota procedure for tools, removal order and installation checks.
4. In **Build → Stance**, change the axle articulation. Open **View all four corners** for the projected arch gap and tyre extension. The projection uses a straight wheel with the body level. Accessory extents are derived from example meshes. Check the actual truck, mounting points, steering sweep and travel before ordering parts.

Manual links in this study point to RM184E SA-17 through SA-31 for the front wheel end and SA-42 through SA-64 for the front carrier. A catalogue callout can identify a drawing location shared by multiple components. Verify part numbers and fitment separately.

### Exploring the exterior

The whole truck opens assembled with the Classic exterior. Opening a photo
pack or a Garage library leaves that appearance alone. Use **Build** for
equipment previews. Drag to orbit, then use **Explode** to see the assemblies
in orthographic projection. Selecting an internal assembly in the list also
separates a closed truck. The model cannot establish installed equipment.

### Opening the truck

Tap the hood to look into the engine bay. Tap a door, its glass or handle
to open the corresponding side. Tap the split gate to lift the glass and
lower the bottom leaf. Use **Close door**, **Close tailgate** or **Close hood**
to return. **Panels** also offers the same side choices without aiming at
a mesh. The stock spare pivots at the modeled right-hand supports before the
split gate opens. Closing reverses the sequence. Treat this as illustrative
until the bracket, swing limits and clearances are measured. The split motion is unavailable on the swing-gate variant.
Leave the opening to disassemble a selected panel separately.

The door and gate pivots follow the fitted shell stations. Travel angles,
internal trim, the cabin floor and the viewing angles are illustrative.
The reference points for each panel are the extreme coordinates of its
visible model batches along the vehicle length, width and vertical axes,
with the panel closed. These spans can include attached trim. They remain
unverified, even when the full body matches the published envelope.
Use a dimensioned body repair drawing, or measurements at identified datums
and square-on photographs with a scale, before using real panel sizes or
pin locations. Wheelbase alone does not establish rake or hinge travel.

### Looking inside

From **Explore**, **Build** or **Work**, open **View** and select
**RHD** or **LHD**. The same preview is available in the cabin after **Look inside**.
The initial right-hand view matches the Japanese 1HD-T automatic reference.
The control uses the existing in-memory **Dash orientation** comparison.
Changing the viewing layout leaves Garage records, fitted equipment and
service choices alone. RH and LH still refer to the vehicle's physical sides.

1. Choose **Panels → RH** on the front door, or tap its skin. Select **Look
   inside** to see the instrument binnacle, glovebox, climate and radio stack,
   automatic shifter and shorter transfer lever. Change steering side. The
   wheel, instruments and pedals should exchange sides with the glovebox.
   The accelerator stays to the right of the brake. In a power-window
   comparison the master switch bank belongs to the driver's door.
2. Choose the rear door skin and **Look inside** to check the second row,
   centre split and belt receivers. **Back outside** keeps the door open.
3. With the Classic spare, choose **Upper tailgate**. Watch the carrier and
   both leaves move. Select **Look inside** to check the carpeted load floor,
   wheel housings, cargo hooks, side trim and seat backs. **Close tailgate**
   returns to the exterior.

The visual references are private right-hand cabin photos, a separate
left-hand restoration series for shape comparisons, and the public
[Japanese Classics 1992 Land Cruiser 4.2TD gallery](https://www.japaneseclassics.com/vehicle/1992-land-cruiser-4-2td/).
The warm cloth, brown dash and wood-rimmed wheel follow the right-hand
photos. The wheel is a styling detail, with no factory originality claim.
The restoration's modifications were excluded. The example shows a two-row
cargo layout. Seat contours, headliner, cargo trim, hardware positions and
hidden routing are approximate. The left-hand option illustrates controls
and sightlines. Verify equipment, clearances, steering components and actual
routing independently before any service or conversion. No photographs are
embedded in the meshes.

### Picking exterior panels

Open a [right quarter panel](/?panel=quarter&side=rh), a [door skin](/?panel=frontSkin)
or the [bonnet](/?panel=bonnet). Click a visible surface directly on the assembled
truck or choose **Panels** for the keyboard and touch controls. The highlight
identifies the exact mesh. The slider moves that skin or fitting between
**Refit** and **Separate**, with a guide line. **View parts** follows the
component into its existing assembly with its inspection links and tests.
**Show whole truck** returns to the selected surface. A side label follows
the direction of travel. Many exploded examples represent both sides.

There are 33 exterior selections. Each mesh batch retains its surface identity
and side, even when neighbouring sections share paint and a parent assembly.
The rear passenger door pane and cargo glass have separate destinations.
Where a swing-out closure or sliding quarter window has been selected, links
respect the selected hardware. The exterior still illustrates a split gate.
An excluded component cannot be opened through the panel control.

Use **View** for the selected panel’s approximate dimensions. The estimates
remain unverified in either unit system. **View → Dimensions** opens the
whole body reference.

The rear flare contour uses landmarks from overlapping views projected
onto a local side plane and resampled around the axle. The model mirrors the
profile across the vehicle. Local triangulation cannot establish metric depth
for smooth reflective paint or hidden metal. Window radii, returns, tread,
door recesses and trim profiles are modelled details. Pulling a surface away
is an inspection aid. Exploded diagrams retain their own illustrative scale.
No source photos, catalogue artwork, camera tracks or owner identifiers are
included in the public model.

### Body dimensions

Select **View → Dimensions**. Choose the market and grade, then
**Side**, **Front** or **Rear**. These views use parallel projection. The
**View → Save PNG** action saves the model with dimension lines. **Back to 3D** restores
the perspective view. The initial example uses the August 1991 to July 1992 Japan VX Limited with a rear spare as a provisional match for January 1992. The VX automatic without the carrier is also available for August 1991 to July 1992. The August 1992 VX remains available for comparison and for reopening earlier saved builds. A reference is a public comparison and cannot set fitted equipment,
choose a diagnostic engine, or identify a specific truck.

The source data and table below use millimetres. Choose **View**
beside zoom to display metric or US dimensions. The orthographic drawing,
its PNG, the inspector and selected panel follow one setting. Inches use
25.4 mm per inch, rounded to two decimal places for display only. Wheelbase
is 2850 mm across these examples.
The 1995 UK entry carries that value and both track widths forward from
1992 as estimates. The other Japanese entries draw on a secondary catalogue
for track, nominal tyre and grade information. **≈** marks estimates.
Length includes the rear spare on the carrier example. Width excludes
mirrors. Stock height excludes a touring rack.

| Reference | Engine | Length × width × height | Front / rear track | Front / rear overhang | Sources |
| --- | --- | --- | --- | --- | --- |
| [HDJ81V · Japan VX · 1989](/?shell=jp89&elevation=side) | 1HD-T | 4820 × 1900 × 1900 | 1575 / 1580 | ≈ 790 / ≈ 1180 | [Toyota Japan · S-HDJ81V-RNMEX](https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60013935/), [Drom · track and tyre](https://www.drom.ru/catalog/toyota/land_cruiser/40319/) |
| [HDJ81V · Japan VX automatic · Aug 1991–Jul 1992](/?shell=jp91vx&elevation=side) | 1HD-T | 4820 × 1900 × 1900 | 1575 / 1580 | ≈ 790 / ≈ 1180 | [Drom · S-HDJ81V · four-speed automatic, RHD, 31 × 10.50 R15](https://www.drom.ru/catalog/toyota/land_cruiser/40309/) |
| [HDJ81V · Japan VX Limited · 1991](/?shell=jp91&elevation=side) | 1HD-T | 4820 × 1900 × 1900 | 1575 / 1580 | ≈ 790 / ≈ 1180 | [Drom · without carrier](https://www.drom.ru/catalog/toyota/land_cruiser/40311/), [Drom · rear spare version](https://www.drom.ru/catalog/toyota/land_cruiser/40310/) |
| [HDJ81V · Japan VX Limited · 1991 · rear spare](/?shell=jp91spare&elevation=side) | 1HD-T | 4970 × 1900 × 1900 | 1575 / 1580 | ≈ 790 / ≈ 1330 | [Drom · rear spare version](https://www.drom.ru/catalog/toyota/land_cruiser/40310/), [Drom · without carrier](https://www.drom.ru/catalog/toyota/land_cruiser/40311/) |
| [HDJ81V · Japan VX · Aug 1992](/?shell=jp92&elevation=side) | 1HD-T | 4820 × 1930 × 1860 | 1595 / 1600 | ≈ 810 / ≈ 1160 | [Drom · S-HDJ81V VX automatic](https://www.drom.ru/catalog/toyota/land_cruiser/40295/), [Drom · VX manual](https://www.drom.ru/catalog/toyota/land_cruiser/40294/) |
| [HDJ81V · Japan VX · 1995](/?shell=jp95&elevation=side) | 1HD-FT | 4820 × 1930 × 1860 | 1595 / 1600 | ≈ 810 / ≈ 1160 | [Drom · KC-HDJ81V VX](https://www.drom.ru/catalog/toyota/land_cruiser/118321/) |
| [HDJ80 · UK VX · 1990](/?shell=uk90&elevation=side) | 1HD-T | 4780 × 1900 × 1890 | 1575 / 1580 | 790 / 1140 | [Toyota UK · launch pack, pp. 9, 11](https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/Land-Cruiser-VX-UK-launch-pack-1990.pdf#page=9) |
| [HDJ80 · UK VX · 1992](/?shell=uk92&elevation=side) | 1HD-T | 4780 × 1900 × 1890 | 1595 / 1600 | 810 / 1120 | [Toyota UK · update, pp. 14, 16](https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/Land-Cruiser-VX-midlife-change-pack-1992.pdf#page=14) |
| [HDJ80 · UK VX / GS diesel · 1995](/?shell=uk95&elevation=side) | 1HD-FT | 4820 × 1930 × 1890 | ≈ 1595 / ≈ 1600 | ≈ 810 / ≈ 1160 | [Toyota UK · VX and GS, p. 5](https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/Land-Cruiser-VX-MC-GS-UK-launch-info.pdf#page=5) |

The UK packs give different overhangs at the same overall length. The
Japanese split uses the corresponding UK front location and allocates
the balance to the rear. Changing the spare moves the rear limit by
150 mm without stretching the roof or moving either axle.

The original mesh is fitted to these dimensions from its undeformed
vertices on every change. The rims and tyres use their own radial mapping.
The nominal tyre size gives an unloaded diameter. Suspension sag, panel
curvature, glass openings, bumpers, wheel designs, lamps, grille treatments
and accessories remain illustrative. No tooling surfaces or body repair
jig coordinates are implied. The 1995 1HD-FT entries compare exteriors
only. The exploded engine remains the 1HD-T reference.

For a closer match, use the model code and build month, a side-on image
with both hubs visible, square front and rear images, tyre markings and
vertical hub-centre-to-arch measurements on level ground. Keep identifiers
and photos in the private garage.

### Reading the side profile

Select **View → Dimensions → Side → Measurements and sources**. The glass angles
are centre-line chords through each rendered pane, measured from vertical
in side projection. They follow the fitted vertices when the grade changes.
The January comparison shows approximately 39° for the windscreen and 18°
for the hatch glass. The geometry uses a shared 80-series shell. The default
carrier, tyre size, stance and window options are provisional.

Two separate camera runs from the private reference set were used to
review the roof, window posts, belt line and door seams. Each landmark was
intersected across views in its own camera system. The projected upper
edge of the middle post moved aft by roughly a tenth of the rear door's
belt span, and the trailing post moved forward by roughly a twentieth.
The common template uses conservative offsets with rounded corners.
The front flare ends ahead of the front door. The leading section of
the rear flare travels with the rear door and shares the fixed flare's
selection ID. The hood, doors and liftgate use the same stations as their
pivots. Hinge hardware, actual swing limits, glazing curvature and the
roof pressing remain illustrative.

| Side observation | Local estimate | Fitted January model | Weakest camera spread | Worst landmark RMS |
| --- | ---: | ---: | ---: | ---: |
| Windscreen | ~39° | ~39° | 55° | 2.82 px |
| Rear glass | ~16° | ~18° | 11° | 2.88 px |

The side observations use the local belt direction and an upper pillar
point. They sample visible edges, whereas the model reports the centre
chord. The rear measurement is sensitive to the short viewing arc. Keep
the difference open for a square side view. RMS describes reprojection
on the original frames. It cannot establish a millimetre tolerance.
Cropped hubs make wheelbase registration unreliable in the clips. The
catalogue envelope and 2,850 mm hub spacing remain independent constraints.
No physical configuration, comparison estimate or garage entry changes.

#### Door and quarter glass review

The right-side walkaround provides another set of relative landmarks.
Use the belt line from the joint between the doors to the rear door's
trailing edge as one unit. These rounded estimates apply in side view.

| Feature | Observation | Use in the model |
| --- | --- | --- |
| Rear passenger door divider | 0.73 along the door at the bottom, about 0.79 at the visible upper edge | Lean the divider aft. Extrapolate the last portion under the visor. Both panes meet on the same line. |
| Rear handle | About 0.85 along, 0.21 below the belt | Move the recess, handle and backing together. |
| Body moulding | Top about 0.46–0.48 below the belt, bottom about 0.60 | Keep the strips level and taper their ends into the wheel openings. |
| Cargo window | The visible right side reads as a single pane with rear louvres outside its seal | Preview a single pane when the glass type is unknown. Only an explicit sliding example shows the extra rail and latch. |

Use the original camera calibration and the same landmark rejection checks
described below. Reflections, tint and the rain visor obscure parts of
the surround. The opposite side is mirrored for visualization. Exact
corner radii, pressing depth, seal sections, trim finish, gaps and glass
equipment on either side still need independent confirmation. The results
do not update Garage or establish fitment.

1. In **Explore → View → Dimensions → Side**, check the highlight over the rear arch,
   the door handles and the trim height. A straight-on view makes a kink
   easier to see. Return with **Back to 3D**.
2. In **Panels → RH → Quarter window**, choose **Separate** and **Refit**.
   The perimeter seal moves with the glass. The louvres stay on the body.
3. Select **Rear door fixed pane**, then **Rear division bar**. Both belong
   to the rear door. Close and reopen it, checking that the forward section
   of the rear flare swings with the door and the rest stays on the quarter.
   The edges should line up again when shut. Repeat on **LH**.
4. For the alternative glass, choose **Quarter window → Explode RH · Quarter
   window → Sliding → Show whole truck**. Check for a rail and latch on the
   cargo pane. Choose **Fixed** in the same assembly to remove them.
5. Run `npm run check:model` and the panel browser checks. The model test
   verifies the divider, glass vertices, equipment visibility and body
   envelope. A passing consistency check cannot establish real panel gaps.

The open front door also shows how the upper frame closes into its
uprights. The painted return and front perimeter seal (`seals.front`)
share a closed path. The ribbed plate belongs to `trimPack.scuff`.
Use **Panels → RH → Front door skin** to check the top corners and sill
from just behind the opening. The frame goes with the door. The threshold
and body seal stay with the shell. The reference shows their appearance,
not a measured seal cross-section, rib count or factory gap.

#### Repeating a survey locally

Keep the survey, marks and camera file outside the checkout. For a
registered sequence, prepare a private JSON object with two fields.

- `run` holds one SIMPLE_RADIAL entry from the survey's Camera-poses.json.
  Use its original image width, height, parameters_f_cx_cy_k and
  world_to_camera_by_frame. Never mix camera systems or crop coordinates.
- `marks` holds five named points. Each maps at least three exact frame
  keys to full-resolution pixel pairs [u, v], with the origin at top left.
  Use two widely spaced positions on the same belt line for `beltA` and
  `beltB`, a higher point in that side plane for `high`, and the two
  ends of the inclination chord for `lower` and `upper`. Keep each
  physical point fixed across the chosen frames. Avoid specular reflections.

```sh
node_modules/.bin/esbuild scripts/review-rake.ts --bundle --platform=node --outfile=out/review-rake.cjs
node out/review-rake.cjs < /private/one-pane.json
```

This offline check reports only a rounded angle and quality indicators.
It rejects points behind a camera, nearly parallel views (under 5°),
RMS above 3 pixels or a residual above 6 pixels. These are review filters,
not Toyota specifications. Review the actual marks for identity, coverage
and perspective before changing the shared surface. Never load a camera
file or owner photo in a production bundle or attach it to a CI run.

#### Rendering and regression checks

The body uses a clear-coated base with filtered flake grain. Glazing
uses angle-dependent attenuation. A local reflection environment, axle
and track-based contact patches and depth shading work without fetching
external images. Build uses the selected width and offset for its settled
contact patches. They illustrate grounding on level ground.

The moving view adapts resolution to observed frame intervals. Sustained
slow frames decrease pixel load, while a longer stable sequence raises
it. The idle resolution, reduced-motion choices, software-renderer path
and still export remain independent. Run `npm run check:model` for the
envelopes, moving seam continuity, camera math and frame budget. Run
`dimensions.spec.ts`, `panels.spec.ts` and `view-motion.spec.ts` against the
paired test app for the interactive paths. A headless run cannot measure
smoothness on a physical phone.

### Inspecting the 1HD-T pump

Open [the assembled pump](/?assembly=pump&view=assembled) and drag to
rotate it. Use **Explode** or the separation slider to follow the shaft,
camplate and plunger. Select **07 Distributive head** and choose **Inspect**
to see its six outlets face on. **Back to pump** returns to the assembly.
The [exploded link](/?assembly=pump) still opens at full separation.

RM172E FU-30 through FU-32 guide the grouping of the housing, governor
cover and valve train. The six letters follow the outlet positions in
FU-41 when looking into the head. They do not indicate cylinder numbers.
The casting, threads, linkage travel, clearances, seals and finishes are
illustrative. Check the fitted pump tag against the applicable parts list
and test plan before selecting a replacement or using calibration data.

### Inspecting the two-stage injector

Open the [cutaway](/?assembly=injectors&view=cutaway), [closed holder](/?assembly=injectors&view=assembled)
or [exploded injector](/?assembly=injectors). The six installed holders share
one enlarged example. The cutaway opens the holder, O-ring, nut and nozzle
on the camera side. Turn it around to see the remaining walls. **Inspect**
shows the complete individual part.

Follow **No. 1 pressure spring → Preloaded by → Spring shim** to see the
first opening pressure check. Follow **Capsule subassembly → Positioned by →
Capsule shim** to see needle pre-lift. The two shims have distinct functions.
RM172E FU-16 and FU-18–26 guide the interfaces and checks. The internal
passages, spray tip, spring, finishes and relative travel are illustrative.
Use a diesel specialist for high-pressure testing.

The [Japan 22-01 catalogue](https://www.toyodiy.com/parts/p_J_1992_TOYOTA_LAND+CRUISER_HDJ81V-RNPEX_2201.html)
gives these lookup candidates for selected HDJ81V model codes. RNMEX and
RNPEX are covered from January 1990. RNPGX starts in August 1992. Coverage
here stops in June 1993. The model, build month and conflicting equipment
choices govern which rows are offered. Confirm the installed hardware
independently, especially after nozzle work.

| Build month | Holder assembly | Capsule | Seat |
| --- | --- | --- | --- |
| Jan 1990 – Jul 1992 | 23600-17010 | 23661-17010 | 11176-17010 |
| Aug – Sep 1992 | 23600-17030 | 23661-17030 | 11176-17020 |
| Oct 1992 – Jun 1993 | 23600-17031 | 23661-17031 | 11176-17020 |

### Fuel routing, body and subsystem coverage

The six pressure lines share supports. Follow the separate leak-off path
through its six hollow bolts and twelve washers. Filter media can be
inspected alongside the shell. The bracket positions, filter internals,
tank contours, hose routes and options require confirmation on the vehicle.
The [body shell](/?assembly=cabin) divides the closures, exterior fittings,
glazing and interior into 17 selectable groups. Left and right pairs can
share one group. The shared transmission envelope opens into separate manual, automatic
and transfer views. The exhaust remains a functional route.

**Parts catalogue** uses fixed Japanese examples. The manual transmission uses
HDJ81V-RNMEX and the other groups use HDJ81V-RNPEX. Diagram codes identify part families. The links carry no garage
information. Public photographs used to compare exterior forms include the
[early holder](https://partsouq.com/en/search/all?q=2360017010),
[clamp](https://partsouq.com/en/search/all?q=2369517010),
[nozzle](https://partsouq.com/en/search/all?q=2362017010),
[leak-off pipe](https://partsouq.com/en/search/all?q=2376117020),
[filter](https://partsouq.com/en/search/all?q=2330364010)
and [Toyota station wagon history](https://global.toyota/en/mobility/toyota-brand/features/landcruiser/history/evolution/station-wagon.html).
The app links to the originals and renders its own geometry.

### Head, turbocharger and cooling

Open the [1HD-T head](/?assembly=valvetrain) to inspect the single camshaft,
seven bearing caps, twelve valve positions and six-bore gasket. Use
[No. 3](/?assembly=valvetrain&component=intake3&cylinder=3) to isolate a pair
of valves with their shims, lifters, springs and retainers. Follow **Same
cylinder as** to the corresponding injection pipe. This connection helps
compare causes of a rough cylinder without assigning a diagnostic score.

The [1HD-T crossover](/?assembly=turbo&component=intake) is the cast
charge pipe over the rocker cover. In **Explore → Open hood**, tap the
raised *turbo* pad and choose **Inspect assembly**. Search for **turbo crossover**
or **17113** to reach the same target from the parts list. The pipe, coupler and
three-fastener flange separate as one selectable group (`turbo.intake`,
17-01 / 17113). Follow the air from the cleaner hose into the compressor
inlet, then from its outlet through this bridge to the intake manifold.
An intercooler proposal is independent of the truck's observed intake.

The [engine photograph](https://www.engine-specs.net/toyota/1hd-t.html),
[casting photo](https://partsouq.com/assets/tesseract/assets/partsimages/Toyota/1711317022.jpg)
and [air cleaner diagram](https://www.toyodiy.com/parts/p_J_1992_TOYOTA_LAND+CRUISER_HDJ81V-RNPEX_1703.html)
inform the visual reference. The geometry and recessed lettering are procedural.
17113-17022 is the photographed example. No exact revision, finish, decal,
routing or dimensions have been verified on the owner's truck. Check the
installed pipe, flange, hose joints, reference line and any modifications
before using the original-pipe service rules.

The [actuator](/?assembly=turbo&component=actuator) links mechanical travel
to the wastegate. Boost under load is a separate check that requires the
appropriate gearbox. The [radiator cap](/?assembly=radiator&component=cap)
and cooling circuit also have separate tests. The signed-in garage can read
checked reference values from a matching private RM172E. Selecting a
different engine hides the figures.

Catalogue callouts use the same example vehicle as the fuel explorer.
The head uses groups 1104 and 1302, the turbo and manifold use 1701,
and the water pump and cooling circuit use 1601 and 1603. The model
illustrates relationships. Verify casting shape, pipe routing, hardware,
and fitted variant directly before using them for identification. Use the
matching workshop procedure for tightening order and test conditions.

### Engine bottom end, timing drive, oil and front axle

The default model represents a 1HD-T and a beam front axle. It cannot
establish the installed gearbox, shaft length, tooth count, axle ratio,
timing marks, shim pack or coupling from the model family alone.

| Starting view | What to follow | Manual |
| --- | --- | --- |
| [Piston 3](/?assembly=bottom&cylinder=3&component=piston3) | Move from the rings and rod to that cylinder’s valves or pressure line. Select All to see seven main bearings and the No. 4 thrust location. | RM172E EM-84, 89, 106–111 |
| [Gear train](/?assembly=timing&focus=gears) | Follow the injection pump drive to the lower belt pulley. Compare the separate oil pump drive pair. | RM172E EM-32, 40, 42, 47, 50 |
| [Oil pump](/?assembly=oil&focus=pump) | Compare body, side and tip clearances. Use System paths to follow oil to the main shells, piston jets or turbo. | RM172E LU-2, 8, 11, 15, 20 |
| [Differential](/?assembly=frontAxle&focus=differential) | Compare the open two-pinion and locking four-pinion arrangements under Variants. | RM184E SA-41–43, 62, 64 |
| [Birfield joint](/?assembly=knuckle&focus=birfield) | Follow the cage to the six balls, outer shaft, spindle and wheel hub. Select Pivots & shims for the steering assembly. | RM184E SA-23, 26–31 |
| [Hub adjustment](/?assembly=hub&focus=preload) | Compare wheel bearing drag with swivel preload. Fixed flange and manual free-wheel hub choices are independent of differential lock. | RM184E SA-6, 15, 20–21, 30 |

**Inspect together** narrows the parts list and model to a set of mating
pieces. The address bar and in-app Back link retain the selected set. A
link outside the set opens the appropriate wider view. Unselected variant
choices generally show alternatives in the exploded view and a single example
when assembled. **Front hub & bearings** keeps one coupling on the spindle
throughout separation and reassembly. With the hub type unknown, the fixed
flange is illustrative. Select the free-wheel selector or fixed drive flange
in the parts list to switch examples. Selecting a shared bearing keeps the
current example. This does not record installed equipment. An explicit
**Variants → Front hub type** choice takes precedence.
The engine view groups repeated ring, pin, and bearing types.
Isolating a cylinder retains its number. The knuckle and hub illustrate one
corner. Verify actual bearing positions, left and right steering arms and
driveline modifications before comparing specifications.

Catalogue links use the fixed example above. Group 13-01 covers pistons and
the crank, 13-02 includes the belt and pump gearing, 11-05 covers the block
and sump, 15-01 through 15-03 cover the oil circuit and 43-01 through 43-03
include the beam, shafts and hub. Check build month on the pickup and idler.
Use the factory manual and the marks on the fitted parts for timing.
Illustrated teeth, shafts, galleries, travel and fasteners are schematic.

### Driveline and locks

Choose **Inspect together** for one of 24 component sets. **System paths**
connects the selected assembly to adjacent components. Follow the fork from
the rear dog sleeve, for example, to compare the shaft that moves it with
the switch that reports its position.

| View | Compare | RM184E |
| --- | --- | --- |
| [H151F](/?assembly=manual&focus=synchro) | First and second synchro sets, sliding sleeve, keys and needle cages | MT-3, 13, 27, 33 |
| [Early A442F](/?assembly=automatic&focus=overdrive) | C0 direct coupling and B0 brake with sun, planets, annulus and one-way clutch | AT-3–7 |
| [Transfer](/?assembly=transfer&focus=split) | HF2A full-time centre differential or HF1A part-time coupling | TF-2, 4, 20, 49, 65 |
| [Rear carrier](/?assembly=rearDiff) | Two-pinion open, clutch limited slip or four-pinion locker | SA-101–103, 124–131 |
| [Lock controls](/?assembly=locks&focus=rear) | Transfer command and feedback, ECU inputs, front rack or rear fork shaft | TF-89–92, SA-133–144 |

**Compare** shows alternative hardware separated in the exploded view.
Closing the assembly shows one example. **Variants** filters the comparison
only in the current tab. Verify the transmission and axle plate fields, case
markings, transfer controls and fitted axle actuators before using a chart.
The H140F, H150F, A440F, later controls, viscous units and conversions need
their own matching reference for detailed work. These options do not load
additional gearbox models.

The castings are cut away to expose moving members. Helices, hypoid flanks,
clearances, passages and pin layouts are illustrative. The lock controls
are arranged for inspection. Use the source diagrams for wiring and
a qualified workshop for testing. Secure the vehicle independently of
Park and driveline locks. Transfer neutral can allow the vehicle to roll.

### Lighting and detail

The exterior uses clearcoat, a fine paint texture, transparent glazing
and separate headlamp lenses and reflectors. Studio highlights move as
the camera orbits. The lighting environment is generated locally. The
materials contain no photo or manual textures. Cast metal, machined steel,
brass, copper and rubber have separate finishes within a selectable group.

The whole truck uses a simplified pump. Opening the assembly creates the
close-up geometry on demand, with the same graph IDs and outlet axes.
While orbiting, the viewer lowers the rendering resolution and skips
contact shading. Once the camera stops, it restores the detail. Use
**View → Save PNG** for an unlabelled image of the current view.

Run `npm run check:model` to check both levels of detail, the valve seats
and the links between geometry and the graph. The browser test in
`tests/e2e/studio.spec.ts` exercises both pump views, outlet labels, orbit
and the return to the Classic exterior at desktop and mobile sizes.

### Private photo navigation

A photo pack links a vehicle's existing photo records to visible component
IDs. With a profile containing photo entries open, select **Link photos**
and choose the matching pack. **Full photo** shows the uncropped view.
Select a numbered point or its entry in the list to inspect that component.
The browser keeps a chosen pack in memory for the current vehicle view.
The ordinary record export contains the history and its source links only.

To include a pack in a private offline copy, use

```sh
npm run build:pump-book -- path/to/reference.json --truck \
  --record path/to/vehicle.cruiser.json --photos path/to/photos.cruiser.json
```

The generated `out/vehicle.cruiser.html` contains the private reference,
history and photographs in plain text. Keep it and the inputs private.
Keep sources outside the repository and strip location metadata from JPEGs
before packaging them.

The pack's `version` is `cruiser.photos.1` and `vehicle` matches the record ID.
Each of the 1–12 objects in `views` uses a distinct `entry` ID for a photo
on this vehicle, a short `label`, an upright JPEG data URL in `image` and
its width divided by height in `aspect`. Each `bounds` array holds the left,
top, width and height of the vehicle crop. Each item in `points` has a graph
`target` such as `wheels.rim` and an `x` and `y` inside the crop. All coordinates
are fractions of the full image measured from its top left. Add the same
targets to the photo entry to see the photo in part history. An image link
does not verify a part number or a factory specification.

### Useful first photos

1. Photograph the vehicle identification plate and pump tag square-on in diffuse light. Keep these files private. The model, engine, transmission and axle codes matter most. Cover the frame serial if you prefer.
2. Stand back for straight front, rear and side views. Keep the whole vehicle in frame. Use the normal lens and avoid wide-angle distortion. Add four corner views if convenient.
3. With the engine off and cool, take an overhead engine-bay view and one from each side. Include the routing from the filter to the pump and the pump to the nozzles. Keep mounts and neighbouring components visible for orientation.
4. For an already removed part, use a neutral textured background, a ruler in the same plane as the part, and a few square views of the mounting faces. Record bolt spacing centre-to-centre and one independent check dimension. Do not dismantle a fuel system to photograph its internals.

For surface reconstruction, a separate overlapping orbit of photographs at
several heights is useful. Aim for roughly 70–80% overlap with consistent
focus and exposure. Bare metal, glass, black hoses and deep cavities often
need manual modelling. A photograph cannot recover concealed surfaces or
manufacturing tolerances. An already licensed STEP drawing or measured scan
can be more useful than hundreds of pictures of a shiny assembly.

### Next implementation steps for measured assets

- Keep the current graph IDs. Attach each measured representation to an
  assembly and component ID, its source revision, fitment and rights record.
- Retain accurate source geometry separately. Generate a lightweight whole
  truck representation, a more detailed subsystem and individual close-up
  meshes in glTF/GLB. Load close-up assets on demand.
- Register all levels to the same mounting datums, local axes and scale.
  Compare at least one withheld measurement, verify the assembled interfaces,
  and test the separation path, camera fit and click target on a phone.
- Mark each asset as schematic, photo-matched, measured or verified drawing.
  Track part number and production interval separately from visual confidence.
  A replacement unit can differ from the original equipment catalogue.
- For precise mechanical work, use the applicable drawing and specialist
  test plan. Even an excellent exterior scan cannot establish internal
  clearances, preload or operating pressure.

### Suspension, steering and brakes

These reference drawings cover ten assemblies with 38 inspection subsets.
Select a component, follow the labelled links or choose **System paths**.
The examples use the early RM184E diagrams and the 1992 Japanese
HDJ81V-RNPEX catalogue. A link to a catalogue group does not establish
the original specification or the hardware on a particular vehicle.

- `/?assembly=frontRide&focus=leading` shows the leading arm and its pivots.
  Compare the upper and lower links in `/?assembly=rearRide&focus=links`.
  One corner and representative arms are shown. Confirm both sides,
  spring markings, lift, tyre class and stabilizer fitment independently.
- `/?assembly=steerPump&focus=vane` shows the hydraulic vane group.
  Follow the shaft, supply and return paths to the recirculating-ball box.
  Choose **PPS** in `/?assembly=steerBox` to inspect the solenoid, controller
  and speed signal. The external rods are laid out for inspection.
  Check steering side and the actual linkage routing.
- `/?assembly=vacuum` shows the separate diesel brake vacuum pump.
  Trace vacuum to the booster and hydraulic pressure from the master
  cylinder. Follow the rear spring saddle to `/?assembly=bias` to inspect
  the load valve and axle connection.
- `/?assembly=frontBrake&focus=pistons` separates four pistons and both
  seal banks. Confirm brake generation and pad market before comparing wear.
  Use **Disc** and **Drum** in the rear view to switch between
  `/?assembly=rearDisc&focus=park` and `/?assembly=rearDrum&focus=cylinder`.
  Only the service drum has a hydraulic wheel cylinder inside the drum.

The mesh proportions, gear teeth, clearances, hose routes and exploded
spacing are illustrative. The rotor hat and friction track separate for
inspection even where they form one casting. Revised or converted systems,
including ABS hydraulic units, need their own verified reference. A lift
can change caster and rear brake proportioning. Refer safety-critical
assessment to a qualified workshop.

## Electrical explorer

Choose **Trace a circuit** in an electrical assembly and step along the
named connections. The steps follow the component graph. They can include
mechanical motion, heat and control signals. Selecting a part or a variant
does not record a repair or certify the truck's wiring.

- Open `/?assembly=starter&focus=reduction` to follow torque from the
  armature through the idler to the clutch. Use `/?assembly=startControl`
  for key and relay operation, and `/?assembly=changeover` for the
  switched 24 V example. Verify both battery connections and the tags.
- Open `/?assembly=alternator&focus=brush` to compare two brush designs.
  Set rated output and charging voltage separately in **Variants**.
  A 24 V starting system can have 12 V charging.
- Open `/?assembly=glow&focus=bank` to inspect six positions, or use
  **Plug cross-section** to follow a heater to the cylinder head. Compare
  the Super Glow and fixed-delay controls in `/?assembly=preheat`.
- Open `/?assembly=distribution` for branch protection and
  `/?assembly=harness&focus=connector` for the wire, crimp, terminal,
  seals, housing and mating pins. The loom, conductor colours and connector
  cavities illustrate construction. Use the vehicle's electrical wiring
  diagram for routing, pin identification and safe measurements.

Exploded views separate some integral elements to explain their function.
Tooth counts, coil turns, clearances, post orientation and case shapes
are representative. The closed examples select one arrangement when
alternatives occupy the same space. RM172E and early RM184E references
require independent model and equipment checks. Use a qualified workshop
for high-current circuits, battery handling and starter bench tests.

## Body electrical and HVAC

In **Trace a circuit**, choose **Brake lights**, then use **Compare shared
parts** to choose **Tail lights**. Select the connector or return to see
it in 3D. Follow the second path to continue from the shared component.
Only paths with common component IDs appear in the comparison. Overlap
provides an inspection lead. Confirm the actual loom and connector before
attributing a fault to a common splice or ground.

- `/?assembly=headlamp` compares aero and four-rectangular fronts.
  `/?assembly=switchgear` compares the direct and dimmer relay circuits.
  Daytime, fog and levelling options are separate.
- `/?assembly=meters&focus=dials` compares the diesel pickup, tachometer
  and alternative insert. Gauge scales and odometer drums are symbolic.
  `/?assembly=wash&focus=back` separates lift-up and swing-door motors.
- `/?assembly=climate` compares levers and push buttons. Fan speed
  controls, rear heating and dual cooling have their own settings. Inspect
  the centrifugal fan in `/?assembly=blower&focus=motor` and the clutch
  in `/?assembly=compressor&focus=clutch`. Refrigeration work requires
  a qualified shop and confirmed equipment, oil and refrigerant labels.
- `/?assembly=accessory` covers retained power, radio and heated glass.
  `/?assembly=doorPack` separates window, lock and mirror motors.
- `/?assembly=earth&focus=joint` separates the fastener, washer, lug,
  crimp and conductor. Branches represent return functions. The positions
  are illustrative and the frame may be isolated from the body.

These 13 assemblies provide 40 inspection subsets. The exploded layouts
also show alternate equipment and remote controls for comparison.
The assembly view uses a representative arrangement where options occupy
the same space. Verify the Toyota plate, component labels, original market,
steering side and installed wiring against a matching electrical diagram.

## Body and occupant compartment

The 13 body assemblies add 204 independently selectable groups and 48
inspection subsets. Open [the outside release](/?assembly=frontDoor&component=handle)
and choose **Front outside release** under **Trace a body path**. Compare
**Front inside release** to find the shared links, latch and striker. A path
can continue across assemblies. The 47 body paths are separate from the 62
electrical, cooling and heating paths.

| View | What to compare |
| --- | --- |
| [Rear door](/?assembly=rearDoor&focus=pane) | Fixed pane, division bar and seal. Cargo quarter glazing has a separate selector. |
| [Rear closure](/?assembly=liftGate&component=striker) | Split upper and lower leaves or a [swing pair](/?assembly=swingGate&focus=bolts). Rear wiper deletion is independent. |
| [Roof](/?assembly=roofSlide&focus=travel) | Shoes, drive cables and guide casing on the factory sliding roof. A conversion needs its own reference. |
| [Dash](/?assembly=dashPanel) | The right and left layouts mirror the viewing orientation. Ducts and mountings can differ by market. |
| [Seat](/?assembly=frontSeat&focus=rail) | Compare slide types, then inspect [third-row options](/?assembly=rearSeats) and [restraints](/?assembly=restraints). |
| [Supports](/?assembly=mounts&component=twoRight) | Set the production month in Variants for the Japan HDJ81V-RNPEX example. The right lower No. 2 changed in January and August 1992. Do not apply its number to the left side. |

References include RM184E BO and the [Japan catalogue example](https://www.toyodiy.com/parts/p_J_1992_TOYOTA_LAND+CRUISER_HDJ81V-RNPEX_5251.html).
Contoured stampings, lips, track clearances, upholstery, surface finishes,
joint sections and displayed fastener counts are illustrative. The truck
overview uses simplified installed shapes. An unconfigured exploded view
can display alternatives side by side. Its assembled view uses an example.
Use the specific vehicle and matching service information for dimensions,
glass curing, tightening and occupant safety. Comparison settings do not
update the owner's records.
