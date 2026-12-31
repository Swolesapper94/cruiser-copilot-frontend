import {
  electricalSite,
  relayPlate,
  clusterPlate,
  socketPlate,
} from "../src/components/garage/electricalReview";
import {
  driveSite,
  drivePlates,
  transferContexts,
  controlHolds,
} from "../src/components/garage/driveReview";
import { type FuelBook } from "../src/components/explorer/fuelBook";
import { holderJob, station } from "../src/components/garage/holderJob";
import {
  type Edition,
  type Call,
} from "../src/components/garage/catalogReview";
import {
  linkedEquipment,
  optionKeys,
  requirements,
  restriction,
} from "../src/components/explorer/fuelBook";
import {
  choicesOf,
  defaultRegistry,
  parseRegistry,
} from "../src/components/explorer/catalogProfiles";
import { compareVariants, reviewEquipment } from "../src/components/explorer/variantComparison";
import { groupsFor } from "../src/components/explorer/trialAssemblies";
import { inspectionHints } from "../src/components/explorer/equipmentLabels";
import { optionalParts, options } from "../src/components/explorer/fuel.json";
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
  catalogueLine,
  joints,
  nozzleSheet,
  mountSheet,
  sourceCandidates,
  operation,
} from "../src/components/garage/injectorReview";
import assert from "node:assert/strict";
import { empty as emptyBuild, knownParts, modify, review as reviewBuild, textRequest } from "../src/components/explorer/shopDraft";
import { findProduct, observed } from "../src/components/explorer/shopQuote";
import { readFileSync } from "node:fs";
import {
  ownerLinks,
  linkSummary,
  readEdition,
  inspectionFields,
  counts,
  reconcile,
  rectangle,
  mapping,
  classify,
} from "../src/components/garage/catalogReview";
import { resolveDrawing } from "../src/components/garage/callouts";
import { referenceIndex } from "../src/components/garage/referenceIndex";
import { recordSchema } from "../src/components/records/record";
import { readOwnerInput } from "./privateSources";

// Scan the publication independently, including targets with no gates.
// Order matters for labels on components that require several options.
{
  const rows = Object.entries(optionalParts);
  const aliases = Object.entries(graph.systems).flatMap(([group, system]) => [
    group,
    ...system.parts.map((part) => group + "." + part.id),
  ]);
  for (const alias of [...aliases, "constructor", "pump.delivery@2", "unknown"]) {
    const expected = rows
      .filter(([, parts]) => parts.includes(alias))
      .map(([rule]) => rule);
    assert.deepEqual(requirements(alias), expected, alias);
  }
  const rules = requirements("pump.acsd");
  rules.length = 0;
  assert.deepEqual(requirements("pump.acsd"), ["engine:0", "acsd:0"]);
  const pending = restriction({}, requirements("pump.acsd"));
  assert(pending.pending && !pending.conflict);
  assert(!linkedEquipment({ engine: "1" }, "pump.acsd")); // conflict wins over missing ACSD
  for (const assist of ["1", "0", "2", "1"]) {
    assert.equal(linkedEquipment({ assist }, "steerBox.solenoid"), assist === "1");
  }
  // Exercise a profile ID reused across compatible registry revisions.
  const auto = defaultRegistry.profiles.find((p) => p.id === "hdj81-jp-199201-vx-at")!;
  const next = parseRegistry({
    ...defaultRegistry,
    release: "lc80-" + "a".repeat(24),
    profiles: [{ ...auto, options: { ...auto.options, transmission: 0 } }],
  });
  for (const entry of [auto, next.profiles[0], auto]) {
    const profile = choicesOf(entry);
    assert.equal(linkedEquipment(profile, "manual.case"), entry !== auto);
    assert.equal(linkedEquipment(profile, "automatic.converter"), entry === auto);
  }
  const manual = defaultRegistry.profiles.find((p) => p.id === "hdj80-1hdt-manual")!;
  for (const entry of [auto, next.profiles[0], auto]) {
    const report = compareVariants(graph.systems, requirements, manual, entry);
    assert.equal(report.rows.length, aliases.length);
    for (const row of report.rows) {
      for (const [profile, status] of [[manual, row.a], [entry, row.b]] as const) {
        const choices = choicesOf(profile);
        const rules = [...requirements(row.assembly), ...requirements(row.alias)];
        const { pending, conflict } = restriction(choices, rules);
        assert.equal(status, conflict ? "excluded" : pending ? "unknown" : "reference", row.alias);
        assert.equal(status !== "excluded", linkedEquipment(choices, row.alias));
      }
    }
  }
  // Cross-check both sides of each trial against the complete public
  // comparison, including its parent gates and unaffected hardware.
  const pair = compareVariants(graph.systems, requirements, manual, auto);
  const initial = reviewEquipment(pair, options, manual, auto);
  let tried = 0;
  for (const q of initial.questions) {
    for (const side of ["a", "b"] as const) {
      for (const {value} of q[side === "a" ? "left" : "right"]) {
        const answer = { [q.key]: value };
        const left = side === "a" ? answer : {};
        const right = side === "b" ? answer : {};
        const report = reviewEquipment(pair, options, manual, auto, left, right);
        const groups = groupsFor(pair, report, q.key, side);
        const exact = compareVariants(graph.systems, requirements,
          { ...manual, options: {...manual.options, ...left} },
          { ...auto, options: {...auto.options, ...right} });
        const shown = new Set(Array.from(groups).flatMap(([id, names]) =>
          [id, ...Array.from(names, name => id + "." + name)]));
        const affected = new Set(initial.rows
          .filter(row => (side === "a" ? row.missingA : row.missingB).includes(q.key))
          .map(row => row.assembly));
        assert.deepEqual(shown, new Set(exact.rows
          .filter(row => affected.has(row.assembly) && row[side] === "reference")
          .map(row => row.alias)), q.key + " " + side + " " + value);
        tried++;
      }
    }
  }
  console.log("Trial assembly eligibility passed", tried, "equipment choices");
  // The generic HDJ80 also needs a transmission check. Cover every
  // published pair and require a concrete prompt for each actionable key.
  for (const [i, a] of defaultRegistry.profiles.entries()) {
    for (const b of defaultRegistry.profiles.slice(i + 1)) {
      const result = compareVariants(graph.systems, requirements, a, b);
      const { inspection } = reviewEquipment(result, options, a, b);
      for (const side of [inspection.left, inspection.right]) {
        for (const q of side.checks) {
          assert(Object.hasOwn(inspectionHints, q.key), q.key);
          assert(q.outcomes.length > 0, q.key);
        }
      }
    }
  }
  assert.throws(() => parseRegistry({ ...next, viewerRevision: "incompatible" }));
  console.log("Equipment rules and profile isolation passed for", aliases.length, "aliases");
}

