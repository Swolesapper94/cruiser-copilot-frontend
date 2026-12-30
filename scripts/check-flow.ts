import {reverseTrain,spacing} from "../src/components/explorer/manualDrive";
import {
  instrumentCase,
  clusterChecks,
} from "../src/components/explorer/clusterSignals";
import {
  hydraulicState,
  ranges,
  selectorTravel,
} from "../src/components/explorer/hydraulics";
import {
  stations,
  sample,
  stationFor,
} from "../src/components/explorer/meterLogic";
import { meterModel } from "../src/components/explorer/meterModels";
import {
  diagrams,
  defaultDiagram,
  terminalPaths,
} from "../src/components/explorer/circuitData";
import {
  channels,
  candidates,
  readings,
  clues,
  liftMark,
  mystery,
  correctAnswer,
  eventFor,
  signal,
  traces,
} from "../src/components/explorer/instrumentSignals";
import { deliverySeat } from "../src/components/explorer/pumpParts";
import { injectorInlet, makeInjector } from "../src/components/explorer/injectorModel";
import {
  valveLift,
  defaults,
  pumpClock,
  connectPump,
  linePulse,
  normal,
  injection,
  crankAngle,
  camAngle,
  pumpAngle,
  centres,
  camHeight,
  turboAt,
  operatingPoint,
  combustion,
  exhaustPulse,
  simulations,
} from "../src/components/explorer/engineCycle";
import { runningAt } from "../src/components/explorer/runningPump";
import {
  engineStage,
  installedPump,
} from "../src/components/explorer/engineStage";
import assert from "node:assert/strict";
import { mechanism, exposedPart } from "../src/components/explorer/kinematics";
import { crankStation } from "../src/components/explorer/crankGeometry";
import { Box3, MeshStandardMaterial, TubeGeometry, Vector3 } from "three";
import type { PumpFact } from "../src/types/pump";
import type { VisualRoute, WorkshopAction } from "../src/types";
import { makePump } from "../src/components/explorer/pumpModel";
import {
  routes,
  optionsFor,
  timeline,
  illustratedProfile,
} from "../src/components/explorer/motion";
import { neighbourhood } from "../src/components/explorer/network";
import { linkedEquipment } from "../src/components/explorer/fuelBook";
import { detailBuilders, makeTruck } from "../src/components/explorer/model";
import {
  connections,
  destination,
  partDetail,
} from "../src/components/explorer/graph";
import { flowGeometry } from "../src/components/explorer/flowPainter";
import {
  cylinders,
  order,
  fillEnd,
  interval,
  segments,
  pipeKey,
  referenceOrder,
  fuelEvidence,
  pulseAt,
  flowPins,
} from "../src/components/explorer/flowState";

const truck = makeTruck(false);
const { feed, steel, nozzles } = flowGeometry();
const evidence = fuelEvidence();
for (const s of segments) {
  for (const key of [s.target, ...s.related, ...s.parts]) {
    const d = destination(key);
    assert(partDetail(d.assembly, d.id), key);
  }
}
for (let i = 1; i < feed.length; i++)
  assert(feed[i - 1].at(-1)!.distanceTo(feed[i][0]) < 1e-6);
for (const n of cylinders) {
  const i = n - 1,
    pipe = pipeKey(n);
  const mesh = truck
    .get("pipes")!
    .tracks.find((t) => t.mesh.name === "line" + n)!.mesh;
  const holder = truck
    .get("injectors")!
    .tracks.find((t) => t.mesh.userData.cylinder === n)!.mesh;
  const limits = new Box3().setFromObject(mesh).expandByScalar(0.003);
  assert.equal(holder.name, "holder");
  assert(steel[i][0].equals(feed.at(-1)!.at(-1)!));
  assert(
    steel[i].slice(1).every((p) => limits.containsPoint(p)),
    pipe,
  );
  assert(steel[i].at(-1)!.equals(nozzles[i][0]));
  assert(new Box3().setFromObject(holder).containsPoint(nozzles[i][27]), pipe);
  assert.equal(
    flowPins(evidence, pipe).find((pin) => pin.selected)?.cylinder,
    n,
  );
  assert(
    connections("pipes", "line" + n).some(
      (l) => l.target === "bottom.piston" + n,
    ),
  );
  assert.equal(
    pulseAt(fillEnd + interval * (i + 0.5), cylinders, 0, evidence)?.n,
    n,
  );
  assert.equal(pulseAt(fillEnd + 0.15, cylinders, n, evidence)?.n, n);
}
const fake: PumpFact = {
  id: "fixture",
  check: "valve",
  quantity: "Injection order / delivery sites",
  kind: "code",
  unit: "orientation",
  scope: "1HD-T",
  condition: "",
  sources: ["A-11"],
  values: ["6-5-4-3-2-1 / fixture"],
};
assert.deepEqual(order, [1, 4, 2, 6, 3, 5]);
assert.deepEqual(
  order.map(
    (_, i) => pulseAt(fillEnd + interval * (i + 0.5), order, 0, evidence)?.n,
  ),
  order,
);
assert.equal(referenceOrder([fake]), undefined);
assert.deepEqual(
  referenceOrder([{ ...fake, values: ["1–4–2–6–3–5 / fixture"] }]),
  order,
);
assert.equal(referenceOrder(), undefined);
for (const patch of [
  { values: ["2-2-3-4-5-6"] },
  { scope: "1HZ" },
  { sources: [] },
]) {
  assert.equal(referenceOrder([{ ...fake, ...patch }]), undefined);
}
const mark = (
  target: string,
  state: NonNullable<WorkshopAction["inspection"]>["state"],
): WorkshopAction & { recordedAt: string } => ({
  target,
  inspection: { flow: "visual", check: "condition", state },
  id: "fixture",
  kind: "Inspection",
  note: "",
  occurredAt: "",
  recordedAt: "",
});
const route = (
  check: string,
  state?: "uncertain" | "concern" | "clear",
): VisualRoute => ({
  current: check,
  phase: "check",
  message: "",
  path: [check],
  sites: {
    [check]: {
      item: 1,
      manual: "",
      topic: "",
      printedPage: "",
      pdfPage: 1,
      answers: ["yes", "no"],
      related: [],
      state,
    },
  },
});
const pulse = (e: ReturnType<typeof fuelEvidence>, n = 4) =>
  pulseAt(fillEnd + 0.5, cylinders, n, e);
