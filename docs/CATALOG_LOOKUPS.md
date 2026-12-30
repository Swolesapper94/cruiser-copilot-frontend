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
