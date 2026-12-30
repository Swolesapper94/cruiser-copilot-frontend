// Geometry and graph parity without a GPU. Run through npm run check:model.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { MeshPhysicalMaterial, Raycaster, Vector3 } from "three";
import { componentMeshes } from "../src/components/explorer/ontologyStage";
import { makeTruck } from "../src/components/explorer/model";
import { makeInjector } from "../src/components/explorer/injectorModel";
import {
  injectorCandidates,
  catalogueReference,
  mountCandidate,
} from "../src/components/explorer/catalogue";
import {
  springY,
  springZ,
  shaftX,
  springEnd,
  speedStretch,
  examples,
  balance,
  hingeX,
  hingeRadius,
  shaftY,
  ballX,
  ballY,
  sleeveRight,
  sleeveLeft,
} from "../src/components/explorer/governor";
import {
  compensatorAt,
  boostPose,
  bx,
  shoeX,
  pinY,
  noseX,
  pinLength,
  inputExamples,
} from "../src/components/explorer/compensator";
import { meteringAssembly } from "../src/components/explorer/meteringStage";
import {
  boostBranch,
  boostStart,
  hasBoost,
  hasMetering,
  governorStart,
  hasGovernor,
  compareAt,
  deliveryAt,
  meterStart,
  ringFault,
  ringEdge,
  portRadius,
  spillPort,
} from "../src/components/explorer/metering";
import { timerAssembly } from "../src/components/explorer/timerStage";
import {
  hasTimer,
  timerBranch,
  pistonEnd,
  springSeat,
  timerX,
  timerY,
  startTimer,
  timerTargets,
  advanceAt,
  timerPresets,
  timerLift,
  minRPM,
  maxRPM,
  sweepTimer,
} from "../src/components/explorer/advance";
import { driveAssembly } from "../src/components/explorer/driveStage";
import {
  driveRoute,
  type DrivePose,
} from "../src/components/explorer/driveLink";
import {
  low,
  stroke,
  roller,
  driveReading,
} from "../src/components/explorer/pumpDrive";
import { pumpTiming } from "../src/components/explorer/pumpTiming";
import { featureOf, separation } from "../src/components/explorer/sectionScene";
import deliveryRig from "../src/components/explorer/deliveryRig.json";
import { motion as sourceMotion } from "../src/components/explorer/vehicle.json";
import { pumpDetails } from "../src/components/explorer/vehicle.json";
import { makePump } from "../src/components/explorer/pumpModel";
import { ids } from "../src/components/explorer/parts";
import {
  systems,
  connections,
  destination,
} from "../src/components/explorer/graph";
import {
  vaneRadius,
  outlets,
  pumpParts,
} from "../src/components/explorer/pumpParts";
const truck = makeTruck(),
  pump = makePump();
assert.deepEqual([...ids].sort(), Object.keys(systems).sort());
for (const id of ["truck", ...ids]) {
  const asset = readFileSync("public/workspace/" + id + ".webp");
  assert.equal(asset.toString("ascii", 8, 12), "WEBP", id);
}
let parts = 0;
for (const group of ids) {
  const assembly = truck.get(group);
  if (assembly) assert(assembly.tracks.some((t) => t.view !== "detail"));
  const tracks =
    group === "pump"
      ? pump.tracks
      : assembly!.tracks.filter((t) => t.view !== "truck");
  const names = new Set(tracks.map((t) => t.mesh.name));
  assert.deepEqual(
    [...names].sort(),
    systems[group].parts.map((p) => p.id).sort(),
    group,
  );
  assert(
    new Set(tracks.map((t) => t.travel.toArray().join(","))).size > 1,
    group + " cannot separate",
  );
  for (const t of tracks) {
    const geometry = t.mesh.geometry;
    geometry.computeBoundingSphere();
    assert(
      Number.isFinite(geometry.boundingSphere?.radius) &&
        geometry.boundingSphere!.radius > 0,
    );
    assert(t.travel.toArray().every(Number.isFinite));
  }
  for (const part of systems[group].parts) {
    parts++;
    if (assembly) {
      const key = group + "." + part.id;
      const sources = componentMeshes(key, assembly.tracks, {}, 0, false);
      assert(sources.length, key + " has no ontology mesh");
      assert(
        sources.every(
          (m) => tracks.some((t) => t.mesh === m) && m.name === part.id,
        ),
        key,
      );
    }
    if (group === "pump")
      assert.equal(pumpParts[part.id as keyof typeof pumpParts], part.name);
    const links = connections(group, part.id);
    assert(links.length, group + "." + part.id);
    for (const e of links) {
      const d = destination(e.target);
      assert(systems[d.assembly].parts.some((p) => p.id === d.id));
    }
  }
}
// The cylinder filter relies on complete, correctly indexed subassemblies.
const headTracks = truck
  .get("valvetrain")!
  .tracks.filter((t) => t.view === "detail");
for (let n = 1; n <= 6; n++) {
  const springs = componentMeshes(
    "valvetrain.springs",
    headTracks,
    {},
    n,
    false,
  );
  assert.equal(springs.length, 2);
  assert(springs.every((m) => m.userData.station === n));
  const pair = headTracks.filter((t) => t.mesh.userData.station === n);
  const shared = [
    "guides",
    "seats",
    "seals",
    "springs",
    "retainers",
    "keepers",
    "lifters",
    "shims",
  ];
  for (const name of shared) {
    assert.equal(
      pair.filter((t) => t.mesh.name === name).length,
      name === "keepers" ? 4 : 2,
      name,
    );
  }
  const valves = pair.filter((t) => !shared.includes(t.mesh.name));
  assert.deepEqual(
    valves.map((t) => t.mesh.name),
    ["intake" + n, "exhaust" + n],
  );
  assert.equal(catalogueReference("valvetrain", "intake" + n).code, "13711");
  assert.equal(catalogueReference("valvetrain", "exhaust" + n).code, "13715");
  const gasket = headTracks.find((t) => t.mesh.name === "gasket")!;
  for (const { mesh, travel } of valves) {
    const box = mesh.geometry.boundingBox!;
    assert(
      box.min.y + travel.y >
        gasket.mesh.geometry.boundingBox!.max.y + gasket.travel.y,
    );
    assert(box.max.y + travel.y < 0);
  }
}
assert.equal(catalogueReference("turbo", "water").label, "16-03");
assert.equal(catalogueReference("radiator", "hub").label, "16-01");
// Section selection should reach the internal parts without selecting
// through intact walls when the same camera views the closed injector.
for (const section of [false, true]) {
  const tracks = makeInjector(section);
  const meshes = tracks.map((t) => t.mesh);
  assert.deepEqual(
    [...new Set(meshes.map((m) => m.name))].sort(),
    systems.injectors.parts.map((p) => p.id).sort(),
  );
  const front = (x: number) =>
    new Raycaster(
      new Vector3(x, 0.003, 1),
      new Vector3(0, 0, -1),
    ).intersectObjects(meshes)[0]?.object.name;
  assert.equal(front(-1.346), section ? "needle" : "nozzle");
  assert.equal(
    front(-0.585 + 0.546 * (5.25 / 11)),
    section ? "spring" : "holder",
  );
  let end = -Infinity;
  for (const id of [
    "seat",
    "nut",
    "nozzle",
    "needle",
    "distance",
    "dowels",
    "pin",
    "spring",
    "shim",
    "capsule",
    "adjust",
    "seal",
    "holder",
  ]) {
    const t = tracks.find((t) => t.mesh.name === id)!;
    const box = t.mesh.geometry.boundingBox!.clone();
    for (const m of meshes)
      if (m.name === id) box.union(m.geometry.boundingBox!);
    assert(
      box.min.x + t.travel.x > end,
      "Overlapping injector component in exploded view: " + id,
    );
    end = box.max.x + t.travel.x;
  }
  for (const mesh of meshes) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}
for (const group of ids) {
  assert.match(
    catalogueReference(group, null).url,
    group === "manual"
      ? /HDJ81V-RNMEX_3305\.html$/
      : /HDJ81V-RNPEX_\d{4}\.html$/,
  );
}
// Preserve the same six physical outlet axes at both levels of detail.
// The front of a socket must be an opening with an annular seat, not a disc.
const head = pump.tracks.find((t) => t.id === "head")!.mesh;
const overview = makePump(false);
const shaftward = new Vector3(-1, 0, 0);
const faceX = (y: number, z: number) =>
  new Raycaster(new Vector3(3, y, z), shaftward).intersectObject(head)[0]?.point
    .x;
for (const { label, y, z } of outlets) {
  assert(faceX(y, z) < 1.4, label + " socket is plugged at the face");
  assert(faceX(y + 0.13, z) > 1.55, label + " seat missing");
  const hits = new Raycaster(new Vector3(3, y, z), shaftward).intersectObject(
    overview.root,
    true,
  );
  assert(hits[0]?.point.x > 2, label + " outlet missing on the small model");
}
// Picking individual delivery stations must preserve both halves of each
// outlet and the complete grouped mesh, including the original cycle.
{
  const detailed = makePump(true, false, true);
  const tracks = detailed.tracks.filter(t => t.id === "delivery");
  const vertices = (model: typeof detailed) => model.tracks
    .filter(t => t.id === "delivery")
    .reduce((n, t) => n + t.mesh.geometry.attributes.position.count, 0);
  assert.equal(vertices(detailed), vertices(pump));
  assert.deepEqual(deliveryRig.cycle.order, sourceMotion.fuel.order);
  for (const key of ["degrees", "eventDegrees", "camTurns", "pumpTurns"] as const)
    assert.equal(deliveryRig.cycle[key], sourceMotion.running[key]);
  for (const { slot, station, phase, pipe } of deliveryRig.stations) {
    assert.equal(sourceMotion.fuel.order[phase], station);
    assert.equal(pipe, "pipes.line" + station);
    detailed.update(true, 1, true, "delivery", null, station);
    const active = tracks.filter(t => t.mesh.material.emissive.getHex());
    assert.deepEqual(active.map(t => t.mesh.userData.visualSlot), [slot, slot]);
    assert.deepEqual(active.map(t => t.travel.x), deliveryRig.outlet.travel);
  }
  detailed.update(true, 0, true, "delivery", null);
  assert.equal(tracks.length, deliveryRig.stations.length * 2);
  assert(tracks.every(t => t.mesh.material.emissive.getHex() && !t.mesh.position.x));
  for (const { mesh } of detailed.tracks) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}
// RM172E EM-23/24/26, qualitative animation only. Assert contact, ordering,
// graph identity and reversible seeking, never a vehicle specification.
pump.update(true, 0, true, null, null);
const inspection = pumpTiming(pump, () => {});
const movingPart = (drive: string) =>
  inspection.meshes.find((m) => m.userData.drive === drive)!;
const bolt = movingPart("plugBolt"),
  gasket = movingPart("gasket"),
  spindle = movingPart("spindle");
const probe = inspection.tool.getObjectByName("probe")!;
const needle = inspection.tool.getObjectByName("needle")!;
assert.equal(bolt.name, "head");
assert.equal(gasket.name, "head");
assert.equal(spindle.name, "plunger");
assert.equal(faceX(0, 0), undefined, "central bore must stay open");
let previous = Infinity;
for (let i = 0; i <= 400; i++) {
  const t = i / 100;
  inspection.set(t);
  assert(!inspection.tool.visible || (!bolt.visible && !gasket.visible));
  if (t >= 2 && t <= 3) {
    const gap = probe.position.x - 0.18 - (spindle.position.x + 1.3215);
    assert(Math.abs(gap) < 1e-6, "probe lost contact");
    assert(needle.rotation.z <= previous + 1e-6, "dial reversed during lift");
    previous = needle.rotation.z;
  }
}
assert(previous < -Math.PI);
assert(bolt.visible && gasket.visible && !inspection.tool.visible);
assert.equal(bolt.position.length(), 0);
inspection.set(2.47);
const savedAngle = needle.rotation.z;
inspection.set(0.33);
inspection.set(2.47);
assert.equal(
  needle.rotation.z,
  savedAngle,
  "seeking must not accumulate drift",
);
inspection.dispose();
assert.equal(spindle.position.length(), 0);
assert(!inspection.tool.parent);
pump.update(true, 1, true, null, null);
assert.equal(bolt.position.x, gasket.position.x);
console.log("Pump timing probe, dial, plug and seal checked across 401 poses.");

