// All authored shapes are in millimetres. The stock model is in metres.
// Only the published envelopes and nominal sizes are controlled dimensions.
// Tanks, fan blade count, duct shape, accessory details and offsets illustrate
// inspection areas only. No fit, capacity or machining allowance is implied.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  catalog,
  frontSku,
  topSku,
  items,
  type ItemId,
  type KitChoice,
} from "./intercooler";
import type { Route } from "./upgradeComparison";

export type MountPreview = {
  route: Route;
  sku?: KitChoice["sku"];
  item?: ItemId;
  conflict?: string;
  planned?: boolean;
  detail?: boolean;
  pick: (id: ItemId) => void;
};
export const mm = 0.001;
type XYZ = [number, number, number];
type Anchor = "engine.cover" | "bonnet.panel" | "cooler.condenser";
const alloy = 0xb4cacc,
  polish = 0xf7fbfa,
  graphite = 0x233338,
  blue = 0x127d88;
export function kitModel(sku: NonNullable<MountPreview["sku"]>) {
  const front = sku === frontSku;
  const root = new T.Group(),
    carrier = new T.Group(),
    hood = new T.Group();
  const unit = new T.Group(),
    exterior = new T.Group();
  carrier.add(unit);
  hood.add(exterior);
  root.add(carrier, hood);
  unit.scale.setScalar(mm);
  exterior.scale.setScalar(mm);
  const meshes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  const labels = new Map(items.map(([id, label]) => [id, label]));
  function part(
    id: ItemId,
    geo: T.BufferGeometry,
    color: number,
    p: XYZ,
    metal = 0.72,
  ) {
    const material = new T.MeshStandardMaterial({
      color,
      metalness: metal,
      roughness: metal < 0.5 ? 0.59 : 0.31,
    });
    const mesh = new T.Mesh(geo, material);
    mesh.position.set(...p);
    mesh.name = labels.get(id)!;
    mesh.userData.kitItem = id;
    mesh.userData.target = "turbo.intake." + sku + "." + id;
    mesh.receiveShadow = true;
    (id === "scoop" ? exterior : unit).add(mesh);
    meshes.push(mesh);
    return mesh;
  }
  const box = (id: ItemId, p: XYZ, size: XYZ, c: number, r = 0) =>
    part(
      id,
      r ? new RoundedBoxGeometry(...size, 2, r) : new T.BoxGeometry(...size),
      c,
      p,
    );
  const tube = (id: ItemId, points: XYZ[], radius: number, c: number) =>
    part(
      id,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        36,
        radius,
        24,
      ),
      c,
      [0, 0, 0],
      id === "wiring" ? 0.1 : 0.8,
    );
  // The fictional kit uses its own illustrative shapes, with no product link.
  const spec =
    sku === topSku
      ? catalog[topSku]
      : {
          core: [270, 290, 75],
          fanInches: 8,
          hotDiameter: 50,
          scoop: [440, 460, 56],
        };
  const [w, d, h] = front ? catalog[frontSku].core : spec.core;
  const core = box("core", [0, 0, 0], [d, h, w], graphite, 3);
  for (let i = 0; i <= 30; i++)
    box("core", [-d / 2 + 2 + (i * (d - 4)) / 30, h / 2, 0], [3, 1, w], alloy);
  for (const sign of [-1, 1]) {
    box("core", [sign * (d / 2 - 4), 1, 0], [8, h, w], polish, 2);
    box("core", [0, 1, sign * (w / 2 - 3)], [d, h, 6], alloy);
  }
  if (front) {
    unit.rotation.z = Math.PI / 2;
    // The envelope behind the grille is visible as an amber inspection overlay.
    for (const m of meshes) {
      Object.assign(m.material, {
        transparent: true,
        opacity: m === core ? 0.35 : 0.82,
        depthTest: false,
        depthWrite: false,
      });
      m.material.color.setHex(m === core ? 0x99380e : 0xffc152);
      m.renderOrder = 8;
    }
  } else {
    for (const sign of [-1, 1]) {
      const side = sign * (w / 2 + 26);
      box("tanks", [0, 0, side], [d, 72, 54], alloy, 15);
      for (const end of [-1, 1]) {
        box(
          "bracket",
          [end * 104, -46, sign * 169],
          [30, 14, 125],
          graphite,
          4,
        );
        part("hardware", new T.CylinderGeometry(9, 9, 10, 6), polish, [
          end * 104,
          -35,
          sign * 214,
        ]);
      }
      box("bracket", [0, -60, sign * 220], [262, 15, 27], graphite, 4);
      const x = sign * 76;
      for (const q of [-1, 1])
        part("clamps", new T.CylinderGeometry(32, 32, 7, 30), polish, [
          x,
          0,
          sign * (232 + q * 21),
        ]).rotation.x = Math.PI / 2;
      part(
        "hoses",
        new T.CylinderGeometry(31, 31, 64, 32),
        blue,
        [x, 0, sign * 232],
        0.18,
      ).rotation.x = Math.PI / 2;
      part("adaptor", new T.CylinderGeometry(28, 28, 28, 30), polish, [
        x,
        0,
        sign * 195,
      ]).rotation.x = Math.PI / 2;
    }
    tube(
      "pipe",
      [
        [-76, 0, -262],
        [-76, 0, -325],
        [12, -18, -355],
        [172, -108, -348],
        [174, -218, -315],
      ],
      spec.hotDiameter / 2,
      alloy,
    );
    tube(
      "adaptor",
      [
        [76, 0, 262],
        [76, 0, 300],
        [82, -54, 339],
        [44, -114, 336],
      ],
      28,
      polish,
    );
    tube(
      "wiring",
      [
        [28, 58, 0],
        [83, 54, 96],
        [128, 47, 167],
        [133, 6, 212],
        [133, -112, 250],
      ],
      5,
      0xcc6731,
    );
    const r = (spec.fanInches * 25.4) / 2;
    part(
      "fan",
      new T.TorusGeometry(r, 6, 10, 64),
      graphite,
      [0, h / 2 + 18, 0],
      0.3,
    ).rotation.x = Math.PI / 2;
    part(
      "fan",
      new T.CylinderGeometry(33, 33, 24, 32),
      graphite,
      [0, h / 2 + 18, 0],
      0.3,
    );
    part("fan", new T.CylinderGeometry(15, 15, 3, 24), alloy, [
      0,
      h / 2 + 31,
      0,
    ]);
    for (let i = 0; i < 9; i++) {
      const angle = (i * 2 * Math.PI) / 9;
      const blade = new T.Shape();
      blade.moveTo(23, -6);
      blade.bezierCurveTo(50, -14, 76, -8, r - 8, 20);
      blade.lineTo(r - 16, 41);
      blade.quadraticCurveTo(55, 8, 23, 12);
      blade.closePath();
      const geo = new T.ExtrudeGeometry(blade, {
        depth: 4,
        bevelSize: 1,
        bevelThickness: 1,
        bevelSegments: 1,
      });
      geo.rotateX(-Math.PI / 2 + 0.18);
      geo.rotateY(angle);
      part("fan", geo, 0x273c43, [0, h / 2 + 9, 0], 0.22);
    }
    const [width, length, height] = spec.scoop;
    const profile = new T.Shape();
    profile.moveTo(-length / 2, 0);
    profile.lineTo(-length / 2, height - 4);
    profile.bezierCurveTo(
      -length * 0.38,
      height,
      length * 0.28,
      height * 0.79,
      length / 2,
      0,
    );
    profile.closePath();
    part(
      "scoop",
      new T.ExtrudeGeometry(profile, {
        depth: width - 8,
        bevelSize: 3,
        bevelThickness: 4,
        bevelSegments: 4,
      }),
      0x90b8ba,
      [0, 0, -width / 2 + 4],
      0.48,
    );
    box(
      "scoop",
      [-length / 2 - 4, height * 0.43, 0],
      [5, height * 0.71, width - 38],
      0x0b1a21,
      2,
    );
    for (let i = -3; i <= 3; i++)
      box(
        "scoop",
        [-length / 2 - 7, height * 0.43, i * 51],
        [6, height * 0.68, 4],
        graphite,
      );
    exterior.rotation.z = 0.077;
  }
  let disposed = false;
  function align(
    anchors: Partial<Record<Anchor, T.Mesh>>,
    open: boolean,
    selection: MountPreview,
  ) {
    const anchor = anchors[front ? "cooler.condenser" : "engine.cover"];
    const sheet = anchors["bonnet.panel"];
    carrier.visible = !!anchor && (front || open);
    hood.visible = !front && !!sheet;
    // Parent matrices already include the vehicle's exploded travel and hinge.
    // Never adjust an envelope to simulate clearance.
    for (const [group, mesh] of [
      [carrier, anchor],
      [hood, sheet],
    ] as const) {
      if (!mesh) continue;
      mesh.updateWorldMatrix(true, false);
      group.matrixAutoUpdate = false;
      group.matrix.copy(mesh.matrixWorld);
      group.matrixWorldNeedsUpdate = true;
    }
    if (anchor) {
      const b = anchor.geometry.boundingBox!;
      b.getCenter(unit.position);
      if (front) unit.position.x = b.min.x - 0.054;
      else {
        unit.position.x -= 0.095;
        unit.position.y = b.max.y + (h * mm) / 2 + 0.008;
      }
    }
    if (sheet && !front) {
      const b = sheet.geometry.boundingBox!;
      exterior.position.set(unit.position.x, b.max.y - 0.04, 0);
    }
    for (const m of meshes) {
      const selected =
        selection.item === m.userData.kitItem &&
        (m.userData.kitItem !== "scoop" || m.material.metalness < 0.7);
      m.material.emissive.setHex(
        selected
          ? selection.conflict
            ? 0xde480c
            : 0x00705b
          : front
            ? 0x743800
            : 0,
      );
    }
    root.updateMatrixWorld(true);
  }
  return {
    root,
    meshes,
    core,
    align,
    sku,
    carrier,
    hood,
    targets: () =>
      disposed
        ? []
        : meshes.filter((m) =>
            m.userData.kitItem === "scoop" ? hood.visible : carrier.visible,
          ),
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      for (const m of meshes) {
        m.geometry.dispose();
        m.material.dispose();
      }
      root.clear();
    },
  };
}
