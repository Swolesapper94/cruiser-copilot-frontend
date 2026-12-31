# Catalog lookup review

Run `npm ci`, `npm run check:catalog` and `npm run profile:catalog` under Node 24.
For the baseline, copy just the timing script into a separate checkout of
`53550de` and run the esbuild and Node commands from the review branch's
`profile:catalog` script. No API, owner data or network is needed for the probe.

## Why this lookup

The graph already indexes incoming links. Profile selection and the backend
configuration lookup were small (under 1 µs and about 0.16 ms respectively
in the initial local sample). Leave those paths alone. The repeated work was
scanning 72 equipment rule groups for each assembly and part in the viewer.

`fuelBook.requirements` now builds the reverse relation once per bundled
viewer, from the same public fuel data. Keys are exact assembly or component
aliases, including their namespace. Each rule occurs at most once per target
in publication order. Callers still get their own arrays.

The index contains no fitment results, physical positions, profile choices
or owner data. The viewer revision covers the fuel dictionary. An incompatible
registry is rejected and a changed viewer builds a fresh index. Compatible
releases can reuse profile IDs. Every request still checks the current options
and the assembly rules. The existing six cylinder paths retain their individual
slots. Unknown equipment stays unknown and a conflict still excludes the part.

## Local comparison

Frontend baseline `53550de`, paired backend `367a937`, public release
`lc80-adf94f4d4b8e9453d470f4ef`. Node 24.22.3 on Linux. Five alternating
processes per version, median of nine timed batches per process after one
warm-up, then median across the five. The same checksum (3766910) and 582
eligible model tracks per stock-view fixture were observed on both builds.
The three profiles cover January 1992 HDJ81 automatic, unspecified transmission
and HDJ80 manual. The probe times CPU work only. Rendering, model construction,
network, frame rate and device latency are outside the measurement.

| Operation | Main | Review |
| --- | ---: | ---: |
| Part, links and eligibility | 13.864 µs | 2.403 µs |
| Profile choices and label (unchanged control) | 0.649 µs | 0.477 µs |
| Assembly list, two rule reads per row | 273.984 µs | 2.145 µs |
| Whole truck equipment checks during profile rotation | 15.105 ms | 0.333 ms |

Timing varies by host. Do not gate CI on speed. Use the independent linear
scan in `check:catalog` for equivalence across all 1,503 targets, pending and
conflicting equipment, and profile and registry changes.

The map retains 178 keys and 186 associations. Estimated incremental V8 heap
is about 18 KiB based on five batches of 500 retained copies over the same
loaded strings with explicit GC. This is an isolated estimate of index storage.
Bundling `src/components/explorer/fuelBook.ts` with esbuild
`--platform=browser --bundle --minify` changed 306,794 to 306,866 bytes and
75,717 to 75,771 bytes with `gzip -n`. No new dependencies or API changes.
Reverting the frontend change alone restores the previous lookup with the
same backend and catalog.

## P2 · Compare factory drawings

Start in **Explore → Truck → Inspector** with no Garage truck open. Scroll to
**Compare variants** by the factory reference selector. On a phone, expand
the inspector or scroll inside it. A Garage record or diagnostic session keeps
its own equipment context.

1. With all options selected, open the comparison. HDJ80 manual and HDJ81
   automatic appear side by side. If you already chose a reference it opens
   on the left. The arrows swap the columns. Both headings are selectors.
2. Under **Differences**, search for `flywheel` or `drive plate`. Check the
   equipment requirement and which column offers **Open**. The transmission
   drawings include expandable component lists. The source page shown is an
   assembly reference. Verify the exact gearbox and installed part separately.
3. Clear the search. Under **Shared**, find `injectors.holder`. Both columns
   permit the same drawing. Neither establishes part interchangeability.
   Under **Unresolved**, search for `pump.acsd`. Check the actual cold-start
   equipment before relying on that drawing.
4. Dismiss with Escape or the close button to leave the reference untouched.
   **Open** switches to the chosen reference and drawing in the existing
   explorer. The normal component link survives reload. Comparing or opening
   a drawing never records a finding, adds work or confirms an installation.

The initial pair has 88 differences, 1,039 shared drawings and 376 unresolved
drawings. Each assembly and component counts once. The totals do not count
physical instances. The HDJ81 reference is Japanese, VX, January 1992.
The HDJ80 manual profile supplies neither market nor month. Its illustrative
body shell cannot supply them. Neither profile pins a gearbox code. H151F
and A442F name the manual drawings, pending hardware evidence.

The comparison uses the public registry and P1 rule index, including parent
requirements. Bundled references work when the registry is unavailable.
The backend exports `variantComparison.ts` and validates the same comparison
against PostgreSQL with `npm run catalog:compare`. The paired workflow checks
all fifteen exports. To test locally run `npm run check:catalog` and, with the
scripted API running, `npm run test:e2e -- --retries=0 catalog-profile.spec.ts`.

