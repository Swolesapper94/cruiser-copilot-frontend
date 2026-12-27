import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { makePump } from "./pumpModel";
import { routes } from "./motion";
import { mechanism } from "./kinematics";

// The inspection axis and component identities follow RM172E EM-23, EM-24,
// EM-26. Shapes, pitch, travel and dial sweep are illustrative, in model units.
// No numeric scale, engine setting, tool dimensions or applied torque implied.
const turn = 2 * Math.PI;
function measuringTool() {
  const root = new T.Group();
  const steel = new T.MeshStandardMaterial({
    color: 0xc3c9c9,
    metalness: 0.89,
    roughness: 0.24,
  });
  const oxide = new T.MeshStandardMaterial({
    color: 0x18292b,
    metalness: 0.4,
    roughness: 0.37,
  });
  const brass = new T.MeshStandardMaterial({
    color: 0xb9864a,
    metalness: 0.74,
    roughness: 0.27,
  });
  const white = new T.MeshStandardMaterial({ color: 0xfff9e7, roughness: 0.6 });
  const red = new T.MeshStandardMaterial({ color: 0xd74710, roughness: 0.31 });
  const dial = new T.Group();
  dial.position.set(3.04, 0, 0);
  root.add(dial);
  function piece(
    parent: T.Group,
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y = 0,
    z = 0,
  ) {
    const mesh = new T.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function shaft(mat: T.Material, x: number, r: number, len: number, n = 48) {
    return piece(
      root,
      new T.CylinderGeometry(r, r, len, n).rotateZ(-Math.PI / 2),
      mat,
      x,
    );
  }
  shaft(steel, 1.63, 0.064, 0.2);
  shaft(brass, 1.728, 0.128, 0.05);
  shaft(steel, 1.81, 0.144, 0.117, 6);
  shaft(steel, 2.108, 0.084, 0.48);
  shaft(oxide, 2.31, 0.09, 0.027);
  shaft(steel, 2.391, 0.123, 0.132);
  shaft(brass, 2.472, 0.119, 0.031);
  shaft(steel, 2.56, 0.078, 0.15);
  shaft(steel, 3.536, 0.063, 0.18);
  const probe = shaft(steel, 1.49, 0.029, 0.36);
  const tail = shaft(steel, 3.649, 0.036, 0.14);
  function disc(m: T.Material, z: number, r: number, d: number) {
    return piece(
      dial,
      new T.CylinderGeometry(r, r, d, 80).rotateX(Math.PI / 2),
      m,
      0,
      0,
      z,
    );
  }
  disc(oxide, -0.03, 0.442, 0.233);
  disc(steel, 0.087, 0.473, 0.099);
  disc(oxide, 0.141, 0.466, 0.044);
  disc(white, 0.165, 0.41, 0.013);
  piece(dial, new T.TorusGeometry(0.421, 0.018, 10, 80), steel, 0, 0, 0.17);
  // Index marks and bezel fluting share two draw calls.
  const marks: T.BufferGeometry[] = [],
    knurl: T.BufferGeometry[] = [];
  for (let i = 0; i < 100; i++) {
    const a = (turn * i) / 100;
    const length = i % 10 === 0 ? 0.09 : i % 5 === 0 ? 0.062 : 0.034;
    marks.push(
      new T.BoxGeometry(i % 5 === 0 ? 0.012 : 0.006, length, 0.004)
        .translate(0, 0.392 - length / 2, 0)
        .rotateZ(a),
    );
    knurl.push(
      new T.BoxGeometry(0.009, 0.012, 0.08).translate(0, 0.473, 0).rotateZ(a),
    );
  }
  piece(dial, mergeGeometries(marks), oxide, 0, 0, 0.175);
  piece(dial, mergeGeometries(knurl), steel, 0, 0, 0.087);
  for (const g of [...marks, ...knurl]) g.dispose();
  const hand = new T.Shape();
  hand.moveTo(-0.016, -0.112);
  hand.lineTo(0.016, -0.112);
  hand.lineTo(0, 0.363);
  hand.closePath();
  const needle = piece(
    dial,
    new T.ExtrudeGeometry(hand, { depth: 0.007, bevelEnabled: false }),
    red,
    0,
    0,
    0.181,
  );
  probe.name = "probe";
  needle.name = "needle";
  disc(oxide, 0.194, 0.04, 0.021);
  disc(brass, 0.209, 0.018, 0.012);
  return {
    root,
    probe,
    tail,
    needle,
    dispose() {
      root.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      for (const mat of [steel, oxide, brass, white, red]) mat.dispose();
    },
  };
}

const smooth = (t: number, a: number, b: number) =>
  T.MathUtils.smoothstep(t, a, b);
export function pumpTiming(
  pump: ReturnType<typeof makePump>,
  onGauge: () => void,
) {
  const tool = measuringTool();
  pump.root.add(tool.root);
  const tracks = pump.tracks.filter((t) =>
    ["head", "delivery", "cam", "plunger", "rollers", "solenoid"].includes(
      t.id,
    ),
  );
  const meshes = tracks.map((t) => t.mesh);
  const cam = mechanism(
    routes.find((r) => r.assembly === "pump")!,
    meshes,
  );
  const spindle = meshes.find((m) => m.userData.drive === "spindle")!;
  const bolt = meshes.find((m) => m.userData.drive === "plugBolt")!;
  const gasket = meshes.find((m) => m.userData.drive === "gasket")!;
  for (const { mesh } of pump.tracks) mesh.visible = meshes.includes(mesh);
  // Move from an axial close-up of the small bolt to a side view of
  // the probe. User orbit and zoom override this camera until reset.
  const bounds = new T.Box3();
  const direction = new T.Vector3();
  let lastAngle = -1,
    lastReach = -1;
  function set(time: number) {
    const wide = smooth(time, 0.29, 1) - smooth(time, 3.5, 3.92);
    const reach =
      smooth(time, 0.81, 0.99) -
      smooth(time, 1.05, 1.92) +
      smooth(time, 3.03, 3.39) -
      smooth(time, 3.47, 3.68);
    const changed = wide !== lastAngle || reach !== lastReach;
    lastAngle = wide;
    lastReach = reach;
    bounds.min.set(1.26 - 1.86 * wide, -0.83, -0.79);
    bounds.max.set(2.33 + 1.42 * wide + 1.14 * reach, 0.94 + 0.42 * wide, 0.79);
    direction.set(12 - 6.6 * wide, 1.08 + 1.21 * wide, 2.2 + 7.8 * wide);
    // Advance one flank of the existing six-lobe cam. The follower, return
    // springs, contact probe and needle all derive from the same spindle.
    cam.set(0.5 + 0.5 * smooth(time, 2.09, 2.87));
    const lift = spindle.position.x;
    // A spring-loaded probe extends as the adapter is withdrawn.
    const travel =
      1.14 * (1 - smooth(time, 1.05, 1.92) + smooth(time, 3.03, 3.39));
    const reading = Math.max(-0.038, lift - travel);
    tool.probe.position.x = 1.3215 + reading + 0.18;
    tool.tail.position.x = 3.649 + reading;
    tool.needle.rotation.z = (-(reading + 0.038) / 0.07) * turn * 0.78;
    const section = time >= 2 && time < 3;
    for (const { id, mesh } of tracks)
      if (id === "head" || id === "delivery" || id === "solenoid")
        mesh.visible = !section;
    // Remove bolt axially before moving it off-axis. Refit with a new seal
    // only after the adapter clears the outlet circle.
    const out = time <= 1 ? time : time < 3 ? 1 : (4 - time) * 1.9;
    const twist = smooth(out, 0.05, 0.37);
    const withdraw = smooth(out, 0.37, 0.72);
    bolt.rotation.x = turn * 8 * twist;
    bolt.position.x = 0.22 * twist + 0.71 * withdraw;
    const clear = smooth(out, 0.77, 1);
    bolt.position.y = clear * 1.32;
    gasket.position.x = 0.55 * smooth(out, 0.46, 0.76);
    gasket.position.y = clear * 1.32;
    gasket.material.emissive.setHex(time >= 3 ? 0x6b2c06 : 0);
    bolt.visible = gasket.visible = out < 1;
    bolt.material.emissive.setHex(0x723009);
    tool.root.position.x = travel;
    tool.root.visible = time >= 1 && time < 3.45;
    pump.root.updateMatrixWorld(true);
    return changed;
  }
  return {
    autoFrame: true,
    direction,
    bounds,
    tool: tool.root,
    onGauge,
    meshes,
    set,
    dispose() {
      cam.reset();
      bolt.material.emissive.setHex(0);
      gasket.material.emissive.setHex(0);
      tool.root.removeFromParent();
      tool.dispose();
    },
  };
}
