import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  evidence,
  layerFor,
  readPumpBook,
  allowsRow,
  benchPoint,
  benchSetup,
  type BenchRow,
  type PumpBook,
} from "../src/components/explorer/pumpBench";
import { neighbourhood } from "../src/components/explorer/network";
import {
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
async function verify() {
  await assert.rejects(() => readPumpBook(new ArrayBuffer(8), true));
  const path = process.env.PUMP_REVIEW;
  const book = path
    ? await readPumpBook(Uint8Array.from(readFileSync(path)).buffer, true)
    : data;
  const seen = new Set<string>();
  let used = 0;
  for (const row of book.observations) {
    assert(evidence.tests[row.test]);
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
  assert.equal(seen.size, 3);
  if (path) {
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