## P3 review · What is still unknown?

In **Explore → Truck → Inspector → Compare variants**, choose the HDJ80
manual and January HDJ81 automatic. Open **Unresolved → Review equipment**.
The selector ranks the 45 equipment questions by affected drawing count.
A drawing can depend on more than one choice. The totals count each drawing
once, even if several questions apply. Expand a component group to see its
requirements and follow a second missing choice in either column.

* Try **Rear service brake**. Select **Disc with parking shoes** on the
  left and **Service drum** on the right. The group has 19 drawings still
  waiting on another check. The comparison has 330 unresolved overall.
  Choose **Rear axle design**, then **Full-floating** and **Semi-floating**
  respectively. The comparison now has 278 unresolved. These choices are
  hypothetical. Check the actual axle and brakes separately.
* Use **Back to drawings**, search for `pump.acsd`, then select **Check**
  beside the cold start device. Choose **ACSD fitted** on one side.
  Only one column changes. Choose **Without ACSD** on the other side.
  One drawing moves from unresolved to different for this preview.
* **Shown** means the trial options permit a drawing. **Excluded** means
  an applicable rule conflicts. An unanswered question remains unknown.
  The group name links to a missing second check when needed. Options
  supplied by the published reference stay fixed.
* **Swap variants** moves each trial with its column. **Reset all** clears
  the trial. Going back restores the original search and drawings. Closing,
  replacing a reference or loading a different catalog discards choices.
  No trial values go into links, storage, vehicle history, work or pricing.
  Opening a drawing still uses the original public comparison.

The same shared module powers the backend `catalog:compare` report and
the offline comparison. Run the catalog-profile Playwright suite against the
scripted API for keyboard, touch, offline and isolation checks.

## P4 review · Which equipment should I check first?

Open **Explore → Truck → Inspector → Compare variants → Unresolved →
Inspection checklist**. Use the public references outside a Garage or
diagnostic session. On a phone expand the inspector first. Choose a side.
The initial HDJ80 manual has 44 open checks and the January HDJ81 automatic
has 45. Each has 376 unresolved drawings. A drawing can depend on more than
one check. The list counts a drawing only once in the total for that side.

1. Choose **HDJ81**. Steering assist comes first. Any listed answer settles
   48 drawings. Search for **service drum** and expand **Rear service brake**.
   The checklist offers observation prompts and assembly page references.
   These help locate evidence. A page reference does not prove fitment.
2. Read **46 of 65** as the minimum number of affected drawings settled
   across the possible answers. With service drums, 21 drawings become
   available and 25 are excluded. Another 19 depend on rear axle design.
   **View drawings without choosing** keeps both references untouched.
3. Try **Service drum**. The two-column preview still has 376 unresolved
   because the HDJ80 side is untouched. Reopen **Inspection checklist**.
   HDJ81 now has 330 unresolved. **Rear axle design** moves to the top.
   Try **Semi-floating** and return to the checklist. HDJ81 has 278 left.
4. Swap variants to move the trial with its reference, or use **Reset all**
   to return both to 376. Closing, changing the reference pair or returning
   to drawings clears the preview. The checklist uses the same trial choices
   as **Review equipment**. Nothing writes to the Garage, billing or history.

Rank reflects drawing coverage only. Check the actual equipment independently.
Use existing records and safely visible labels. Leave uncertain options
unknown and refer concealed hardware, electrics and brakes to a specialist.
The public comparison cannot complete private Garage inspection tasks.

## P4 · Preview a trial in 3D

Open **Compare variants → Unresolved → Review equipment**. Choose **Rear
service brake**, **Disc with parking shoes** on HDJ80 and **Service drum**
on HDJ81. The same preview opens when trying an answer in **Inspection
checklist**. Switch the side above the model to compare both trials. The
last side you edited is selected first.

- Drag or use the arrow keys to turn the model. Use the zoom buttons and
  **Explode** slider, then tap a part or select its name. A **3D** action
  beside an eligible drawing takes you back to the corresponding side,
  assembly and highlighted part. Recenter restores the 3D view only.
- For a dependent assembly, keep service drums on HDJ81 and try **Rear
  axle design → Semi-floating** there. Changing back to disc brakes removes
  that axle from the preview. For a single component, try the cold start
  device on the pump. **ACSD fitted** highlights it and **Without ACSD**
  shows the remaining eligible pump parts.
- **Reset all**, changing the comparison pair, leaving the trial or closing
  the comparison clears temporary choices. **Swap variants** keeps each
  choice with its own reference. No trial updates the truck, configuration
  link, Garage, service scope or installed equipment.

The preview uses the Component Map's shared canvas and the original part
geometry and explosion tracks. Both parent and component need a permitted
drawing. Unsupported or pending items stay out of the model. Other permitted
parts provide context. Some drawing groups have no individual mesh. The
table remains available when WebGL is unavailable. Rendered shapes illustrate
the trial and cannot establish the actual build, fitment or compatibility.
