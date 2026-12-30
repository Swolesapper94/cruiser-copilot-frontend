import * as T from "three";
import type { Part } from "./parts";
import styles from "./truck.module.css";

export type Bay = { open: boolean; row: boolean; cylinder: number };
export const underHood = [
  "ventilation",
  "airBox",
  "throttle",
  "injectors",
  "pump",
  "filter",
  "radiator",
  "turbo",
  "engine",
  "bottom",
  "timing",
  "oil",
  "valvetrain",
  "pipes",
  "glow",
  "preheat",
  "battery",
  "changeover",
  "distribution",
  "compressor",
  "starter",
  "alternator",
];

// Labels share the canvas hit rule. An averaged centre can lie inside another
// part, so probe the individual rigid batches and never promote a hidden hit.
export function bayLabels(
  host: HTMLElement,
  choose: (id: Part, n?: number) => void,
) {
  const tags = new Map<string, HTMLElement>();
  const ray = new T.Raycaster();
  const point = new T.Vector3();
  const screen = new T.Vector2();
  let sites: { id: Part; cylinder: number; objects: T.Mesh[]; box: T.Box3 }[] =
    [];
  let visible: { m: T.Mesh; bounds: T.Box3 }[] = [];
  // The full body has many triangles and large overlapping bounding spheres.
  // Exclude AABBs behind the requested surface before doing triangle tests.
  function nearest(target: T.Mesh[], direction: T.Raycaster) {
    const hits = direction.intersectObjects(target, false);
    const first = hits[0];
    if (!first) return false;
    const point = new T.Vector3();
    return !visible.some(({ m, bounds }) => {
      if (target.includes(m) || !direction.ray.intersectsBox(bounds))
        return false;
      if (
        !bounds.containsPoint(direction.ray.origin) &&
        direction.ray.intersectBox(bounds, point) &&
        point.distanceTo(direction.ray.origin) > first.distance
      )
        return false;
      return direction.intersectObject(m, false)[0]?.distance < first.distance;
    });
  }
  let mode: Bay | undefined;

  function bind(
    bay: Bay | undefined,
    meshes: T.Mesh[],
    assembly: (m: T.Mesh) => Part,
  ) {
    mode = bay;
    for (const node of tags.values()) node.hidden = true;
    sites = [];
    if (!bay) return;
    visible = meshes
      .filter((m) => m.visible)
      .map((m) => ({ m, bounds: new T.Box3().setFromObject(m) }));
    const groups: Part[] = !bay.open
      ? ["bonnet"]
      : bay.row
        ? ["injectors"]
        : ["injectors", "filter", "radiator", "pump"];
    for (const id of groups) {
      const group = visible.map((v) => v.m).filter((m) => assembly(m) === id);
      for (const cylinder of bay.row ? [1, 2, 3, 4, 5, 6] : [0]) {
        const objects = group.filter(
          (m) => !cylinder || m.userData.cylinder === cylinder,
        );
        const box = new T.Box3();
        objects.forEach((m) => box.expandByObject(m));
        if (!box.isEmpty()) sites.push({ id, cylinder, objects, box });
      }
    }
  }

  function paint(camera: T.Camera, fast: boolean) {
    if (!mode) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    for (const site of sites) {
      const { id, cylinder, objects, box } = site;
      const key = id + cylinder;
      let tag = tags.get(key);
      if (!tag) {
        tag = document.createElement("div");
        tag.className = styles.anchor;
        tag.dataset.site = id;
        if (cylinder) tag.dataset.cylinder = String(cylinder);
        const button = document.createElement("button");
        const title = cylinder
          ? "C" + cylinder
          : id === "bonnet"
            ? "Hood"
            : id === "filter"
              ? "Fuel filter"
              : id === "pump"
                ? "Injection pump"
                : id === "radiator"
                  ? "Radiator"
                  : "Injectors";
        button.textContent = title;
        button.setAttribute(
          "aria-label",
          cylinder ? "Select holder " + title : "Locate " + title + " in 3D",
        );
        button.onclick = () => choose(id, cylinder);
        tag.append(document.createElement("i"), button);
        host.append(tag);
        tags.set(key, tag);
      }
      tag.hidden = true;
      if (fast) continue;
      // Start at the assembly centre, then try the visible faces of a few
      // sub-mesh bounds. The same first intersection must own the site.
      const batches = Math.min(objects.length, 8);
      // The line union can obscure a holder's centre. Also try the two
      // shoulders and crown, still requiring the nearest hit to be its own.
      const probes = batches + (cylinder ? 3 : 0);
      for (let i = -1; i < probes; i++) {
        const bounds = i < 0 || i >= batches ? box : new T.Box3().setFromObject(objects[i]);
        bounds.getCenter(point);
        if (i >= batches) {
          const offset = [-0.28, 0.28, 0][i - batches];
          point.x += offset * (box.max.x - box.min.x);
          point.y = T.MathUtils.lerp(box.min.y, box.max.y, 0.85);
          point.z = T.MathUtils.lerp(box.min.z, box.max.z, 0.8);
        } else if (i % 2 === 0)
          point.y = T.MathUtils.lerp(point.y, bounds.max.y, 0.65);
        point.project(camera);
        if (
          Math.abs(point.x) > 0.97 ||
          Math.abs(point.y) > 0.95 ||
          Math.abs(point.z) > 1
        )
          continue;
        ray.setFromCamera(screen.set(point.x, point.y), camera);
        if (!nearest(objects, ray)) continue;
        const x = ((point.x + 1) * w) / 2,
          y = ((1 - point.y) * h) / 2;
        const top = cylinder
          ? !!(cylinder % 2)
          : id === "injectors" || id === "filter" || id === "bonnet";
        const left = id === "injectors" || id === "radiator" || id === "bonnet";
        const pad = w < 540 ? 64 : 93;
        const dx = cylinder
          ? T.MathUtils.clamp(x, 23, w - 23) - x
          : (left ? pad : w - pad) - x;
        const dy =
          (top ? Math.min(h * 0.14, 52) : h - Math.min(h * 0.15, 55)) - y;
        tag.style.left = x + "px";
        tag.style.top = y + "px";
        tag.style.setProperty("--dx", dx + "px");
        tag.style.setProperty("--dy", dy + "px");
        tag.style.setProperty("--length", Math.hypot(dx, dy) + "px");
        tag.style.setProperty("--angle", Math.atan2(dy, dx) + "rad");
        tag
          .querySelector("button")!
          .setAttribute(
            "aria-pressed",
            String(!!cylinder && cylinder === mode.cylinder),
          );
        tag.hidden = false;
        break;
      }
    }
  }
  return { bind, paint, dispose: () => tags.forEach((tag) => tag.remove()) };
}