// Check the same geometry the relationship view borrows, including
// the finite-radius shoulders of each roller. Tolerances are scene units.
assert(!driveRoute({ engine: "1" }));
const route = driveRoute({ engine: "0" })!;
assert.equal(route.id, "cam");
const pair = driveAssembly(pump, route);
const pose: DrivePose = {
  turn: 0,
  selected: "pump.cam",
  context: "rollers",
  gap: 0,
};
const { cam, plunger } = pair;
const rollerAxes = pair.rigid
  .filter((t) => t.mesh.userData.drive === "roller")
  .map((t) => t.mesh.userData.azimuth as number);
assert.equal(rollerAxes.length, 4);
const returnSprings = pair.rigid.filter(
  (t) => t.mesh.userData.drive === "springs",
);
assert.equal(returnSprings.length, 2);
const spill = pair.rigid.find(
  (t) => t.mesh.userData.drive === "spillRing",
)!.mesh;
const coupling = pair.rigid.find(
  (t) => t.mesh.userData.drive === "coupling",
)!.mesh;
assert(pump.tracks.some((t) => t.mesh.geometry === cam.geometry));
assert(pump.tracks.some((t) => t.mesh.geometry === plunger.geometry));
const pts = cam.geometry.attributes.position;
const surface = new Map<string, [number, number, number]>();
for (let i = 0; i < pts.count; i++) {
  const x = pts.getX(i),
    y = pts.getY(i),
    z = pts.getZ(i);
  if (x < -0.145 && Math.hypot(y, z) > 0.31)
    surface.set([x, y, z].join("_"), [x, y, z]);
}
const vertices = [...surface.values()];
let worst = 0,
  peaks = 0;
for (let d = 0; d <= 360; d++) {
  pose.turn = d / 360;
  pair.set(pose);
  const reading = driveReading(pose.turn);
  if (reading.phase === "Peak lift") peaks++;
  assert(Math.abs(cam.position.x - (low + stroke * reading.height)) < 1e-8);
  assert.equal(plunger.position.x, cam.position.x);
  assert.equal(plunger.rotation.x, cam.rotation.x);
  assert.equal(coupling.rotation.x, cam.rotation.x);
  assert.equal(coupling.position.x, 0);
  for (const { mesh: coils } of returnSprings) {
    assert.equal(coils.scale.x, 1);
    const pos = coils.geometry.attributes.position;
    const delta = coils.geometry.morphAttributes.position![0];
    let min = Infinity,
      max = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + delta.getX(i) * coils.morphTargetInfluences![0];
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
    assert(Math.abs(min - 0.227 - cam.position.x) < 1e-7);
    assert(Math.abs(max - 0.764) < 1e-7);
  }
  assert.equal(spill.position.x, 0);
  assert(spill.rotation.x === 0);
  for (const azimuth of rollerAxes) {
    const a = cam.rotation.x - azimuth,
      cos = Math.cos(a),
      sin = Math.sin(a);
    let nearest = Infinity;
    for (const [x, y, z] of vertices) {
      if (Math.abs(y * cos - z * sin - roller.station) > roller.length / 2)
        continue;
      const dist = Math.hypot(
        x + cam.position.x - roller.center,
        y * sin + z * cos,
      );
      nearest = Math.min(nearest, dist - roller.radius);
    }
    worst = Math.max(worst, Math.abs(nearest));
  }
}
assert(worst < 0.00035, "Cam/roller mismatch " + worst);
assert.equal(peaks, 6);
// The roller index must stay continuous when playback wraps to zero.
const lastMatrices = pair.rigid.map(({ mesh }) => mesh.matrixWorld.clone());
pair.set({ ...pose, turn: 0, revolutions: 1 });
pair.rigid.forEach(({ mesh }, i) =>
  assert(mesh.matrixWorld.equals(lastMatrices[i])),
);
pair.set({ ...pose, context: "pair", gap: 1 });
assert(Math.abs(plunger.position.x - cam.position.x - 0.91) < 1e-7);
assert(
  pair.root.children.every(
    (m) => !m.visible || m.name === "plunger" || m.name === "cam",
  ),
);
pair.set({ ...pose, context: "pump", gap: 0 });
assert(pair.root.children.every((m) => m.visible));
assert.equal(plunger.position.x, cam.position.x);
pair.dispose();
assert.equal(bolt.position.x, 2.52, "Study disturbed the original explosion");
console.log(
  "Verified four roller contacts at 361 pump angles, six lifts and shared poses. Max model gap/overlap",
  worst,
);

// Sweep the actual 1HD-T hardware in both directions. The pin slides
// radially through the journal, while the spring seat stays stationary.
assert(hasTimer({ engine: "0" }));
assert(!hasTimer({ engine: "1" }));
assert.notEqual(timerBranch({ market: "0" }), timerBranch({ market: "1" }));
assert.notEqual(timerBranch({ bacs: "0" }), timerBranch({ bacs: "1" }));
const timing = timerAssembly(pump, route);
const baseTimer = startTimer("pump.timer");
const [slow, fast, leak, jam] = timerPresets.map((p) =>
  advanceAt({ ...baseTimer, ...p }),
);
assert(fast.pressure > slow.pressure && fast.ringAngle < slow.ringAngle);
assert.equal(fast.pumpRPM, leak.pumpRPM);
assert.equal(fast.pumpRPM, jam.pumpRPM);
assert(leak.pressure < fast.pressure && jam.pressure === fast.pressure);
assert.equal(jam.travel, 0);
assert.equal(leak.travel, 0);
assert.equal(startTimer("check:pumpTimerPin").focus, "slidePin");
assert.equal(startTimer("check:pumpTimerBase").view, "piston");
assert.equal(sweepTimer(baseTimer, 6200).rpm, maxRPM);
const timerRollers = timing.rigid.filter((t) => t.part === "follower");
assert.equal(timerRollers.length, 4);
for (const t of timing.rigid)
  assert(
    pump.tracks.some(
      (a) =>
        a.mesh.geometry === t.mesh.geometry &&
        "pump." + a.id === timerTargets[t.part],
    ),
  );
// All 4 fixed thrust washers have their own independent station. Verify
// the actual roller buffers contain no strays carried from the last batch.
const washers = timing.rigid.filter(
  (t) => t.mesh.userData.drive === "rollerWasher",
);
assert.equal(washers.length, 4);
const rollerPairs = timerRollers.map(({ mesh }) => {
  const a = mesh.userData.azimuth as number;
  const washer = washers.find((t) => t.mesh.userData.azimuth === a)!.mesh;
  const local = new Vector3(0, Math.cos(a), Math.sin(a));
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const r = new Vector3().fromBufferAttribute(pos, i);
    assert(Math.abs(local.dot(r) - roller.station) < roller.length / 2 + 1e-6);
  }
  const center = local.clone().multiplyScalar(roller.station);
  center.x = roller.center;
  // Project onto the radial axis. A world AABB centre is biased by
  // the different pad and journal diameters at the oblique stations.
  const wp = washer.geometry.attributes.position;
  let near = Infinity,
    far = -Infinity;
  for (let i = 0; i < wp.count; i++) {
    const pt = new Vector3().fromBufferAttribute(wp, i);
    const dist = local.dot(pt);
    near = Math.min(near, dist);
    far = Math.max(far, dist);
    assert(pt.sub(center).cross(local).length() <= 0.087001);
  }
  assert(Math.abs(near - roller.station - roller.length / 2) < 1e-6);
  const pad = local.clone().multiplyScalar((near + far) / 2);
  pad.x = roller.center;
  return { mesh, washer, local, center, pad };
});
let lastTravel = 0;
let timerGap = 0;
for (let sample = 0; sample <= 360; sample++) {
  const i = sample <= 180 ? sample : 360 - sample;
  const timer = { ...baseTimer, rpm: minRPM + ((maxRPM - minRPM) * i) / 180 };
  const b = advanceAt(timer);
  assert(sample <= 180 ? b.travel >= lastTravel : b.travel <= lastTravel);
  lastTravel = b.travel;
  const turn = sample / 360;
  timing.set({ ...pose, turn, timer, gap: 0 });
  for (const { mesh, washer, center, pad, local } of rollerPairs) {
    const c = center.clone().applyMatrix4(mesh.matrixWorld);
    const v = pad.clone().applyMatrix4(washer.matrixWorld).sub(c);
    const n = local.clone().applyAxisAngle(new Vector3(1, 0, 0), b.ringAngle);
    assert(v.clone().cross(n).length() < 1e-6);
    assert(Math.abs(v.dot(n) - roller.length / 2 - 0.015) < 1e-6);
    assert(Math.abs(washer.rotation.x - b.ringAngle) < 1e-7);
  }
  const { pin, journal, piston, spring, cam, plunger } = timing;
  const joint = new Vector3(timerX, timerY, 0).applyMatrix4(
    journal.matrixWorld,
  );
  const expected = new Vector3(timerX, timerY, b.travel);
  assert(joint.distanceTo(expected) < 1e-8);
  const onPin = new Vector3(
    timerX,
    timerY / Math.cos(b.ringAngle),
    0,
  ).applyMatrix4(pin.matrixWorld);
  assert(onPin.distanceTo(joint) < 1e-8);
  assert.equal(piston.position.z, b.travel);
  assert.equal(spring.scale.z, 1);
  // Non-indexed triangle order ends on the penultimate wire section.
  // Verify the two seat planes using every vertex of the actual coil.
  const wire = spring.geometry.attributes.position;
  const delta = spring.geometry.morphAttributes.position![0];
  let moving = Infinity,
    fixed = -Infinity;
  for (let v = 0; v < wire.count; v++) {
    const shift = delta.getZ(v) * spring.morphTargetInfluences![0];
    const z = wire.getZ(v) + shift;
    moving = Math.min(moving, z);
    fixed = Math.max(fixed, z);
  }
  assert(Math.abs(moving - pistonEnd - b.travel) < 1e-7);
  assert(Math.abs(fixed - springSeat) < 1e-7);
  assert.equal(cam.position.x, plunger.position.x);
  assert(Math.abs(cam.rotation.x - (turn + 1 / 12) * Math.PI * 2) < 1e-7);
  assert(
    Math.abs(
      plunger.position.x - low - stroke * timerLift(turn * 6, b.ringAngle),
    ) < 1e-7,
  );
  for (const { mesh } of timerRollers) {
    const a = mesh.userData.azimuth;
    const centre = new Vector3(
      roller.center,
      roller.station * Math.cos(a),
      roller.station * Math.sin(a),
    ).applyMatrix4(mesh.matrixWorld);
    const actual = Math.atan2(centre.z, centre.y);
    assert(Math.abs(Math.sin(actual - a - b.ringAngle)) < 1e-8);
    const diff = cam.rotation.x - actual,
      c = Math.cos(diff),
      s = Math.sin(diff);
    let nearest = Infinity;
    for (const [x, y, z] of vertices) {
      if (Math.abs(y * c - z * s - roller.station) > roller.length / 2)
        continue;
      nearest = Math.min(
        nearest,
        Math.hypot(x + cam.position.x - centre.x, y * s + z * c) -
          roller.radius,
      );
    }
    timerGap = Math.max(timerGap, Math.abs(nearest));
  }
}
assert(timerGap < 0.00035, "Advanced cam/roller mismatch " + timerGap);
for (const state of [slow, fast]) {
  const peak = 0.5 + (state.ringAngle * 6) / (2 * Math.PI);
  assert(Math.abs(timerLift(peak, state.ringAngle) - 1) < 1e-8);
  assert(timerLift(peak + 0.5, state.ringAngle) < 1e-8);
}
assert(timerLift(0.2, fast.ringAngle) > timerLift(0.2, slow.ringAngle));
timing.set({ ...pose, timer: baseTimer, turn: 0, gap: 0 });
assert.equal(timing.piston.position.z, 0);
assert.equal(timing.spring.morphTargetInfluences![0], 0);
timing.dispose();
console.log(
  "Verified hydraulic timer travel, pressure faults, pin, spring and four roller contacts across 181 speeds. Max gap/overlap",
  timerGap,
);

