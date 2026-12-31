import * as T from "three";
import { destination } from "./graph";
import { available, type Profile } from "./fuelBook";
import type { Track } from "./model";

type Hardware = Track["mesh"];
export type ViewPose = { yaw: number; pitch: number };

// The same component may have truck proxies, cutaway variants and six
// occurrences in the engine. Never mix these in one inspection model.
export function componentMeshes(
  target: string,
  tracks: Track[],
  profile: Profile,
  cylinder: number,
  section: boolean,
) {
  const { assembly, id } = destination(target);
  const pickStation = assembly === "bottom" || assembly === "valvetrain";
  const matches = tracks.filter(({ mesh, view }) => {
    if (
      mesh.userData.drive === "belt" ||
      (mesh.userData.transfercase &&
        mesh.userData.transfercase !== profile.transfercase)
    )
      return false;
    if (view === "truck" || (id && mesh.name !== id)) return false;
    if (
      mesh.userData.section !== undefined &&
      mesh.userData.section !== section
    )
      return false;
    return available(profile, assembly + "." + mesh.name);
  });
  const station =
    pickStation &&
    (cylinder ||
      (id
        ? matches.find((t) => t.mesh.userData.station)?.mesh.userData.station
        : 0));
  return matches
    .filter(
      ({ mesh }) =>
        !station || !mesh.userData.station || mesh.userData.station === station,
    )
    .map((t) => t.mesh);
}

// Instances borrow the explorer's geometries. Local materials keep their
// machining shaders without the amber selection tint of the underlying map.
export type TrialMotion = Map<Hardware, T.Vector3>;
type TrialPose = { spread: number; selected: string; zoom: number };

function instance(key: string, sources: Hardware[], travel?: TrialMotion) {
  const model = new T.Group();
  const bounds = new T.Box3();
  const materials = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>();
  const tracks: { mesh: Hardware; delta: T.Vector3 }[] = [];
  for (const source of sources) {
    let material = travel ? undefined : materials.get(source.material);
    if (!material) {
      material = source.material.clone();
      material.onBeforeCompile = source.material.onBeforeCompile;
      material.customProgramCacheKey = source.material.customProgramCacheKey;
      material.emissive.setScalar(0);
      materials.set(travel ? material : source.material, material);
    }
    const mesh = new T.Mesh(source.geometry, material);
    mesh.layers.mask = source.layers.mask;
    mesh.name = source.name;
    if (travel) {
      // Only the trial clones move. The underlying truck may still have
      // a rotated panel or an exploded assembly in a different profile.
      tracks.push({ mesh, delta: travel.get(source)! });
    } else {
      mesh.scale.copy(source.scale);
      mesh.quaternion.copy(source.quaternion);
    }
    // Vertex positions already carry the assembled offsets. The map's
    // per-mesh translations are only for explosion and panel separation.
    model.add(mesh);
    bounds.expandByObject(mesh);
  }
  const center = bounds.getCenter(new T.Vector3());
  for (const mesh of model.children) mesh.position.sub(center);
  bounds.translate(center.negate()); // Also maps local probe coordinates into the centred model.
  const pivot = new T.Group();
  pivot.add(model);
  const injector = key === "injectors" || key.startsWith("injectors.");
  const spin = injector ? -0.6 : 0;
  const box = new T.Box3(),
    size = new T.Vector3();
  function arrange(
    x: number,
    y: number,
    w: number,
    h: number,
    pose: ViewPose,
    depth: number,
    trial?: TrialPose,
  ) {
    if (travel && trial) {
      // Refit from local bounds at this separation, independent of orbit.
      bounds.makeEmpty();
      for (const { mesh, delta } of tracks) {
        mesh.position.copy(delta).multiplyScalar(trial.spread / 100);
        mesh.material.emissive.setHex(
          mesh.name === trial.selected ? 0x9e3708 : 0,
        );
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        bounds.union(
          box.copy(mesh.geometry.boundingBox!).translate(mesh.position),
        );
      }
      bounds.getCenter(center);
      for (const { mesh } of tracks) mesh.position.sub(center);
      bounds.translate(center.negate());
    }
    model.rotation.set(0.43 + pose.pitch, -0.62 + pose.yaw, spin, "ZXY");
    model.updateMatrix();
    box.copy(bounds).applyMatrix4(model.matrix).getSize(size);
    const scale = Math.min(
      w / Math.max(size.x, 0.00001),
      h / Math.max(size.y, 0.00001),
      (Math.max(w, h) * 1.6) / Math.max(size.z, 0.00001),
    );
    pivot.scale.setScalar(scale * 0.98 * (trial?.zoom ?? 1));
    pivot.position.set(x, y, depth);
  }
  return {
    pivot,
    arrange,
    locate(position: [number, number, number]) {
      const p = model.localToWorld(new T.Vector3(...position).add(center));
      return { x: p.x, y: p.y };
    },
    dispose() {
      materials.forEach((m) => m.dispose());
    },
  };
}