assert.equal(pulseAt(fillEnd - 0.1, cylinders, 0, evidence), undefined);
assert.equal(fuelEvidence(route("nozzleSupply")).delivery, "next");
assert.equal(fuelEvidence(route("pipe", "concern")).leak, true);
for (const check of ["nozzleSupply", "pipe", "prime", "shutoff", "timing"]) {
  for (const state of ["uncertain", "concern"] as const)
    assert(!pulse(fuelEvidence(route(check, state))), check);
  assert(pulse(fuelEvidence(route(check, "clear"))));
}
assert(!fuelEvidence(route("nozzleStages", "uncertain")).blockDelivery);
assert(fuelEvidence(route("nozzleStages", "uncertain")).blockNozzle);
assert(pulse(fuelEvidence(route("railTest", "concern"))));
const marks = [mark(pipeKey(4), "concern")];
const partial = fuelEvidence(route("pipe", "clear"), marks);
assert(!pulse(partial));
assert(pulse(partial, 5));
assert.equal(partial.steel[3], "concern");
assert.equal(partial.steel[4], "clear");
assert(
  pulse(fuelEvidence(undefined, [...marks, mark(pipeKey(4), "reopened")])),
);
console.log(
  "Fuel geometry, six cylinder links, injection order and evidence playback checked.",
);

const near = (value: number, want: number) =>
  assert(Math.abs(value - want) < 1e-8, value + " vs " + want);