// One tooth pitch is the full repeating gear mesh cycle. Test both
// profiles in the coordinates of the opposite wheel through that cycle.
import {
  gearProfile,
  drivenRotation,
} from "../src/components/explorer/pumpGears";
const driver = gearProfile(shaftY, false),
  driven = gearProfile(shaftY, true);
assert(Math.abs(driver.pitch + driven.pitch - shaftY) < 1e-9);
for (let i = 0; i <= 180; i++) {
  const a = (i * driver.step) / 180,
    b = drivenRotation(a);
  assert(Math.abs(driver.pitch * a + driven.pitch * b) < 1e-8);
  for (const [wheel, other, offset, spin, opposite] of [
    [driver, driven, -shaftY, a, b],
    [driven, driver, shaftY, b, a],
  ] as const) {
    let closest = Infinity;
    for (const pt of wheel.outline) {
      const y = pt.y * Math.cos(spin) - pt.z * Math.sin(spin) + offset,
        z = pt.z * Math.cos(spin) + pt.y * Math.sin(spin);
      const radius = Math.hypot(y, z);
      if (radius > other.tip) continue;
      assert(radius > other.root);
      const angle = Math.atan2(z, y) - opposite - other.phase;
      const gap =
        radius *
        (Math.abs(angle - other.step * Math.round(angle / other.step)) -
          other.halfWidth(radius));
      assert(gap > 0, "Gear tooth overlap " + gap);
      closest = Math.min(closest, gap);
    }
    assert(closest < 0.004, "Gears separated " + closest);
  }
}
// One shaft drives the timer, timing-shifted cam, governor and distributor.
import {
  runningAt,
  runStart,
  canRun,
  coldFit,
  warmPump,
  runTargets,
} from "../src/components/explorer/runningPump";
import { runningAssembly } from "../src/components/explorer/runningStage";
import {
  coldAt,
  waxPivot,
  idlePivot,
  coldArm,
  lowerArm,
  upperArm,
  stopZ,
  toe as padRadius,
} from "../src/components/explorer/coldStart";
assert(canRun({ engine: "0", acsd: "1" }));
assert(!canRun({ engine: "1" }));
assert.equal(coldFit({}), "example");
assert.equal(coldFit({ acsd: "1" }), "absent");
assert.equal(coldFit({}, "absent"), "absent");
assert.equal(coldFit({ acsd: "0" }), "fitted");
assert(!linkedEquipment({ acsd: "1" }, "pump.acsd"));
assert(!showValues({ acsd: "1" }, "coldAdvance"));
const combined = runningAssembly(pump, route);
const coldState = runStart("pump.acsd", "example", true);
const hotState = warmPump({ ...coldState, warming: true }, 9000);
const absentState = runStart("pump.acsd", "absent", true);
assert.equal(absentState.view, "whole");
assert.equal(hotState.warm, 1);
assert.equal(runningAt({ ...coldState, fit: "absent" }, 0).timing.travel, 0);
const combinedCold = runningAt(coldState, 0);
const combinedHot = runningAt(hotState, 0);
assert(combinedCold.timing.travel > combinedHot.timing.travel);
assert(combinedCold.governor.demand > combinedHot.governor.demand);
const loadState = {
  ...hotState,
  rpm: 2200,
  throttle: 0.82,
  view: "whole" as const,
};
const blocked = runningAt(loadState, 0);
const charged = runningAt({ ...loadState, boost: 1 }, 0);
assert(charged.delivery.end > blocked.delivery.end);
assert.equal(charged.timing.travel, blocked.timing.travel);
assert.equal(charged.governor.request, blocked.governor.request);
assert.equal(
  runningAt({ ...loadState, warm: 0, rpm: 3600 }, 0).timing.fraction,
  1,
);
assert(
  runningAt({ ...loadState, rpm: 3600, boost: 1 }, 0).delivery.end <
    charged.delivery.end,
);
const coldRod = combined.cold.find((t) => t.part === "waxRod")!.mesh;
const coldArmMesh = combined.cold.find((t) => t.part === "coldLever")!.mesh;
const idleMesh = combined.cold.find((t) => t.part === "idleLever")!.mesh;
const startWax = coldAt(1);
const shaftCam = combined.meter.rigid.find(
  (t) => t.part === "cam" && !t.mesh.userData.drive,
)!.mesh;
for (let i = 0; i <= 180; i++) {
  const turn = i / 180;
  const run = {
    ...loadState,
    warm: turn,
    throttle: i % 2 ? 0 : 0.78,
    boost: 1 - turn,
    rpm: 900 + turn * 2700,
  };
  const r = runningAt(run, turn);
  combined.set({ ...pose, run, turn, gap: 0 });
  const { meter, timer } = combined;
  const point = new Vector3(
    startWax.rodX,
    waxPivot.y + coldArm,
    1.014,
  ).applyMatrix4(coldRod.matrixWorld);
  assert(Math.abs(point.x - r.wax.rodX) < 1e-7);
  const endPad = new Vector3(
    startWax.rodX - padRadius,
    waxPivot.y + coldArm * Math.cos(startWax.leverAngle),
    0.84,
  ).applyMatrix4(coldArmMesh.matrixWorld);
  const lowerPad = new Vector3(
    startWax.toeX,
    idlePivot.y - lowerArm * Math.cos(startWax.idleAngle),
    0.84,
  ).applyMatrix4(idleMesh.matrixWorld);
  assert(Math.abs(endPad.distanceTo(lowerPad) - 2 * padRadius) < 1e-7);
  const upperPad = new Vector3(
    startWax.stopX,
    idlePivot.y + upperArm * Math.cos(startWax.idleAngle),
    stopZ,
  ).applyMatrix4(idleMesh.matrixWorld);
  assert(Math.abs(upperPad.x - r.wax.stopX) < 1e-7);
  const leverLocal = upperPad.applyMatrix4(
    meter.pedal.matrixWorld.clone().invert(),
  );
  if (run.throttle === 0)
    assert(Math.abs(leverLocal.x + 0.729 - 0.1355) < 1e-6);
  else assert(leverLocal.x + 0.729 > 0.1355);
  assert.equal(meter.spindle.position.x, shaftCam.position.x);
  assert(
    Math.abs(meter.spindle.position.x - low - r.delivery.height * stroke) <
      1e-7,
  );
  assert(Math.abs(shaftCam.rotation.x - (turn + 1 / 12) * Math.PI * 2) < 1e-7);
  assert.equal(timer.piston.position.z, r.timing.travel);
  assert(Math.abs(meter.ring.position.x - r.governor.ringShift) < 1e-7);
  assert.equal(meter.outlet.visible, r.delivery.stage === "deliver");
  assert.equal(meter.membrane.morphTargetInfluences![0], r.governor.travel);
}
for (const p of combined.rigid)
  assert.equal("pump." + p.mesh.name, runTargets[p.part]);
combined.set({ ...pose, run: absentState, turn: 0, gap: 0 });
assert(combined.cold.every((t) => !t.mesh.visible));
const activeBuffers = combined.rigid
  .filter((t) => t.mesh.visible)
  .map((t) => t.mesh.geometry);
assert.equal(new Set(activeBuffers).size, activeBuffers.length);
combined.dispose();
console.log(
  "Verified 4 captive washers, cold-start linkage contacts, 181 synchronized positions, ACSD exclusion and fuel timing.",
);
// Compare the same crank-driven geometry at the same pump angles.
// Neither governor demand nor a stuck ring may truncate the plunger stroke.
assert(hasMetering({ engine: "0" }));
assert(!hasMetering({ engine: "1" }));
const meterModel = meteringAssembly(pump, route);
const normal = meterStart("pump.plunger"),
  stuck = meterStart(ringFault);
const sockets = new Set<string>();
let full = 0,
  short = 0;
for (let degree = 0; degree < 360; degree += 0.5) {
  const turn = degree / 360;
  const a = deliveryAt(turn, normal),
    b = deliveryAt(turn, stuck);
  const lower = deliveryAt(turn, { ...normal, demand: 0 });
  assert.equal(lower.stage, b.stage);
  assert.equal(b.height, a.height);
  assert.equal(a.outlet, b.outlet);
  if (a.stage === "deliver") {
    full++;
    sockets.add(a.outlet.label);
  }
  if (b.stage === "deliver") {
    short++;
    assert.equal(a.stage, "deliver");
  }
  const p = { ...pose, turn, meter: normal };
  meterModel.set(p);
  const matrix = meterModel.spindle.matrixWorld.clone();
  assert.equal(meterModel.outlet.visible, a.stage === "deliver");
  assert.equal(meterModel.outlet.position.y, a.outlet.y);
  assert.equal(meterModel.outlet.position.z, a.outlet.z);
  assert.equal(meterModel.marker.position.x, a.portX);
  meterModel.set({ ...p, meter: stuck });
  assert.equal(meterModel.outlet.visible, b.stage === "deliver");
  assert(meterModel.spindle.matrixWorld.equals(matrix));
  assert(
    Math.abs(
      meterModel.marker.position.x - spillPort - meterModel.spindle.position.x,
    ) < 1e-8,
  );
  assert.equal(
    meterModel.marker.position.x + portRadius >=
      ringEdge + meterModel.ring.position.x - 1e-9,
    b.open,
  );
}
assert(full > short && short > 0);
assert.equal(sockets.size, 6);
const compareTurn = compareAt / 6;
assert.equal(deliveryAt(compareTurn, normal).stage, "deliver");
assert.equal(deliveryAt(compareTurn, stuck).stage, "spill");
meterModel.set({ ...pose, meter: normal, turn: compareTurn, gap: 1 });
assert(
  !meterModel.outlet.visible &&
    !meterModel.chamber.visible &&
    !meterModel.marker.visible,
);
assert(
  meterModel.rigid.every(({ mesh }) =>
    pump.tracks.some((t) => t.mesh.geometry === mesh.geometry),
  ),
);
// Check actual world-space contacts, including the four rocked shoes. A
// change of throttle/speed must never change the cam at the same shaft angle.
assert(hasGovernor({ engine: "0" }));
assert(!hasGovernor({ engine: "1" }));
const gov = governorStart("pump.governor");
const masses = meterModel.rigid.filter(
  (t) => t.mesh.userData.drive === "flyweight",
);
assert.equal(masses.length, 4);
const holder = meterModel.rigid.find(
  (t) => t.mesh.userData.drive === "weights",
)!.mesh;
for (let i = 0; i <= 24; i++) {
  let previous = Infinity;
  for (let j = 0; j <= 24; j++) {
    const governor = { throttle: i / 24, speed: j / 24 };
    const meter = { ...gov, governor };
    const turn = (i * 25 + j) / 625;
    const value = balance(governor);
    assert(value.demand <= previous);
    previous = value.demand;
    if (i)
      assert(
        value.demand >= balance({ ...governor, throttle: (i - 1) / 24 }).demand,
      );
    const r = deliveryAt(turn, meter);
    meterModel.set({ ...pose, meter, turn, revolutions: 2 });
    const { slider, arm, ring, spring, pedal } = meterModel;
    const pin = new Vector3(ballX, ballY, 0).applyMatrix4(arm.matrixWorld);
    assert(Math.abs(pin.x - ballX - r.ringShift) < 1e-8);
    assert(Math.abs(ring.position.x - r.ringShift) < 1e-8);
    const shoe = new Vector3(0.211, shaftY, 0).applyMatrix4(arm.matrixWorld);
    assert(Math.abs(shoe.x - 0.043 - sleeveRight - slider.position.x) < 1e-8);
    for (const { mesh } of masses) {
      const a = mesh.userData.azimuth;
      const radial = (x: number, y: number) =>
        new Vector3(x, shaftY + y * Math.cos(a), y * Math.sin(a));
      const hinge = radial(hingeX, hingeRadius);
      assert(
        hinge
          .clone()
          .applyMatrix4(mesh.matrixWorld)
          .distanceTo(hinge.applyMatrix4(holder.matrixWorld)) < 1e-8,
      );
      const toe = radial(hingeX + 0.033, 0.113).applyMatrix4(mesh.matrixWorld);
      assert(Math.abs(toe.x + 0.025 - sleeveLeft - slider.position.x) < 1e-8);
    }
    for (const [x, support] of [
      [shaftX, pedal],
      [springEnd, arm],
    ] as const) {
      const end = new Vector3(x, springY, springZ);
      assert.equal(spring.scale.x, 1);
      if (value.demand > 0 && value.demand < 1)
        assert(Math.abs(value.residual) < 1e-7);
      const dx =
        support === arm ? spring.morphTargetInfluences![0] * speedStretch : 0;
      assert(
        end
          .clone()
          .add(new Vector3(dx, 0, 0))
          .applyMatrix4(spring.matrixWorld)
          .distanceTo(end.applyMatrix4(support.matrixWorld)) < 1e-8,
      );
    }
    assert.equal(
      r.stage,
      deliveryAt(turn, { ...normal, demand: value.demand }).stage,
    );
  }
}
const states = examples.map((governor) =>
  deliveryAt(compareTurn, { ...gov, governor }),
);
assert.deepEqual(
  states.map((r) => r.stage),
  ["spill", "deliver", "spill"],
);
assert(states.every((r) => r.height === states[0].height));
const fromGraph = governorStart("check:pumpHolder", {
  ...gov,
  view: "weights",
  governor: examples[2],
});
assert.equal(fromGraph.governor?.speed, examples[2].speed);
assert.equal(fromGraph.view, "weights");
meterModel.set({ ...pose, meter: fromGraph });
assert(
  meterModel.rigid.every(
    (t) => !t.mesh.visible || t.part === "weights" || t.part === "sleeve",
  ),
);
meterModel.set({ ...pose, meter: normal });
assert(
  meterModel.rigid.every(
    (t) =>
      !t.mesh.visible || ["head", "ring", "plunger", "valve"].includes(t.part),
  ),
);
console.log(
  "Verified 625 governor poses across speed and throttle, four weight pivots, heel contact, link, collar and spring seats.",
);

