import {
  standReading,
  isolatedReading,
} from "../src/components/explorer/standReadings";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  evidence,
  layerFor,
  readPumpBook,
  allowsRow,
  benchPoint,
  benchSetup,
  standFaults,
  type BenchRow,
  type PumpBook,
} from "../src/components/explorer/pumpBench";
import { neighbourhood } from "../src/components/explorer/network";
import {
  simulations,
  firing,
  injection,
  linePulse,
  operatingPoint,
  connectPump,
  defaults,
  pumpClock,
} from "../src/components/explorer/engineCycle";
import { runningAt, runStart } from "../src/components/explorer/runningPump";
for (const id of [
  "pump",
  "pump.timer",
  "check:pumpAdvance",
  "fault:timer-drag",
]) {
  const keys = neighbourhood(id, {}).Evidence.map((e) => layerFor(e.key));
  assert.deepEqual(keys, Object.keys(evidence.layers));
  assert.deepEqual(neighbourhood(id, { engine: "1" }).Evidence, []);
}
const base: BenchRow = {
  test: "timer_piston_travel",
  source: "RM172E",
  location: "synthetic",
  status: "manual_reference",
  variant: "Europe",
  unit: "mm",
  range: [1, 3],
  pump_rpm: 1000,
};
const delivery: BenchRow = {
  ...base,
  test: "compensator_check",
  unit: "cc/outlet",
  strokes: 100,
  boost_kPa: 0,
  range: [8, 10],
};
const data: PumpBook = {
  version: 1,
  engine: "1HD-T",
  matched: false,
  catalogue: [],
  held_out: [],
  stand_context: {},
  observations: [
    base,
    { ...base, variant: "Others", range: [20, 50] },
    { ...base, status: "unverified_copy", range: [20, 80] },
    { ...base, source: "RM617E-FU", range: [10, 40] },
    delivery,
    { ...delivery, boost_kPa: 100, range: [11, 13] },
    { ...base, unit: "kPa", test: "pump_inner_pressure", range: [2, 6] },
    { ...base, pump_rpm: 300 },
    { ...base, pump_rpm: 2100 },
    { ...base, test: "installed_plunger_lift", pump_rpm: null },
  ],
};
assert.equal(benchPoint(data, base, {})?.fraction, 2 / 3);
assert.equal(benchPoint(data, base, { market: "1" }), undefined);
assert.equal(benchPoint(data, data.observations[2], {}), undefined);
assert(!allowsRow({ ...base, variant: "Others with BACS" }, { bacs: "1" }));
assert(!allowsRow({ ...base, variant: "Others without BACS" }, { bacs: "0" }));
assert(!allowsRow({ ...base, variant: "AT" }, { transmission: "0" }));
assert(
  !allowsRow({ ...base, test: "cold_timer_piston_travel" }, { acsd: "1" }),
);
assert(!benchPoint(data, { ...base }, {}));
for (const row of data.observations.slice(-3))
  assert(!benchPoint(data, row, {}));