for (const assembly of new Set(routes.map((r) => r.assembly))) {
  const models =
    assembly === "pump"
      ? makePump(true).tracks
      : assembly === "injectors"
        ? makeInjector(true)
        : assembly === "turbo"
          ? truck.get("turbo")!.tracks.filter((t) => t.view !== "truck")
          : detailBuilders[assembly as keyof typeof detailBuilders]();
  for (const r of optionsFor(assembly, {})) {
    const sample = illustratedProfile({}, r);
    assert(optionsFor(assembly, sample).includes(r));
    const meshes = models.map((t) => t.mesh);
    const part = (name: string, station?: number) =>
      meshes.find(
        (m) => m.name === name && (!station || m.userData.station === station),
      )!;
    for (const target of r.paths.flat()) {
      assert(exposedPart(r, destination(target).id!), target);
      assert(linkedEquipment(sample, target), target);
      assert(
        models.some((t) => t.mesh.name === destination(target).id),
        target,
      );
    }
    const motion = mechanism(r, meshes);
    const matrices = () =>
      meshes.map((m) => {
        m.updateMatrix();
        return m.matrix.toArray();
      });
    const initial = matrices();
    motion.set(assembly === "injectors" ? 0 : 0.41);
    const posed = matrices();
    assert(posed.flat().every(Number.isFinite), r.id);
    assert.notDeepEqual(initial, posed, r.id);
    motion.set(3.25);
    motion.set(assembly === "injectors" ? 0 : 0.41);
    assert.deepEqual(matrices(), posed, r.id + " seek");
    if (assembly === "bottom") {
      assert.deepEqual(
        timeline(r).flat(),
        order.map((n) => "bottom.piston" + n),
      );
      // Transform both rod endpoints independently. They must coincide
      // with the moving crank journal and wrist pin through both turns.
      for (let i = 0; i <= 144; i++) {
        motion.set(i / 24);
        for (let n = 1; n <= 6; n++) {
          const start = crankStation(n, 0);
          const big = new Vector3(0, start.y, start.z),
            small = new Vector3(0, start.p, 0);
          const point = (v: Vector3, name: string) => {
            const m = part(name, n);
            return v.clone().applyQuaternion(m.quaternion).add(m.position);
          };
          near(
            point(big, "rod").distanceTo(
              big.applyQuaternion(part("crank").quaternion),
            ),
            0,
          );
          near(point(small, "rod").distanceTo(point(small, "pin")), 0);
          near(part("pin", n).position.y, part("piston" + n).position.y);
          if (i % 24 === 0 && n === order[(i / 24) % 6]) {
            near(point(small, "pin").y, crankStation(1, 0).p);
            assert(part("piston" + n).material.emissive.r > 0.5);
          }
        }
      }
    } else if (assembly === "timing") {
      for (let step = 0; step <= 48; step++) {
        const t = step / 8;
        motion.set(t);
        near(part("crankGear").rotation.z, -crankAngle(t));
        near(part("idler").rotation.z, (crankAngle(t) * 22) / 39);
        near(part("lower").rotation.z, -pumpAngle(t));
        near(part("upper").rotation.z, -camAngle(t));
      }
    } else if (assembly === "turbo") {
      const bearing = new Vector3(-1.36, 0.99, -0.527);
      // Test the mesh itself, not only the chosen mathematical pivot.
      // Both backing discs must be concentric before and after body fitting.
      const rotorVertices = part("rotor").geometry.attributes.position;
      const hubs = [-1.513, -1.207].map((x) => {
        const rim = new Box3();
        for (let i = 0; i < rotorVertices.count; i++) {
          const vertex = new Vector3().fromBufferAttribute(rotorVertices, i);
          if (Math.abs(vertex.x - x) < 0.008) rim.expandByPoint(vertex);
        }
        const hub = rim.getCenter(new Vector3());
        assert(hub.distanceTo(new Vector3(x, bearing.y, bearing.z)) < 0.0001);
        assert(Math.abs(rim.getSize(new Vector3()).y - 0.194) < 0.0001);
        return hub;
      });
      for (const time of [0, 0.7, 3, 7, 14]) {
        motion.set(time);
        const rotor = part("rotor");
        for (const hub of hubs)
          assert(
            hub
              .clone()
              .applyQuaternion(rotor.quaternion)
              .add(rotor.position)
              .distanceTo(hub) < 0.0001,
          );
        near(
          bearing
            .clone()
            .applyQuaternion(rotor.quaternion)
            .add(rotor.position)
            .distanceTo(bearing),
          0,
        );
        near(part("compressor").rotation.x, 0);
        near(part("turbine").rotation.x, 0);
        near(part("gate").rotation.z, turboAt(time).gate);
      }
      // Compare the free shaft under load and in fault scenarios at the
      // same crank angles. Pressure, not elapsed time, must drive the gate.
      const high = operatingPoint(1);
      const light = operatingPoint(0.26);
      const stuck = operatingPoint(1, "boost-control");
      const locked = operatingPoint(1, "rotor-contact");
      const pin = new Vector3(-1.199, 0.861, -0.386);
      for (let j = 0; j <= 240; j++) {
        const t = j / 20;
        const state = high.at(t);
        assert(state.angle < high.at(t + 0.001).angle);
        near(state.speed, high.at(t + 6).speed);
        assert(light.at(t).gate === 0 && state.gate > 0);
        assert(
          light.at(t).boost < state.boost && state.boost > stuck.at(t).boost,
        );
        assert.equal(locked.at(t).speed, 0);
        assert.equal(locked.at(t).boost, 0);
        for (const f of [state, locked.at(t), stuck.at(t)]) {
          motion.set(t, 1, f);
          near(part("rotor").rotation.x, f.angle);
          near(part("gate").rotation.z, f.gate);
          const rod = meshes.find((m) => m.userData.drive === "pushrod")!;
          const tip = (m: typeof rod) =>
            pin.clone().applyQuaternion(m.quaternion).add(m.position);
          near(tip(rod).distanceTo(tip(part("gate"))), 0);
        }
      }
    } else if (assembly === "injectors") {
      for (const [index, n] of order.entries()) {
        for (const deg of [-18, -6, 3, 20]) {
          const t = index + deg / 120;
          motion.set(t, n);
          const travel = injection(t, n);
          near(part("needle").position.x, travel.lift);
          near(part("pin").position.x, travel.lift);
          near(
            part("spring").position.x - 0.039 * part("spring").scale.x,
            -0.039,
          );
          near(
            meshes.find((m) => m.userData.drive === "pressurePin")!.position.x,
            travel.second,
          );
          assert.equal(travel.second > 0, deg === 3);
          assert.equal(travel.spray > 0, deg === -6 || deg === 3);
        }
      }
    } else if (assembly === "valvetrain") {
      for (let step = 0; step <= 144; step++) {
        const t = step / 24;
        motion.set(t);
        near(part("cam").rotation.x, crankAngle(t) / 2);
        for (const [i, n] of order.entries()) {
          for (const intake of [true, false]) {
            const lift = valveLift(t, n, intake),
              name = intake ? "intake" : "exhaust";
            near(part(name + n).position.y, -lift);
            const spring = meshes.find(
              (m) =>
                m.name === "springs" &&
                m.userData.station === n &&
                m.userData.valve === name,
            )!;
            near(0.741 * spring.scale.y + spring.position.y, 0.741);
            near(1.1 * spring.scale.y + spring.position.y, 1.1 - lift);
            near(part("seats", n).position.y, 0);
            if (t === i) near(lift, 0);
            const angle = ((t - i + 6) % 6) * 120;
            if (Math.abs(angle - (intake ? 450 : 270)) < 0.0001)
              assert(lift > 0.09);
          }
        }
      }
    } else if (assembly === "alternator") {
      near(part("rotor").rotation.x, part("pulley").rotation.x);
      near(part("stator").rotation.x, 0);
      near(part("windings").rotation.x, 0);
    } else if (assembly === "pump") {
      const spindle = meshes.find((m) => m.userData.drive === "spindle")!;
      const springs = meshes.find((m) => m.userData.drive === "springs")!;
      for (let i = 0; i < 12; i++) {
        motion.set(i / 2);
        near(spindle.position.x, part("cam").position.x);
        near(spindle.rotation.x, part("shaft").rotation.x);
        near(0.764 * springs.scale.x + springs.position.x, 0.764);
        near(spindle.position.x, i % 2 ? -0.038 : 0.032);
      }
    } else if (assembly === "starter") {
      motion.set(1);
      near(part("pinion").rotation.x * 3, part("armature").rotation.x);
      near(part("idler").rotation.x * 20, -part("armature").rotation.x * 12);
      near(part("pinion").position.x, 0.09);
      motion.set(r.paths[0].length);
      near(part("pinion").position.x, 0);
    } else if (assembly === "manual") {
      const main = part("output"), lower = part("reverse");
      const spindle = meshes.find(m=>m.name==="idler"&&m.userData.fixed)!;
      const wheel = meshes.find(m=>m.name==="idler"&&!m.userData.fixed)!;
      assert(main.rotation.x*(r.id==="reverse-manual"?-1:1)>0);
      if(r.id!=="reverse-manual")near(main.rotation.x,part(r.id==="direct"?"input":r.id).rotation.x);
      else near(lower.rotation.x,part("counter").rotation.x);
      const {y,z,pitch,output,idler,phase,lowerPhase}=reverseTrain;
      near(Math.hypot(y,z),pitch*(output+idler));
      near(Math.hypot(y+spacing,z),pitch*(reverseTrain.lower+idler));
      const fixedAxis=(m:typeof main)=>{
        const a=m.rotation.x;
        near(m.position.y+y*Math.cos(a)-z*Math.sin(a),y);
        near(m.position.z+y*Math.sin(a)+z*Math.cos(a),z);
      };
      for(let sample=1;sample<=48;sample++){
        motion.set(sample/12);
        near(spindle.rotation.x,0);
        fixedAxis(spindle);fixedAxis(wheel);
        for(const [m,dy,n,clock] of [[main,y,output,0],[lower,y+spacing,reverseTrain.lower,lowerPhase]] as const){
          near(n*m.rotation.x+idler*wheel.rotation.x,0);
          const direction=Math.atan2(dy,-z);
          const contact=(n*(direction-m.rotation.x)+idler*(direction+Math.PI-wheel.rotation.x))/(2*Math.PI)-clock-phase;
          near(contact-Math.floor(contact),0.5);
        }
      }
      assert(part("counter").rotation.x < 0);
    } else if (assembly === "automatic") {
      const range = hydraulicState(r);
      if (range) {
        near(part("manualValve").position.x, selectorTravel(range.selector));
        assert.equal(range.apply.length, r.paths.length);
        for (const id of ["c0", "c1", "c2", "b0", "b2", "b3", "f0", "f2"]) {
          const colour = part(id).material.emissive.getHex();
          if (range.apply.includes(id)) assert.equal(colour, 0x993607);
          else if (range.mechanical.includes(id))
            assert.equal(colour, 0x075670);
          else assert(![0x993607, 0x075670].includes(colour));
        }
      }
      near(part("input").rotation.x, part("turbine").rotation.x);
      if (r.id === "locked")
        near(part("input").rotation.x, part("converter").rotation.x);
      else assert(part("turbine").rotation.x < part("converter").rotation.x);
    } else if (assembly === "transfer") {
      near(
        part("front").rotation.x,
        r.id === "two" ? 0 : part("rear").rotation.x,
      );
      assert(part("rear").rotation.x > 0);
    }
    motion.reset();
    assert.deepEqual(matrices(), initial, r.id + " reset");
    for (const { mesh, travel } of models) mesh.position.copy(travel);
    const open = mechanism(r, meshes);
    open.set(assembly === "injectors" ? 0 : 0.41);
    for (const [i, { mesh, travel }] of models.entries()) {
      near(mesh.position.x - travel.x, posed[i][12]);
      near(mesh.position.y - travel.y, posed[i][13]);
      near(mesh.position.z - travel.z, posed[i][14]);
    }
    open.reset();
    for (const m of meshes) m.position.set(0, 0, 0);
  }
  for (const t of models) t.mesh.geometry.dispose();
}
// Check the shared installation frame without coupling its transforms to
// the isolated drawings. Both pulleys must be concentric with their shafts.
const source = {
  injectors: makeInjector(true),
  valvetrain: detailBuilders.valvetrain(),
  timing: detailBuilders.timing(),
  turbo: truck.get("turbo")!.tracks.filter((t) => t.view !== "truck"),
};
const fullPump = makePump(true);
// Check in the assembled scene's coordinates, including the holder's own
// travel. The first ring of each tube must match the live distributor pulse.
function checkPipes(stage: ReturnType<typeof engineStage>) {
  const items = stage.meshes.filter((m) => m.userData.assembly === "pipes");
  const lines = items.filter((m) => m.name.startsWith("line"));
  assert.equal(lines.length, 6);
  const head = stage.meshes.find((m) => m.name === "delivery")!;
  const paths: Vector3[][] = [];
  for (const [slot, n] of order.entries()) {
    const t = slot + (normal.pump.start + normal.pump.end) / 2;
    const { outlet } = runningAt(normal.pump.state, pumpClock(t).turn).delivery;
    stage.set(t);
    stage.root.updateMatrixWorld(true);
    const line = lines.find((m) => m.name === "line" + n)!;
    assert.equal(line.userData.cylinder, n);
    assert(line.geometry instanceof TubeGeometry);
    const { path, radius } = line.geometry.parameters;
    const start = head.localToWorld(new Vector3(deliverySeat, outlet.y, outlet.z));
    near(line.localToWorld(path.getPointAt(0)).distanceTo(start), 0);
    const holder = stage.meshes.find((m) =>
      m.name === "holder" && m.userData.cylinder === n,
    )!;
    const { x, angle, seat } = injectorInlet;
    const end = holder.localToWorld(new Vector3(
      x - seat * Math.sin(angle), seat * Math.cos(angle), 0,
    ));
    near(line.localToWorld(path.getPointAt(1)).distanceTo(end), 0);
    assert(items.some((m) => m.name === "unions" && m.userData.cylinder === n));
    for (const m of lines) {
      assert(m.material instanceof MeshStandardMaterial);
      assert.equal(m.material.emissive.g > 0, m === line);
    }
    const samples = path.getSpacedPoints(120);
    for (const earlier of paths)
      for (const point of samples)
        assert(earlier.every((q) => q.distanceTo(point) > 2 * radius));
    paths.push(samples);
  }
}
for (const gap of [0.2, 0.55, 1]) {
  const stage = engineStage(
    (key) => source[key as keyof typeof source],
    { engine: "0" },
    gap,
    true,
    fullPump,
  );
  checkPipes(stage);
  stage.dispose();
}
for (const open of [true, false]) {
  const stage = engineStage(
    (key) => source[key as keyof typeof source],
    { engine: "0" },
    0,
    open,
    fullPump,
  );
  checkPipes(stage);
  assert.equal(stage.meshes.filter((m) => m.name === "needle").length, 6);
  for (const [i, n] of order.entries()) {
    stage.set(i);
    stage.root.updateMatrixWorld(true);
    for (const m of stage.meshes) {
      assert(m.matrixWorld.elements.every(Number.isFinite));
      assert(partDetail(m.userData.assembly, m.name));
      if (m.name === "needle")
        assert.equal(m.position.x > 0, m.userData.cylinder === n);
    }
    const at = (id: string) => stage.meshes.find((m) => m.name === id)!;
    const spindle = stage.meshes.find(
      (m) => m.userData.assembly === "pump" && m.name === "shaft",
    )!;
    const timing = (id: keyof typeof centres) =>
      at(id)
        .localToWorld(new Vector3(...centres[id], 0))
        .setX(0);
    near(timing("crankGear").length(), 0);
    near(
      timing("upper").distanceTo(
        at("cam")
          .localToWorld(new Vector3(0, camHeight, 0))
          .setX(0),
      ),
      0,
    );
    near(
      timing("lower").distanceTo(spindle.localToWorld(new Vector3()).setX(0)),
      0,
    );
  }
  for (const [i, n] of order.entries()) {
    const stop = operatingPoint(0.65, "drag", n);
    for (const [j, other] of order.entries()) {
      const t = j + 0.025,
        state = stop.at(t);
      stage.set(t, state);
      const nozzle = stage.meshes.find(
        (m) => m.name === "needle" && m.userData.cylinder === other,
      )!;
      assert.equal(nozzle.position.x > 0, n !== other);
      assert.equal(combustion(t, other, state.miss) > 0, n !== other);
    }
    assert(exhaustPulse(i + 1.7, n, n) < exhaustPulse(i + 1.7, n));
    assert(stop.at(i + 2).speed < turboAt(i + 2).speed);
    assert(stop.at(i + 2).boost < turboAt(i + 2).boost);
  }
  stage.dispose();
}
for (const id of [
  "valvetrain",
  "bottom",
  "turbo",
  "timing",
  "injectors",
  "pump",
])
  assert.equal(optionsFor(id, { engine: "1" }).length, 0);