const oldPrompt = { id: "A6", fields_to_review: ["carrier", "rearcarrier"] };
assert.deepEqual(inspectionFields(oldPrompt), ["carrier", "rearcarrier", "rearend"]);
assert.deepEqual(oldPrompt.fields_to_review, ["carrier", "rearcarrier"]);
assert.deepEqual(inspectionFields({...oldPrompt, id: "B1"}), oldPrompt.fields_to_review);
assert.deepEqual(inspectionFields({id:"A6",fields_to_review:["rearend"]}),["rearend"]);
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
  if (!file) {
    console.log(
      "SKIP private atlas checks · set CATALOG_REVIEW and supply the matching private sources",
    );
    return;
  }
  const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
  const bytes = Uint8Array.from(readFileSync(file)).buffer;
  const truck = readOwnerInput(readFileSync(process.env.P!, "utf8"));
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
  const january = one.filter((d) => !d.archived);
  const visit = reviewScope({holders:[2,5],filter:true}, {}, truck, base.holder, one);
  const sourcing = sourceVisit(visit.plan, emptyPacket(), {date:"2026-01-01"}, visit.sourcing);
  assert.equal(sourcing.lines.length,0);
  assert.equal(sourcing.landed,null);
  assert(sourcing.sites.filter(r=>r.kind==="required").every(r=>r.fit.reason));
  for(const row of visit.purchases){
    for (const event of row.history) {
      assert(event.entry.date && event.entry.source && event.entry.part);
      assert(truck.entries.includes(event.entry));
    }
    if(row.number) assert(row.history.every(item=>typeof item.matches==="boolean"));
  }
  console.log("PASS private supplier history stays separate from fitment, stock and prices");
  const context = planService({radiator:true, intercooler:true}).drawings;
  for (const ref of context) assert(serviceSheet(ref, one, false), ref.id);
  console.log("PASS private cooling and intake source page links");
  assert.equal(new Set(one.map((d) => d.id)).size, 278);
  assert.equal(new Set(january.map((d) => d.group)).size, 154);
  assert.equal(
    one.filter((d) => d.status === "outside_build_month").length,
    32,
  );
  assert.deepEqual(
    one
      .filter((d) => d.status === "group_absent_from_frame_catalog")
      .map((d) => d.group),
    ["8711"],
  );
  assert(
    one.some((d) => d.id === "6151-0001") &&
      book.checks["6151-0001"].includes("malformed"),
  );
  assert.equal(counts(january).ten_character_codes, 1684);
  assert(
    january
      .flatMap((d) => d.rows)
      .filter((r) => r.code.length === 10)
      .every((r) => r.kind === "Printed number · applicability open"),
  );
  console.log(
    "PASS 1A · distinct groups and views, exclusions, malformed overlay, raw identifiers and atlas links",
  );
  assert.equal(book.vehicle.catalog_family, "791140");
  assert.equal(book.vehicle.production_month, "1992-01");
  assert.equal(book.vehicle.model_code, "HDJ81V-RNPEX");
  assert.equal(book.vehicle.market, "JP");
  assert.equal(book.vehicle.engine, "1HD-T");
  assert.equal(base.rows[0].raw, truck.model);
  assert(!baseline({ ...book, views: {} }, truck).holder);
  assert(!baseline(book, truck, { nozzle: "2" }).holder);
  assert(!baseline(book, { ...truck, year: 1991 }).holder);
  assert(!baseline(book, { ...truck, engine: "other" }).holder);
  assert.equal(base.factory.autocode, undefined);
  assert.equal(base.factory.acsd, undefined);
  assert.deepEqual(
    book.queue.map((q) => q.id),
    [
      "A1",
      "A2",
      "A3",
      "A4",
      "A5",
      "A6",
      "A7",
      "B1",
      "B2",
      "B3",
      "B4",
      "B5",
      "B6",
      "B7",
    ],
  );
  // Pin the original field set separately from the current app checklist.
  const originalKeys = new Set(book.queue.flatMap(q => q.fields_to_review));
  const encodedKeys = new Set(optionKeys.filter(k => k !== "rearend"));
  assert.deepEqual(originalKeys, originalKeys.has("rearend") ? new Set(optionKeys) : encodedKeys);
  assert.deepEqual(new Set(book.queue.flatMap(inspectionFields)), new Set(optionKeys));
  console.log(
    "PASS 1B–D · owner binding, original profile, model, market, period, revision and 14 prompts covering all option keys",
  );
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
  for (const [prefix, expected] of [
    ["35", [5, 183, 196, 260]],
    ["36", [6, 229, 258, 599]],
  ] as const) {
    const scope = one.filter(
      (d) => d.group.startsWith(prefix) && drivePlates.includes(d.id),
    );
    const stats = counts(scope);
    assert.deepEqual(
      [scope.length, stats.codes, stats.boxes, stats.candidate_rows],
      expected,
    );
    let direct = 0,
      context = 0,
      blocked = 0;
    for (const d of scope)
      for (const row of d.rows)
        for (const [i, rect] of row.rectangles.entries()) {
          const card = driveSite(d, row.code, i, {}, month, book);
          if (!rect) {
            assert(!card);
            blocked++;
            continue;
          }
          assert(card && !card.orderable && !card.serviceReady);
          for (const node of card.targets)
            assert(Object.hasOwn(graph.links, node), node);
          if (card.status === "Drawing relationship") direct++;
          else context++;
          assert(
            !driveSite(
              d,
              row.code,
              i,
              prefix === "35" ? { autocode: "2" } : { transfercase: "2" },
              month,
              book,
            )?.targets.length,
          );
        }
    console.log(
      "PASS drivetrain",
      prefix,
      JSON.stringify({ reviewed: direct, context, blocked, ...stats }),
    );
  }
  for (const [id, compare, excluded] of [
    ["3512-0002", { autocode: "1" }, true],
    ["3512-0003", { autocode: "1" }, false],
    ["3512-0002", { autocode: "0" }, false],
    ["3610-0003", { transfercase: "1" }, true],
    ["3610-0001", { transfercase: "0" }, true],
    ["3609-0002", { transfercase: "0" }, false],
  ] as const) {
    const d = one.find((x) => x.id === id)!;
    assert.equal(
      driveSite(d, d.rows[0].code, 0, compare, month, book)?.excluded,
      excluded,
    );
  }
  assert(
    !one
      .filter((d) => d.archived && d.rows.length)
      .some((d) => driveSite(d, d.rows[0].code, 0, {}, month, book)),
  );
  if (book.valveTable) {
    const d = one.find((x) => x.id === "3512-0008")!;
    assert.equal(d.rows.length, 22);
    const hardware = d.rows.map(
      (c) => driveSite(d, c.code, 0, {}, month, book)?.hardware,
    );
    assert.equal(hardware.filter((h) => h?.kind === "bolt").length, 21);
    assert.equal(hardware.filter((h) => h?.kind === "washer").length, 1);
    assert.equal(new Set(hardware.map((h) => h?.mark)).size, 22);
    assert(hardware.every((h) => h && h.quantity > 0));
    assert.equal(book.valveJoints?.length, 5);
    console.log(
      "PASS private 3512 table, 22 mark/quantity links and 5 separate service joints",
    );
  }
  let electricalSites = 0;
  for (const id of [relayPlate, clusterPlate, socketPlate]) {
    const d = one.find((x) => x.id === id)!;
    for (const c of d.rows)
      for (const [index] of c.boxes.entries()) {
        const item = electricalSite(d, c.code, index, {});
        if (!item) continue;
        electricalSites++;
        for (const target of item.targets)
          assert(Object.hasOwn(graph.links, target), target);
      }
  }
  const instruments = one.find((x) => x.id === clusterPlate)!;
  assert(electricalSite(instruments, "83242", 0, { cluster: "1" })?.excluded);
  assert(
    electricalSite(instruments, "83242", 0, { cluster: "0" })?.targets.includes(
      "meters.tach",
    ),
  );
  assert(
    electricalSite(
      one.find((x) => x.id === relayPlate)!,
      "85916P",
      0,
      {},
    )?.targets.includes("distribution.cubeRelay"),
  );
  console.log(
    "PASS early instruments and relay housing links",
    electricalSites,
  );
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
  const fuelFile = process.env.CRUISER_FUEL_REVIEW || process.env.B + "/data/manuals/fuel-specs.json";
  const facts = read(fuelFile).fuel
    .facts as {
    id: string;
    sources: string[];
    locators: { manual: string; printedPage: string; pdfPage: number }[];
  }[];
  const manual = read(fuelFile)
    .fuel as FuelBook;
  const actual = holderJob(nozzle, truck, 2, false, base.holder, manual);
  assert(actual.evidence.every((j) => j.located && j.locked));
  for (const j of actual.evidence) {
    const incomplete = {
      ...manual,
      facts: manual.facts.filter((f) => f.id !== j.key),
    };
    const affected = holderJob(
      nozzle,
      truck,
      2,
      false,
      base.holder,
      incomplete,
    );
    assert.deepEqual(
      affected.evidence.filter((k) => !k.located).map((k) => k.key),
      [j.key],
    );
    const fact = facts.find((f) => f.id === j.key)!;
    const pages = j.key === "stack/60" ? [23, 24] : [26];
    for (const page of pages)
      assert(
        fact.locators.some(
          (l) =>
            l.manual === "RM172E" &&
            l.printedPage === "FU-" + page &&
            l.pdfPage === page + 139,
        ),
      );
  }
  for (const k of ["clampBolt", "clampWasher"]) {
    const row = nozzle.rows.find((r) => r.labelKey === k)!;
    const example = catalogueLine(book, row);
    assert(
      example?.quantity_source &&
        example.catalog_quantity === 6 &&
        example.part_number.replaceAll("-", "") === row.code,
    );
  }
  const shim = nozzle.rows.find((c) => c.code === "23631")!;
  assert.equal(shim.candidates.length, 63);
  const earlier = pad.candidates.find((r) =>
    r.period.endsWith("01.1992"),
  )!.part_number;
  const split = pad.candidates.find(
    (r) => r.period.startsWith("01.1992") && r.application.includes("右側"),
  )!.part_number;
  assert.notEqual(earlier, split);
  assert.deepEqual(
    new Set(mountReview(pad, "Right", month).numbers),
    new Set([earlier, split]),
  );
  assert.equal(mountReview(pad, "Left", month).candidate, earlier);
  assert.deepEqual(
    ["1991-12", month, "1992-02", "1992-08", undefined].map(
      (m) => mountReview(pad, "Right", m).candidate,
    ),
    [earlier, undefined, split, undefined, undefined],
  );
  assert(!mountReview(pad, "Right", "1992-02", true).candidate);
  assert(!mountReview(pad, "Left", month, false, true).candidate);
  console.log(
    "PASS 2A–C · original plate, quantity sources, independent RM172E printed and PDF locators, actual mount overlap",
  );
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
  // The signed benchmark predates the differential and hub links. All of
  // the additional matches were formerly unmapped. Check each group before
  // applying only its reviewed increment to the old aggregate.
  const increments = [
    { group: "4101", direct: 38, choices: 14, original: 0 },
    { group: "4301", direct: 41, choices: 6, original: 2 },
    { group: "4303", direct: 2, choices: 1, original: 12 },
  ];
  for (const inc of increments) {
    const plates = january.filter(d => d.group === inc.group);
    const summary = counts(plates);
    assert.equal(summary.direct, inc.original + inc.direct, inc.group);
    assert.equal(summary.ambiguous, inc.choices, inc.group);
    assert(!plates.flatMap(d => d.rows).some(r=>r.status==="Stale" || r.status==="Conflict"),inc.group);
  }
  const added = increments.reduce((n,g)=>n+g.direct,0);
  const choices = increments.reduce((n,g)=>n+g.choices,0);
  for (const [k, ds] of Object.entries({
    unfiltered: one,
    january: one.filter((d) => !d.archived),
    archived: one.filter((d) => d.archived),
  })) {
    const totals = counts(ds);
    const expected = { ...b[k] };
    if (k !== "archived") {
      expected.direct += added;
      expected.ambiguous += choices;
      expected.no_link -= added + choices;
    }
    assert.deepEqual(totals, expected);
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
const offline = (privateRecord: unknown, extra = {}) =>
  '<script id="reference" type="application/json">' + JSON.stringify({
    status:"reference-only", version:"rm172e.pump.1", vehicleMatched:false,
    assembly:{diagnostics:{version:"rm172e.pump.1"}}, privateRecord, ...extra,
  }) + "</script>";
const wrapped = "<html>" + offline(demo) + "<script>throw Error()</script></html>";
assert.deepEqual(readOwnerInput(wrapped), demo);
assert.deepEqual(readOwnerInput(JSON.stringify({version:"cruiser.private.1", record:demo})), demo);
for (const bad of [offline(undefined), offline(demo)+offline(demo), "<script>throw Error()</script>",
  offline(demo,{vehicleMatched:true}), offline(demo,{privatePhotos:{vehicle:"unrelated"}}),
  JSON.stringify(demo), JSON.stringify({record:demo,version:"unknown"})]) {
  assert.throws(()=>readOwnerInput(bad));
}
console.log("PASS owner source adapters reject missing records, duplicate payloads and mismatched photos");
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

const checklist = (
  id: string,
  decision: "partial" | "open" | "recorded",
  supersedes: string[] = [],
): Assertion => ({
  ...evidence(2),
  id,
  site: "A3",
  field: "inspection",
  scope: "inspection",
  decision,
  supersedes,
});
const progress = withAssertion(
  withAssertion(demo, checklist("a", "partial")),
  checklist("b", "recorded"),
);
assert.equal(atSite(progress, "A3", "inspection").progress, "conflicting");
const corrected = withAssertion(
  progress,
  checklist("c", "recorded", ["a", "b"]),
);
assert.equal(atSite(corrected, "A3", "inspection").progress, "recorded");
assert.equal(atSite(corrected, "A2", "inspection").progress, "open");
assert.equal(atSite(corrected, holderSite(2)).status, "Unknown");
assert.throws(() =>
  withAssertion(corrected, checklist("d", "partial", ["c", "c"])),
);
const mixed = withAssertion(
  withAssertion(
    withAssertion(demo, { ...second, scope: "factory", id: "built" }),
    { ...second, scope: "proposed", decision: "purchased", id: "stock" },
  ),
  { ...second, id: "image", decision: "photographed" },
);
assert.equal(atSite(mixed, second.site).status, "Unknown");
assert.equal(atSite(mixed, second.site, "factory").status, "Verified");
assert.equal(
  atSite(mixed, second.site, "proposed").active[0].decision,
  "purchased",
);

// Factory claims remain active across dates until explicitly superseded.
const reported = { ...second, id: "report", date: "2021-01-01",
  original: "a-2", normalized: "A2", decision: "reported", scope: "factory" } as const;
const disputedFactory = withAssertion(mixed, reported);
assert(atSite(disputedFactory, second.site, "factory").conflict);
assert.equal(station(disputedFactory, second.site, "B").candidate, undefined);
assert.equal(station(disputedFactory, holderSite(3), "B").candidate, "B");
const reportOnly = withAssertion(demo, reported);
assert.equal(atSite(reportOnly, second.site, "factory").status, "Unknown");
assert.equal(station(reportOnly, second.site, "B").candidate, undefined);
const reconciledFactory = withAssertion(disputedFactory, {
  ...reported, id: "resolved", decision: "verified", supersedes: ["built"],
});
assert.equal(station(reconciledFactory, second.site, "A-2").candidate, "A-2");
assert.equal(atSite(reconciledFactory, second.site).status, "Unknown");
assert.equal(atSite(reconciledFactory, second.site, "factory").history.length, 3);

const rightMount: Assertion = {
  ...second, field: "lowerMount", site: "mounts.twoRight",
  original: "sec-ond", normalized: "SECOND",
};
const fitted = withAssertion(demo, rightMount);
const checkRight = (t: typeof demo, month = "1992-01") =>
  mountReview(mount, "Right", month, false, false, t);
assert.equal(checkRight(fitted).candidate, undefined);
assert.equal(checkRight(fitted).discrepancy, false);
assert.equal(checkRight(fitted, "1991-12").discrepancy, true);
assert.equal(checkRight(fitted, "1992-02").discrepancy, false);
assert.equal(checkRight(fitted, "bad").discrepancy, false);
const changedMount = withAssertion(demo, { ...rightMount, original: "third", normalized: "THIRD" });
assert.equal(checkRight(changedMount).discrepancy, true);
assert.match(checkRight(changedMount).reason, /Overlapping/);
assert.equal(mountReview(mount, "Left", "1992-01", false, false, changedMount).discrepancy, false);
assert.equal(checkRight(withAssertion(demo, { ...rightMount, decision: "reported" }), "1991-12").discrepancy, false);
assert.equal(checkRight(withAssertion(demo, { ...rightMount, scope: "factory" }), "1991-12").factoryConflict, true);
assert.equal(checkRight(withAssertion(demo, { ...rightMount, scope: "proposed", decision: "planned" }), "1991-12").discrepancy, false);
console.log("PASS factory claims, explicit supersession and verified 5251 comparisons");

const full = Array.from({ length: 2000 }, (_, i) => ({
  ...second,
  id: "entry" + i,
}));
const limit = recordSchema.parse({
  ...demo,
  version: "cruiser.record.2",
  positions: full,
});
assert.throws(() => withAssertion(limit, second));
console.log(
  "PASS 1D · independent C2 change, removal, conflicts, scoped evidence, reversible v1, backlog and cap",
);

// A generated, non-owner drawing exercises every review without embedding
// source rows, plate artwork, actual hardware numbers or a Garage identity.
const keys = [
  "11176",
  "23600",
  "23618",
  "23619",
  "23620",
  "23624",
  "23627A",
  "23627B",
  "23631",
  "23659",
  "23661",
  "23695",
  "23760",
  "23770",
  "23770B",
  "23770C",
  "7751",
  "straightPin",
  "clampBolt",
  "clampWasher",
  "holderRing",
];
const rows = keys.map((code): Call => {
  const sites = ["23600", "23627B", "23631", "23770C"].includes(code) ? 2 : 1;
  const size =
    code === "23631"
      ? 63
      : ["23661", "23600"].includes(code)
        ? 4
        : ["11176", "23770"].includes(code)
          ? 2
          : keys.indexOf(code) >= 16
            ? 0
            : 1;
  return {
    code,
    boxes: Array.from({ length: sites }, (_, i) => [i, 0, i + 2, 2]),
    candidates: Array.from({ length: size }, (_, i) => ({
      period: "01.1991 - 01.1993",
      part_number: "example-" + i,
      application: "demo",
    })),
  };
});
const sample: Edition = {
  version: 1,
  vehicleKey: "demo",
  injectorLabels: {},
  vehicle: {
    model_code: "HDJ81V-RNPEX",
    market: "JP",
    production_month: "1992-01",
    catalog_family: "sample",
    engine: "1HD-T",
    paint_code: "",
    transmission: "",
    grade_as_listed: "",
  },
  edition: "sample",
  asOf: "",
  drawings: [
    {
      id: nozzleSheet,
      group: "2201",
      subject: "",
      applicability: "",
      option: "",
      owner_reference_ids: [],
      source_page: 36,
      catalog_page: 37,
      source_drawing_sha256: "demo",
      status: "candidate",
      in_frame_group: true,
      month_in_range: true,
    },
  ],
  views: { [nozzleSheet]: rows },
  usage: [],
  pixels: { [nozzleSheet]: [64, 64] },
  images: { demo: "synthetic" },
  examples: [],
  queue: [],
  checks: {},
  archiveGroups: [],
  prior: {},
  original: "",
  inspectionLeads: [],
};
import { reviewScope, serviceSheet } from "../src/components/garage/serviceReview";
import { sourceVisit, emptyPacket } from "../src/components/explorer/sourcing";
import { planService, serviceOperations } from "../src/components/explorer/servicePlan";
const [plate] = reconcile(sample);
assert.deepEqual(graph.serviceOperations, serviceOperations);
const snapshotBefore = JSON.stringify(changed);
const combined = reviewScope({holders:[5,2,2], filter:true, transfer:"yes"}, {}, changed, "A-2");
assert.deepEqual(combined.plan.selected, [2,5]);
assert.equal(combined.positions[0].changed, true);
assert.equal(combined.positions[1].site, holderSite(5));
const blocked = reviewScope({holders:[2,5]}, {}, conflict);
assert(blocked.sourcing.sites["injectors.holder@C2"].hold);
assert.equal(blocked.sourcing.sites["injectors.holder@C5"].hold, undefined);
assert.equal(blocked.sourcing.sites["injectors.seat@C2"].installed, undefined);
assert(reviewScope({holders:[2]}, {}, disputedFactory).sourcing.sites["injectors.holder@C2"].hold);
assert(reviewScope({filter:true,head:"standard"}, {heater:"0"}).sourcing.sites["filter.can@filter head"].hold);
assert(reviewScope({holders:[2]}, {}, progress).sourcing.sites["injectors.holder@C2"].hold);
// A diagram or a holder inspection cannot establish intake or pump evidence.
const compareWork = { intakePipe:"original", pump:"both", acsd:"yes"} as const;
const scopeFor = (truck: Parameters<typeof reviewScope>[2]) => reviewScope({...compareWork, holders:[2,5]}, {}, truck).sourcing;
const disputedCheck = (site:string) => withAssertion(
  withAssertion(demo, {...checklist("a","partial"), site}),
  {...checklist("b","recorded"), site},
);
const airConflict = scopeFor(disputedCheck("B4")).sites;
const pumpConflict = scopeFor(disputedCheck("A2")).sites;
const atHolder = scopeFor(progress).sites;
for (const key of ["turbo.intake@pipe flange","turbo.intake@pipe bolt 2"]) {
  assert.match(airConflict[key].hold!, /B4/);
  assert(!pumpConflict[key].hold && !atHolder[key].hold);
}
for (const key of ["pump.head@original pump · plug","pump.head@replacement pump · plug","timing.case@flange 1","timing.pumpGear@gear set nut"]) {
  assert.match(pumpConflict[key].hold!, /A2/);
  assert(!airConflict[key].hold && !atHolder[key].hold);
}
assert.match(atHolder["injectors.bolt@C2"].hold!,/A3/);
assert(blocked.sourcing.sites["injectors.bolt@C2"].hold);
assert(!blocked.sourcing.sites["injectors.bolt@C5"].hold);
assert.notEqual(scopeFor(demo).vehicle,scopeFor({...demo,id:"other"}).vehicle);
console.log("PASS separate holder, intake and pump inspection conflicts and vehicle context");

assert.equal(new Set(combined.filterLines.map((r) => r.site.code)).size, 6);
const comparedHeads = (head: "unknown" | "heated" | "standard" | "modified") =>
  reviewScope({filter:true,head},{}).filterLines
    .filter((r) => r.site.code === "23301A").map((r) => r.site.box);
assert.deepEqual(comparedHeads("unknown"),[0,1]);
assert.deepEqual(comparedHeads("heated"),[0]);
assert.deepEqual(comparedHeads("standard"),[1]);
assert.deepEqual(comparedHeads("modified"),[]);
assert.equal(combined.plan.slots.find((r)=>r.target === "filter.ring")?.rule,"Renew");
assert.equal(combined.plan.slots.find((r)=>r.target === "filter.drainRing")?.rule,"Inspect only");
assert.equal(reviewScope({holders:[2]}, {month:"1993-01"},changed,"A-2").positions[0].candidate, undefined);
assert.equal(reviewScope({filter:true,head:"modified"},{},changed).filterLines.length,0);
assert.equal(reviewScope({holders:[2]}, {},disputedFactory,"B").positions[0].candidate, undefined);
for (const all of [false,true]) {
  const scope = reviewScope({holders:all ? [1,2,3,4,5,6] : [2]}, {}, changed);
  const legacyJob = holderJob(plate, changed, 2, all, "A-2");
  assert.deepEqual(scope.groups.map((r)=>r.length).sort((a,b)=>a-b),
    legacyJob.lines.map((r)=>r.qty).sort((a,b)=>a-b));
}
const event3 = planService({holders:[2,5],filter:true,pump:"both",radiator:true,intercooler:true});
for(const task of event3.tasks) {
  for(const target of task.targets) assert(Object.hasOwn(graph.links,target));
}
assert.equal(event3.slots.filter((s)=>s.owners.length>1).length,6);
assert.equal(event3.serviceReady,false);
for (const ref of event3.drawings) {
  const fixture = {...reconcile(sample)[0], id:ref.id, group:ref.id.slice(0,4), source_page:ref.page};
  assert.equal(serviceSheet(ref,[fixture],false),fixture);
  assert(!serviceSheet(ref,[fixture],true));
  assert(!serviceSheet(ref,[fixture,fixture],false));
  for (const patch of [{archived:true},{in_frame_group:false},{month_in_range:false},
    {catalog_page:null},{source_page:ref.page+1},{group:"9999"}]) {
    assert(!serviceSheet(ref,[{...fixture,...patch}],false));
  }
}
console.log("PASS January cooling and manifold drawing gates");
assert.deepEqual(event3.proposed,["Intercooler"]);
assert.equal(JSON.stringify(changed),snapshotBefore);
console.log("PASS January service model, legacy holder quantities, filter sites, no journal mutation");
assert.deepEqual(reconcile(sample), [plate]);
assert(!baseline(sample, demo).holder);
assert.throws(() =>
  reconcile({ ...sample, drawings: [...sample.drawings, ...sample.drawings] }),
);
assert.throws(() => reconcile({ ...sample, views: {} }));
assert.equal(counts([plate]).boxes, 25);
assert.equal(counts([plate]).candidate_rows, 86);
assert.equal(new Set(plate.rows.map((c) => c.code)).size, 21);
for (const r of plate.rows) {
  for (const [box] of r.boxes.entries()) {
    const note = injectorSite(plate.id, r.labelKey, box, 2);
    assert(note?.source && note.reason && note.classification);
    for (const t of note.targets) assert(Object.hasOwn(graph.links, t));
  }
  assert(!injectorSite(plate.id, r.labelKey, r.boxes.length, 2));
}
assert.equal(
  Object.keys(graph.links).filter((t) => t.startsWith("injectors.")).length,
  17,
);
console.log(
  "PASS 2A · synthetic 21 outcomes, 25 sites, 86 alternatives, 17 reused injector definitions",
);
for (const all of [false, true]) {
  const job = holderJob(plate, changed, 2, all, "A-2");
  assert.equal(job.assemblies.length, all ? 6 : 1);
  assert.equal(
    job.assemblies.find((a) => a.site === second.site)?.changed,
    true,
  );
  assert.equal(
    job.assemblies.find((a) => a.site === second.site)?.catalog,
    "Candidate",
  );
  assert.equal(job.lines.length, new Set(job.lines.map((l) => l.code)).size);
  assert.deepEqual(
    job.lines.map((l) => l.qty),
    [...Array(6).fill(all ? 6 : 1), 1, 6, 12, 6],
  );
  assert.equal(
    job.lines.find((l) => l.row?.labelKey === "clampWasher")?.bindings[0],
    "seating/53",
  );
  assert.equal(
    job.lines.find((l) => l.row?.labelKey === "23627B")?.bindings[0],
    "leakoff/52",
  );
  assert(
    !job.lines.some(
      (l) =>
        l.orderable ||
        ["23620", "23631", "23624", "23661", "7751"].includes(l.code),
    ),
  );
  assert(job.evidence.every((j) => j.locked && !j.located));
  assert.deepEqual(
    job.evidence.filter((j) => j.inScope).map((j) => j.sites.length),
    [all ? 6 : 1, 6, 6],
  );
  for (const j of job.evidence)
    for (const x of j.sites) {
      for (const k of x.stack) assert(Object.hasOwn(graph.links, k));
      if (j.key === "pipe/46") assert.equal(x.stack[0], "pipes.line" + x.c);
      if (j.key === "leakoff/52")
        assert.equal(x.stack.filter((k) => k === "pipes.washers").length, 2);
    }
}
assert.equal(
  station(conflict, second.site, "A-2").installed.status,
  "Conflicting",
);
assert.equal(station(mixed, second.site, "A-2").candidate, undefined);
console.log(
  "PASS 2B · C2 vs six, shared return, hardware, independent spec locks, no kit duplication",
);
console.log(
  "PASS 2C · independent sides, Dec/Jan/Feb/Aug, unknown month, lift and conflict",
);

const inventory = [
  ...Object.keys(transferContexts).map((id) => "transfer." + id),
  ...controlHolds,
];
assert.equal(new Set(inventory).size, 35);
for (const target of inventory) assert(Object.hasOwn(graph.links, target));
const driveFixture = {
  ...plate,
  id: "3512-0002",
  group: "3512",
  rows: [{ ...plate.rows[0], code: "35303" }],
};
assert.deepEqual(
  driveSite(driveFixture, "35303", 0, { autocode: "0" }, "1992-01", sample)
    ?.targets,
  ["automatic.strainer", "automatic.valve"],
);
assert(
  driveSite(driveFixture, "35303", 0, { autocode: "1" }, "1992-01", sample)
    ?.excluded,
);
assert(
  driveSite(driveFixture, "35303", 0, { transmission: "0" }, "1992-01", sample)
    ?.excluded,
);
assert(!driveSite(driveFixture, "35303", 3, {}, "1992-01", sample));
assert(
  !driveSite(
    { ...driveFixture, archived: true },
    "35303",
    0,
    {},
    "1992-01",
    sample,
  ),
);
console.log(
  "PASS 35 former general transfer targets and hydraulic generation filters",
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

// Unknown supplier pricing must remain distinguishable from an explicit zero.
{
  const rack = findProduct("delta-rack")!;
  const bumper = findProduct("arb-3411050")!;
  const d = modify(emptyBuild, rack.slot, rack.variant, rack);
  const pending = reviewBuild(d, observed).request!;
  assert.equal(knownParts(pending.estimate), null);
  assert.match(textRequest(pending), /Price pending · Hours pending/);
  assert.doesNotMatch(textRequest(pending), /\$0\.00|Pending \(pending\)|Pending\/h/);
  const free = reviewBuild({
    ...d, costs: { ...d.costs, parts: { [rack.slot]: "0" } },
  }, observed).request!;
  assert.equal(knownParts(free.estimate), 0);
  assert.match(textRequest(free), /\$0\.00 \(entered\)/);
  const mixed = modify(d, bumper.slot, bumper.variant, bumper);
  assert.equal(knownParts(reviewBuild(mixed, observed).estimate), bumper.cents);
  assert.equal(knownParts(reviewBuild(mixed, "2099-01-01").estimate), null);
  console.log("PASS unpriced, no-charge, partial and expired supplier estimates");
}