// The pressure reference relieves a stop. It cannot force the governor to
// deliver more than requested. Check the actual meshes, including the web.
assert(hasBoost({ engine: "0" }));
assert(!hasBoost({ engine: "1" }));
assert(!hasBoost({ engine: "2" }));
assert.equal(boostBranch({ market: "0" }), "Europe");
assert.notEqual(
  boostBranch({ market: "1", bacs: "1" }),
  boostBranch({ market: "1", bacs: "0" }),
);
assert.equal(boostBranch({}), "Market or BACS unconfirmed");
assert.equal(boostStart("check:pumpBoostSpring").focus, "returnCoil");
const boostStudy = boostStart("pump.boost");
const boostInput = boostStudy.governor!;
const pressureSteps = inputExamples.map((e) =>
  deliveryAt(compareTurn, { ...boostStudy, governor: { ...boostInput, ...e } }),
);
assert.deepEqual(
  pressureSteps.map((r) => r.stage),
  ["spill", "deliver", "spill"],
);
assert.deepEqual(pressureSteps[0], pressureSteps[2]);
const { membrane, bump, cone, coil, rocker, spring } = meterModel;
const flex = spring.geometry.morphAttributes.position![0];
assert.equal(flex.getX(0), flex.getX(2));
assert(Math.abs(flex.getX(flex.count - 1) - speedStretch) < 1e-6);
const skin = membrane.geometry.getAttribute("position");
const rest = compensatorAt(0);
let lastDelivery = 0;
for (let i = 0; i <= 100; i++) {
  const boost = i / 100;
  const governor = { ...boostInput, boost };
  const meter = { ...boostStudy, governor };
  const b = boostPose(governor),
    g = balance(governor);
  const r = deliveryAt(compareTurn, meter);
  assert(r.end >= lastDelivery);
  lastDelivery = r.end;
  if (i <= 10) assert.equal(b.travel, 0);
  if (i >= 90) assert.equal(b.travel, 1);
  assert.equal(g.demand, b.limit);
  assert.equal(balance({ ...governor, throttle: 0 }).demand, 0);
  assert.equal(balance({ ...governor, speed: 1 }).demand, 0);
  meterModel.set({ ...pose, turn: compareTurn, meter });
  assert(Math.abs(cone.position.y + b.down) < 1e-8);
  assert(
    Math.abs(bump.position.x + rest.pin + pinLength + b.radius - bx) < 1e-8,
  );
  const top = new Vector3(noseX, pinY, 0).applyMatrix4(rocker.matrixWorld);
  assert(Math.abs(top.x + 0.032 - b.pin) < 1e-8);
  const stop = g.end.clone().applyMatrix4(rocker.matrixWorld.clone().invert());
  assert(Math.abs(stop.x - shoeX - 0.036) < 1e-8);
  assert.equal(meterModel.ring.position.x, r.ringShift);
  assert.equal(coil.morphTargetInfluences![0], b.travel);
  assert(coil.geometry.morphAttributes.position![0].getY(0) === 0);
  const rim = new Vector3(),
    center = new Vector3();
  for (let j = 0; j < skin.count; j += 97) {
    const radius = Math.hypot(skin.getX(j) - bx, skin.getZ(j));
    if (radius > 0.44)
      assert.equal(membrane.getVertexPosition(j, rim).y, skin.getY(j));
    if (radius < 0.202)
      assert(
        Math.abs(
          membrane.getVertexPosition(j, center).y - skin.getY(j) + b.down,
        ) < 1e-6,
      );
  }
  assert(center.y > 0 && rim.y > 0);
}
meterModel.set({
  ...pose,
  meter: { ...boostStudy, view: "diaphragm" },
  gap: 1,
});
assert(!meterModel.marker.visible && !meterModel.ring.visible);
assert(
  meterModel.rigid.every(({ mesh }) => !mesh.visible || mesh.name === "boost"),
);
assert(
  pump.tracks
    .filter((t) => t.mesh.morphTargetInfluences)
    .every((t) => t.mesh.morphTargetInfluences![0] === 0),
);
console.log(
  "Checked 101 boost positions, pressure loss, governor stops, rod, pin, spring and clamped diaphragm.",
);

meterModel.dispose();
assert.equal(bolt.position.x, 2.52);
console.log(
  "Checked delivery and early spill across 720 poses and six outlets.",
);

function triangles(model: ReturnType<typeof makePump>) {
  return model.tracks.reduce(
    (n, t) => n + t.mesh.geometry.attributes.position.count / 3,
    0,
  );
}
// The inspection renderer splits geometry but must neither drop nor add
// surfaces or change the original diagnostic parent, outlet or cam axis.
const sectional = makePump(true, true);
assert.equal(triangles(sectional), triangles(pump));
for (const d of pumpDetails) {
  const matches = sectional.tracks.filter((t) => featureOf(t) === d.id);
  assert(matches.length && matches.every((t) => t.id === d.parent), d.id);
}
for (const t of sectional.tracks) {
  assert(
    pumpDetails.some((d) => d.id === featureOf(t)),
    t.id + " " + featureOf(t),
  );
  assert(separation(t).toArray().every(Number.isFinite));
}
const feedRotor = sectional.tracks.find((t) => featureOf(t) === "rotor")!.mesh;
const vanes = sectional.tracks.filter((t) => featureOf(t) === "blade");
assert.equal(vanes.length, 4);
for (const t of vanes) {
  const a = t.mesh.userData.azimuth;
  const direction = new Vector3(0, Math.cos(a), Math.sin(a));
  const positions = t.mesh.geometry.attributes.position;
  let lo = Infinity,
    hi = -Infinity;
  for (let i = 0; i < positions.count; i++) {
    const p = new Vector3().fromBufferAttribute(positions, i).dot(direction);
    lo = Math.min(lo, p);
    hi = Math.max(hi, p);
  }
  assert(Math.abs(hi - lo - 0.182) < 1e-5, "Unequal blade lengths");
  for (let step = 0; step <= 360; step++) {
    const radius = vaneRadius(a + (step * Math.PI) / 180);
    const travel = radius - vaneRadius(a);
    assert(
      lo + travel > 0.185 && lo + travel < 0.348,
      "Blade escapes the slot",
    );
    assert(
      Math.abs(hi + travel + 0.002 - radius) < 1e-5,
      "Tip misses eccentric liner",
    );
  }
  const ray = (angle: number) =>
    new Raycaster(
      new Vector3(0, 0.278 * Math.cos(angle), 0.278 * Math.sin(angle)),
      shaftward,
    ).intersectObject(feedRotor).length;
  assert.equal(ray(a), 0, "Blocked blade slot");
  assert(ray(a + Math.PI / 4) > 0, "Missing rotor web");
}
console.log(
  "All four blade slots, equal lengths and eccentric travel checked over a full revolution.",
);
for (const { label, y, z } of outlets) {
  const pieces = sectional.tracks.filter(
    (t) => t.mesh.userData.outlet === label,
  );
  assert.deepEqual(pieces.map(featureOf), [
    "outletSeal",
    "valve",
    "valveSpring",
    "springSeat",
    "holder",
  ]);
  for (const t of pieces) {
    t.mesh.geometry.computeBoundingBox();
    const c = t.mesh.geometry.boundingBox!.getCenter(new Vector3());
    assert(
      Math.abs(c.y - y) < 0.002 && Math.abs(c.z - z) < 0.002,
      label + " off axis",
    );
  }
  const boreRay = new Raycaster(new Vector3(3, y, z), shaftward);
  for (const piece of pieces.filter((t) =>
    ["holder", "outletSeal", "springSeat"].includes(featureOf(t)),
  ))
    assert.equal(
      boreRay.intersectObject(piece.mesh).length,
      0,
      featureOf(piece) + " blocked",
    );
  const face = (yy: number) =>
    new Raycaster(new Vector3(3, yy, z), shaftward).intersectObjects(
      sectional.tracks.filter((t) => t.id === "head").map((t) => t.mesh),
      false,
    )[0].point.x;
  assert(face(y) < 1.4 && face(y + 0.13) > 1.55, label + " split socket");
}
console.log(
  "Verified",
  pumpDetails.length,
  "inspection features,",
  sectional.tracks.length,
  "meshes, all delivery stacks and socket openings.",
);
sectional.dispose();
assert(triangles(overview) < triangles(pump) / 20);
console.log(
  "Pump triangles at vehicle and component scales",
  triangles(overview),
  triangles(pump),
);
overview.dispose();
const metalLevels = new Set<number>();
for (const { mesh } of pump.tracks) {
  const surface = mesh.geometry.getAttribute("surface");
  assert(
    surface.normalized &&
      surface.count === mesh.geometry.attributes.position.count,
  );
  for (let i = 0; i < surface.count; i++) metalLevels.add(surface.getY(i));
}
assert(
  metalLevels.has(0) && metalLevels.size >= 6,
  "Pump finish assignments lost",
);
const cabin = truck.get("cabin")!.tracks.map((t) => t.mesh.material);
assert(cabin.some((m) => m instanceof MeshPhysicalMaterial && m.clearcoat > 0));
assert(cabin.some((m) => m.name === "tint" && m.transparent && !m.depthWrite));
// Cosmetic variants must preserve the same selectable components.
for (const id of ["cabin", "grille", "wheels", "bonnet"] as const) {
  const expected = systems[id].parts.map((p) => p.id).sort();
  for (const kit of ["standard", "touring"]) {
    const visible = truck
      .get(id)!
      .tracks.filter((t) => t.view !== "truck" && (!t.kit || t.kit === kit));
    const names = new Set(visible.map((t) => t.mesh.name));
    assert.deepEqual([...names].sort(), expected, id + " " + kit);
    assert(
      visible.every((t) => t.mesh.material.name),
      id + " has an unassigned finish",
    );
  }
}
// Detect a rigid injection line protruding through the closed bonnet.
const panel = truck
  .get("bonnet")!
  .tracks.find((t) => t.mesh.name === "panel")!.mesh;