assert.equal(optionsFor("manual", { manualcode: "2" }).length, 0);
assert.equal(optionsFor("automatic", { autocode: "1" }).length, 0);
assert.equal(optionsFor("transfer", { transfercase: "2" }).length, 0);
assert.equal(optionsFor("starter", { cranking: "2" }).length, 0);
assert.equal(optionsFor("alternator", { charging: "2" }).length, 0);
assert.deepEqual(
  optionsFor("transfer", { transfercase: "1" }).map((r) => r.id),
  ["two", "four", "low-part"],
);
assert.deepEqual(
  optionsFor("transfer", { transfercase: "0" }).map((r) => r.id),
  ["high-full", "low-full"],
);
for (const [i, n] of order.entries()) {
  const next = (engine: string) =>
    neighbourhood(pipeKey(n), { engine }).Links.find(
      (e) => e.verb === "Next injection on 1HD-T",
    );
  assert.equal(next("0")?.key, pipeKey(order[(i + 1) % order.length]));
  assert.equal(next("1"), undefined);
}
console.log(
  routes.length,
  "animated paths matched component meshes and variant filters.",
);

for (const { mode, target } of simulations) {
  assert(
    neighbourhood(target, { engine: "0" }).Faults.some(
      (edge) => edge.key === "fault:" + mode,
    ),
  );
  assert(neighbourhood("fault:" + mode, { engine: "0" }).Tests.length > 0);
}