// One transparent WebGL pass for every visible node. DOM anchors provide
// the accessible hit zones and exact positions of the corresponding models.
export type BenchView = {
  meshes: Hardware[];
  project: (
    locate: (position: [number, number, number]) => { x: number; y: number },
    width: number,
    height: number,
  ) => void;
};
export function ontologyStage(
  field: HTMLElement,
  renderer: T.WebGLRenderer,
  environment: T.Texture,
  resolve: (key: string) => Hardware[],
  prepare: (camera: T.Camera, fast: boolean, world: T.Scene) => void,
  software: boolean,
  bench?: BenchView,
  travel?: TrialMotion,
) {
  let trial: TrialPose | undefined;
  const canvas = renderer.domElement;
  const world = new T.Scene();
  world.environment = environment;
  world.environmentIntensity = 0.88;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 6000);
  camera.position.z = 3000;
  const keyLight = new T.DirectionalLight(0xfff5e9, 2.45);
  keyLight.position.set(-4, 7, 4);
  const rim = new T.DirectionalLight(0xd5eeff, 1.9);
  rim.position.set(3, 2, -4);
  world.add(keyLight, rim, new T.HemisphereLight(0xfffdfa, 0x98adba, 0.55));
  const models = new Map<string, ReturnType<typeof instance>>();
  const holder = field.querySelector<HTMLElement>("[data-viewport]")!;
  holder.append(canvas);
  let frame = 0,
    settle = 0,
    disposed = false;
  let pose: ViewPose = { yaw: 0, pitch: 0 },
    orbit: ViewPose = { yaw: 0, pitch: 0 };
  function paint(fast: boolean) {
    frame = 0;
    const rect = field.getBoundingClientRect();
    if (!rect.width || !rect.height || disposed) return;
    const { width: w, height: h } = rect;
    const density = Math.min(
      fast
        ? software
          ? 0.8
          : 1.3
        : software
          ? 1.4
          : Math.max(1.6, window.devicePixelRatio),
      2.75,
      Math.sqrt(2800000 / (w * h)),
    );
    if (
      canvas.width !== Math.floor(w * density) ||
      canvas.height !== Math.floor(h * density)
    )
      renderer.setDrawingBufferSize(w, h, density);
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
    const visible = new Set<string>();
    for (const anchor of field.querySelectorAll<HTMLElement>("[data-model]")) {
      const k = anchor.dataset.model!;
      const area = anchor.getBoundingClientRect();
      if (!area.width || !area.height) continue;
      let item = models.get(k);
      if (!item) {
        const sources = bench?.meshes ?? resolve(k);
        if (!sources.length) continue;
        item = instance(k, sources, travel);
        world.add(item.pivot);
        models.set(k, item);
      }
      visible.add(k);
      const primary = anchor.hasAttribute("data-primary");
      const depth = primary ? 350 : 100 * Number(anchor.dataset.depth ?? 0);
      item.arrange(
        area.left + area.width / 2 - rect.left - w / 2,
        rect.top + h / 2 - area.top - area.height / 2,
        area.width,
        area.height,
        primary ? pose : orbit,
        depth,
        trial,
      );
      bench?.project(item.locate, w, h);
      anchor.dataset.rendered = "true";
    }
    for (const [k, m] of models)
      if (!visible.has(k)) {
        world.remove(m.pivot);
        m.dispose();
        models.delete(k);
      }
    prepare(camera, fast, world);
    renderer.render(world, camera);
    canvas.dataset.models = Array.from(visible).join(" ");
    if (trial && travel) {
      canvas.dataset.trialSpread = String(trial.spread);
      canvas.dataset.trialParts = [
        ...new Set(Array.from(travel.keys(), (m) => m.name)),
      ].join(" ");
    }
  }
  function refresh() {
    if (disposed) return;
    if (!frame) frame = requestAnimationFrame(() => paint(false));
  }
  const observer = new ResizeObserver(refresh);
  observer.observe(field);
  return {
    pick(x: number, y: number) {
      if (!travel || !trial || disposed) return;
      const rect = field.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (x - rect.left)) / rect.width - 1,
          1 - (2 * (y - rect.top)) / rect.height,
        ),
        camera,
      );
      return ray.intersectObjects(
        [...models.values()].map((m) => m.pivot),
        true,
      )[0]?.object.name;
    },
    update(
      central: ViewPose,
      outer: ViewPose,
      dragging: boolean,
      inspection?: TrialPose,
    ) {
      trial = inspection;
      pose = central;
      orbit = outer;
      clearTimeout(settle);
      if (dragging) {
        if (!frame) frame = requestAnimationFrame(() => paint(true));
        settle = window.setTimeout(refresh, 125);
      } else refresh();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      observer.disconnect();
      models.forEach((m) => m.dispose());
      models.clear();
      delete canvas.dataset.models;
      delete canvas.dataset.trialSpread;
      delete canvas.dataset.trialParts;
      world.clear();
    },
  };
}
