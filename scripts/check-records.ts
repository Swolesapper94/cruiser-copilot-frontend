import assert from "node:assert/strict";
import {
  comparison,
  eventSchema,
  recordSchema,
  referenceProfile,
  relations,
  version,
  within,
  type RecordEntry,
  type TruckRecord,
  type Relation,
} from "../src/components/records/record";
import { defaultRegistry, choicesOf, parseRegistry } from "../src/components/explorer/catalogProfiles";
import { linkedEquipment, showValues } from "../src/components/explorer/fuelBook";
import { compatible } from "../src/components/records/useGarage";
import { diagnosticProfile, previousCases, relevantWork } from "../src/components/records/diagnosticContext";
import type { Vehicle } from "../src/types";

const seat = "injectors.seat";
const base: TruckRecord = {
  version,
  id: "fixture",
  name: "Sample truck",
  family: "HDJ81",
  year: 1992,
  entries: [],
};
function entry(kind: Relation, part = "A", date = "2020-06-30"): RecordEntry {
  return {
    id: [kind, part, date].join("-"),
    kind,
    targets: [seat],
    title: "Part record",
    source: "Synthetic test fixture",
    date,
    part,
  };
}
function compare(...entries: RecordEntry[]) {
  return comparison(recordSchema.parse({ ...base, entries }), seat);
}
const factory = entry("factory");
const fitted = entry("fitted");
assert.equal(
  compare({ ...factory, setup: "Original" }, { ...fitted, setup: "Rebuilt" })
    .actual?.setup,
  "Rebuilt",
);
assert.equal(
  compare(
    { ...fitted, setup: "Rebuilt" },
    { ...fitted, id: "different", setup: "Stock" },
  ).status,
  "Conflicting evidence",
);
for (const kind of Object.keys(relations) as Relation[]) {
  if (["factory", "fitted", "removed"].includes(kind)) continue;
  const row = entry(kind, "B", "2022-01-01");
  if (kind === "recall") {
    assert(!eventSchema.safeParse(row).success);
    delete row.part;
    row.recall = {
      truck: base.id,
      issuer: "Test authority",
      market: "Japan",
      basis: "Sample",
      reviewer: "Fixture",
      issued: row.date!,
      finding: "potential",
      exact: false,
      authoritative: false,
      covered: false,
    };
  }
  if (kind === "bench") {
    assert(!eventSchema.safeParse(row).success);
    row.targets = ["pump.timer"];
    row.reading = {
      test: "timer_piston_travel",
      rpm: 1200,
      value: 1,
      unit: "mm",
      conditions: "fixture",
      plan: "sample",
    };
    const r = recordSchema.parse({ ...base, entries: [row] });
    for (const part of ["pump", "pump.timer"]) {
      assert.equal(comparison(r, part).built, undefined);
      assert.equal(comparison(r, part).actual, undefined);
    }
    assert(!eventSchema.safeParse({ ...row, kind: "fitted" }).success);
    assert(!eventSchema.safeParse({ ...row, targets: ["pump.feed"] }).success);
  }
  assert.equal(compare(row).actual, undefined);
  assert.equal(compare(row).built, undefined);
  assert.equal(compare(factory, fitted, row).status, "Same identifier");
}
assert.equal(compare(factory).status, "Fitment unverified");
assert.equal(compare(fitted).status, "Build unknown");
assert.equal(
  compare(fitted, factory, entry("fitted", "B", "2021-01-02")).status,
  "Different identifiers",
);
assert.equal(
  compare(fitted, entry("removed", "A", "2021-01-02")).status,
  "Removal recorded",
);
assert.equal(compare(entry("fitted", "B"), fitted).actual, undefined);
assert.equal(compare(entry("removed"), fitted).status, "Conflicting evidence");
assert.equal(compare(entry("factory", "B"), factory).built, undefined);
assert.equal(compare({ ...fitted, targets: ["injectors"] }).actual, undefined);
assert(within(fitted, "injectors"));
assert(!within(fitted, "injectors.nozzle"));
assert.equal(
  comparison({ ...base, entries: [fitted] }, "injectors").actual,
  undefined,
);
for (const patch of [
  { date: "2021-02-29" },
  { date: undefined },
  { source: " " },
  { part: undefined },
  { targets: [seat, "injectors"] },
  { targets: ["__proto__"] },
  { targets: ["constructor"] },
  { links: [{ label: "bad", url: "https://docs.google.com.example.test" }] },
  { links: [{ label: "bad", url: "javascript:alert(1)" }] },
])
  assert(!eventSchema.safeParse({ ...fitted, ...patch }).success);
