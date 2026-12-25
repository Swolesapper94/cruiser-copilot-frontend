import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { available, requirements, restriction, type Profile } from "./fuelBook";
import { makeTruck } from "./model";
import styles from "./explorer.module.css";
import { makePump } from "./pumpModel";
import { outlets, type PumpId } from "./pumpParts";
import { systems, partDetail } from "./graph";
import type { Part } from "./parts";
export function scene(
  host: HTMLDivElement,
  choose: (p: Part) => void,
  pickComponent: (id: string) => void,
) {
  const items = makeTruck();
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });

  const canvas = renderer.domElement;
  host.append(canvas);
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.56;
  controls.maxZoom = 12;
  controls.enablePan = true;
  controls.zoomToCursor = true;
  const light = new T.DirectionalLight(0xfff4df, 2.12);
  light.position.set(-4, 8, 3);
  const rim = new T.DirectionalLight(0xe1f5ff, 1.6);
  rim.position.set(4, 2, -4);
  world.add(light, rim, new T.HemisphereLight(0xffffff, 0xa5acba, 1.65));
  const truckTracks = [...items.values()].flatMap((a) => a.tracks);
  for (const t of truckTracks) world.add(t.mesh);
  const pump = makePump();
  world.add(pump.root);
  const guide = new T.Line(
    new T.BufferGeometry().setFromPoints([
      new T.Vector3(-5.8, 0, 0),
      new T.Vector3(4.2, 0, 0),
    ]),
    new T.LineDashedMaterial({
      color: 0x72918b,
      dashSize: 0.068,
      gapSize: 0.048,
      transparent: true,
      opacity: 0.64,
    }),
  );
  guide.computeLineDistances();
  world.add(guide);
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
  let focus: string | null = null,
    active: string | null = null;
  let showLabels = false;
  const tooltip = document.createElement("span");
  tooltip.className = styles.tip;
  tooltip.hidden = true;
  host.append(tooltip);
  const labels: HTMLButtonElement[] = [];
  let markers: { point: T.Vector3; id: string; title: string }[] = [];
  function buildLabels() {
    const groups = new Map<string, T.Box3>();
    const include = (id: string, mesh: T.Mesh) => {
      if (!mesh.visible) return;
      if (!groups.has(id)) groups.set(id, new T.Box3());
      groups.get(id)!.expandByObject(mesh);
    };
    if (showLabels && !focus) {
      for (const { mesh } of truckTracks)
        include(solo ? mesh.name : mesh.userData.assembly, mesh);
      if (pump.root.visible)
        for (const { mesh, id } of pump.tracks)
          include(solo ? id : "pump", mesh);
    }
    const order =
      solo && selected
        ? systems[selected].parts.map((p) => p.id)
        : Object.keys(systems);
    markers = Array.from(groups, ([id, box]) => ({
      id,
      point: box.getCenter(new T.Vector3()),
      title:
        solo && selected
          ? partDetail(selected, id)!.name
          : systems[id as Part].name,
    })).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    while (labels.length < markers.length) {
      const tag = document.createElement("button");
      tag.className = styles.pin;
      tag.type = "button";
      tag.onpointerdown = (e) => e.stopPropagation();
      labels.push(tag);
      host.append(tag);
    }
    labels.forEach((tag, i) => {
      const m = markers[i];
      tag.hidden = !m;
      if (!m) return;
      tag.title = m.title;
      tag.setAttribute("aria-label", "Locate " + m.title);
      tag.setAttribute(
        "aria-pressed",
        String((solo ? active : selected) === m.id),
      );
      tag.textContent = String(order.indexOf(m.id) + 1).padStart(2, "0");
      tag.onclick = () => (solo ? pickComponent(m.id) : choose(m.id as Part));
    });
  }

  const tags = outlets.map(({ label }) => {
    const tag = document.createElement("span");
    tag.className = styles.port;
    tag.textContent = label;
    tag.hidden = true;
    host.append(tag);
    return tag;
  });
  const outletFace = () =>
    pumpView() && (focus === "head" || focus === "delivery");
  const pumpView = () => solo && selected === "pump";
  function draw() {
    renderer.render(world, camera);
    const placed: { x: number; y: number }[] = [];
    markers.forEach((m, i) => {
      const tag = labels[i],
        p = m.point.clone().project(camera);
      const x = ((p.x + 1) * host.clientWidth) / 2;
      const anchor = ((1 - p.y) * host.clientHeight) / 2;
      let y =
        anchor + (i % 2 === 0 ? -1 : 1) * (host.clientHeight < 330 ? 27 : 42);
      for (
        let j = 0;
        j < 12 &&
        placed.some((a) => Math.abs(a.x - x) < 27 && Math.abs(a.y - y) < 26);
        j++
      )
        y += (j % 2 === 0 ? -1 : 1) * (j + 1) * 27;
      y = Math.max(14, Math.min(host.clientHeight - 14, y));
      tag.style.setProperty("--length", Math.abs(y - anchor) + "px");
      tag.style.setProperty("--bearing", y < anchor ? "0deg" : "180deg");
      placed.push({ x, y });
      tag.style.left = x + "px";
      tag.style.top = y + "px";
    });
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
  const shown: T.Mesh[] = [];
  // Fit the transformed corners of each visible rigid part, not the outer
  // world box. Long thin stacks otherwise shrink to a fraction of the stage.
  function fit() {
    if (!shown.length) return;
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    const aspect = w / h;
    camera.updateMatrixWorld();
    const projection = new T.Box3();
    const matrix = new T.Matrix4();
    const box = new T.Box3();
    for (const mesh of shown) {
      mesh.updateWorldMatrix(true, false);
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      matrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
      projection.union(
        box.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix),
      );
    }
    const size = projection.getSize(new T.Vector3());
    const center = projection.getCenter(new T.Vector3());
    center.applyMatrix4(camera.matrixWorld);
    const height = Math.max(size.y, size.x / aspect) * (solo ? 1.23 : 1.14);
    camera.left = (-height * aspect) / 2;
    camera.right = -camera.left;
    camera.top = height / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    const direction = camera.getWorldDirection(new T.Vector3());
    camera.position.copy(center).addScaledVector(direction, -14);
    controls.target.copy(center);
    controls.update();
    draw();
  }
  function reset() {
    camera.zoom = 1;
    const direction = outletFace()
      ? new T.Vector3(12, 0, 0)
      : pumpView()
        ? new T.Vector3(6.55, 4.8, 10)
        : solo && selected === "injectors"
          ? new T.Vector3(-9, 8, 10)
          : solo && (selected === "wheels" || selected === "brakes")
            ? new T.Vector3(-12, 4, 4.3)
            : solo && selected === "radiator"
              ? new T.Vector3(5.4, 3, 11)
              : solo && (selected === "starter" || selected === "alternator")
                ? new T.Vector3(4.9, 4, 10)
                : solo && selected === "turbo"
                  ? new T.Vector3(-5.4, 5, 10)
                  : new T.Vector3(-6.7, 4.26, 9);
    camera.position.copy(controls.target).add(direction);
    camera.lookAt(controls.target);
    fit();
  }
  function update(
    id: Part | null,
    percent: number,
    isolate: boolean,
    component: string | null,
    closeup: boolean,
    profile: Profile = {},
  ) {
    const changed = solo !== isolate || (isolate && selected !== id);
    const wasFocus = focus;
    selected = id;
    solo = isolate && !!id;
    active = solo ? component : null;
    focus = closeup ? active : null;
    amount = percent / 100;
    tooltip.hidden = true;
    shown.length = 0;
    for (const [key, { tracks, offset }] of items) {
      for (const { mesh, travel, view } of tracks) {
        const node = key + "." + mesh.name;
        mesh.visible =
          available(profile, node) &&
          (solo
            ? key === id && view !== "truck" && (!focus || mesh.name === focus)
            : view !== "detail" &&
              !restriction(profile, requirements(node)).pending);
        if (!mesh.visible) continue;
        shown.push(mesh);
        mesh.position.copy(solo ? travel : offset).multiplyScalar(amount);
        const highlight = solo ? mesh.name === active && !focus : key === id;
        mesh.material.emissive.setHex(highlight ? 0xb74806 : 0);
      }
    }
    pump.root.visible = !solo || id === "pump";
    pump.update(
      pumpView(),
      amount,
      id === "pump",
      pumpView() ? (active as PumpId) : null,
      pumpView() ? (focus as PumpId) : null,
    );
    if (pump.root.visible)
      for (const t of pump.tracks) if (t.mesh.visible) shown.push(t.mesh);
    guide.visible = solo && selected === "injectors" && !focus && amount > 0.1;
    guide.scale.x = 0.32 + 0.68 * amount;
    grid.visible = shadow.visible = !solo;
    grid.position.y = -0.59 * amount - 0.017;
    shadow.position.y = grid.position.y + 0.012;
    buildLabels();
    if (changed || wasFocus !== focus) reset();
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
    return ray.intersectObjects(shown, false)[0]?.object;
  }
  const assemblyOf = (p: T.Object3D): Part =>
    p.parent === pump.root ? "pump" : p.userData.assembly;
  canvas.onpointerdown = (e) => {
    x = e.clientX;
    y = e.clientY;
    tooltip.hidden = true;
  };
  canvas.onpointerup = (e) => {
    if (Math.hypot(e.clientX - x, e.clientY - y) >= 5 || e.button !== 0) return;
    const p = hit(e);
    if (p) {
      if (solo) pickComponent(p.name);
      else choose(assemblyOf(p));
    }
  };
  canvas.onpointerleave = () => {
    tooltip.hidden = true;
  };
  canvas.onpointermove = (e) => {
    if (e.buttons || e.pointerType === "touch") {
      tooltip.hidden = true;
      return;
    }
    const p = hit(e);
    canvas.style.cursor = p ? "pointer" : "grab";
    tooltip.hidden = !p;
    if (!p) return;
    const id = assemblyOf(p);
    tooltip.textContent = solo
      ? (partDetail(id, p.name)?.name ?? p.name)
      : systems[id].name;
    tooltip.style.left =
      Math.max(
        2,
        Math.min(e.offsetX + 14, host.clientWidth - tooltip.offsetWidth - 5),
      ) + "px";
    tooltip.style.top = Math.max(4, e.offsetY - 38) + "px";
  };
  function resize() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    const density = Math.min(
      Math.max(devicePixelRatio, 1.55),
      2.5,
      Math.sqrt(2400000 / (w * h)),
    );
    renderer.setDrawingBufferSize(w, h, density);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    fit();
  }
  function save() {
    // Temporarily supersample the current camera, without changing the
    // interactive canvas's CSS dimensions or requiring a second GL context.
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    const ratio = Math.min(3200 / Math.max(w, h), Math.sqrt(7500000 / (w * h)));
    const previousDensity = renderer.getPixelRatio();
    const name = ["lc80", selected, active].filter(Boolean).join("-") + ".png";
    try {
      renderer.setDrawingBufferSize(w, h, ratio);
      renderer.setClearColor(0xedf2ef, 1);
      draw();
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      });
    } finally {
      renderer.setClearColor(0, 0);
      renderer.setDrawingBufferSize(w, h, previousDensity);
      draw();
    }
  }
  const observer = new ResizeObserver(resize);
  controls.addEventListener("change", draw);
  observer.observe(host);
  resize();
  reset();
  return {
    save,
    labels(value: boolean) {
      showLabels = value;
      buildLabels();
      draw();
    },
    update,
    reset,
    zoom: (factor: number) => {
      camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 0.56, 12);
      camera.updateProjectionMatrix();
      draw();
    },
    dispose: () => {
      observer.disconnect();
      controls.dispose();
      tooltip.remove();
      labels.forEach((t) => t.remove());
      truckTracks.forEach(({ mesh }) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      pump.dispose();
      guide.geometry.dispose();
      guide.material.dispose();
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