const signal = benchPoint(data, delivery, {})!;
assert(signal.fraction < benchPoint(data, data.observations[5], {})!.fraction);
assert.equal(
  benchPoint(
    {
      ...data,
      observations: [
        ...data.observations,
        { ...delivery, strokes: 500, range: [100, 200] },
      ],
    },
    delivery,
    {},
  )?.fraction,
  signal.fraction,
);
assert.deepEqual(firing, [1, 4, 2, 6, 3, 5]);
// A lost boost signal needs exactly one zero point under the same conditions.
const boosted = data.observations[5];
for (const change of [
  { strokes: 300 },
  { lever: "different" },
  { variant: "Others" },
  { source: "RM617E-FU" },
  { pump_rpm: 1100 },
  { fuel_C: [10, 12] },
  { condition: "other" },
]) {
  const sample = {
    ...data,
    observations: [boosted, { ...delivery, ...change }],
  };
  assert(
    !standFaults(benchPoint(sample, boosted, {})!).includes("membrane-leak"),
  );
}
assert(standFaults(benchPoint(data, boosted, {})!).includes("membrane-leak"));
assert(
  !standFaults(
    benchPoint(
      { ...data, observations: [...data.observations, delivery] },
      boosted,
      {},
    )!,
  ).includes("membrane-leak"),
);
async function verify() {
  await assert.rejects(() => readPumpBook(new ArrayBuffer(8), true));
  const path = process.env.PUMP_REVIEW;
  const book = path
    ? await readPumpBook(Uint8Array.from(readFileSync(path)).buffer, true)
    : data;
  let isolated = 0;
  const seen = new Set<string>();
  let used = 0,
    trials = 0;
  const original = JSON.stringify(book);
  const graphModes = new Set(simulations.map((x) => x.mode));
  for (const row of book.observations) {
    assert(evidence.tests[row.test]);
    const zero = isolatedReading(book, row, {}, 0);
    if (zero) {
      isolated++;
      assert.equal(zero.diff, 0);
      assert.equal(row.status, "manual_reference");
      assert.equal(zero.midpoint, (row.range![0] + row.range![1]) / 2);
      assert(!isolatedReading(book, row, { engine: "1" }, 0));
      assert(!isolatedReading(book, row, {}, 101));
      assert(!isolatedReading(book, { ...row }, {}, 0));
      assert.equal(isolatedReading(book, row, {}, -100)?.value, 0);
      assert(isolatedReading(book, row, {}, 100)!.value >= zero.hi);
    }
    const b = benchPoint(book, row, {});
    if (!b) continue;
    used++;
    seen.add(b.channel);
    assert.equal(b.rpm, 2 * row.pump_rpm!);
    assert.equal(row.status, "manual_reference");
    const run = { ...runStart("pump", "example", false), ...benchSetup(b) };
    const turn = 0.25;
    const frame = runningAt(run, turn);
    const input = connectPump(run, turn, 2, false);
    const p = operatingPoint(input.throttle, "", 1, {
      ...defaults,
      ...input,
    }).pump;
    assert.equal(p.frame.bench, b);
    const settings = { ...defaults, ...input, stand: true };
    const read = (fault = "") =>
      standReading(operatingPoint(input.throttle, fault, 1, settings));
    const healthy = read()!;
    assert.equal(healthy.value, (row.range![0] + row.range![1]) / 2);
    assert.equal(healthy.diff, 0);
    assert(!read("rotor-contact"));
    assert(
      !standReading(
        operatingPoint(input.throttle, "", 1, { ...settings, rpm: b.rpm + 1 }),
      ),
    );
    assert(
      !standReading(
        operatingPoint(input.throttle, "", 1, { ...settings, warm: 0 }),
      ),
    );
    assert(
      !standReading(
        operatingPoint(input.throttle, "", 1, { ...settings, stand: false }),
      ),
    );
    for (const fault of standFaults(b)) {
      assert(graphModes.has(fault));
      const result = read(fault)!;
      assert(
        result &&
          result.b === b &&
          Number.isFinite(result.value) &&
          result.value >= 0,
      );
      assert.equal(
        result.diff,
        result.value - Math.min(result.hi, Math.max(result.value, result.lo)),
      );
      if (fault === "timer-drag") assert.equal(result.value, 0);
      if (fault === "regulator-drift")
        assert(Math.abs(result.value / healthy.value - 0.2) < 1e-7);
      if (fault === "membrane-leak")
        assert(
          Math.abs(
            result.value / healthy.value - b.zeroSignalFraction! / b.fraction,
          ) < 1e-7,
        );
      if (fault === "spill-binding" || fault === "speed-control")
        assert(result.value <= healthy.value + 1e-7);
      trials++;
    }
    assert.deepEqual(read(), healthy);
    for (const [i, n] of firing.entries()) {
      const middle = i + (p.start + p.end) / 2;
      assert.deepEqual(
        firing.filter((x) => linePulse(middle, x, p)),
        [n],
      );
      assert(injection(middle, n, 0, p).spray > 0);
      assert.equal(linePulse(i + p.end + 0.001, n, p), 0);
    }
    assert(frame.governor.demand <= frame.governor.limit + 1e-10);
    assert(frame.governor.travel >= 0 && frame.governor.travel <= 1);
    assert(!runningAt({ ...run, warming: true }, turn).bench);
    if (b.boost === 0) assert.equal(frame.governor.travel, 0);
    if (b.channel === "delivery")
      assert(!runningAt({ ...run, throttle: 0.8 }, turn).bench);
    assert.equal(frame.timing.ringAngle, p.frame.timing.ringAngle);
    if (b.channel === "delivery")
      assert.equal(frame.governor.demand, p.frame.governor.demand);
    assert.equal(pumpClock(input.t).turn, turn);
    assert(
      Math.abs(
        b.fraction -
          (b.channel === "timer"
            ? frame.timing.fraction
            : b.channel === "pressure"
              ? frame.timing.pressure
              : p.charge),
      ) < 1e-6,
    );
    assert(!runningAt({ ...run, rpm: run.rpm + 1 }, turn).bench);
    assert(!runningAt({ ...run, fault: "timer-drag" }, turn).bench);
  }
  assert.equal(JSON.stringify(book), original);
  console.log(isolated, "discrete stand points");
  console.log(trials, "compatible fault comparisons verified");
  assert.equal(seen.size, 3);
  if (path) {
    assert.equal(isolated, 77);
    assert.equal(used, 55);
    assert.equal(book.observations.length, 101);
  }
  console.log(
    "Matched",
    used,
    "reference points across",
    seen.size,
    "channels. Exact source, variant, speed and pump/engine hand-off checked.",
  );
}
void verify();
