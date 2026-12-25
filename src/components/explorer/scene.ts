import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { makeTruck } from "./model";
import styles from "./explorer.module.css";
import { makePump } from "./pumpModel";
import { outlets, type PumpId } from "./pumpParts";
import type { Part } from "./parts";
export function scene(
  host: HTMLDivElement,
  choose: (p: Part) => void,
  pickPump: (id: PumpId) => void,
) {
  const items = makeTruck();
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  const canvas = renderer.domElement;
  host.append(canvas);
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.56;
  controls.maxZoom = 7;
  controls.enablePan = false;
  const light = new T.DirectionalLight(0xfff4df, 2.12);
  light.position.set(-4, 8, 3);
  const rim = new T.DirectionalLight(0xe1f5ff, 1.6);
  rim.position.set(4, 2, -4);
  world.add(light, rim, new T.HemisphereLight(0xffffff, 0xa5acba, 1.65));
  items.forEach(({ mesh }) => world.add(mesh));
  const pump = makePump();
  world.add(pump.root);
  const grid = new T.GridHelper(15, 30, 0x939f9b, 0xbec9c6);
  grid.material.transparent = true;
  grid.material.opacity = 0.43;
  world.add(grid);
  const shade = document.createElement("canvas");
  shade.width = shade.height = 128;
  const ctx = shade.getContext("2d")!,
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#17282c92");
  gradient.addColorStop(0.61, "#17282c55");
  gradient.addColorStop(1, "#17282c00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(shade);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(7, 3.55),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  world.add(shadow);
  let selected: Part | null = null,
    amount = 0,
    solo = false;
  let focus: PumpId | null = null;
  const bounds = new T.Box3();
  const tags = outlets.map(({ label }) => {
    const tag = document.createElement("span");
    tag.className = styles.port;
    tag.textContent = label;
    tag.hidden = true;
    host.append(tag);
    return tag;
  });
  const outletFace = () => focus === "head" || focus === "delivery";
  const pumpView = () => solo && selected === "pump";
  function draw() {
    renderer.render(world, camera);
    // Position letters outside the port circle. Hide on edge/reverse views
    // to avoid ambiguous or mirrored site identification.
    const readable =
      outletFace() && camera.getWorldDirection(new T.Vector3()).x < -0.72;
    tags.forEach((tag, i) => {
      tag.hidden = !readable;
      if (!readable) return;
      const { y, z } = outlets[i];
      const end =
        focus === "head" ? 1.58 + 2.52 * amount : 2.11 + 4.48 * amount;
      const p = new T.Vector3(end, y * 1.56, z * 1.56).project(camera);
      tag.style.left = (1 + p.x) * 50 + "%";
      tag.style.top = (1 - p.y) * 50 + "%";
    });
  }
  function fit() {
    const aspect =
      Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight);
    const current = solo && selected ? items.get(selected) : null;
    const extent = current
      ? current.size * (1.75 + amount * 0.92)
      : 6.65 + amount * 2.75;
    const height = focus
      ? (bounds.getSize(new T.Vector3()).length() * 1.23) / Math.min(1, aspect)
      : pumpView()
        ? Math.max(4.65 + 3.93 * amount, (4.92 + 8.59 * amount) / aspect)
        : Math.max(
            current ? extent * 0.83 : 4.48 + amount * 2.12,
            extent / aspect,
          );
    camera.left = (-height * aspect) / 2;
    camera.right = -camera.left;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    const next = focus
      ? bounds.getCenter(new T.Vector3())
      : pumpView()
        ? new T.Vector3(-0.13 - 0.205 * amount, 0.548 + 0.38 * amount, 0)
        : current
          ? current.center
          : new T.Vector3(-0.22 * amount, 0.98 + 0.568 * amount, 0);
    camera.position.add(next).sub(controls.target);
    controls.target.copy(next);
    controls.update();
    draw();
  }
  function reset() {
    camera.zoom = 1;
    camera.position
      .copy(controls.target)
      .add(
        outletFace()
          ? new T.Vector3(12, 0, 0)
          : pumpView()
            ? new T.Vector3(6.55, 4.8, 10)
            : new T.Vector3(-6.7, 4.26, 9),
      );
    fit();
  }
  function update(
    id: Part | null,
    percent: number,
    isolate: boolean,
    component: PumpId | null,
    closeup: boolean,
  ) {
    const wasFocus = focus;
    const wasPump = pumpView();
    if (solo !== isolate || (isolate && selected !== id)) camera.zoom = 1;
    selected = id;
    amount = percent / 100;
    solo = isolate && !!id;
    for (const [key, { mesh, offset }] of items) {
      mesh.visible = !solo || id === key;
      mesh.morphTargetInfluences![0] = solo ? amount : 0;
      mesh.position.copy(offset).multiplyScalar(solo ? 0 : amount);
      mesh.material.emissive.setHex(id === key && !solo ? 0xdb590e : 0);
    }
    pump.root.visible = !solo || id === "pump";
    focus = closeup && pumpView() ? component : null;
    pump.update(pumpView(), amount, id === "pump", component, focus);
    if (focus) {
      bounds.makeEmpty();
      for (const { mesh } of pump.tracks)
        if (mesh.visible) bounds.expandByObject(mesh);
    }
    grid.visible = shadow.visible = !solo;
    grid.position.y = -0.59 * amount - 0.017;
    shadow.position.y = grid.position.y + 0.012;
    if (wasPump !== pumpView() || wasFocus !== focus) reset();
    else fit();
  }
  const ray = new T.Raycaster();
  let x = 0,
    y = 0;
  function hit(e: PointerEvent) {
    const a = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - a.left)) / a.width - 1,
        1 - (2 * (e.clientY - a.top)) / a.height,
      ),
      camera,
    );
    const visible = Array.from(items.values())
      .map((i) => i.mesh)
      .filter((m) => m.visible);
    if (pump.root.visible)
      visible.push(...pump.tracks.map((t) => t.mesh).filter((m) => m.visible));
    return ray.intersectObjects(visible, false)[0]?.object;
  }
  canvas.onpointerdown = (e) => {
    x = e.clientX;
    y = e.clientY;
  };
  canvas.onpointerup = (e) => {
    if (Math.hypot(e.clientX - x, e.clientY - y) < 5) {
      const p = hit(e);
      if (!p) return;
      if (p.parent === pump.root) {
        if (pumpView()) pickPump(p.name as PumpId);
        else choose("pump");
      } else choose(p.name as Part);
    }
  };
  canvas.onpointermove = (e) => {
    canvas.style.cursor = e.buttons ? "grabbing" : hit(e) ? "pointer" : "grab";
  };
  const observer = new ResizeObserver(() => {
    renderer.setSize(host.clientWidth, host.clientHeight);
    fit();
  });
  controls.addEventListener("change", draw);
  observer.observe(host);
  reset();
  return {
    update,
    reset,
    zoom: (factor: number) => {
      camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 0.56, 7);
      fit();
    },
    dispose: () => {
      observer.disconnect();
      controls.dispose();
      items.forEach(({ mesh }) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      pump.dispose();
      grid.dispose();
      map.dispose();
      shadow.material.dispose();
      shadow.geometry.dispose();
      renderer.dispose();
      canvas.remove();
      tags.forEach((tag) => tag.remove());
    },
  };
}
