import {
  pumpView,
  assemblyView,
  controlView,
  filterView,
  tubesView,
  tankView,
  reviewedSite,
  changedInterface,
  headBoxes,
  screenSite,
  dateGate,
  reviewAlternatives,
  siteGate,
  uniqueSites,
  circuits,
} from "../src/components/garage/fuelSites";
import { injectorCandidates } from "../src/components/explorer/catalogue";
import graph from "../src/components/explorer/vehicle.json";
import {
  injectorSite,
  joints,
  nozzleSheet,
  mountSheet,
  sourceCandidates,
  operation,
} from "../src/components/garage/injectorReview";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ownerLinks,
  linkSummary,
  readEdition,
  counts,
  reconcile,
  rectangle,
  mapping,
  classify,
} from "../src/components/garage/catalogReview";
import { resolveDrawing } from "../src/components/garage/callouts";
import { referenceIndex } from "../src/components/garage/referenceIndex";
import { recordSchema } from "../src/components/records/record";
const call = (code: string) => ({ code, boxes: [], candidates: [] });
const prior = {
  page: 1,
  groups: ["2201"],
  period: "",
  links: { "23600": "obsolete" },
  targets: [],
};
assert.equal(mapping(call("23600"), prior, "2201"), "Stale");
assert.equal(
  mapping(
    { ...call("23600"), target: "injectors.holder" },
    { ...prior, links: { "23600": "pump" } },
    "2201",
  ),
  "Conflict",
);
assert.equal(classify("7751", new Set(["7751"])), "Group reference");
assert(!rectangle([100, 20, 150, 25], 100, 100));
for (const group of ["1104", "1603", "1701", "2202"]) {
  const c = call("/");
  assert.deepEqual(
    resolveDrawing({ groups: [group], targets: [], callouts: [c] }).callouts[0],
    c,
  );
}
assert.deepEqual(headBoxes({}), [0, 1]);
assert.deepEqual(headBoxes({ heater: "0" }), [0]);
assert.deepEqual(headBoxes({ heater: "1" }), [1]);
assert(
  screenSite(
    {
      scope: "part",
      title: "ACSD",
      targets: ["pump.acsd"],
      condition: "acsd:0",
      detail: "",
    },
    { acsd: "1" },
  ).excluded,
);
assert.equal(
  dateGate(
    { scope: "context", title: "", targets: [], detail: "", until: "1992-08" },
    "1992-09",
  ),
  "excluded",
);
async function run() {
  await assert.rejects(readEdition(new ArrayBuffer(2), "demo"));
  const file = process.env.CATALOG_REVIEW;
  if (!file) return;
  const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
  const bytes = Uint8Array.from(readFileSync(file)).buffer;
  const truck = recordSchema.parse(read(process.env.P!).record);
  const atlas = referenceIndex.parse(read(process.env.A!));
  assert(atlas.vehicle === truck.id);
  const original = JSON.stringify([truck, atlas]);
  await assert.rejects(readEdition(bytes, "other"));
  const book = await readEdition(bytes, truck.id);
  const base = baseline(book, truck);
  assert(base.holder);
  assert.equal(
    base.holder,
    book.examples.find((x) => x.callout === "23600")?.part_number,
  );
  assert(!baseline(book, { ...truck, market: "AU" }).eligible);
  assert(!baseline(book, truck, { market: "0" }).eligible);
  assert(!baseline(book, truck, { transmission: "0" }).eligible);
  assert.equal(base.rows[1].raw, undefined);
  assert.deepEqual(
    separateJournal(withAssertion(truck, evidence(2))).legacy,
    truck,
  );
  const one = reconcile(book),
    two = reconcile(book);
  assert.throws(() => ownerLinks(atlas, "other"));
  const observed = ownerLinks(atlas, truck.id);
  assert.equal(observed.leads.length, 84);
  const paired = reconcile(book, observed.prior);
  const summary = linkSummary(paired, observed.prior);
  assert.deepEqual(summary, linkSummary(one, book.prior));
  assert.equal(summary.results.Existing, 97);
  assert.equal(summary.unresolved.length, 0);
  assert.equal(summary.results.Conflict, 0);
  const nozzle = one.find((x) => x.id === nozzleSheet)!;
  const totals = {
    sites: 0,
    labels: 0,
    rows: 0,
    part: 0,
    context: 0,
    pointer: 0,
    mesh: 0,
  };
  for (const id of [
    filterView,
    tubesView,
    tankView,
    assemblyView,
    pumpView,
    controlView,
  ]) {
    const d = one.find((x) => x.id === id)!;
    totals.labels += d.rows.length;
    totals.rows += d.rows.reduce((a, r) => a + r.candidates.length, 0);
    let reviewed = 0;
    for (const c of d.rows)
      for (const [i] of c.boxes.entries()) {
        const card = reviewedSite(d, c.code, i);
        assert(card?.title && card.detail, id + " " + c.code + " site " + i);
        for (const key of card.targets)
          assert(Object.hasOwn(graph.links, key), key);
        if (card.feature) {
          assert(
            graph.pumpDetails.some(
              (f) =>
                f.id === card.feature &&
                card.targets.includes("pump." + f.parent),
            ),
          );
          totals.mesh++;
        }
        if (card.jump) {
          const j = card.jump;
          assert(
            one.find((d) => d.id === j.id)?.rows.find((r) => r.code === j.code)
              ?.rectangles[j.box],
            j.id + " " + j.code,
          );
        }
        totals[card.scope]++;
        totals.sites++;
        reviewed++;
      }
    console.log(id, d.rows.length, "labels", reviewed, "sites reviewed");
  }
  console.log("Fuel sites", JSON.stringify(totals));
  assert.equal(totals.labels, 271);
  assert.equal(totals.sites, 327);
  const pump = one.find((d) => d.id === pumpView)!;
  const controls = one.find((d) => d.id === controlView)!;
  const tag = one.find((d) => d.id === assemblyView)!;
  const jan = book.vehicle.production_month;
  for (const [a, b] of [
    ["22190", "22131"],
    ["22565A", "22141"],
    ["22654", "22550"],
  ]) {
    for (const [month, flag] of [
      [jan, [true, false]],
      ["1992-08", [true, true]],
      ["1992-09", [false, true]],
    ] as const)
      assert.deepEqual(
        [a, b].map((k) => !!reviewAlternatives(pump, k, 0, month).length),
        flag,
      );
    assert.equal(dateGate(reviewedSite(pump, a, 0)!, "1992-08"), "boundary");
  }
  assert.equal(reviewAlternatives(pump, "22305A", 0, jan).length, 0);
  assert(
    reviewAlternatives(pump, "22305A", 1, jan, { transmission: "1" }).length,
  );
  assert.equal(
    reviewAlternatives(tag, "22100", 0, jan, { transmission: "0" }).length,
    0,
  );
  assert.equal(
    reviewAlternatives(pump, "22790", 0, jan, { acsd: "1" }).length,
    0,
  );
  for (const [sheet, key] of [
    [pump, "22180"],
    [controls, "22348A"],
  ] as const) {
    for (const i of [0, 1]) {
      const rows = reviewAlternatives(sheet, key, i, jan);
      assert(
        rows.length &&
          rows.every((r) => r.application.includes("NO." + (i + 1))),
      );
    }
  }
  assert(reviewAlternatives(pump, "22179", 0, jan).length > 1);
  assert.equal(reviewAlternatives(pump, "22179", 0, "").length, 0);
  assert(!reviewedSite({ ...pump, archived: true }, "22104", 0));
  const head = one.find((x) => x.id === filterView)!;
  const frame = one.find((x) => x.id === tubesView)!;
  const heated = reviewedSite(head, "23301A", 0)!;
  assert.notDeepEqual(heated, reviewedSite(head, "23301A", 1));
  assert(!reviewedSite(head, "23301A", 2));
  assert.match(siteGate(heated, {}), /unknown/);
  assert.match(siteGate(heated, { heater: "1" }), /Outside/);
  assert.match(siteGate(heated, { heater: "0" }), /Reference/);
  assert.match(siteGate(heated, {}, true), /Modified/);
  assert(
    !reviewAlternatives(head, "23301A", 0, book.vehicle.production_month, {
      heater: "1",
    }).length,
  );
  assert(changedInterface(filterView, heated, {}, true));
  assert(!changedInterface(filterView, heated, { tanks: "2" }, false));
  for (const tanks of ["1", "2"]) {
    assert(
      changedInterface(
        tubesView,
        reviewedSite(frame, "77277A", 0)!,
        { tanks },
        false,
      ),
    );
    assert.equal(
      reviewAlternatives(frame, "77277A", 0, book.vehicle.production_month, {
        tanks,
      }).length,
      0,
    );
  }
  const month = book.vehicle.production_month;
  const branches = [0, 1].map((i) =>
    reviewAlternatives(head, "23301A", i, month),
  );
  assert(branches.every((r) => r.length === 1));
  assert(branches[0][0].part_number !== branches[1][0].part_number);
  assert.deepEqual(
    ["1991-12", month, "1992-02"].map(
      (m) => reviewAlternatives(frame, "77251B", 0, m).length,
    ),
    [1, 2, 1],
  );
  assert.equal(reviewAlternatives(frame, "77277A", 0, "1992-08").length, 2);
  const joined = uniqueSites([...circuits.Feed, ...circuits.Return]);
  assert.equal(joined.filter((l) => l.site.code === "77251B").length, 1);
  assert.deepEqual(
    circuits["Filter service"]
      .filter((l) => l.quantity)
      .map((l) => l.site.code),
    ["23303", "23338"],
  );
  for (const line of Object.values(circuits).flat())
    assert(
      one
        .find((d) => d.id === line.site.id)
        ?.rows.some((r) => r.code === line.site.code && r.boxes[line.site.box]),
    );
  const mount = one.find((x) => x.id === mountSheet)!;
  assert.deepEqual(
    [
      nozzle.catalog_page,
      nozzle.source_page,
      mount.catalog_page,
      mount.source_page,
    ],
    [37, 36, 122, 133],
  );
  assert.deepEqual(
    [
      nozzle.rows.length,
      counts([nozzle]).boxes,
      counts([nozzle]).candidate_rows,
    ],
    [21, 25, 86],
  );
  const distinct = new Set<string>();
  for (const r of nozzle.rows) {
    for (const [box, rect] of r.rectangles.entries()) {
      const note = injectorSite(nozzle.id, r.labelKey, box, 2);
      assert(rect && note?.reason && note.source);
      for (const key of note.targets) assert(Object.hasOwn(graph.links, key));
      distinct.add(r.code + "." + box);
    }
  }
  assert.equal(distinct.size, 25);
  for (const [month, expected] of [
    ["1992-01", 0],
    ["1992-07", 0],
    ["1992-08", 1],
    ["1992-09", 1],
    ["1992-10", 2],
    ["", -1],
  ] as const) {
    const hit = injectorCandidates({ ...base.factory, month });
    const holder = nozzle.rows.find((x) => x.code === "23600")!;
    assert.equal(hit?.holder, holder.candidates[expected]?.part_number);
  }
  const hose = nozzle.rows.find((x) => x.code === "23770")!;
  assert.deepEqual(
    ["1992-05", "1992-06", "1992-07"].map(
      (m) => sourceCandidates(hose, m).length,
    ),
    [1, 2, 1],
  );
  const pad = mount.rows.find((x) => x.code === "52204B")!;
  assert.equal(
    mountReview(pad, "Right", book.vehicle.production_month).numbers.length,
    2,
  );
  assert.equal(
    mountReview(pad, "Left", book.vehicle.production_month).numbers.length,
    1,
  );
  for (const all of [false, true]) {
    const job = operation(nozzle, 2, all);
    assert.equal(job.sites.length, all ? 6 : 1);
    assert.equal(job.lines[0].qty, all ? 6 : 1);
    assert.equal(job.lines.filter((l) => l.code === "23760").length, 1);
    assert.equal(job.lines.find((l) => l.code === "23627B")?.qty, 12);
    assert(
      !job.ready &&
        !job.lines.some(
          (l) => l.orderable || ["23620", "23631"].includes(l.code),
        ),
    );
  }
  const facts = read(process.env.B + "/data/manuals/fuel-specs.json").fuel
    .facts as { id: string; sources: string[] }[];
  for (const [, target, key] of joints) {
    assert(Object.hasOwn(graph.links, target));
    assert(facts.some((f) => f.id === key));
  }
  console.log(
    "Plate review complete. All 21 codes, 25 sites, shared items and joint locators checked.",
  );
  assert.deepEqual(counts(one), counts(two));
  assert.deepEqual(one, two);
  assert(JSON.stringify([truck, atlas]) === original);
  const b = read(process.env.W + "/Review_baseline.json").benchmark;
  for (const [k, ds] of Object.entries({
    unfiltered: one,
    january: one.filter((d) => !d.archived),
    archived: one.filter((d) => d.archived),
  })) {
    const totals = counts(ds);
    assert.deepEqual(totals, b[k]);
    const rows = ds.flatMap((d) => d.rows);
    console.log(
      k,
      JSON.stringify(totals),
      JSON.stringify(
        rows.reduce(
          (a, c) => {
            a[c.status] = (a[c.status] ?? 0) + 1;
            return a;
          },
          {} as Record<string, number>,
        ),
      ),
      "hidden rectangles",
      rows.flatMap((c) => c.rectangles).filter((x) => !x).length,
      "context-only family",
      rows.filter((c) => c.contextFamily && !c.family).length,
    );
  }
  assert.equal(
    one.filter((d) => d.prior).length,
    atlas.items.filter((i) => i.kind === "diagram").length,
  );
  assert.equal(one.find((d) => d.id === "8602-0001")?.rows.length, 0);
  console.log("Existing atlas reconciled twice without writes or extra views");
}