for (const patch of [
  { entries: [fitted, fitted] },
  { family: "HDJ100" },
  { model: "HDJ80R" },
  { month: "2020-13" },
  { version: "future" },
])
  assert(!recordSchema.safeParse({ ...base, ...patch }).success);
assert.deepEqual(referenceProfile(base), {});
const other = referenceProfile({ ...base, engine: "1HD-FT" });
assert.equal(showValues(other, "auxiliary"), false);
const full = {
  ...base,
  model: "HDJ81V-RNPEX",
  month: "1992-08",
  engine: "1HD-T",
};
assert.deepEqual(referenceProfile(full), {
  month: "1992-08",
  engine: "0",
  model: "1",
  chassis: "1",
});
const v: Vehicle = {
  id: "example",
  series: "80",
  engineCode: "1HD-T",
  frameFamily: "HDJ81",
  modifications: [],
  identificationConfidence: "unknown",
};
assert(compatible(full, v));
const prefixed = recordSchema.parse({ ...full, model: "U-HDJ81V-RNPEX" });
assert.deepEqual(referenceProfile(prefixed), referenceProfile(full));
assert(compatible(prefixed, { ...v, modelCode: "HDJ81V-RNPEX" }));
assert(!compatible(full, { ...v, frameFamily: "HDJ80" }));
assert(!compatible(full, { ...v, modelCode: "HDJ81V-RNMEX" }));
assert(!compatible(full, { ...v, engineCode: "1HZ" }));
assert(compatible(full, { ...v, chassisCode: "HDJ81V" }));
console.log(
  "Verified record validation, fitment, variant filters and case compatibility.",
);

import { readPhotos } from "../src/components/records/photos";
const photoEntry = entry("photo");
const photographed = { ...base, entries: [photoEntry] };
const view = {
  entry: photoEntry.id,
  label: "Sample",
  bounds: [0.1, 0.2, 0.8, 0.6],
  aspect: 1,
  image: "data:image/jpeg;base64,/9j/2Q==",
  points: [{ target: seat, x: 0.4, y: 0.35 }],
};
const pack = { version: "cruiser.photos.1", vehicle: base.id, views: [view] };
assert.deepEqual(readPhotos(pack, photographed), pack);
assert.throws(() => readPhotos(pack, base));
assert.throws(() => readPhotos(pack, { ...photographed, id: "different" }));
assert.throws(() => readPhotos({ ...pack, views: [view, view] }, photographed));
for (const update of [
  { image: "https://example.com/photo.jpg" },
  { points: [{ target: seat, x: 0.4, y: 0.1 }] },
  { points: [{ target: "missing.unknown", x: 0.4, y: 0.35 }] },
  { bounds: [0.2, 0, 1, 1] },
])
  assert.throws(() =>
    readPhotos({ ...pack, views: [{ ...view, ...update }] }, photographed),
  );

// Synthetic catalogue records only. The private index is never a build input.
import {
  referenceIndex,
  related,
  matchScope,
  searchable as searchReference,
  calloutIndex,
  targetURL,
} from "../src/components/garage/referenceIndex";
const shared = {
  title: "Door",
  url: "https://drive.google.com/example",
  groups: ["g"],
  note: "Example",
  targets: ["rearDoor.shell"],
};
const sample = {
  schema: 1,
  vehicle: "demo",
  collection: shared.url,
  items: [
    {
      ...shared,
      id: "pic",
      category: "Cabin",
      kind: "photo",
      asset: "a".repeat(64) + ".webp",
    },
    {
      ...shared,
      id: "page",
      category: "Drawing",
      kind: "diagram",
      asset: "b".repeat(64) + ".gif",
      width: 100,
      height: 100,
      page: 1,
      period: "check_build_month",
      callouts: [
        {
          code: "ABC",
          target: "rearDoor.shell",
          boxes: [[1, 2, 23, 13]],
          candidates: [
            {
              part_number: "DEMO-123",
              period: "unknown",
              application: "Example",
            },
          ],
        },
      ],
    },
  ],
};
const [picture, sheet] = referenceIndex.parse(sample).items;
assert(sheet.kind === "diagram");
assert(
  related(sheet, picture) && related(picture, sheet) && !related(sheet, sheet),
);
assert(
  matchScope(picture, "rearDoor") && matchScope(picture, "rearDoor.shell"),
);
assert(!matchScope(picture, "rearDoor.skin") && !matchScope(picture, "rear"));
assert(searchReference(sheet).includes("demo123"));
assert.equal(calloutIndex(sheet, "demo123"), 0);
assert.equal(calloutIndex(sheet, "unlisted"), -1);
assert.equal(
  targetURL(sheet.callouts[0].target!),
  "/?assembly=rearDoor&component=shell",
);
for (const change of [
  { asset: "../owner.json" },
  { asset: "javascript:alert(1)" },
  { url: "https://drive.google.com.example.org/" },
  { targets: ["rearDoor.fake"] },
  { targets: ["toString"] },
]) {
  assert(
    !referenceIndex.safeParse({ ...sample, items: [{ ...picture, ...change }] })
      .success,
  );
}
console.log(
  "Verified private reference matching, image paths, links and catalogue search.",
);

