import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { makePump } from "./pumpModel";
import { studioEnvironment } from "./studio";
import type { PumpId } from "./pumpParts";

type Track = ReturnType<typeof makePump>["tracks"][number];
export const featureOf = ({ mesh }: Track): string =>
  mesh.userData.feature ?? mesh.userData.drive;
// Offsets are display spacing only. Zero returns exactly to the pump model.
const offset: Record<string, number[]> = {
  input: [-0.25],
  governorDrive: [0.25],
  liner: [-0.6],
  feedCover: [0.51],
  feedScrews: [0.89],
  headBolts: [1.16],
  rhSeal: [0, 0, -0.16],
  rhBolts: [0, 0, -0.77],
  lhSeal: [0, 0, 0.42],
  lhBolts: [0, 0, 1.02],
  capScrews: [0, 2.13],
  carrier: [-0.22],
  roller: [0.1],
  rollerWasher: [0.1],
  slidePin: [-0.22, -0.28],
  face: [0],
  footShim: [0.39],
  coupling: [-0.36],
  spindle: [-0.36],
  spillRing: [0.58, 0, 0.67],
  seat: [0.16],
  guides: [0.73],
  springs: [0.26],
  headSeal: [-0.49],
  headPlug: [0.36],
  gasket: [0.66],
  plugBolt: [1.04],
  outletSeal: [-0.68],
  valve: [-0.47],
  valveSpring: [-0.24],
  springSeat: [0],
  holder: [0.61],
  timerCover: [0, 0, -0.37],
  timerJournal: [0.62],
  timerSpring: [0, 0, 0.25],
  timerAdjuster: [0, 0, 0.58],
  governorAxis: [-0.73],
  weights: [-0.27],
  flyweight: [0.06],
  governorSleeve: [0.47],
  linkPivot: [0.85, 0, -0.41],
  governorLink: [0.85],
  adjustingLever: [0, 0.62],
  speedSpring: [0.36, 0.33],
  boostBody: [0, -0.47],
  bushing: [0, 0.12],
  boostSpring: [0, 0.42],
  boostRod: [0, 0.95],
  membrane: [0, 1.32],
  boostCup: [0.95, 0.4],
  cap: [0, 1.65],
  boostPin: [0.42],
  leverSpring: [0.79],
  plug: [1.06],
  boostPivot: [0, 0, 0.62],
  boostLever: [0, 0, 0.34],
  coil: [0, 0.69],
  shutSpring: [0, 0.17],
  shutoff: [0, -0.22],
  waxBody: [0, 0, -0.34],
  waxRod: [0.37],
  coldLever: [0, 0, 0.26],
  idleBracket: [-0.37],
  idleLever: [0, 0, 0.62],
};
export function separation(t: Track) {
  const k = featureOf(t);
  const v = new T.Vector3(...(offset[k] ?? []));
  const r =
    k === "rollerWasher"
      ? 0.42
      : k === "roller"
        ? 0.15
        : k === "blade"
          ? 0.36
          : k === "flyweight"
            ? 0.29
            : 0;
  if (r) {
    const a = t.mesh.userData.azimuth;
    v.y += r * Math.cos(a);
    v.z += r * Math.sin(a);
  }
  return v;
}
export type Selection = {
  parent: PumpId;
  feature: string;
  gap: number;
  port: string;
  solo: boolean;
};
export function sectionScene(
  canvas: HTMLCanvasElement,
  select: (id: string, port?: string) => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 0.94;
  const pump = makePump(true, true);
  const world = new T.Scene();
  const environment = studioEnvironment();
  world.environment = environment;
  world.environmentIntensity = 0.68;
  const sun = new T.DirectionalLight(0xfff5eb, 2.15),
    rim = new T.DirectionalLight(0xdce9ff, 1.23);
  sun.position.set(-4, 8, 3);
  rim.position.set(4, 2, -4);
  world.add(sun, rim, new T.HemisphereLight(0xffffff, 0x898f97, 0.29));
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.55;
  controls.maxZoom = 7;
  controls.enablePan = false;
  const tracks = pump.tracks.map((t) => ({ ...t, move: separation(t) }));
  for (const t of tracks) world.add(t.mesh);
  let parent: PumpId | undefined, selected: Selection | undefined;
  const target = new T.Vector3(),
    box = new T.Box3(),
    bounds = new T.Box3();
  const draw = () => renderer.render(world, camera);
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || !selected) return;
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);
    // Fit the projected bounds, preserving the orbit and user zoom.
    const normal = camera.position.clone().sub(controls.target).normalize();
    box.makeEmpty();
    for (const { mesh } of tracks)
      if (mesh.visible) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.union(
          bounds.copy(mesh.geometry.boundingBox!).translate(mesh.position),
        );
      }
    if (box.isEmpty()) return;
    box.getCenter(target);
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(normal, 12);
    const size = box.getSize(new T.Vector3());
    const width = Math.max(size.x, size.z) + 0.45 * Math.min(size.x, size.z);
    const half =
      0.62 *
      Math.max((width * h) / w, size.y + 0.32 * Math.max(size.x, size.z), 0.08);
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  };
  function face(id: PumpId) {
    camera.zoom = 1;
    const direction =
      id === "timer"
        ? [1, 0.44, 0.42]
        : id === "delivery"
          ? [0.35, 0.32, 1]
          : [0.56, 0.4, 1];
    camera.position.copy(controls.target).add(new T.Vector3(...direction));
  }
  function set(s: Selection) {
    if (parent !== s.parent) {
      parent = s.parent;
      face(parent);
    }
    selected = s;
    for (const t of tracks) {
      const active = featureOf(t) === s.feature;
      t.mesh.visible =
        t.id === s.parent &&
        (!s.solo || active) &&
        (!s.port || t.mesh.userData.outlet === s.port);
      t.mesh.position.copy(t.move).multiplyScalar(s.gap);
      t.mesh.material.emissive.setHex(active && !s.solo ? 0x693208 : 0);
    }
    resize();
  }
  let start: T.Vector2 | undefined;
  function down(e: PointerEvent) {
    start = e.isPrimary ? new T.Vector2(e.clientX, e.clientY) : undefined;
  }
  function up(e: PointerEvent) {
    if (!start || start.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 6)
      return;
    start = undefined;
    const b = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - b.left) / b.width) * 2 - 1,
        1 - ((e.clientY - b.top) / b.height) * 2,
      ),
      camera,
    );
    const hit = ray.intersectObjects(
      tracks.filter((t) => t.mesh.visible).map((t) => t.mesh),
      false,
    )[0]?.object;
    const t = tracks.find((t) => t.mesh === hit);
    if (t) select(featureOf(t), hit?.userData.outlet);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change", draw);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up);
  return {
    set,
    reset() {
      if (parent) {
        face(parent);
        resize();
      }
    },
    dispose() {
      observer.disconnect();
      controls.removeEventListener("change", draw);
      controls.dispose();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up);
      pump.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}