import {
  atSite,
  withAssertion,
  holderSite,
  separateJournal,
  positions,
} from "../src/components/records/positionHistory";
import type { Assertion } from "../src/components/records/locations";
import {
  period,
  mountReview,
  baseline,
} from "../src/components/garage/fitmentReview";
const demo = recordSchema.parse({
  version: "cruiser.record.1",
  name: "Synthetic",
  id: "demo",
  family: "HDJ81",
  entries: [],
});
const evidence = (i: number): Assertion => ({
  id: "base" + i,
  site: holderSite(i),
  field: "holder",
  scope: "installed",
  original: "a-" + i,
  normalized: "A" + i,
  source: "shop",
  locator: "page 2",
  reviewer: "tech",
  date: "2020-01-01",
  decision: "verified",
  supersedes: [],
});
let state = demo;
for (let i = 1; i <= 6; i++) state = withAssertion(state, evidence(i));
const second = {
  ...evidence(2),
  id: "new",
  original: "b",
  normalized: "B",
  date: "2020-02-01",
};
const changed = withAssertion(state, second);
for (let i = 1; i <= 6; i++) {
  assert.equal(
    atSite(changed, holderSite(i)).last?.normalized,
    i === 2 ? "B" : "A" + i,
  );
  if (i !== 2)
    assert.deepEqual(
      atSite(state, holderSite(i)),
      atSite(changed, holderSite(i)),
    );
}
const conflict = withAssertion(changed, {
  ...second,
  id: "other",
  decision: "removed",
});
assert(atSite(conflict, holderSite(2)).conflict);
const removed = withAssertion(conflict, {
  ...second,
  date: "2020-03-01",
  decision: "removed",
  id: "off",
});
assert.equal(atSite(removed, holderSite(2)).status, "Removed");
assert.equal(atSite(removed, holderSite(2)).history.length, 4);
assert.throws(() =>
  withAssertion(removed, { ...second, id: "cross", supersedes: ["base1"] }),
);
assert.throws(() => withAssertion(state, { ...second, site: holderSite(7) }));
assert(!recordSchema.safeParse({ ...demo, positions: [] }).success);
assert.equal(
  atSite(
    withAssertion(demo, {
      ...second,
      scope: "proposed",
      decision: "purchased",
    }),
    second.site,
  ).status,
  "Unknown",
);
const { legacy, journal } = separateJournal(
  recordSchema.parse(JSON.parse(JSON.stringify(removed))),
);
assert.deepEqual(legacy, demo);
assert.deepEqual(journal, positions(removed));
const mount = {
  ...call("52204B"),
  candidates: [
    ["first", "11.1991 - 01.1992", ""],
    ["first", "01.1992 - 01.1998", "左側"],
    ["second", "01.1992 - 08.1992", "右側"],
    ["third", "08.1992 - 01.1998", "右側"],
  ].map(([part_number, period, s]) => ({
    period,
    part_number,
    application: "HDJ81 " + s,
  })),
};
for (const [month, expected] of [
  ["1991-12", "first"],
  ["1992-01", undefined],
  ["1992-02", "second"],
  ["1992-08", undefined],
  [undefined, undefined],
]) {
  assert.equal(mountReview(mount, "Right", month).candidate, expected);
}
assert.equal(mountReview(mount, "Left", "1992-01").candidate, "first");
assert(!mountReview(mount, "Right", "1992-02", true).candidate);
assert(!mountReview(mount, "Right", "1992-02", false, true).candidate);
assert.equal(
  period({ ...mount.candidates[0], period: "bad" }, "1992-01"),
  "Unknown",
);

void run();

assert.equal(
  injectorSite(nozzleSheet, "23631", 0, 2)?.targets[0],
  "injectors.adjust",
);
assert.equal(
  injectorSite(nozzleSheet, "23631", 1, 2)?.targets[0],
  "injectors.shim",
);
assert.equal(injectorSite(nozzleSheet, "23631", 3, 2), undefined);
assert.equal(injectorSite(mountSheet, "23631", 0, 2), undefined);
assert.deepEqual(injectorSite(nozzleSheet, "23620", 0, 2)?.targets, [
  "injectors.nozzle",
  "injectors.needle",
]);