assert.equal(ranges.length, 12);
assert.equal(
  new Set(
    ranges
      .filter((r) => r.selector === "D")
      .map((r) => selectorTravel(r.selector)),
  ).size,
  1,
);
for (const p of [
  { engine: "1" },
  { chassis: "2" },
  { transmission: "0" },
  { autocode: "1" },
  { autocode: "2" },
])
  assert(!optionsFor("automatic", p).some((r) => r.domain === "hydraulic"));
for (const p of [{ cluster: "1" }, { engine: "1" }, { chassis: "2" }]) {
  assert(!instrumentCase(p, normal, "run"));
  assert(
    !diagrams(p).some((c) =>
      clusterChecks.some((t) => t.id !== "lamp" && c.id === t.branch),
    ),
  );
}
assert(!diagrams({ cranking: "0" }).some((c) => c.id === "relay-return"));
assert(
  !instrumentCase(
    {},
    operatingPoint(0.4, "", 1, { ...defaults, stand: true }),
    "run",
  ),
);
const warningOnly = instrumentCase({ oilDisplay: "1" }, normal, "oil-open")!;
assert(!warningOnly.oilGauge && !warningOnly.oil);
assert(!warningOnly.cases.some((s) => s.branch === "oil-gauge"));
const otherCharge = instrumentCase({ charging: "1" }, normal, "lamp")!;
assert.equal(otherCharge.charge, "Unknown");
assert(!otherCharge.cases.some((c) => c.id === "lamp"));
for (const rpm of [900, 1650, 2850, 3600]) {
  for (const warm of [0, 1]) {
    const run = operatingPoint(0.4, "", 1, { ...defaults, rpm, warm });
    for (const c of clusterChecks) {
      const x = instrumentCase({}, run, c.id)!;
      assert.equal(x.rpm, rpm);
      assert.equal(x.charge, c.id === "lamp" ? "On" : "Off");
      assert.equal(
        x.coolant,
        c.id === "cool-open"
          ? "Cool"
          : c.id === "cool-load"
            ? "Toward hot"
            : undefined,
      );
      assert.equal(
        x.oil,
        c.id === "oil-open"
          ? "Low"
          : c.id === "oil-load"
            ? "Toward high"
            : undefined,
      );
      assert(x.path.steps.some((s) => s.target === x.selected.part));
      assert.equal(x.path.id, c.branch);
    }
  }
}
console.log(
  "Checked 12 hydraulic states and 56 cluster cases, sender endpoints and option holds.",
);
const electricalPaths = diagrams({});
assert.equal(electricalPaths.length, 21);
assert.equal(defaultDiagram(electricalPaths, "pump.solenoid").id, "fuel-cut");
assert.equal(defaultDiagram(electricalPaths, "alternator.sense").id, "sense");
for (const c of electricalPaths) {
  for (const s of c.steps) {
    const d = destination(s.target);
    assert(partDetail(d.assembly, d.id), s.target);
  }
}
assert(!diagrams({ transmission: "0" }).some((c) => c.id === "auto"));
assert(!diagrams({ transmission: "1" }).some((c) => c.id === "manual"));
assert(!diagrams({ preheattype: "1" }).some((c) => c.id.startsWith("super")));
assert(!diagrams({ charging: "1" }).some((c) => c.id === "lamp"));
assert(!diagrams({ engine: "1" }).length);
assert(!diagrams({ chassis: "2" }).length);
for (const [i, example] of simulations.entries()) {
  const result = mystery("", () => (i + 0.5) / simulations.length);
  assert.equal(result.fault, example.mode);
  assert(correctAnswer(result, result));
  assert(
    !correctAnswer(
      result,
      mystery(result.fault, () => 0),
    ),
  );
  const point = operatingPoint(0.65, example.mode, 3);
  const gauges = clues(point);
  assert(
    gauges.some((g) => Math.abs(g.value - g.reference) > 1e-4),
    example.mode,
  );
  for (const g of gauges)
    assert(g.value >= 0 && g.value <= 1 && destination(g.target).id);
  // Pure timing errors can move the pulse without changing mean boost.
  const boost = traces(point, "Burn")[6];
  if (
    ["timer-drag", "regulator-drift", "cold-advance"].includes(example.mode)
  ) {
    assert.equal(boost.path, boost.reference);
    assert.notEqual(point.pump.start, normal.pump.start);
  } else assert.notEqual(boost.path, boost.reference);
}
assert(!candidates("absent").some((s) => s.mode === "cold-advance"));
const faults = ["", ...simulations.map((s) => s.mode)];
const rig = installedPump(fullPump, true);
const member = (name: string) =>
  rig.meshes.find((m) => m.userData.drive === name)!;