const up = new Vector3(0, 1, 0);
for (const { mesh } of truck.get("pipes")!.tracks) {
  if (!mesh.name.startsWith("line")) continue;
  const points = mesh.geometry.getAttribute("position");
  let highest = 0;
  for (let i = 1; i < points.count; i++)
    if (points.getY(i) > points.getY(highest)) highest = i;
  const top = new Vector3().fromBufferAttribute(points, highest);
  assert(
    new Raycaster(top, up).intersectObject(panel).length,
    mesh.name + " must sit beneath the bonnet",
  );
}
console.log(
  ids.length,
  "assemblies and",
  parts,
  "component groups match selectable meshes and links.",
);

// Variant choices narrow reference rows without proving fitment.
import {
  available,
  linkedEquipment,
  circuitRoutes,
  coachRoutes,
  holderWindow,
  pumpRows,
  showValues,
  restriction,
  type Profile,
} from "../src/components/explorer/fuelBook";
import type { PumpFact } from "../src/types/pump";
const hdj: Profile = { chassis: "1", model: "1", month: "1992-07" };
assert.equal(injectorCandidates(hdj)?.holder, "23600-17010");
assert.equal(
  injectorCandidates({ ...hdj, month: "1992-08" })?.seat,
  "11176-17020",
);
assert.equal(
  injectorCandidates({ ...hdj, month: "1992-10" })?.holder,
  "23600-17031",
);
assert.equal(injectorCandidates({ ...hdj, nozzle: "2" }), undefined);
assert.equal(injectorCandidates({}), undefined);
for (const [month, from] of [
  ["1992-07", "1990-01"],
  ["1992-08", "1992-08"],
  ["1992-09", "1992-08"],
  ["1992-10", "1992-10"],
]) {
  assert.equal(holderWindow({ ...hdj, month })?.[0], from);
}
for (const p of [
  { transmission: "0" },
  { engine: "1" },
  { chassis: "0" },
  { market: "0" },
  { month: "1993-07" },
  { model: "2" },
  { month: "1992-00" },
]) {
  assert.equal(holderWindow({ ...hdj, ...p }), undefined);
}
assert(available({}, "tank.sub"));
assert(!available({ tanks: "0" }, "tank.sub"));
assert(!available(hdj, "filter.relay"));
assert(!available({ heater: "1" }, "filter.heater"));
assert(restriction({}, ["nozzle:1"]).pending);
assert(restriction({ nozzle: "0" }, ["nozzle:1"]).conflict);
assert(!showValues({ engine: "1" }, "speed"));
assert(!showValues({ nozzle: "2" }, "second"));
assert(!showValues({ tanks: "2" }, "shell"));
assert(!showValues(hdj, "circuit"));
const fixture: PumpFact[] = [
  {
    id: "sample",
    check: "sample",
    quantity: "test",
    unit: "",
    kind: "nominal",
    values: [1],
    scope: "Synthetic",
    condition: "",
    sources: [],
    applicability: { transmission: "A/T", market: "other", bacs: true },
  },
];
assert.equal(pumpRows({ transmission: "0" }, fixture).length, 0);
assert.equal(pumpRows({ market: "0" }, fixture).length, 0);
assert.equal(pumpRows({ bacs: "1" }, fixture).length, 0);
assert.equal(pumpRows({ engine: "1" }, fixture).length, 0);
assert.equal(
  pumpRows({ transmission: "1", market: "1", bacs: "0" }, fixture).length,
  1,
);

// Every selectable subset has a visible mesh in both equipment branches.
// Across a cylinder cut, no neighboring throw can take the selected ID.
import {
  subassemblies,
  findSubset,
} from "../src/components/explorer/subassemblies";
for (const assembly of ids) {
  const subsets = subassemblies[assembly] ?? [];
  for (const s of subsets) {
    assert.equal(new Set(s.parts).size, s.parts.length);
    for (const id of s.parts) {
      assert(
        systems[assembly].parts.some((p) => p.id === id),
        assembly + "." + id,
      );
      assert.equal(findSubset(assembly, s.id, id), s);
    }
    for (const option of ["0", "1"])
      assert(
        s.parts.some((id) =>
          available({ carrier: option, coupling: option }, assembly + "." + id),
        ),
      );
    assert.equal(findSubset(assembly, s.id, "not-a-component"), undefined);
  }
}
const lower = truck.get("bottom")!.tracks.filter((t) => t.view === "detail");
for (let n = 1; n <= 6; n++) {
  const single = lower.filter((t) => t.mesh.userData.station === n);
  assert.deepEqual(
    new Set(single.map((t) => t.mesh.name)),
    new Set([
      "piston" + n,
      "pin",
      "bush",
      "rod",
      "cap",
      "clips",
      "bearing",
      "rodBolts",
      "topRing",
      "second",
      "oilRing",
    ]),
  );
  const piston = single.find((t) => t.mesh.name === "piston" + n)!;
  assert(
    Math.abs(
      piston.mesh.geometry.boundingBox!.getCenter(new Vector3()).x -
        (n - 3.5) * 1.12,
    ) < 0.002,
  );
}
assert(!available({ carrier: "0" }, "frontAxle.sleeve"));
assert(available({ carrier: "1", coupling: "0" }, "hub.flange"));
assert(!available({ carrier: "1", coupling: "0" }, "hub.clutch"));
// The two cones draw out in opposite directions, each ahead of its cup.
// Both coupling examples separate on the same spindle axis.
const wheelEnd = truck.get("hub")!.tracks.filter((t) => t.view === "detail");
const travelX = (name: string) => {
  const track = wheelEnd.find((t) => t.mesh.name === name)!;
  assert.equal(track.travel.y, 0, name);
  assert.equal(track.travel.z, 0, name);
  return track.travel.x;
};
assert(travelX("inner") < travelX("inCup") && travelX("inCup") < 0);
assert(travelX("outer") > travelX("outCup") && travelX("outCup") > 0);
for (const [coupling, body, cover] of [["0", "flange", "cap"], ["1", "clutch", "dial"]]) {
  const visible = (name: string) => available({ coupling }, "hub." + name);
  assert.deepEqual(["flange", "clutch", "cap", "dial"].filter(visible), [body, cover]);
  assert(travelX(body) > travelX("lock") && travelX(cover) > travelX(body));
}
assert(!available({ transmission: "1" }, "bottom.flywheel"));
assert(!available({ transmission: "0" }, "bottom.plate"));
assert(!showValues({ chassis: "2" }, "hubDrag"));
assert(showValues({ engine: "1", tanks: "2" }, "hubDrag"));
assert(!showValues({ engine: "1" }, "oilPressure"));
console.log(
  "Checked isolated piston identities, alternate equipment and all inspection subsets.",
);

for (const transfercase of ["0", "1", "2"]) {
  assert.equal(
    available({ transfercase }, "transfer.centre"),
    transfercase === "0",
  );
  assert.equal(
    available({ transfercase }, "transfer.dog"),
    transfercase === "1",
  );
  assert.equal(showValues({ transfercase }, "fullIdler"), transfercase === "0");
  assert.equal(showValues({ transfercase }, "partGears"), transfercase === "1");
}
for (const rearcarrier of ["0", "1", "2", "3"]) {
  const profile = { rearcarrier, carrier: "0" };
  assert.equal(available(profile, "rearDiff.shaft"), rearcarrier === "0");
  assert.equal(
    available(profile, "rearDiff.adjust"),
    ["0", "1"].includes(rearcarrier),
  );
  assert.equal(available(profile, "rearDiff.clutches"), rearcarrier === "1");
  assert.equal(available(profile, "rearDiff.plates"), rearcarrier === "2");
  assert.equal(available(profile, "locks.rearSwitch"), rearcarrier === "2");
  assert(!available(profile, "locks.frontSwitch"));
  assert.equal(showValues(profile, "rearLsd"), rearcarrier === "1");
  assert.equal(showValues(profile, "rearMesh"), rearcarrier !== "3");
}
assert(!showValues({ manualcode: "1" }, "syncFit"));
assert(!showValues({ transmission: "0" }, "autoLag"));
assert(!showValues({ autocode: "2" }, "autoLag"));
assert(showValues({ transmission: "1", autocode: "0", tanks: "2" }, "autoLag"));
assert(!available({ pto: "0" }, "transfer.pto"));
assert(available({ carrier: "1", rearcarrier: "0" }, "locks.frontSwitch"));

assert(linkedEquipment({ transmission: "0" }, "manual.output"));
assert(!linkedEquipment({ transmission: "0" }, "automatic.output"));
assert(linkedEquipment({ transmission: "1" }, "automatic.output"));
assert(!linkedEquipment({ transmission: "1" }, "manual.output"));
for (const assist of ["0", "1", "2"]) {
  const p = { assist };
  assert.equal(available(p, "steerBox.solenoid"), assist === "1");
  assert.equal(linkedEquipment(p, "steerPump.vanes"), assist !== "2");
  assert.equal(showValues(p, "ppsEffort"), assist === "1");
  assert.equal(showValues(p, "stdEffort"), assist === "0");
}
for (const rearbrake of ["0", "1", "2"]) {
  const p = { rearbrake, rearcarrier: "3", brakebuild: "0" };
  assert.equal(linkedEquipment(p, "rearDisc.shoes"), rearbrake === "0");
  assert.equal(linkedEquipment(p, "rearDrum.cups"), rearbrake === "1");
  assert.equal(showValues(p, "rearRotor"), rearbrake === "0");
  assert.equal(showValues(p, "drumWear"), rearbrake === "1");
}
assert(!available({ frontbar: "1" }, "frontRide.links"));
assert(!available({ rearbar: "1" }, "rearRide.mounts"));
assert(!showValues({ padmarket: "0" }, "padOther"));
assert(!showValues({ brakebuild: "1" }, "frontRotor"));
assert(!showValues({ trim: "1" }, "loadBalance"));
assert(!showValues({ trim: "1" }, "casterTyres"));
assert(!showValues({ tyreclass: "2" }, "casterOther"));
assert(!showValues({ engine: "1" }, "steerSupply"));
assert(!showValues({ engine: "1" }, "vacBlade"));
assert(showValues({ engine: "1", brakebuild: "0" }, "frontRotor"));
assert(!linkedEquipment({ loadvalve: "1" }, "bias.spring"));
assert.equal(catalogueReference("vacuum", "gear").label, "19-05");

// A switched starter may coexist with a 12 V charging circuit.
const mixed = {
  cranking: "1",
  charging: "0",
  transmission: "1",
  preheattype: "1",
  brushstyle: "1",
};
assert(!available(mixed, "preheat.sub"));
assert(!available(mixed, "alternator.brushA"));
assert(!linkedEquipment({ cranking: "0" }, "changeover.timer"));
assert(showValues(mixed, "motor24") && showValues(mixed, "charge12"));
assert(!showValues(mixed, "motor12") && !showValues(mixed, "charge24"));
assert(!showValues({ engine: "1" }, "motor24"));
assert(!showValues({ chassis: "2" }, "charge12"));
assert.equal(circuitRoutes({}).length, 62);
const traced = circuitRoutes(mixed).map((r) => r.name);
for (const name of [
  "Crank request · automatic",
  "Field current · B",
  "Changeover command",
  "Fixed-delay command",
])
  assert(traced.includes(name), name);