// A compatible new profile is data only. Incompatible catalogs fail closed.
{
  const { profiles } = defaultRegistry;
  const manual = profiles.find(p => p.id === "hdj80-1hdt-manual")!;
  const automatic = profiles.find(p => p.id === "hdj81-jp-199201-vx-at")!;
  assert(!linkedEquipment(choicesOf(automatic), "manual.case"));
  assert(linkedEquipment(choicesOf(manual), "manual.case"));
  const extra = { ...manual, id: "test-new-profile", options: { ...manual.options, transmission: 1 } };
  const published = parseRegistry({ ...defaultRegistry, profiles: [...profiles, extra] });
  assert(!linkedEquipment(choicesOf(published.profiles.at(-1)!), "manual.case"));
  assert.throws(() => parseRegistry({ ...defaultRegistry, profiles: [...profiles, manual] }));
  assert.throws(() => parseRegistry({ ...defaultRegistry, viewerRevision: "other" }));
  assert.throws(() => parseRegistry({ ...defaultRegistry, profiles: [{ ...extra, options: { engine: 0, transmission: 99 } }] }));
}

// A signed-in diagnostic case inherits a bounded projection, never a copy of
// the owner's evidence. These fixtures describe no production truck.
{
  const row = (target: string, kind: Relation, part: string, date = "2025-04-09") => ({
    ...entry(kind, part, date), targets: [target], id: (target + kind + part).replace(/[^a-zA-Z0-9]/g,""),
    note: "PRIVATE-NOTE", source: "PRIVATE-REF",
  });
  const truck = recordSchema.parse({
    ...base, engine: "1HD-T", year: 1991, month: "1992-01", market: "Japan", model: "U-HDJ81V-RNPEX",
    entries: [
      row("pump","factory","ORIGINAL-1"), row("pump","fitted","DEMO-123"),
      row("pump.acsd","fitted","DEMO-2"), row("filter.head","service","SERVICE-2"),
      row("filter.can","ordered","UNFITTED-0"),row("automatic","fitted","CASE-123"),
      row("turbo.intake","factory","AB-12"),row("turbo.intake","fitted","ab12"),
    ],
  });
  const f = diagnosticProfile(truck).fields;
  assert.deepEqual(f, {frameFamily:"HDJ81",modelCode:"HDJ81V-RNPEX",productionYear:1992,
    market:"Japan",pumpModel:"DEMO-123",acsdConfiguration:"present",transmission:"automatic",
    modifications:["Pump differs from factory identifier"]});
  assert.deepEqual(diagnosticProfile(base).fields,{frameFamily:"HDJ81",modifications:[]});
  const changed = (...rows: RecordEntry[]) => diagnosticProfile({...truck,entries:[...rows,...truck.entries]}).fields;
  assert.equal(changed(row("pump","fitted","DEMO-456")).pumpModel, undefined);
  assert.equal(changed(row("pump","conflict","DIFFERENT")).acsdConfiguration, undefined);
  assert.equal(changed(row("pump","removed","DEMO-123","2025-05-01")).pumpModel,undefined);
  assert.equal(changed(row("pump","fitted","DEMO-4","2025-04-10")).acsdConfiguration,undefined);
  assert.equal(changed(row("pump.acsd","removed","DEMO-2","2025-04-10")).acsdConfiguration,"absent");
  assert.equal(changed(row("manual","fitted","OTHER-1")).transmission,undefined);
  assert.equal(diagnosticProfile({...truck,model:"HDJ81-1234567",entries:[row("pump","ordered","P-2")]}).fields.modelCode,undefined);
  assert.equal(diagnosticProfile({...truck,entries:[row("pump","factory","CATALOG-1")]}).fields.pumpModel,undefined);
  assert.equal(changed(row("pump","fitted","SERIAL 987654","2025-04-10")).pumpModel,undefined);
  assert.equal(relevantWork(truck,"wont-start").length,1);
  assert.equal(relevantWork(truck,"noise").length,0);
  const past = ["first","second","third"].map(id=>({id,vehicleId:id,complaint:"Same issue",vehicle:"HDJ81",stage:"open",updatedAt:"2025-01-01"}));
  assert.deepEqual(previousCases("a",{first:"a",second:"b",third:"a"},past,"third").map(r=>r.id),["first"]);
  console.log("PASS active truck snapshot, conflicting equipment, chronology and linked history");
}