const signatures = new Set<string>();
for (const fault of faults) {
  const point = operatingPoint(0.65, fault, 3);
  const p = point.pump;
  // All default cases must be distinguishable from displayed observations.
  const signature = [
    ...readings(point).map(([, v]) => v),
    point.at(0).speed,
    point.at(0).bypass,
    signal(point, "Needle", 3, eventFor("Needle", 3, point).time),
  ]
    .map((x) => Math.round(x * 100))
    .join("/");
  assert(!signatures.has(signature), fault);
  signatures.add(signature);
  for (const rpm of [900, 1650, 2200, 3000, 3600])
    for (const warm of [0, 1])
      for (const load of [0.36, 0.43, 0.65]) {
        const run = operatingPoint(load, fault, 3, { ...defaults, rpm, warm });
        near(run.pump.state.boost, run.meanBoost);
        near(run.pump.frame.timing.pumpRPM, rpm / 2);
        near(run.at(0).boost, run.at(6).boost);
        assert(run.pump.end > run.pump.start);
        assert(run.pump.frame.governor.demand <= run.pump.frame.governor.limit);
        for (const [slot, n] of order.entries()) {
          const center = slot + (run.pump.start + run.pump.end) / 2;
          const sample = pumpClock(center);
          const delivery = runningAt(run.pump.state, sample.turn).delivery;
          assert.equal(delivery.stage, "deliver");
          assert.equal(delivery.number, slot + 1);
          assert.deepEqual(
            order.filter((k) => linePulse(center, k, run.pump)),
            [n],
          );
          assert.equal(
            linePulse(slot + run.pump.start - 0.002, n, run.pump),
            0,
          );
          assert.equal(linePulse(slot + run.pump.end + 0.002, n, run.pump), 0);
          for (const [mark, open] of [
            ["Pre-lift", true],
            ["Main lift", true],
            ["Reseat", false],
          ] as const) {
            const pose = injection(
              slot + liftMark(run.pump, mark),
              n,
              run.blocked,
              run.pump,
            );
            assert.equal(pose.lift > 0, open && n !== run.blocked);
            assert.equal(
              pose.second > 0,
              mark === "Main lift" && n !== run.blocked,
            );
          }
        }
      }
  for (let i = 0; i <= 72; i++) {
    const t = i / 12,
      clock = pumpClock(t);
    rig.set(t, point.at(t));
    const expected = runningAt(p.state, clock.turn);
    const actual = order.filter((n) => linePulse(t, n, p));
    assert.equal(actual.length, expected.delivery.stage === "deliver" ? 1 : 0);
    if (actual.length)
      assert.equal(actual[0], order[expected.delivery.number - 1]);
    near(member("spillRing").position.x, expected.delivery.ringShift);
    near(member("timerPiston").position.z, expected.timing.travel);
    near(
      member("spindle").rotation.x,
      (clock.turn + clock.revolutions + 1 / 12) * Math.PI * 2,
    );
    near(
      member("spindle").position.x,
      -0.038 + 0.07 * expected.delivery.height,
    );
    const transfer = connectPump(p.state, clock.turn, clock.revolutions, false);
    near(transfer.t, t);
  }
}
rig.dispose();
const absent = operatingPoint(0.65, "", 1, {
  ...defaults,
  fit: "absent",
  warm: 0,
});
assert.equal(absent.pump.frame.coldFloor, 0);
assert(!readings(absent).some((r) => r[2] === "pump.acsd"));
const stuckTimer = operatingPoint(0.65, "timer-drag");
const lowPressure = operatingPoint(0.65, "regulator-drift");
near(stuckTimer.pump.start, lowPressure.pump.start);
assert(
  stuckTimer.pump.frame.timing.pressure >
    lowPressure.pump.frame.timing.pressure,
);
const leaking = operatingPoint(0.65, "membrane-leak");
assert(leaking.meanBoost > 0 && leaking.pump.frame.governor.pressure === 0);
assert(leaking.pump.end < normal.pump.end);
assert(
  operatingPoint(0.65, "speed-control").pump.frame.governor.request <
    operatingPoint(0.65, "spill-binding").pump.frame.governor.request,
);
console.log(
  "Checked 1HD-T feedback at 330 operating points, 1,980 cylinder events and 803 synchronized 3D poses.",
);
for (let n = 1; n <= 6; n++) {
  const example = { fault: "drag", cylinder: n };
  assert(!correctAnswer(example, { ...example, cylinder: (n % 6) + 1 }));
  const picks = [0, (n - 0.5) / 6];
  assert.deepEqual(
    mystery("", () => picks.shift()!),
    example,
  );
  const missed = operatingPoint(0.65, example.fault, n);
  const lowCompression = operatingPoint(0.65, "cylinder", n);
  assert(
    correctAnswer(
      { fault: "cylinder", cylinder: n },
      { fault: "cylinder", cylinder: n },
    ),
  );
  assert(!correctAnswer({ fault: "cylinder", cylinder: n }, example));
  const when = eventFor("Needle", n, lowCompression).time;
  near(signal(lowCompression, "Needle", n, when), 1);
  near(signal(missed, "Needle", n, when), 0);
  near(signal(lowCompression, "Burn", n, when), 0);
  near(lowCompression.at(when).boost, missed.at(when).boost);
  for (const channel of channels) {
    const { time, target } = eventFor(channel, n);
    assert(time >= 0 && time < 6 && destination(target).id);
    const pulse = signal(missed, channel, n, time);
    if (channel === "Delivery") assert.equal(pulse, 1);
    else assert(signal(normal, channel, n, time) > pulse);
    const rows = traces(missed, channel);
    // All working cylinders see the changed boost. Only the jammed
    // injector loses its entire needle pulse and combustion signal.
    if (channel === "Needle" || channel === "Burn")
      assert.deepEqual(
        rows
          .filter(
            (r) =>
              r.n &&
              r.path !== r.reference &&
              !/ (?!22\.00)\d+\.\d+/.test(r.path),
          )
          .map((r) => r.n),
        [n],
      );
    if (channel === "Exhaust")
      assert(rows[n - 1].path !== rows[n - 1].reference);
    assert(
      traces(operatingPoint(), channel).every((r) => r.path === r.reference),
    );
  }
}
assert.equal(
  defaultDiagram(electricalPaths, "preheat.resistor").id,
  "super-resistor",
);
assert(!linkedEquipment({ preheattype: "1" }, "preheat.resistor"));
assert(
  neighbourhood("preheat.resistor", { preheattype: "0" }).Faults.some(
    (e) => e.key === "fault:super-switch",
  ),
);
assert(
  neighbourhood("fault:super-switch", { preheattype: "0" }).Tests.some(
    (e) => e.key === "check:glowResistor",
  ),
);