for (const name of [
  "Crank request · manual",
  "Field current · A",
  "Conventional relay power",
  "Super Glow command",
])
  assert(!traced.includes(name), name);

// Do not conflate rear heat and cooling or a lamp style and a switch circuit.
const cabinOptions = {
  rearHeat: "1",
  rearCool: "0",
  fanType: "0",
  beamCircuit: "0",
  opticsType: "1",
  cluster: "1",
  taildoor: "1",
  windows: "0",
};
const bodyPaths = circuitRoutes(cabinOptions).map((r) => r.name);
for (const key of [
  "heater.rear",
  "switchgear.direct",
  "headlamp.outer",
  "meters.blank",
  "wash.left",
  "wash.right",
  "doorPack.loom",
])
  assert(available(cabinOptions, key), key);
for (const key of [
  "cooler.rear",
  "switchgear.dimmer",
  "headlamp.aero",
  "meters.pickup",
  "wash.rear",
  "doorPack.motor",
])
  assert(!available(cabinOptions, key), key);
for (const name of [
  "Fan · stepped",
  "Headlights · direct selection",
  "Rear heater",
  "Brake lights",
])
  assert(bodyPaths.includes(name), name);
for (const name of [
  "Fan · electronic",
  "Headlights · dimmer relay",
  "Rear refrigerant branch",
  "Diesel engine speed",
  "Window lift",
])
  assert(!bodyPaths.includes(name), name);
assert(!showValues(cabinOptions, "pickupSignal"));
assert(!showValues(cabinOptions, "rearDelay"));
assert(!showValues({ chassis: "2" }, "roomSense"));
assert(!showValues({ climatePanel: "0" }, "outsideSense"));

// The cargo slider and fixed pane in a rear passenger door are separate.
assert.equal(coachRoutes({}).length, 47);
const split: Profile = {
  gateType: "0",
  quarterType: "1",
  windows: "0",
  roofType: "0",
  thirdRow: "1",
  seatDrive: "1",
};
const coachPaths = coachRoutes(split).map((r) => r.name);
for (const name of [
  "Upper gate release",
  "Cargo quarter · sliding",
  "Rear fixed door pane",
  "Individual third row",
  "Front glass · manual",
])
  assert(coachPaths.includes(name), name);
for (const name of [
  "Swing doors · upper",
  "Cargo quarter · fixed",
  "Roof drive",
  "Bench third row",
  "Slide release",
  "Front glass · power",
])
  assert(!coachPaths.includes(name), name);
assert(!linkedEquipment({ taildoor: "2" }, "liftGate.wipe"));
assert(linkedEquipment({ taildoor: "2" }, "liftGate.striker"));
assert(!linkedEquipment({ thirdRow: "0" }, "restraints.row3"));
assert(!showValues({ chassis: "2" }, "screenLeak"));
assert(!showValues({ roofType: "2" }, "roofTravel"));
assert(!showValues({ moulding: "1" }, "stripFit"));
assert(showValues({ roofType: "1", tanks: "2" }, "roofTravel"));
for (const [month, number] of [
  ["1991-10", "60041"],
  ["1991-11", "60042"],
  ["1991-12", "60042"],
  ["1992-01", "60060"],
  ["1992-07", "60060"],
  ["1992-08", "60061"],
]) {
  assert(
    mountCandidate({ ...hdj, month }, "twoRight").includes("52204-" + number),
    month,
  );
}
for (const p of [
  { ...hdj, bodyLift: "1" },
  { ...hdj, chassis: "0" },
  { ...hdj, model: "0" },
  { ...hdj, month: "1998-01" },
  {},
]) {
  assert(!mountCandidate(p, "twoRight").includes("52204-"));
}
assert(!mountCandidate(hdj, "twoLeft").includes("52204-"));
assert.equal(catalogueReference("mounts", "twoRight").label, "52-51");
assert.equal(catalogueReference("mounts", "three").code, "52205D");
assert.equal(catalogueReference("mounts", "four").code, "52205F");
assert.equal(catalogueReference("swingGate", "top").label, "67-62");
assert.equal(catalogueReference("liftGate", "glass").label, "67-61");
assert.equal(catalogueReference("frontDoor", "reg").label, "67-54");
assert.equal(catalogueReference("rearDoor", "reg").label, "67-57");
assert.equal(catalogueReference("rearDoor", "fixed").label, "67-55");
assert.equal(catalogueReference("seals", "slider").label, "61-52");

// Measure the actual selected meshes, independently of the dimension overlay.
import { Box3, Ray, type Mesh } from "three";
import {
  bodies,
  bodyKeys,
  defaultBody,
  readBody,
  readElevation,
  wheelbase,
} from "../src/components/explorer/dimensions";
import { installedTurboY, padOrigin } from "../src/components/explorer/crossover";
import { fitBody, installed } from "../src/components/explorer/fitBody";
assert.equal(readBody("__proto__"), defaultBody);
assert.equal(readElevation("oblique"), undefined);
assert.equal(bodies.jp91spare.length - bodies.jp91.length, 150);
assert.equal(bodies.uk90.length, bodies.uk92.length);
assert.equal(bodies.uk92.frontOverhang - bodies.uk90.frontOverhang, 20);
const stock = makeTruck(false);
// Verify physical ownership, not just the labels of the layout toggle.
// Positive Z is the vehicle's left. The accelerator is always to the
// right of the brake, including when comparing the opposite layout.
for (const driver of [-1, 1]) {
  const controls = stock.get("doorPack")!.tracks.filter(t => t.cabinSide === driver);
  assert.equal(controls.length, 2);
  for (const t of controls) {
    const side = t.mesh.name === "master" ? driver : -driver;
    assert.deepEqual(t.mesh.userData.opening, { id: "frontSkin", side });
    assert.equal(Math.sign(t.mesh.geometry.boundingBox!.getCenter(new Vector3()).z), side);
  }
  assert.deepEqual(controls.map(t => t.mesh.name).sort(), ["master", "rockers"]);
  const centre = (id: "pedal" | "throttle", name: string) => {
    const matches = stock.get(id)!.tracks.filter(t => t.cabinSide === driver && t.mesh.name === name);
    assert.equal(matches.length, 1);
    return matches[0].mesh.geometry.boundingBox!.getCenter(new Vector3()).z;
  };
  const brake = centre("pedal", "pedal"), accelerator = centre("throttle", "pad");
  assert.equal(Math.sign(brake), driver);
  assert.equal(Math.sign(accelerator), driver);
  assert(accelerator < brake);
  for (const door of ["frontDoor", "rearDoor"] as const) {
    const cards = stock.get(door)!.tracks.filter(t => t.mesh.name === "card" && t.mesh.userData.opening?.side === driver);
    assert.equal(cards.length, 1);
    assert.equal(cards[0].mesh.userData.opening.id, door === "frontDoor" ? "frontSkin" : "rearSkin");
  }
}
for (const [name, id] of [["lower", "lower"], ["trim", "upper"]]) {
  const leaf = stock.get("liftGate")!.tracks.find(t => t.mesh.name === name);
  assert.deepEqual(leaf?.mesh.userData.opening, { id, side: 0 });
}
const sample = stock
  .get("cabin")!
  .tracks.find((t) => t.mesh.name === "arches")!
  .mesh.geometry.getAttribute("position");
// Check the actual faces of the assembled model. The boxes of the pipe,
// manifold and steel bundles necessarily overlap even in a correct pose.
// Index the smaller part in cells before testing edges in both directions.
function assertClearance(bridge: Mesh, shift: number, neighbors: Mesh[], message: string) {
  type Face = { vertices: [Vector3,Vector3,Vector3]; box: Box3 };
  const area = bridge.geometry.boundingBox!.clone();
  area.translate(new Vector3(0, shift, 0));
  function faces(mesh: Mesh, dy: number, visit: (face: Face)=>void) {
    const g = mesh.geometry;
    const pos = g.getAttribute("position");
    function vertex(i: number) {
      const v = new Vector3().fromBufferAttribute(pos, g.index ? g.index.getX(i) : i);
      v.y += dy;
      return v;
    }
    for (let i=0; i<(g.index?.count ?? pos.count); i+=3) {
      const vertices: Face["vertices"] = [vertex(i),vertex(i+1),vertex(i+2)];
      const box = new Box3().setFromPoints(vertices);
      if (box.intersectsBox(area)) visit({vertices, box});
    }
  }
  const bins = new Map<number,Face[]>();
  function cells(face: Face, visit: (cell:number)=>void) {
    const {min,max} = face.box.clone().intersect(area);
    for(let x=Math.floor(min.x*32); x<=max.x*32; x++)
      for(let y=Math.floor(min.y*32); y<=max.y*32; y++)
        for(let z=Math.floor(min.z*32); z<=max.z*32; z++)
          visit(x*10000+y*100+z);
  }
  faces(bridge, shift, f=>cells(f, cell=>{
    if(!bins.has(cell)) bins.set(cell,[]);
    bins.get(cell)!.push(f);
  }));
  const line = new Ray(), hit = new Vector3();
  function crosses(a: Face, b: Face) {
    for (let i=0; i<3; i++) {
      line.origin.copy(a.vertices[i]);
      line.direction.subVectors(a.vertices[(i+1)%3],line.origin);
      const length = line.direction.length();
      line.direction.normalize();
      if (line.intersectTriangle(...b.vertices,false,hit) && hit.distanceTo(line.origin)<length) return true;
    }
    return false;
  }
  for (const m of neighbors) {
    if(!m.geometry.boundingBox!.intersectsBox(area)) continue;
    faces(m,0,f=>cells(f,cell=>{
      for(const other of bins.get(cell) ?? []) {
        if(other.box.intersectsBox(f.box) && (crosses(f,other)||crosses(other,f)))
          assert.fail(message+" cuts "+m.userData.assembly+"."+m.name);
      }
    }));
  }
}