const bench = stations({});
assert.equal(bench.length, 11);
assert(!stations({ charging: "1" }).some((t) => t.id === "rotor12"));
assert(!stations({ preheattype: "1" }).some((t) => t.id === "main"));
assert(!stations({ market: "0" }).some((t) => t.id === "delayTimer"));
assert(!stations({ cranking: "0" }).some((t) => t.id === "starter24"));
assert(!stations({ engine: "1" }).length);
assert(!stations({ chassis: "2" }).length);
for (const lesson of bench) {
  const item = meterModel(lesson.model);
  assert(item.tracks.length > 0);
  for (const row of lesson.rows) {
    const pair: [string, string] = [row.pair[0], row.pair[1]];
    for (const terminal of pair)
      assert(item.pins.some((p) => p.name === terminal));
    assert.equal(
      sample(lesson, pair, lesson.mode, row.state).value,
      row.expected,
    );
    const reversed: [string, string] = [pair[1], pair[0]];
    assert.equal(
      sample(lesson, reversed, lesson.mode, row.state).value,
      lesson.mode === "Ω" ? row.expected : undefined,
    );
    assert.equal(
      sample(lesson, pair, lesson.mode === "Ω" ? "DC V" : "Ω", row.state).value,
      undefined,
    );
  }
  item.dispose();
  for (const [i, f] of lesson.faults.entries()) {
    assert(
      lesson.rows.some(
        (r) =>
          sample(lesson, [r.pair[0], r.pair[1]], lesson.mode, r.state, i)
            .value !== r.expected,
      ),
      f.name,
    );
  }
}
const conventional = stationFor(bench, "startControl.plug12");
assert.equal(
  sample(conventional, ["ST", "E"], "Ω", "Coil on").value,
  undefined,
);
assert.equal(
  sample(conventional, ["B", "E"], "Ω", "Coil off").value,
  undefined,
);
assert.equal(
  sample(conventional, ["B", "MG"], "Ω", "Coil on", 1).value,
  "Open",
);
assert.equal(
  sample(conventional, ["ST", "E"], "Ω", "Coil off", 1).value,
  "Continuity",
);

const switchedProfile = { engine:"0", cranking:"1", charging:"0", transmission:"1" };
assert(terminalPaths(switchedProfile,"lamp").some((p) => p.id === "regulator"));
assert(!terminalPaths({charging:"1"},"lamp").length);
assert(!terminalPaths(switchedProfile,"manual").length);
assert(!terminalPaths(switchedProfile,"relay").length);
assert(!terminalPaths({cranking:"0"},"timer").length);
assert(!terminalPaths({chassis:"2"},"auto").length);
assert(terminalPaths(switchedProfile,"auto").some((p) => p.id === "coil-timer"));
assert(!terminalPaths(switchedProfile,"auto").some((p) => p.id === "coil-earth"));
assert(terminalPaths({cranking:"0"},"auto").some((p) => p.id === "coil-earth"));
assert(terminalPaths({},"auto").every((p) => p.applicable.pending));
assert.deepEqual(
  terminalPaths(switchedProfile,"timer").find((p) => p.id === "converter-earth")?.points.map((p) => p.mark),
  ["1−","E"],
);
console.log("PASS terminal paths, equipment conflicts and separate relay returns");

import { differential } from "../src/components/explorer/runningGear";
for (const end of ["front","rear"]) {
  for (const turn of [-3,0,0.38,19]) {
    const left=differential(end+"-left",turn);
    const right=differential(end+"-right",turn);
    const locked=differential(end+"-locked",turn);
    assert(Math.abs((left.left+left.right)/2-turn)<1e-10);
    assert.equal(left.left,right.right);
    assert.equal(left.right,right.left);
    assert.equal(Math.abs(locked.spider),0);
    assert.equal(locked.left,locked.right);
    assert.equal(locked.carrier,turn);
    if(turn>0)assert(left.left<left.right);
  }
}
console.log("PASS differential speeds in both directions, open and locked");