const baseline = sample.array.slice();
for (const key of [...bodyKeys, defaultBody]) {
  const b = bodies[key];
  fitBody(stock, b);
  // Test the physical bridge (17113), including the scene's installed
  // turbo drop. A cold inlet hose is a different, upstream pick.
  const turbo = stock.get("turbo")!.tracks;
  const charge = turbo.find(t => t.mesh.name === "intake" && t.view !== "detail")!;
  const bounds = charge.mesh.geometry.boundingBox!;
  const hood = stock.get("bonnet")!.tracks.find(t => t.mesh.name === "panel")!.mesh;
  const inlet = stock.get("valvetrain")!.tracks.find(t => t.mesh.name === "inlet" && t.view === "truck")!;
  const compressor = turbo.find(t => t.mesh.name === "compressor")!;
  const hose = stock.get("airBox")!.tracks.find(t => t.mesh.name === "hose" && t.view !== "detail")!;
  const drop = new Vector3(0,installedTurboY(fitPipe(b)),0);
  assert(bounds.intersectsBox(compressor.mesh.geometry.boundingBox!));
  assert(hose.mesh.geometry.boundingBox!.intersectsBox(compressor.mesh.geometry.boundingBox!.clone().translate(drop)));
  assert(!hose.mesh.geometry.boundingBox!.intersectsBox(bounds));
  const fit = fitPipe(b);
  const seat = new Vector3(...fit(-1.35,1.18,.34));
  const down = up.clone().negate();
  for (const x of [-.045,.045]) {
    const probe = new Vector3(seat.x+x,seat.y,seat.z);
    const gasket = new Raycaster(probe.clone().sub(drop),up).intersectObject(charge.mesh);
    const plenum = new Raycaster(new Vector3(probe.x,1.5,probe.z),down).intersectObject(inlet.mesh);
    assert(gasket.length && plenum.length && Math.abs(gasket[0].point.y + drop.y - plenum[0].point.y) < 1e-5,
      key+" charge gasket must sit flush across the plenum");
  }
  const installedMeshes = (ids: (keyof typeof systems)[]) => ids.flatMap(id =>
    stock.get(id)!.tracks.filter(t=>t.view!=="detail").map(t=>t.mesh));
  const adjacent = installedMeshes(["pipes","glow","lines","injectors","bonnet","ventilation"]);
  assertClearance(charge.mesh,drop.y,[...adjacent,...installedMeshes(["engine"])],key+" crossover");
  assertClearance(inlet.mesh,0,adjacent,key+" manifold");
  const face = new Vector3(...fitPipe(b)(...padOrigin));
  const pickedPipe = new Raycaster(face.clone().addScaledVector(up,.05),up.clone().negate()).intersectObject(charge.mesh);
  assert(pickedPipe.length && pickedPipe[0].point.y >= face.y - .001, key+" tappable cast face");
  face.y = bounds.max.y;
  assert(new Raycaster(face.add(drop),up).intersectObject(hood).length, key+" crossover under bonnet");
  const shell = new Box3(),
    wheels = Array.from({ length: 4 }, () => new Box3());
  const installedOptions = new Set<string>();
  for (const [group, { tracks }] of stock) {
    for (const t of tracks) {
      if (t.view === "detail" || !installed(t, b, false)) continue;
      if (t.option) installedOptions.add(t.option);
      if (group === "cabin" && t.mesh.name === "mirrors") continue;
      const geom = t.mesh.geometry;
      shell.union(geom.boundingBox!);
      if (group !== "wheels" || t.mesh.name !== "tyre") continue;
      const p = geom.getAttribute("position"),
        vertex = new Vector3();
      for (let i = 0; i < p.count; ++i) {
        vertex.fromBufferAttribute(p, i);
        wheels[Number(vertex.x > 0) * 2 + Number(vertex.z > 0)].expandByPoint(
          vertex,
        );
      }
    }
  }
  const mm = (metres: number, target: number, what: string) =>
    assert(
      Math.abs(metres * 1000 - target) < 0.65,
      key + " " + what + " " + metres * 1000 + " vs " + target,
    );
  mm(shell.min.x, -wheelbase / 2 - b.frontOverhang, "nose");
  mm(shell.max.x - shell.min.x, b.length, "length");
  mm(shell.max.z, b.width / 2, "width left");
  mm(shell.min.z, -b.width / 2, "width right");
  mm(shell.max.y, b.height, "roof");
  wheels.forEach((wheel, i) => {
    const center = wheel.getCenter(new Vector3());
    mm(center.x, ((i < 2 ? -1 : 1) * wheelbase) / 2, "wheel centre");
    mm(
      center.z,
      ((i % 2 ? 1 : -1) * (i < 2 ? b.frontTrack : b.rearTrack)) / 2,
      "track",
    );
    mm(wheel.min.y, 0, "contact");
    mm(wheel.max.y, b.diameter, "tyre diameter");
  });
  assert.deepEqual(
    installedOptions,
    new Set([
      b.wheel,
      b.facelift ? "oval" : "letters",
      ...(b.spare ? ["carrier"] : []),
    ]),
  );
}
assert.deepEqual(
  sample.array,
  baseline,
  "cycle through body references without drift",
);
console.log(
  bodyKeys.length + " body references checked against the assembled geometry.",
);

// Panel identity survives batching, mirrored geometry, shell changes and trim.
import {
  panelIds,
  panelPick,
  describePanel,
  paired,
  panelTravel,
  openingFor,
  type PanelPick,
  readPanel,
} from "../src/components/explorer/exteriorPanels";
assert.equal(readPanel("toString"), undefined);
const areas = [...stock.values()].flatMap(({ tracks }) => tracks);
for (const touring of [true, false]) {
  const visible = areas.filter(
    (t) => t.view !== "detail" && installed(t, bodies.jp92, touring),
  );
  const keys = new Set(
    visible.flatMap((t) => {
      const p = t.mesh.userData.panel as PanelPick | undefined;
      return p ? [p.id + "/" + p.side] : [];
    }),
  );
  for (const id of panelIds) {
    for (const s of paired(id) ? [-1, 1] : [0]) {
      const pick = panelPick(id, s);
      assert(
        keys.has(id + "/" + s),
        id +
          " side " +
          s +
          " missing from " +
          (touring ? "touring" : "classic"),
      );
      const { part, target, enabled } = describePanel(pick, {});
      assert(
        enabled &&
          part.id &&
          systems[part.assembly].parts.some((p) => p.id === part.id),
        target,
      );
      assert(connections(part.assembly, part.id).length, target);
      assert(panelTravel(pick).some((v) => v !== 0));
    }
  }
}
assert.equal(
  describePanel(panelPick("backGlass", 0), { gateType: "1" }).target,
  "swingGate.glass",
);
assert.equal(
  describePanel(panelPick("quarterGlass", 1), { quarterType: "1" }).target,
  "seals.slider",
);
assert.equal(
  describePanel(panelPick("frontFlare", 1), { extension: "0" }).enabled,
  false,
);
for (const s of [-1, 1]) {
  const panels = areas.filter((t) => t.mesh.userData.panel?.side === s);
  for (const t of panels) {
    const box = t.mesh.geometry.boundingBox!;
    assert(
      s * box.getCenter(new Vector3()).z > 0,
      t.mesh.name + " incorrect side",
    );
  }
}
for (const t of areas) {
  if (
    t.option === "carrier" ||
    (["steps", "bumper"].includes(t.mesh.name) && t.kit === "touring")
  ) {
    assert(installed(t, bodies.jp92, true));
    assert(
      !installed(t, bodies.jp92, true, {
        perforated: false,
        bar: false,
        spare: false,
      }),
    );
  }
}
console.log(
  panelIds.length +
    " exterior selections mapped to individual components and verified for each side.",
);

import { makeAutomatic } from "../src/components/explorer/transmissionModel";
import { makeTransfer } from "../src/components/explorer/transferModel";
import { meters } from "../src/components/explorer/lightingModels";
import { makeDistribution } from "../src/components/explorer/electricControls";

{
  const cluster = meters(),
    block = makeDistribution(),
    automatic = makeAutomatic(),
    transfer = makeTransfer();
  const centre = (parts: typeof cluster, name: string) => {
    const mesh = parts.find((t) => t.mesh.name === name)!.mesh;
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox!.getCenter(new Vector3());
  };
  for (const [items, ids] of [
    [
      automatic,
      ["frontBody", "separator", "lowerBody", "pickupSeal", "strainer", "pan"],
    ],
    [cluster, ["board", "speed", "mask", "lens"]],
  ] as const) {
    const coord = items === automatic ? "y" : "z";
    const pos = ids.map((id) => centre(items, id)[coord]);
    for (let i = 1; i < pos.length; i++)
      assert(coord === "y" ? pos[i] < pos[i - 1] : pos[i] > pos[i - 1], ids[i]);
  }
  assert.equal(cluster.filter((t) => t.mesh.name === "sockets").length, 4);
  assert(centre(cluster, "tach").x < 0 && centre(cluster, "speed").x > 0);
  assert(
    Math.abs(centre(cluster, "odo").x - centre(cluster, "speed").x) < 0.01,
  );
  assert(
    centre(transfer, "frontHousing").x < centre(transfer, "rearHousing").x,
  );
  assert(centre(transfer, "pumpCover").x > centre(transfer, "pump").x);
  assert.equal(block.filter((t) => t.mesh.name === "canRelay").length, 3);
  assert.equal(block.filter((t) => t.mesh.name === "cubeRelay").length, 2);
  for (const name of ["chg", "ign", "engine", "gauge"]) {
    const pieces = block.filter((t) => t.mesh.name === name);
    assert.equal(pieces.length, 2);
    assert(pieces[0].travel.equals(pieces[1].travel));
    assert(
      pieces.some(
        (t) => t.mesh.material.transparent && !t.mesh.material.depthWrite,
      ),
    );
  }
  for (const { mesh } of [...cluster, ...block, ...automatic, ...transfer]) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  console.log(
    "Checked assembly stack order, transfer extension ends, instrument orientation, relay housing mix and captive fuse blades.",
  );
}

// A proposal lives outside the installed truck. Check scale, parent transforms,
// ray targets and removal using the same object factories as the renderer.
import { kitModel,mm as kitMM } from "../src/components/explorer/kitModel";
import {topSku, frontSku, items as kitItems} from "../src/components/explorer/intercooler";
{
  const anchor=(id:"engine"|"bonnet"|"cooler",name:string)=>{
    const candidates=truck.get(id)!.tracks.filter(t=>t.mesh.name===name).map(t=>t.mesh);
    for(const m of candidates)m.geometry.computeBoundingBox();
    const size=(m:typeof candidates[number])=>m.geometry.boundingBox!.getSize(new Vector3()).length();
    return candidates.sort((a,b)=>size(b)-size(a))[0];
  };
  const sheet=anchor("bonnet","panel");
  const anchors={"engine.cover":anchor("engine","cover"),"bonnet.panel":sheet,"cooler.condenser":anchor("cooler","condenser")};
  assert.equal(wheelbase*kitMM,2.85);
  for(const sku of [topSku,frontSku,topSku] as const){
    const model=kitModel(sku);
    const top=sku===topSku;
    const selection={sku,route:top?"top" as const:"front" as const,pick:()=>{}};
    model.align(anchors,true,selection);
    const dims=new Box3().setFromObject(model.core).getSize(new Vector3()).toArray().map(x=>Math.round(x/kitMM));
    assert.deepEqual(dims,top?[300,76,280]:[76,300,450]);
    assert.deepEqual(new Set(model.targets().map(m=>m.userData.kitItem)),new Set(top?kitItems.map(i=>i[0]):["core"]));
    if(top){
      const center=model.core.getWorldPosition(new Vector3());
      const ray=new Raycaster(center.clone().add(new Vector3(0,.8,0)),new Vector3(0,-1,0));
      const scoop=model.targets().find(m=>m.userData.kitItem==="scoop")!;
      const before=scoop.getWorldPosition(new Vector3());
      const angle=sheet.rotation.z;
      sheet.rotation.z=-1.08;
      model.align(anchors,true,selection);
      assert.equal(ray.intersectObjects(model.targets())[0].object.userData.kitItem,"fan");
      assert.ok(scoop.getWorldPosition(new Vector3()).distanceTo(before)>.1);
      assert.ok(center.equals(model.core.getWorldPosition(new Vector3())));
      sheet.rotation.z=angle;
      model.align(anchors,false,selection);
      assert.ok(model.targets().every(m=>m.userData.kitItem==="scoop"));
      assert.ok(scoop.getWorldPosition(new Vector3()).equals(before));
    }
    let retired=0;
    for(const m of model.meshes)m.geometry.addEventListener("dispose",()=>retired++);
    model.dispose();
    assert.equal(retired,model.meshes.length);
    assert.equal(model.root.children.length,0);
    assert.equal(model.targets().length,0);
  }
  console.log("Verified intercooler envelope scale, hinge, picking, hidden targets and disposal.");
}

import { closedProfile } from "../src/components/explorer/assemblyExample";
import { axleChain, locator, studyOrder, studySlice } from "../src/components/explorer/studySequence";
import { accessoryReview, wheelReview } from "../src/components/explorer/clearance";
import { stock as standardBuild } from "../src/components/explorer/buildChoices";
for (const a of ids) {
  const parts = systems[a].parts.map(p=>p.id);
  const order = studyOrder(a,{}).map(p=>p.id);
  assert.deepEqual([...order].sort(), [...parts].sort(), a+" study must reach each group once");
  assert(subassemblies[a]?.length, a+" needs a focus view");
  for(const set of subassemblies[a] ?? []) {
    assert.deepEqual(studyOrder(a,{},set.parts).map(p=>p.id).sort(),[...set.parts].sort());
  }
  assert.equal(studySlice(a,order,-1,{}).separated.size,0);
  assert.equal(studySlice(a,order,order.length+1,{}).separated.size,parts.length);
}
for(const [a,id] of axleChain) assert(systems[a].parts.some(p=>p.id===id),a+"."+id);
const studySample=closedProfile("rearDiff",{},"clutches");
const rearOrder=studyOrder("rearDiff",studySample).map(p=>p.id);
const rearStep=studySlice("rearDiff",rearOrder,rearOrder.indexOf("ring")+1,studySample);
assert.equal(rearStep.active,"ring");
assert.equal(rearStep.example.rearcarrier,"1");
assert(rearOrder.includes("clutches") && !rearOrder.includes("sleeve"));
assert(!studyOrder("frontAxle",{carrier:"0"}).some(p=>p.id==="fork"));
assert.equal(closedProfile("frontAxle",{},"fork").carrier,"1");
assert.equal(closedProfile("hub",{coupling:"0"},"clutch").coupling,"0");
assert.match(locator("frontAxle","ring",{}),/^SA-42/);
assert.match(locator("knuckle","balls",{}),/^SA-27/);
assert.equal(truck.get("knuckle")!.tracks.filter(t=>t.mesh.name==="balls").length,6);
for(const key of bodyKeys){
  const b=bodies[key];
  const level=wheelReview(b,standardBuild,[]);
  const compressed=wheelReview(b,standardBuild,[75,0,0,0]);
  assert(level.every(c=>Number.isFinite(c.gap)&&Number.isFinite(c.outside)));
  assert(compressed[0].gap<level[0].gap,key+" bump travel");
  assert.deepEqual(level.slice(1),compressed.slice(1));
  assert.equal(level[0].gap,level[1].gap);
  assert.equal(level[2].gap,level[3].gap);
  assert.equal(accessoryReview(b,standardBuild).height,b.height);
}
console.log("PASS focused service views, study order, carrier examples and wheel travel");

// Check the registered side sections separately from the bounding envelope.
// These are model consistency checks, never factory panel tolerances.
import {
  frontSeam,
  middleSeam,
  rearSeam,
  middlePost,
  rearPost,
  windowSpan,
  glassBounds,
  rearDivision,
  rearHandle,
  modelRakes,
} from "../src/components/explorer/bodyProfile";
import { fitPipe } from "../src/components/explorer/fitBody";
import { wheelContacts } from "../src/components/explorer/studio";
import { motionBudget } from "../src/components/explorer/renderBudget";

for (const key of bodyKeys) {
  const ref = bodies[key];
  const fit = fitPipe(ref);
  const { windscreen, backlight } = modelRakes(fit);
  assert(windscreen >= 37 && windscreen <= 43);
  assert(backlight >= 17 && backlight <= 24);
  const station = (x: number) => fit(x, 1.326, 0)[0];
  const span = station(rearSeam) - station(middleSeam);
  const fraction = (x: number) => (station(x) - station(middleSeam)) / span;
  assert(Math.abs(fraction(rearHandle) - 0.85) < 0.01);
  assert(
    Math.abs((station(middleSeam) - station(frontSeam)) / span - 1.15) < 0.08,
  );
  assert(
    Math.abs((station(middlePost(1)) - station(middleSeam)) / span - 0.1) <
      0.04,
  );
  assert(
    Math.abs((station(rearPost(1)) - station(rearSeam)) / span + 0.048) < 0.01,
  );
  for (let i = 0; i <= 100; i++) {
    const v = i / 100;
    const [a, b] = glassBounds(1, v, 0.043 + 0.888 * v);
    assert(a + 0.012 < rearDivision(v) && rearDivision(v) < b - 0.012);
    assert(Math.abs(fraction(rearDivision(v)) - (0.73 + 0.074 * v)) < 0.01);
    const edges = [0, 1, 2].flatMap((pane) => windowSpan(pane, v));
    assert(edges.every((x, n) => !n || x > edges[n - 1]));
    assert(edges[1] < middlePost(v) && middlePost(v) < edges[2]);
    assert(edges[3] < rearPost(v) && rearPost(v) < edges[4]);
  }
  for (const [i, contact] of wheelContacts(ref, 0.012).entries()) {
    assert.equal(contact.x, (i < 2 ? -1 : 1) * 1.425);
    assert.equal(
      contact.z,
      (i % 2 ? 1 : -1) *
        ((i < 2 ? ref.frontTrack : ref.rearTrack) / 2000 + 0.012),
    );
  }
}

{
  const ring = stock.get("seals")!.tracks.find(t => t.view === "truck" && t.mesh.name === "front");
  const plate = stock.get("trimPack")!.tracks.find(t => t.view === "truck" && t.mesh.name === "scuff");
  assert(ring && plate);
  const seal = ring.mesh.geometry.boundingBox!;
  assert(seal.max.y - seal.min.y > 1 && seal.min.y < plate.mesh.geometry.boundingBox!.max.y);
}

for (const side of [-1, 1]) {
  const fields = (id: PanelPick["id"]) =>
    areas.filter((t) =>
      t.mesh.userData.panel?.id === id && t.mesh.userData.panel.side === side,
    );
  // The upper rail and both uprights must be part of the moving door
  // frame. A stationary pillar cannot fill in the frame when open.
  const fitted = fitPipe(bodies[defaultBody]);
  for (const id of ["frontSkin", "rearSkin"] as const) {
    const frame = fields(id).find((t) => t.mesh.material.name === "charcoal");
    assert(frame && frame.mesh.name === (id === "frontSkin" ? "frontDoors" : "rearDoors"));
    const positions = frame.mesh.geometry.getAttribute("position");
    const top = fitted(0, 1.927, 0)[1];
    const ends = new Set<string>();
    for (let j = 0; j < positions.count; j++) {
      const x = positions.getX(j), y = positions.getY(j);
      if (Math.abs(y - top) < 0.00001) ends.add([x, positions.getZ(j)].join("/"));
    }
    assert(ends.size >= 32, "Door frame missing its upper return");
    const mid = fitted(id === "frontSkin" ? 0 : 0.8, 0, 0)[0];
    for (const sign of [-1, 1]) {
      let hasUpright = false;
      for (let k = 0; k < positions.count; k++) {
        const y = positions.getY(k);
        if ((positions.getX(k) - mid) * sign > 0 && top - y > 0.18 && top - y < 0.28)
          hasUpright = true;
      }
      assert(hasUpright, "Missing side of door frame");
    }
  }
  const sliders = fields("quarterGlass").filter((t) => t.option === "quarterSlider");
  assert(sliders.some((t) => t.mesh.material.name === "seal"));
  assert(sliders.some((t) => t.mesh.material.name === "black"));
  for (const touring of [true, false]) {
    for (const t of sliders) {
      for (const type of [undefined, "0", "1"]) {
        assert.equal(installed(t, bodies.jp91spare, touring, undefined, type), type === "1");
      }
    }
  }
  // Quarter glass can be detached without lifting the louvres. Moving
  // the rear door carries both panes and their shared division bar.
  for (const t of fields("quarterGlass")) assert.equal(t.mesh.name, "glass");
  assert(fields("quarter").some((t) => t.mesh.name === "shell" &&
    t.mesh.material.name === "seal"));
  for (const id of ["rearGlass", "rearFixed", "division"] as const)
    assert.equal(openingFor(panelPick(id, side), {}), "rear");
  assert.equal(openingFor(panelPick("quarterGlass", side), {}), undefined);
  const glazing = (id: PanelPick["id"]) => {
    const t = fields(id).find((t) => t.mesh.material.name === "tint");
    assert(t && installed(t, bodies[defaultBody], false));
    return t.mesh.geometry.getAttribute("position");
  };
  glazing("quarterGlass");
  // Compare actual vertices, independent of vertex/index order. Both panes
  // must meet along the entire divider, on both sides of the truck.
  const divider = fields("division").find((t) => t.mesh.material.name === "seal");
  assert(divider);
  const box = divider.mesh.geometry.boundingBox!;
  const edge = (id: "rearGlass" | "rearFixed") => {
    const p = glazing(id);
    const points = new Set<string>();
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k);
      if (x > box.min.x && x < box.max.x)
        points.add([x, p.getY(k), p.getZ(k)].join("/"));
    }
    return points;
  };
  const fixedEdge = edge("rearFixed");
  assert.equal([...edge("rearGlass")].filter((p) => fixedEdge.has(p)).length, 33);

  const flares = stock
    .get("cabin")!
    .tracks.map((t) => t.mesh)
    .filter(
      (m) =>
        m.userData.panel?.id === "rearFlare" &&
        m.userData.panel.side === side &&
        m.material.name === "enamel",
    );
  const leaf = flares.find((m) => m.userData.opening?.id === "rearSkin");
  const fixed = flares.find((m) => !m.userData.opening);
  assert(leaf && fixed && leaf.userData.opening.side === side);
  const seam = fitPipe(bodies[defaultBody])(rearSeam, 1, 0)[0];
  assert(Math.abs(leaf.geometry.boundingBox!.max.x - seam) < 1e-6);
  assert(Math.abs(fixed.geometry.boundingBox!.min.x - seam) < 1e-6);
}

{
  const adapt = motionBudget(false);
  let now = 5;
  const frame = (ms: number) => adapt((now += ms), true, 2);
  assert.equal(frame(17), 1.1);
  assert.equal(frame(850), 1.1);
  for (let i = 0; i < 4; i++) assert.equal(frame(35), 1.1);
  assert.equal(frame(35), 0.94);
  for (let i = 0; i < 27; i++) assert.equal(frame(16), 0.94);
  assert.equal(frame(16), 1.1);
  assert.equal(adapt(now + 16, false, 2), 2);
  assert.equal(adapt(now + 100, true, 0.8), 0.8);
  const fallback = motionBudget(true);
  assert.equal(fallback(10, true, 1), 0.64);
  assert.equal(fallback(100, false, 1), 1);
}
console.log(
  "Verified shell registration, flare seams, wheel contact and motion resolution.",
);

// Synthetic calibrated views at four lateral offsets. No owner observations
// are bundled into the app or the regression suite.
import { landmark, surveyRake } from "./survey";
{
  const offsets = [-1, -0.4, 0.5, 1.25];
  const run = {
    model: "SIMPLE_RADIAL",
    width: 1200,
    height: 900,
    parameters_f_cx_cy_k: [800, 600, 450, 0.04],
    world_to_camera_by_frame: Object.fromEntries(
      offsets.map((x, i) => [
        i,
        [
          [1, 0, 0, -x],
          [0, 1, 0, 0],
          [0, 0, 1, 0],
        ],
      ]),
    ),
  };
  const mark = (x: number, y: number): Record<string, [number, number]> =>
    Object.fromEntries(
      offsets.map((center, i) => {
        const u = (x - center) / 5,
          v = y / 5,
          f = 800 * (1 + 0.04 * (u * u + v * v));
        return [i, [600 + f * u, 450 + f * v]];
      }),
    );
  const marks = {
    beltA: mark(-1, 0),
    beltB: mark(1, 0),
    high: mark(0, -1),
    lower: mark(0, 0),
    upper: mark(0.5, -1),
  };
  const fit = surveyRake(run, marks);
  assert(Math.abs(fit.degreesFromSideVertical - 26.56505) < 0.00001);
  assert(fit.worstRmsPx < 1e-6);
  assert.throws(() => landmark(run, { 0: marks.high[0], 1: marks.high[1] }));
  assert.throws(() => landmark(run, { ...marks.high, 2: [0, 0] }));
  assert.throws(() => landmark(run, { ...marks.high, 4: [300, 300] }));
  assert.throws(() =>
    landmark(run, { 0: [600, 450], 1: [600, 450], 2: [600, 450] }),
  );
  assert.throws(() => surveyRake(run, { ...marks, upper: marks.lower }));
}
