import { motionBudget } from "./renderBudget";
import { frontSeam, middleSeam, hoodPivotX, cargoPivotX } from "./bodyProfile";
import { buildLayer, type Preview } from "./buildStage";
import type { Slot } from "./buildChoices";
import { closedProfile } from "./assemblyExample";
import { motionDetail } from "./motionDetail";
import { moveBetween, takePose } from "./viewMotion";
import {frontSku} from "./intercooler";
import {kitModel,type MountPreview} from "./kitModel";
import { engineStage, installedPump, cues } from "./engineStage";
import { firing, turboAt } from "./engineCycle";
import { chambers } from "./chambers";
import { turboSection } from "./turboSection";
import { mechanism, exposedPart } from "./kinematics";
import type { Layout, Point, Route } from "./motion";
import { diagnosticOverlay, type DiagnosticView } from "./diagnosticOverlay";
import {
  describePanel,
  openingFor,
  viewDirection,
  panelTravel,
  type PanelPick,
  type ExteriorKit,
  touringKit,
} from "./exteriorPanels";
import { installedTurboY, padOrigin } from "./crossover";
import { bayLabels, underHood, type Bay } from "./bay";
import { fitBody, fitPipe, installed } from "./fitBody";
import {
  bodies,
  defaultBody,
  type BodyKey,
  type Elevation,
} from "./dimensions";
import { alignElevation, drawDimensions } from "./elevation";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  coachSystem,
  bodySystem,
  available,
  requirements,
  restriction,
  type Profile,
} from "./fuelBook";
import { contactShading } from "./occlusion";
import { contactMap, studioEnvironment } from "./studio";
import { detailBuilders, makeTruck, type Track } from "./model";
import { makeInjector } from "./injectorModel";
import styles from "./explorer.module.css";
import { driveStage } from "./driveStage";
import { pumpTiming } from "./pumpTiming";
import { makePump } from "./pumpModel";
import { outlets, type PumpId } from "./pumpParts";
import { lesson } from "./training";
import type { FuelBook } from "./fuelBook";
import {
  componentMeshes,
  ontologyStage,
  type BenchView,
  type TrialMotion,
} from "./ontologyStage";
import { destination, systems, partDetail } from "./graph";
import type { Part } from "./parts";
export function scene(
  host: HTMLDivElement,
  choose: (p: Part, cylinder?: number, component?: string) => void,
  pickComponent: (id: string, visualStation?: number) => void,
  pickSurface?: (item: PanelPick) => void,
  menu?: (part: Part, id: string) => void,
  compact = false,
) {
  const items = makeTruck(false);
  let diagnosis: DiagnosticView | undefined;
  let overlay: ReturnType<typeof diagnosticOverlay> | undefined;
  let reference: BodyKey = defaultBody;
  let elevation: Elevation | undefined;
  let picked: PanelPick | undefined;
  let panelTravelRatio = 0;
  let openPanel: ReturnType<typeof openingFor>;
  let imperial = false;
  let preview: Preview | undefined;
  let buildPick: ((key:Slot,label:string)=>void) | undefined;
  let equipment: ReturnType<typeof buildLayer> | undefined;
  const previewing = () => !!preview && !solo && !elevation && !diagnosis && !amount && !mount;
  const splitView = () => previewing() && !!preview?.compare;
  let comparisonCamera: T.PerspectiveCamera | undefined;
  let appliedProfile: Profile = {};
  let inside = false;
  let cabinView: "RHD" | "LHD" | undefined;
  let exterior = { touring: false, kit: touringKit };
  let network: { dispose: () => void } | undefined;
  let trainingBook: FuelBook | undefined;
  let fromTap = false;
  const rulers = document.createElement("canvas");
  rulers.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  rulers.setAttribute("aria-hidden", "true");
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });

  let bay: Bay | undefined;
  const pins = bayLabels(host, choose);
  const canvas = renderer.domElement;
  host.append(canvas);
  const world = new T.Scene();
  const ortho = new T.OrthographicCamera(-4, 4, 4, -4, 0.01, 100);
  const fieldOfView = 17;
  const slope = Math.tan(T.MathUtils.degToRad(fieldOfView / 2));
  const perspective = new T.PerspectiveCamera(fieldOfView, 1, 0.04, 110);
  // Drawer resizing changes the aspect ratio. Keep the fitted width available
  // without moving the orbit target, changing user zoom or accumulating drift.
  let fittedAspect = 0;
  function framePerspective(aspect: number) {
    perspective.aspect = aspect;
    // Wide lens between the seats, long lens for the exterior and part views.
    const coverage = openPanel === "front" ? 1.49 : openPanel === "rear" ? .99 : .81;
    perspective.fov = inside
      ? T.MathUtils.clamp(2 * T.MathUtils.radToDeg(Math.atan(coverage / aspect)), 54, 114)
      : aspect < fittedAspect
      ? 2 * T.MathUtils.radToDeg(Math.atan(slope * fittedAspect / aspect))
      : fieldOfView;
    perspective.updateProjectionMatrix();
  }
  let camera: T.PerspectiveCamera | T.OrthographicCamera = perspective;
  const controls = new OrbitControls<T.Camera>(camera, canvas);
  const gl = renderer.getContext();
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const software =
    !!debug &&
    /swiftshader|llvmpipe|software/i.test(
      gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
    );
  const motionDensity = motionBudget(software);
  const coarse = software ? motionDetail() : undefined;
  controls.minZoom = 0.56;
  controls.maxZoom = 12;
  controls.enablePan = true;
  controls.zoomToCursor = true;
  const environment = studioEnvironment();
  world.environment = environment;
  world.environmentIntensity = 0.67;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 0.94;
  const light = new T.DirectionalLight(0xfff5eb, 2.15);
  light.position.set(-4, 8, 3);
  // The truck is rigid while orbiting. Reuse the depth map until a part
  // moves. A softer, shallow key reveals recesses in the rack and arches.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  light.castShadow = true;
  const atlas = Math.min(
    software ? 1024 : 2048,
    renderer.capabilities.maxTextureSize,
  );
  light.shadow.mapSize.set(atlas, atlas);
  light.shadow.bias = -0.00018;
  light.shadow.radius = 3;
  const rim = new T.DirectionalLight(0xdce9ff, 1.23);
  rim.position.set(4, 2, -4);
  world.add(light, rim, new T.HemisphereLight(0xffffff, 0x898f97, 0.21));
  const truckTracks = [...items.values()].flatMap((a) => a.tracks);
  for (const { mesh } of truckTracks) {
    world.add(mesh);
    mesh.castShadow = !mesh.material.transparent;
  }
  // Occluded underfloor metals pick up less light from the studio.
  // Restore the full finish as soon as components are separated.
  const surfaceLight = new WeakMap<
    T.Material,
    { color: T.Color; environment: number }
  >();
  const shading = contactShading(renderer, world);
  for (const { mesh } of truckTracks) shading.include(mesh);
  // Keep both expensive injector sections out of the whole-truck build.
  const variants = new Map<boolean, ReturnType<typeof makeInjector>>();
  let section = false;
  let station = 0;
  const loaded = new Set<Part>();
  function loadDetails(id: Part) {
    if (loaded.has(id) || !Object.hasOwn(detailBuilders, id)) return;
    const tracks = detailBuilders[id as keyof typeof detailBuilders]();
    for (const { mesh } of tracks) {
      mesh.visible = false;
      mesh.castShadow = true;
      shading.include(mesh);
      world.add(mesh);
    }
    truckTracks.push(...tracks);
    items.get(id)!.tracks.push(...tracks);
    loaded.add(id);
  }
  function loadInjector(cut: boolean) {
    if (variants.has(cut)) return;
    const parts = makeInjector(cut);
    variants.set(cut, parts);
    for (const { mesh } of parts) {
      mesh.visible = false;
      mesh.userData.section = cut;
      mesh.castShadow = true;
      shading.include(mesh);
      world.add(mesh);
    }
    truckTracks.push(...parts);
    items.get("injectors")!.tracks.push(...parts);
  }
  function pumpLevel(detail: boolean) {
    const model = makePump(detail, false, detail);
    for (const { mesh } of model.tracks) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      shading.include(mesh);
    }
    return model;
  }
  const overview = pumpLevel(false);
  let detailed: ReturnType<typeof makePump> | undefined;
  let pump = overview;
  world.add(pump.root);
  world.add(light.target);
  function shadowBounds() {
    const bounds = new T.Box3();
    for (const mesh of shown) bounds.expandByObject(mesh);
    if (bounds.isEmpty()) return;
    const span = Math.max(
      0.02,
      bounds.getSize(new T.Vector3()).length() * 0.52,
    );
    bounds.getCenter(light.target.position);
    light.position
      .set(-4, 8, 3)
      .normalize()
      .multiplyScalar(2.4 * span)
      .add(light.target.position);
    Object.assign(light.shadow.camera, {
      left: -span,
      right: span,
      top: span,
      bottom: -span,
      near: 0.5 * span,
      far: 4 * span,
    });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.normalBias = (2.55 * span) / atlas;
    renderer.shadowMap.needsUpdate = true;
  }
  const guide = new T.Line(
    new T.BufferGeometry().setFromPoints([
      new T.Vector3(-6.72, 0, 0),
      new T.Vector3(3.77, 0, 0),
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
  const panelGuide = new T.Line(
    new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
    new T.LineDashedMaterial({
      color: 0x58776d,
      dashSize: 0.055,
      gapSize: 0.043,
    }),
  );
  panelGuide.visible = false;
  world.add(panelGuide);
  const grid = new T.GridHelper(15, 30, 0x939f9b, 0xbec9c6);
  grid.material.transparent = true;
  grid.material.opacity = 0.43;
  world.add(grid);
  let map = contactMap(bodies[reference]);
  let buildMap: T.CanvasTexture | undefined;
  let contactKey = "";
  const shadow = new T.Mesh(
    new T.PlaneGeometry(8, 4),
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
  tooltip.setAttribute("role", "tooltip");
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
        if (!bay || bay.open || !underHood.includes(mesh.userData.assembly))
          include(solo ? mesh.name : mesh.userData.assembly, mesh);
      if (engineDetail)
        for (const mesh of engineDetail.meshes) include(mesh.name, mesh);
      if (pump.root.visible && (!bay || bay.open))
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
      const key = solo && selected ? selected + "." + m.id : m.id;
      tag.removeAttribute("title");
      tag.onfocus = tag.onpointerenter = () =>
        displayTip(key, tag.offsetLeft, tag.offsetTop);
      tag.onblur = tag.onpointerleave = () => {
        tooltip.hidden = true;
      };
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
  // Coalesce orbit, resize and state changes into one draw per frame.
  let drive: ReturnType<typeof mechanism> | undefined;
  let engineDetail: ReturnType<typeof installedPump> | undefined;
  let combination: ReturnType<typeof engineStage> | undefined;
  let effects: ReturnType<typeof cues> | undefined;
  let nozzle = 0;
  let engineFrame = turboAt(0);
  let heat: ReturnType<typeof chambers> | undefined;
  let restoreTurbo: (() => void) | undefined;
  let inspection: ReturnType<typeof pumpTiming> | undefined;
  const restoreShell: (() => void)[] = [];
  function releaseStage() {
    restoreShell.splice(0).forEach(restore => restore());
    inspection?.dispose();
    inspection = undefined;
    drive?.reset();
    drive = undefined;
    engineDetail?.dispose();
    engineDetail = undefined;
    combination?.dispose();
    combination = undefined;
    effects?.dispose();
    effects = undefined;
    heat?.dispose();
    heat = undefined;
    restoreTurbo?.();
    restoreTurbo = undefined;
  }
  let phase = 0,
    playing = false;
  let frame = 0;
  let interacting = false;
  let reduced = false;
  let density = 1;
  let settle = 0;
  const prefersQuiet = window.matchMedia("(prefers-reduced-motion: reduce)");
  let movement: ReturnType<typeof moveBetween> | undefined;
  let displayedCamera: typeof camera | undefined;
  let direct = false;
  let pendingFit = false;
  function capture() {
    return takePose(
      [...shown, pump.root, shadow, grid, guide, panelGuide],
      camera, controls.target, amount,
    );
  }
  function settleView(redraw = true) {
    if (!movement) return;
    movement.finish();
    movement = undefined;
    displayedCamera = undefined;
    renderer.shadowMap.needsUpdate = true;
    delete canvas.dataset.moving;
    canvas.dataset.separation = String(Math.round(amount * 100));
    if (pendingFit) {
      pendingFit = false;
      if ((bay || openPanel) && camera === perspective)
        framePerspective(host.clientWidth / Math.max(1, host.clientHeight));
      else fit();
    }
    if (redraw) requestDraw();
  }
  function orbit() {
    if (interacting) {
      settleView();
      reduced = true;
      clearTimeout(settle);
      settle = window.setTimeout(() => {
        reduced = false;
        requestDraw();
      }, 155);
    }
    requestDraw();
  }
  function requestDraw() {
    if (!frame)
      frame = requestAnimationFrame((time) => {
        frame = 0;
        if (network) return;
        if (movement) {
          if (prefersQuiet.matches ||
              !movement.advance(time, host.clientWidth / Math.max(1, host.clientHeight))) {
            settleView(false);
          } else {
            displayedCamera = movement.camera;
            canvas.dataset.separation = String(Math.round(movement.amount * 100));
            renderer.shadowMap.needsUpdate = !software;
            requestDraw();
          }
        }
        const fast =
          !!movement || reduced || (previewing() && !!equipment?.moving()) || (!!(drive || engineDetail || inspection) && playing);
        const pixelRatio = motionDensity(time, fast, density);
        if (renderer.getPixelRatio() !== pixelRatio)
          renderer.setDrawingBufferSize(
            Math.max(1, host.clientWidth),
            Math.max(1, host.clientHeight),
            pixelRatio,
          );
        draw(fast);
      });
  }
  let layer:
    | {
        ids: Set<string>;
        layout: Layout;
        inspect?: (target: string, n: number) => void;
      }
    | undefined;
  function projectLayer() {
    if (!layer || !solo || !selected) return;
    const boxes = new Map<string, T.Box3>();
    for (const mesh of shown) {
      const key = assemblyOf(mesh) + "." + mesh.name;
      if (!layer.ids.has(key) && !markers.length) continue;
      if (!boxes.has(key)) boxes.set(key, new T.Box3());
      boxes.get(key)!.expandByObject(mesh);
    }
    const points = new Map<string, Point>();
    for (const marker of markers)
      boxes.get(selected + "." + marker.id)?.getCenter(marker.point);
    for (const [key, box] of boxes) {
      if (!layer.ids.has(key)) continue;
      const p = box.getCenter(new T.Vector3()).project(camera);
      points.set(key, {
        x: ((p.x + 1) * host.clientWidth) / 2,
        y: ((1 - p.y) * host.clientHeight) / 2,
      });
    }
    layer.layout(points);
  }
  // A comparison uses the same orbit and scene twice. The projection copy
  // fits a half viewport without disturbing the user's zoom or target.
  function drawBuild(view:typeof camera) {
    const w=host.clientWidth,h=host.clientHeight;
    if(!equipment || !w || !h)return;
    const moving=equipment.advance(performance.now()) || !!movement || reduced;
    const render = (camera:typeof view)=>{
      if(software && (moving || splitView()) && coarse) coarse.render(world,()=>renderer.render(world,camera));
      else renderer.render(world,camera);
    };
    const split=splitView() && view instanceof T.PerspectiveCamera;
    const stacked=w<715, ww=split&&!stacked?w/2:w, hh=split&&stacked?h/2:h;
    let lens=view;
    if(split){
      comparisonCamera=view.clone();
      comparisonCamera.aspect=ww/hh;
      comparisonCamera.zoom*=stacked?.85:.5;
      comparisonCamera.updateProjectionMatrix();
      lens=comparisonCamera;
      renderer.setScissorTest(true);
      renderer.setViewport(0,h-hh,ww,hh);
      renderer.setScissor(0,h-hh,ww,hh);
      renderer.shadowMap.needsUpdate=!software;
      render(lens);
      renderer.setViewport(w-ww,0,ww,hh);
      renderer.setScissor(w-ww,0,ww,hh);
    }
    try{
      equipment.withBuild(()=>{
        const {width, outset} = equipment!.footprint();
        const key = [reference, width, outset].join("/");
        if (!moving && key !== contactKey) {
          buildMap?.dispose();
          buildMap = contactMap(bodies[reference], width, outset);
          contactKey = key;
        }
        if (buildMap && key === contactKey) shadow.material.map = buildMap;
        renderer.shadowMap.needsUpdate=!software;
        render(lens);
      });
    }finally{
      shadow.material.map = map;
      if(split){
        renderer.setScissorTest(false);
        renderer.setViewport(0,0,w,h);
      }
    }
  }
  function draw(fast = false) {
    if (network) return;
    if (drive || engineDetail) {
      engineDetail?.set(phase, engineFrame);
      const station = nozzle || firing[Math.round(phase) % firing.length];
      drive?.set(phase, station, engineFrame);
      heat?.set(phase, engineFrame);
      combination?.set(phase, engineFrame);
      effects?.set(phase, station, engineFrame);
      if (!fast || !software) renderer.shadowMap.needsUpdate = true;
    }
    if (inspection) renderer.shadowMap.needsUpdate = true;
    const view = displayedCamera ?? camera;
    if (mount) {
      followHood?.();
      for (const tintMesh of highlights.children) {
        const source = tintMesh.userData.source as T.Mesh;
        source.updateWorldMatrix(true,false);
        tintMesh.matrix.copy(source.matrixWorld);
        tintMesh.matrixWorldNeedsUpdate=true;
      }
    }
    // Build accessories change the depth buffer and comparison uses two
    // projections. Never shade them against the unmodified truck's depth.
    shading.prepare(view, fast || (previewing() && !!equipment?.modified()));
    if (previewing() && equipment?.modified()) drawBuild(view);
    else if (coarse && fast && (!solo || movement?.large))
      coarse.render(world, () => renderer.render(world, view));
    else if(cue) guidedDraw(view);
    else renderer.render(world, view);
    projection();
    if(!splitView()){
      if(previewing() && equipment?.modified())
        equipment.withBuild(()=>pins.paint(view,fast));
      else pins.paint(view,fast);
    }
    for (const tag of labels) tag.style.visibility = movement || splitView() ? "hidden" : "";
    if (movement || splitView()) {
      for (const tag of tags) tag.hidden = true;
      return;
    }
    if (layer) projectLayer();
    if (diagnosis) overlay?.paint(diagnosis, renderer, world, camera);
    if (elevation)
      drawDimensions(
        rulers,
        ortho,
        bodies[reference],
        elevation,
        host.clientWidth,
        host.clientHeight,
        2, imperial,
      );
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
  let cue: {assembly:string; id:string|null; started:number; onDismiss?:()=>void}|undefined;
  function dismissCue() {
    if (!cue) return;
    const {onDismiss} = cue;
    cue = undefined;
    onDismiss?.();
    requestDraw();
  }
  const cueColor=new T.Color(0x00b6a0);
  // Apply a temporary emissive tint only for this render. Shared materials
  // must retain their normal selection and animation colors afterwards.
  function guidedDraw(view:typeof camera){
    if(!cue || cue.assembly!==selected || !solo || (cue.id && cue.id!==active)) {
      renderer.render(world,view);
      return;
    }
    const elapsed = performance.now()-cue.started;
    const pulse=!prefersQuiet.matches && elapsed<2400;
    const strength = pulse ? 1.15-.65*Math.cos(elapsed*Math.PI/400) : .92;
    const restore=new Map<T.Color,T.Color>();
    try{
      for(const m of shown) {
        if(cue.id && m.name!==cue.id && !(selected==="pump" && pump.tracks.some(t=>t.id===cue?.id && t.mesh===m))) continue;
        for(const material of Array.isArray(m.material)?m.material:[m.material]){
          if(!(material instanceof T.MeshStandardMaterial)|| restore.has(material.emissive))continue;
          restore.set(material.emissive,material.emissive.clone());
          material.emissive.copy(cueColor).multiplyScalar(strength);
        }
      }
      renderer.render(world,view);
      if(pulse && restore.size) requestDraw();
    }finally{
      restore.forEach((color,key)=>key.copy(color));
    }
  }
  // Reuse only visible model surfaces. No new kit, pick targets, bounds
  // or camera changes. The tint is a clearance review, not a fit check.
  const tint = new T.MeshBasicMaterial({
    transparent: true, opacity: 0.24, depthTest: false, depthWrite: false,
    toneMapped: false,
  });
  const highlights = new T.Group();
  world.add(highlights);
  let mount: MountPreview | undefined;
  let model:ReturnType<typeof kitModel>|undefined;
  let originalView:{eye:T.Vector3; target:T.Vector3;zoom:number}|undefined;
  let crossover: T.Mesh | undefined;
  const pad = new T.Vector3();
  function projection(){
    // Project the raised face after body fitting and only at rest. The
    // inspection still uses the nearest visible mesh at the actual tap.
    if(crossover?.visible && !movement && !splitView()){
      const p=pad.clone().applyMatrix4(crossover.matrixWorld).project(displayedCamera ?? camera);
      canvas.dataset.crossoverFocus=[(1+p.x)/2,(1-p.y)/2].join(",");
    } else delete canvas.dataset.crossoverFocus;
    // A published inspection point must survive the interval between aiming
    // and tapping. Live raycasts still use the displayed camera at every pose.
    if(!model || movement){delete canvas.dataset.kitFocus;return}
    // Normalized projected inspection point, never a substitute for the ray test.
    const object=model.targets().find(m=>m.userData.kitItem==="fan")??model.targets()[0];
    if(!object){delete canvas.dataset.kitFocus;return}
    const p=object.getWorldPosition(new T.Vector3()).project(camera);
    canvas.dataset.kitFocus=[(1+p.x)/2,(1-p.y)/2].join(",");
  }
  let followHood: (() => void) | undefined;
  function paintProposal() {
    // Invalidate the old fan/scoop position before the next draw.
    delete canvas.dataset.kitFocus;
    followHood=undefined;
    highlights.clear();
    const active=mount && !solo && !diagnosis && !elevation && !picked && mount.route!=="unknown"?mount:undefined;
    if(model && model.sku!==active?.sku){
      model.dispose();
      model=undefined;
      delete canvas.dataset.kit;
    }
    if(originalView && (!active?.detail || !active.sku || !bay)){
      if(bay && camera===perspective){
        camera.position.copy(originalView.eye);
        controls.target.copy(originalView.target);
        camera.zoom=originalView.zoom;
        camera.updateProjectionMatrix();controls.update();
      }
      originalView=undefined;
    }
    crossover=undefined;
    for(const m of shown)if(assemblyOf(m)==="turbo" && !solo && !diagnosis){
      m.visible=!(active && bay && !bay.open && !active.conflict);
      if(m.name!=="intake") continue;
      // Don't draw the stock bridge through the proposed top-mount core.
      if(active?.sku && active.route==="top" && !active.conflict) m.visible=false;
      if(bay?.open && !bay.row && !active && !amount && !picked && !elevation){
        crossover=m;
        pad.set(...fitPipe(bodies[reference])(...padOrigin));
      }
    }
    if(!active)return;
    if(active.sku){
      if(!model){
        model=kitModel(active.sku);
        world.add(model.root);
        canvas.dataset.kit=active.sku;
      }
      function anchor(id:string){
        let best:T.Mesh|undefined,span=0;
        for(const mesh of shown){
          if(assemblyOf(mesh)+"."+mesh.name!==id)continue;
          const g=mesh.geometry;
          if(!g.boundingBox) g.computeBoundingBox();
          const length=g.boundingBox!.getSize(new T.Vector3()).length();
          if(length>span){best=mesh;span=length;}
        }
        return best;
      }
      const anchors={"engine.cover":anchor("engine.cover"),"bonnet.panel":anchor("bonnet.panel"),
        "cooler.condenser":anchor("cooler.condenser")};
      followHood=()=>model?.align(anchors,!!bay?.open || amount>0,active);
      followHood();
      if(active.detail && !originalView && bay && camera===perspective){
        originalView={eye:camera.position.clone(),target:controls.target.clone(),zoom:camera.zoom};
        controls.target.set(-1.48,1.14,0);
        camera.position.copy(controls.target).add(new T.Vector3(-1.4,1.48,1.14).normalize().multiplyScalar(1.05/Math.tan(T.MathUtils.degToRad(camera.fov/2))));
        camera.zoom=1;
        camera.updateProjectionMatrix();controls.update();
      }
    }
    tint.color.setHex(active.conflict?0xff6914:active.route==="top"?0x008e80:0xf49c18);
    tint.opacity=active.conflict?.48:active.sku?.135:.24;
    for (const mesh of shown) {
      const target = assemblyOf(mesh) + "." + mesh.name;
      const match = active.conflict ? target===active.conflict ||
          (active.conflict==="pump.boost" && assemblyOf(mesh)==="pump") :
        active.route === "top"
        ? target === "bonnet.panel" || target === "turbo.intake"
        : mesh.userData.panel?.id === "grille" || target === "cooler.condenser" || target === "radiator.core";
      if (!match || !mesh.visible) continue;
      const surface = new T.Mesh(mesh.geometry, tint);
      mesh.updateWorldMatrix(true, false);
      surface.matrixAutoUpdate = false;
      surface.userData.source=mesh;
      surface.matrix.copy(mesh.matrixWorld);
      surface.renderOrder = 7;
      surface.raycast = () => {};
      highlights.add(surface);
    }
  }
  // Fit the transformed corners of each visible rigid part, not the outer
  // world box. Long thin stacks otherwise shrink to a fraction of the stage.
  function aperture(){
    const mapPoint=fitPipe(bodies[reference]);
    const side=picked?.side || 1;
    // Inspection angles and clearances are illustrative, in model space.
    if(openPanel==="gate")return {center:mapPoint(2.065,1.225,0),eye:[1,.27,.16],width:2.65,height:1.87};
    if(openPanel)return {center:mapPoint(openPanel==="front"?(frontSeam+middleSeam)/2:.795,1.266,.716*side),
      eye:[openPanel==="front" ? .38 : .24,.255,side],width:2.19,height:1.73};
    if(bay?.open&&!bay.row&&!mount)return {center:mapPoint(-1.52,1.21,0),
      eye:[-1,.95,.68],width:3.42,height:2.85};
  }
  function fit() {
    if (!shown.length) return;
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    if (elevation) {
      alignElevation(
        ortho,
        controls.target,
        bodies[reference],
        elevation,
        w,
        h,
      );
      requestDraw();
      return;
    }
    const aspect = w / h;
    const opening = aperture();
    if (inside && openPanel && camera===perspective) {
      const point=fitPipe(bodies[reference]);
      // Stay on the centreline through the gap between the head restraints.
      // These positions are in the same body coordinates as the upholstery.
      const front=openPanel==="front", gate=openPanel==="gate";
      const eye=front ? point(.215,1.589,0) : gate ? point(3.21,1.495,.028) : point(.069,1.489,0);
      const target=front ? point(-.331,1.249,0) : gate ? point(1.534,1.074,0) : point(.939,1.222,0);
      camera.position.set(...eye);
      controls.target.set(...target);
      controls.minDistance=.25;
      controls.maxDistance=4;
      framePerspective(aspect);
      controls.update();
      requestDraw();
      return;
    }
    if (opening && camera===perspective) {
      // The near edge of the swung panel projects beyond the aperture.
      // Pad its framing without shifting the camera for the old button stack.
      const frameHeight = opening.height * (openPanel ? 1.19 : 1);
      const distance = Math.max(frameHeight, opening.width / aspect) / 2 / slope;
      fittedAspect = Math.min(aspect, opening.width / frameHeight);
      framePerspective(aspect);
      controls.target.set(...opening.center);
      camera.position.copy(controls.target).addScaledVector(new T.Vector3(...opening.eye).normalize(),distance);
      controls.minDistance=.56;
      controls.maxDistance=distance*3;
      controls.update();
      requestDraw();
      return;
    }
    camera.updateMatrixWorld();
    const projection = new T.Box3();
    const matrix = new T.Matrix4();
    const box = new T.Box3();
    const region = bay?.row
      ? shown.filter((m) => assemblyOf(m) === "injectors")
      : diagnosis?.mode === "bay"
        ? shown.filter((m) =>
            [
              "engine",
              "pump",
              "filter",
              "glow",
              "injectors",
              "pipes",
              "preheat",
            ].includes(assemblyOf(m)),
          )
        : shown;
    if (inspection)
      projection
        .copy(inspection.bounds)
        .applyMatrix4(camera.matrixWorldInverse);
    else {
      const measure=(parts:T.Mesh[])=>{
      for (const mesh of parts) {
        if(!mesh.visible)continue;
        mesh.updateWorldMatrix(true, false);
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        matrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
        projection.union(
          box.copy(mesh.geometry.boundingBox!).applyMatrix4(matrix),
        );
      }
      };
      if(compact && previewing() && equipment?.modified()){
        // The build temporarily replaces stock wheels and moves the entire
        // shell. Measure the very same pose that the next frame will draw.
        equipment.settle();
        equipment.withBuild(added=>measure([...region,...added]));
      }else measure(region);
    }
    const size = projection.getSize(new T.Vector3());
    const center = projection.getCenter(new T.Vector3());
    center.applyMatrix4(camera.matrixWorld);
    const height =
      Math.max(size.y, size.x / aspect) *
      (inspection ? 1.04 : solo ? 1.23 : 1.14);
    const direction = camera.getWorldDirection(new T.Vector3());
    let distance = 14;
    if (camera instanceof T.PerspectiveCamera) {
      // A photographic view for the assembled truck. Include the depth
      // of the near fender in the fit rather than clipping it on phones.
      const reach =
        Math.max(size.y * (diagnosis ? 1.27 : 1), size.x / aspect) / 2;
      distance =
        (reach *
          (bay?.row ? 1.36 : bay ? 0.97 : 1.053 + 0.102 * panelTravelRatio)) /
          slope +
        size.z * 0.35;
      // Give project cards a consistent inset, including the nearest bumper
      // and clearance for the controls. Leave the full explorer unchanged.
      if (compact && !solo && !bay) {
        distance = Math.max(size.y * 1.42, size.x / aspect * 1.15) / (2 * slope) + size.z / 2;
      }
      // The nearest face of the truck bounds the width at the bumper.
      // Retain the established close-up framing for the injector row.
      fittedAspect = !bay
        ? 0
        : bay.row
          ? Math.min(aspect, size.x / size.y)
          : (size.x * 1.06) / (2 * slope * (distance - size.z / 2));
      framePerspective(aspect);
      controls.minDistance = 0.56;
      controls.maxDistance = distance * 2;
    } else {
      camera.left = (-height * aspect) / 2;
      camera.right = -camera.left;
      camera.top = height / 2;
      camera.bottom = -camera.top;
      controls.minDistance = 0;
      controls.maxDistance = Infinity;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(center).addScaledVector(direction, -distance);
    controls.target.copy(center);
    controls.update();
    requestDraw();
  }
  function reset() {
    camera = !solo && !elevation && amount < 0.05 ? perspective : ortho;
    controls.object = camera;
    if (elevation) {
      fit();
      return;
    }
    camera.zoom = 1;
    if (inspection) {
      inspection.autoFrame = true;
      camera.position.copy(controls.target).add(inspection.direction);
      camera.lookAt(controls.target);
      fit();
      return;
    }
    const defaultDirection = combination
      ? new T.Vector3(-4.25, 2.46, 12)
      : diagnosis
        ? diagnosis.mode === "bay"
          ? new T.Vector3(-2.6, 10, 4.6)
          : new T.Vector3(-6.8, 3.6, 11)
        : solo && (selected === "rearFull" || selected === "rearSemi")
          ? new T.Vector3(focus ? 6.3 : 2.7, 3.44, 10)
        : picked
          ? new T.Vector3(...viewDirection(picked))
          : outletFace()
            ? new T.Vector3(12, 0, 0)
            : pumpView()
              ? amount < 0.2
                ? new T.Vector3(8.25, 4.45, 10)
                : new T.Vector3(6.55, 4.8, 10)
              : solo &&
                  (coachSystem(selected ?? "") ||
                    bodySystem(selected ?? "") ||
                    selected === "preheat" ||
                    selected === "glow" ||
                    selected === "distribution" ||
                    selected === "battery" ||
                    selected === "harness" ||
                    selected === "changeover" ||
                    selected === "startControl")
                ? new T.Vector3(
                    coachSystem(selected ?? "") ||
                      selected === "glow" ||
                      selected === "meters" ||
                      selected === "accessory"
                      ? 2.4
                      : 4.61,
                    coachSystem(selected ?? "") && selected !== "mounts"
                      ? 2.61
                      : selected === "mounts"
                        ? 6
                        : selected === "distribution" || selected === "battery"
                          ? 5.6
                          : 3.63,
                    10,
                  )
                : solo &&
                    (selected === "manual" ||
                      selected === "automatic" ||
                      selected === "transfer")
                  ? new T.Vector3(focus ? 9 : 5.15, focus ? 3 : 3.95, 10)
                  : solo &&
                      (selected === "frontRide" ||
                        selected === "rearRide" ||
                        selected === "steerBox" ||
                        selected === "bias")
                    ? new T.Vector3(3.3, 3.4, 10)
                    : solo &&
                        (selected === "frontBrake" ||
                          selected === "rearDisc" ||
                          selected === "rearDrum")
                      ? new T.Vector3(focus ? 10 : 7.7, 3.38, 10)
                      : solo &&
                          (selected === "vacuum" ||
                            selected === "steerPump" ||
                            selected === "pedal")
                        ? new T.Vector3(6.52, 3.4, 10)
                        : solo && selected === "rearDiff"
                          ? new T.Vector3(5.5, 4.19, 10)
                          : solo && selected === "locks"
                            ? new T.Vector3(3.7, 3.4, 10)
                            : solo && selected === "bottom"
                              ? new T.Vector3(
                                  station ? 9 : drive ? -3.2 : 4,
                                  station ? 2.1 : drive ? 2.3 : 4.1,
                                  11,
                                )
                              : solo && selected === "timing"
                                ? new T.Vector3(3.2, 2.1, 11)
                                : solo && selected === "oil"
                                  ? new T.Vector3(4, 3.6, 10)
                                  : solo && selected === "frontAxle"
                                    ? new T.Vector3(5, 4.33, 11)
                                    : solo &&
                                        (selected === "knuckle" ||
                                          selected === "hub")
                                      ? new T.Vector3(5.8, 3.1, 10)
                                      : solo && selected === "valvetrain"
                                        ? station
                                          ? new T.Vector3(-2, 1.53, 10)
                                          : new T.Vector3(
                                              -3.8,
                                              amount > 0.15 ? 3 : 5.6,
                                              10,
                                            )
                                        : solo && selected === "injectors"
                                          ? section
                                            ? new T.Vector3(-0.65, 1, 10)
                                            : focus
                                              ? new T.Vector3(-8, 5.4, 10)
                                              : new T.Vector3(-5.7, 5.35, 10)
                                          : solo &&
                                              (selected === "wheels" ||
                                                selected === "brakes")
                                            ? new T.Vector3(-12, 4, 4.3)
                                            : solo && selected === "radiator"
                                              ? new T.Vector3(5.4, 3, 11)
                                              : solo &&
                                                  (selected === "starter" ||
                                                    selected === "alternator")
                                                ? new T.Vector3(
                                                    amount < 0.5 ? 6.4 : 4.7,
                                                    3.38,
                                                    10,
                                                  )
                                                : solo && selected === "turbo"
                                                  ? effects
                                                    ? new T.Vector3(
                                                        -3.5,
                                                        1.8,
                                                        10,
                                                      )
                                                    : new T.Vector3(
                                                        -7.5,
                                                        4,
                                                        -10,
                                                      )
                                                  : !solo && amount < 0.05
                                                    ? new T.Vector3(
                                                        -9.2,
                                                        2.13,
                                                        10,
                                                      )
                                                    : new T.Vector3(
                                                        -6.7,
                                                        4.26,
                                                        9,
                                                      );
    // Look across the row. A lengthwise sightline puts the raised
    // crossover between the camera and the fourth holder.
    const direction = bay?.row
      ? new T.Vector3(-3, 12, -9)
      : bay
        ? new T.Vector3(-8.3, 5.7, 9)
        : defaultDirection;
    camera.position.copy(controls.target).add(direction);
    camera.lookAt(controls.target);
    fit();
  }
  let parked:
    | {
        position: T.Vector3;
        target: T.Vector3;
        zoom: number;
        fittedAspect: number;
        row: boolean;
        limit: number;
      }
    | undefined;
  let entry: typeof parked;
  function update(
    id: Part | null,
    percent: number,
    isolate: boolean,
    component: string | null,
    closeup: boolean,
    profile: Profile = {},
    touring = false,
    cutaway = false,
    cylinder = 0,
    subset?: string[],
    body: BodyKey = defaultBody,
    plane?: Elevation,
    surface?: PanelPick,
    kit: ExteriorKit = touringKit,
    panelPercent = 0,
    guideBook?: FuelBook,
    view?: DiagnosticView,
    route?: Route,
    exposed = false,
    together = false,
    workspace?: Bay,
    swing = false,
    separatedGroups?: ReadonlySet<string>,
    lookInside = false,
  ) {
    const detached = panelPercent > 0;
    panelTravelRatio = panelPercent / 100;
    const before = bay;
    const hand = profile.fasciaSide === "1" ? "LHD" : "RHD";
    const sideChanged = cabinView !== hand;
    cabinView = hand;
    const driver = hand === "LHD" ? 1 : -1;
    canvas.dataset.cabin = hand;
    const spread = Math.abs(amount - percent / 100);
    const nextBay = workspace && !isolate && !percent && !plane && !surface && !view ? workspace : undefined;
    const opening = swing && !detached && !isolate && !percent && !plane && !view
      ? openingFor(surface,profile,touring && kit.spare) : undefined;
    const nextInside=!!opening && lookInside;
    const apertureChanged = inside !== nextInside || openPanel !== opening || !!before?.open !== !!nextBay?.open ||
      (!!opening && picked?.side!==surface?.side);
    const hadOpening = !!openPanel || !!before?.open;
    const hasOpening = !!opening || !!nextBay?.open;
    const scope = solo !== isolate || (isolate && selected !== id) ||
      focus !== (closeup ? component : null) || before?.row !== nextBay?.row;
    // A cylinder change within the same row only updates the highlight.
    // Starting a transition here hides the other five stationary pick targets.
    const pick = apertureChanged || selected !== id || active !== (isolate ? component : null) ||
      before?.open !== nextBay?.open ||
      picked?.id !== surface?.id || picked?.side !== surface?.side || detached !== panelGuide.visible;
    const animate = !direct && !prefersQuiet.matches && shown.length &&
      !((interacting && !apertureChanged) || network || layer || inspection || drive || (mount && !apertureChanged) ||
        route || view || diagnosis || elevation || plane || combination || body !== reference) &&
      (spread > 0.00001 || scope || pick || movement || !!separatedGroups || !!canvas.dataset.study);
    if(separatedGroups) canvas.dataset.study=String(separatedGroups.size);
    else delete canvas.dataset.study;
    direct = false;
    const start = animate ? movement?.sample() ?? capture() : undefined;
    settleView();
    if (!hadOpening && hasOpening && camera===perspective && !solo && !mount)
      entry={position:camera.position.clone(),target:controls.target.clone(),zoom:camera.zoom,
        fittedAspect,row:false,limit:controls.maxDistance};
    const closing=hadOpening && !hasOpening && !isolate && !plane && !percent && !view && !mount && entry;
    if ((!hasOpening && !isolate) || reference!==body) entry=undefined;
    openPanel=opening;
    inside=nextInside;
    if(inside) canvas.dataset.inside=opening; else delete canvas.dataset.inside;
    const stationary =
      before &&
      workspace &&
      !isolate &&
      !percent &&
      !plane &&
      !surface &&
      !view &&
      (before.open === workspace.open || !!mount) &&
      before.row === workspace.row &&
      body === reference &&
      profile === appliedProfile &&
      touring === exterior.touring &&
      kit === exterior.kit;
    if (before && isolate)
      parked = {
        position: camera.position.clone(),
        target: controls.target.clone(),
        zoom: camera.zoom,
        fittedAspect,
        row: before.row,
        limit: controls.maxDistance,
      };
    const returning = closing || (solo && !isolate && parked);
    bay = nextBay;
    const stationPoint = fitPipe(bodies[body]);
    const turboY = installedTurboY(stationPoint);
    const hinge = new T.Vector3(...stationPoint(hoodPivotX, 1.271, 0));
    const switchStage =
      !!inspection ||
      !!combination !== together ||
      (id === "turbo" && !!restoreTurbo !== !!route);
    releaseStage();
    const modeChanged =
      diagnosis?.mode !== view?.mode ||
      !!diagnosis?.projectFlow !== !!view?.projectFlow;
    diagnosis = view;
    const next = !isolate && percent === 0 ? plane : undefined;
    const selectedSurface =
      !isolate && percent === 0 && !next ? surface : undefined;
    const layoutChanged =
      next !== elevation ||
      (!fromTap &&
        (selectedSurface?.id !== picked?.id ||
          selectedSurface?.side !== picked?.side));
    fromTap = false;
    picked = selectedSurface;
    appliedProfile = profile;
    exterior = { touring, kit };
    canvas.dataset.exterior = touring ? "touring" : "classic";
    trainingBook = guideBook;
    if (reference !== body || (equipment && equipment.touring!==touring)) {
      equipment?.dispose();
      equipment=undefined;
      if (reference !== body) {
        fitBody(items, bodies[body]);
        map.dispose();
        map = contactMap(bodies[body]);
        shadow.material.map = map;
      }
      if(preview){
        equipment=buildLayer(world,truckTracks,bodies[body],requestDraw,touring);
        equipment.update(preview);
      }
    }
    reference = body;
    elevation = next;
    controls.enabled = !elevation;
    if (elevation) {
      if (!rulers.isConnected) host.append(rulers);
    } else rulers.remove();
    canvas.style.cursor = elevation ? "default" : "";

    const cut = isolate && id === "injectors" && !closeup && cutaway;
    const pair =
      (id === "valvetrain" || id === "bottom") && isolate ? cylinder : 0;
    const changed =
      layoutChanged ||
      station !== pair ||
      section !== cut ||
      solo !== isolate ||
      (isolate && selected !== id) ||
      (!isolate && amount < 0.05 !== percent < 5);
    station = pair;
    if (isolate && id) loadDetails(id);
    section = cut;
    if (isolate && id === "injectors") loadInjector(section);
    const wasFocus = focus;
    selected = id;
    solo = isolate && !!id;
    active = solo ? component : null;
    if (cue && (!solo || selected !== cue.assembly || (cue.id && active !== cue.id))) dismissCue();
    focus = closeup ? active : null;
    amount = percent / 100;
    tooltip.hidden = true;
    shown.length = 0;
    const separated = new T.Box3();
    // Slider travel cannot change the coupling on a single wheel end.
    // Other assemblies retain their existing exploded comparison layouts.
    const example =
      solo && (id === "hub" || amount < 0.55)
        ? closedProfile(id, profile, active, subset)
        : profile;
    for (const [key, { tracks, offset }] of items) {
      for (const track of tracks) {
        const { mesh, travel, view } = track;
        const node = key + "." + mesh.name;
        mesh.visible =
          (!solo || key === id) &&
          (!track.cabinSide || track.cabinSide === driver) &&
          !(openPanel==="gate" && key==="swingGate") &&
          (!mesh.userData.transfercase ||
            mesh.userData.transfercase === example.transfercase) &&
          (mesh.userData.drive !== "belt" || !!route) &&
          (!subset ||
            (subset.includes(mesh.name) &&
              (!mesh.userData.gear || subset.includes(mesh.userData.gear)))) &&
          (!pair || mesh.userData.station === pair) &&
          (mesh.userData.section === undefined ||
            mesh.userData.section === section) &&
          installed(track, bodies[reference], !elevation && touring, kit, profile.quarterType) &&
          available(example, node) &&
          (solo
            ? view !== "truck" && (!focus || mesh.name === focus)
            : view !== "detail" &&
              available(profile, key) &&
              !restriction(profile, requirements(key)).pending &&
              !restriction(profile, requirements(node)).pending);
        // The LH and RH output views must not include the other seal.
        if(id==="frontAxle" && mesh.name==="innerSeals" && subset?.includes("innerSeals") &&
           subset.includes("left")!==subset.includes("right")){
          const x=mesh.geometry.boundingBox?.getCenter(new T.Vector3()).x ?? 0;
          if((x>0)!==subset.includes("left")) mesh.visible=false;
        }
        if (!mesh.visible) continue;
        mesh.receiveShadow = true;
        shown.push(mesh);
        mesh.position.copy(solo ? travel : offset).multiplyScalar(amount);
        // Seat the crossover on the fitted plenum before separating it.
        if (!solo && key === "turbo") mesh.position.y += turboY;
        // Rotate the existing rigid batches around the hinge pins in the
        // fitted body, never around the model origin or an exploded offset.
        if (key === "bonnet") {
          mesh.rotation.z = bay?.open && mesh.name !== "hinges" ? -1.08 : 0;
          if (mesh.rotation.z)
            mesh.position
              .copy(hinge)
              .sub(hinge.clone().applyQuaternion(mesh.quaternion));
        }
        if (key === "injectors" && view === "detail")
          mesh.userData.cylinder = cylinder;
        // Only the driver's hardware changes sides. Do not mirror the body,
        // door hinges, pedal order, fuel or engine geometry with the dashboard.
        if (view !== "detail" && (key === "steering" || key === "column" || key === "meters" ||
            key === "startControl" || key === "switchgear" || key === "blower" ||
            (key === "cabin" && mesh.name === "dashboard") ||
            (key === "dashPanel" && mesh.name === "console") ||
            (key === "pedal" && mesh.name === "back"))) {
          mesh.scale.z = driver;
        }
        if (key === "dashPanel" && view === "detail") {
          mesh.scale.x = profile.fasciaSide === "1" ? -1 : 1;
          mesh.position.x *= mesh.scale.x;
        }
        if (id === "rearDiff" && subset?.includes("sleeve")) {
          // Keep the exposed shaft ends aligned with the dog clutch in this close-up.
          if (mesh.name === "axle")
            mesh.position
              .set(Math.sign(travel.x) * 1.42, 0, 0)
              .multiplyScalar(amount);
          if (mesh.name === "case")
            mesh.position.set(-0.551, 0.127, 0).multiplyScalar(amount);
          if (mesh.name === "fork")
            mesh.position.set(0.456, 0.443, 0).multiplyScalar(amount);
          if (mesh.name === "sleeve")
            mesh.position.set(0.027, 0, 0).multiplyScalar(amount);
        }
        if (
          id === "transfer" &&
          subset?.includes("range") &&
          mesh.name === "rangeFork"
        )
          mesh.position.set(0.567, 0.882, 0).multiplyScalar(amount);
        // Keep a selected pair large enough to inspect. Move the two stacks
        // apart as they open, leaving their assembled spacing untouched.
        if (pair && id === "valvetrain") {
          const end = mesh.geometry.boundingBox;
          if (/^(intake|exhaust)[1-6]$/.test(mesh.name))
            mesh.position.y += 0.67 * amount;
          if (end)
            mesh.position.x +=
              Math.sign((end.max.x + end.min.x) / 2 - (pair - 3.5) * 1.12) *
              amount *
              0.329;
        }
        if (
          view !== "detail" &&
          ["exhaust", "chassis", "axles", "tank", "gearbox"].includes(key)
        ) {
          const m = mesh.material;
          if (!surfaceLight.has(m))
            surfaceLight.set(m, {
              color: m.color.clone(),
              environment: m.envMapIntensity,
            });
          const original = surfaceLight.get(m)!;
          const illumination = solo ? 1 : Math.min(1, 0.35 + amount * 2);
          m.color.copy(original.color).multiplyScalar(illumination);
          m.envMapIntensity = original.environment * illumination;
        }
        const highlight = solo
          ? mesh.name === active && !focus
          : key === id &&
            (key !== "turbo" || component !== "intake" || mesh.name === component) &&
            (key !== "injectors" ||
              !bay?.cylinder ||
              mesh.userData.cylinder === bay.cylinder);
        const region = mesh.userData.panel as PanelPick | undefined;
        const leaf:PanelPick|undefined=mesh.userData.opening ?? region;
        const door = openingFor(leaf,profile);
        if (mesh.userData.hingePivot) mesh.quaternion.identity();
        if (openPanel && door===openPanel && leaf && leaf.side===picked?.side){
          const gate=door==="gate", lower=leaf.id==="lower";
          // The stock carrier turns around the two RH support bosses in
          // coachwork.ts. Its sweep is illustrative, never clearance evidence.
          const carrier=track.option==="carrier";
          const pivot=new T.Vector3(...(carrier ? stationPoint(2.345,1.132,-.825)
            : gate ? lower ? stationPoint(2.35,.625,0) : stationPoint(cargoPivotX,1.927,0)
            : stationPoint(door==="front"?frontSeam:middleSeam,1,.928*leaf.side)));
          mesh.userData.hingePivot=pivot;
          if(gate)mesh.userData.gateRole=carrier?"carrier":"leaf";
          if(carrier)mesh.rotation.y=1.94;
          else if(gate)mesh.rotation.z=lower?-1.55:1.75;
          else mesh.rotation.y=-1.17*leaf.side;
          mesh.position.copy(pivot).sub(pivot.clone().applyQuaternion(mesh.quaternion));
        }
        const marked =
          picked &&
          region &&
          picked.id === region.id &&
          picked.side === region.side;
        if (marked && picked && detached) {
          separated.union(mesh.geometry.boundingBox!);
          mesh.position.set(...panelTravel(picked)).multiplyScalar(panelTravelRatio);
        }
        mesh.material.emissive.setHex(
          marked && !detached && !openPanel ? 0x783204 : highlight ? 0xb74806 : 0,
        );
      }
    }

    panelGuide.visible = !!picked && !separated.isEmpty();
    if (picked) canvas.dataset.panelSeparation = String(panelGuide.visible ? panelPercent : 0);
    else delete canvas.dataset.panelSeparation;
    if (picked && panelGuide.visible) {
      const start = separated.getCenter(new T.Vector3());
      const finish = start.clone().addScaledVector(new T.Vector3(...panelTravel(picked)), panelTravelRatio);
      panelGuide.geometry.setFromPoints([start, finish]);
      panelGuide.geometry.computeBoundingSphere();
      panelGuide.computeLineDistances();
    }
    const level = pumpView() ? (detailed ??= pumpLevel(true)) : overview;
    if (pump !== level) {
      world.remove(pump.root);
      pump = level;
      world.add(pump.root);
    }
    pump.root.visible = !solo || id === "pump";
    pump.update(
      pumpView(),
      amount,
      id === "pump",
      pumpView() ? (active as PumpId) : null,
      pumpView() ? (focus as PumpId) : null,
      pumpView() && active === "delivery" ? cylinder : 0,
    );
    if (!available(profile, "pump.acsd"))
      for (const t of pump.tracks) if (t.id === "acsd") t.mesh.visible = false;
    if (pump.root.visible)
      for (const t of pump.tracks) {
        if (pumpView() && subset && !subset.includes(t.id)) t.mesh.visible=false;
        if (t.mesh.visible) shown.push(t.mesh);
      }
    // Each step keeps the previous groups separated. Work in the same
    // local frame as the normal explosion slider and camera interpolation.
    if(solo && separatedGroups) for(const mesh of shown){
      if(!separatedGroups.has(mesh.name)) mesh.position.set(0,0,0);
    }
    if (solo && route && route.assembly === id) {
      if (exposed)
        for (let i = shown.length - 1; i >= 0; i--) {
          if (shown[i].name !== active && !exposedPart(route, shown[i].name)) {
            shown[i].visible = false;
            shown.splice(i, 1);
          }
        }
      // Ghost the rotating cover without losing its pick or path endpoint.
      if (exposed && (id==="rearDrum" || id==="frontAxle" || id==="rearDiff"))
        for(const mesh of shown) {
          if(mesh.name !== (id==="rearDrum" ? "drum" : "case") || mesh.name === active) continue;
          const mat=mesh.material;
          if(Array.isArray(mat)) continue;
          const {transparent, opacity, depthWrite}=mat;
          mat.transparent=true;
          mat.opacity=0.14;
          mat.depthWrite=false;
          mat.needsUpdate=true;
          restoreShell.push(()=>Object.assign(mat,{transparent,opacity,depthWrite,needsUpdate:true}));
        }
      // Keep the belts seated in the grooves while the pulley lifts away.
      if (id === "alternator") {
        const pulley = shown.find((m) => m.name === "pulley");
        if (pulley)
          for (const m of shown)
            if (m.name === "belts") m.position.copy(pulley.position);
      }
      if (id === "turbo") restoreTurbo = turboSection(shown, exposed);
      if (id === "bottom" && exposed) heat = chambers(world, shown);
      if (id === "pump" && route.id === "cam" && !focus) {
        pump.root.visible = false;
        engineDetail = installedPump(pump, exposed, amount, active);
        engineDetail.set(phase, engineFrame);
        world.add(engineDetail.root);
        shown.length = 0;
        shown.push(...engineDetail.meshes);
      } else drive = mechanism(route, shown);
      if (together && id === "bottom") {
        loadDetails("valvetrain");
        loadDetails("timing");
        loadInjector(true);
        const full = (detailed ??= pumpLevel(true));
        combination = engineStage(
          (part) => {
            if (part === "injectors") return variants.get(true)!;
            return items.get(part)!.tracks.filter((t) => t.view !== "truck");
          },
          example,
          amount,
          exposed,
          full,
        );
        world.add(combination.root);
        shown.push(...combination.meshes);
      } else if (id === "injectors" || id === "turbo")
        effects = cues(world, id, shown);
    }
    guide.visible = solo && selected === "injectors" && !focus && amount > 0.1;
    guide.scale.x = 0.32 + 0.68 * amount;
    grid.visible = !solo && amount > 0.05;
    shadow.visible = !solo;
    shadow.material.opacity = 1 - amount * 0.68;
    grid.position.y = -0.59 * amount - 0.017;
    shadow.position.y = -0.004 - amount * 0.44;
    if (!pumpView()) {
      pump.root.position.y -= 0.087;
      pump.root.position.z -= 0.018;
    }
    pump.root.updateMatrixWorld(true);
    if (!stationary) shadowBounds();
    if (diagnosis)
      (overlay ??= diagnosticOverlay()).bind(
        diagnosis.pins,
        shown,
        assemblyOf,
        !!diagnosis.projectFlow,
      );
    buildLabels();
    paintProposal();
    pins.bind(showLabels || model ? undefined : bay, shown, assemblyOf);
    if (returning && (closing || (bay && returning.row === bay.row))) {
      camera = perspective;
      controls.object = camera;
      controls.maxDistance = returning.limit;
      controls.target.copy(returning.target);
      camera.position.copy(returning.position);
      camera.zoom = returning.zoom;
      fittedAspect = returning.fittedAspect;
      framePerspective(host.clientWidth / Math.max(host.clientHeight, 1));
      controls.update();
      requestDraw();
    } else if (
      modeChanged ||
      (apertureChanged && !mount) ||
      changed ||
      switchStage ||
      wasFocus !== focus ||
      before?.row !== bay?.row
    )
      reset();
    else if (diagnosis || bay || sideChanged) requestDraw();
    else fit();
    canvas.dataset.separation = String(Math.round(percent));
    if (start) {
      const delta = Math.abs(start.amount - amount);
      const duration = delta > 0.001 ? 240 + (solo ? 490 : 650) * delta
        : apertureChanged ? 680 : scope ? 640 : surface ? 450 : 220;
      movement = moveBetween(start, capture(), hinge, duration);
      canvas.dataset.moving = "true";
      canvas.dataset.separation = String(Math.round(start.amount * 100));
      requestDraw();
    }
  }
  const ray = new T.Raycaster();
  let tap: PointerEvent | undefined;
  function hit(e: PointerEvent) {
    const a = canvas.getBoundingClientRect();
    let x=(e.clientX-a.left)/a.width, y=(e.clientY-a.top)/a.height;
    if(splitView()){
      if(a.width<715)y=y*2-1;else x=x*2-1;
      if(x<0||y<0)return;
    }
    ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),
      (splitView() && comparisonCamera) || displayedCamera || camera);
    if(previewing() && equipment?.modified())return equipment.withBuild(added=>{
      const all=[...shown.filter(m=>m.visible),...added];
      for(const m of all)m.updateMatrixWorld();
      return ray.intersectObjects(all,false)[0]?.object;
    });
    ray.layers.set(diagnosis ? 2 : 0);
    if (inspection) {
      const hits: T.Object3D[] = shown.filter((m) => m.visible);
      if (inspection.tool.visible) hits.push(inspection.tool);
      const hit = ray.intersectObjects(hits, true)[0]?.object;
      if (hit && hit.parent !== pump.root) return inspection.tool;
      return hit;
    }
    // The front reference is deliberately painted over the grille. Match its
    // visible overlay, without enabling hidden picks on the rest of the truck.
    const proposals=model?.targets()??[];
    if(model?.sku===frontSku){
      const envelope=ray.intersectObjects(proposals,false)[0];
      if(envelope)return envelope.object;
    }
    return ray.intersectObjects(
      [...shown.filter((m) => m.visible),...proposals],
      false,
    )[0]?.object;
  }
  function assemblyOf(p: T.Object3D): Part {
    return p.parent === pump.root ? "pump" : p.userData.assembly;
  }
  if (menu) {
    canvas.oncontextmenu = e => {
      const part = hit(e);
      if (!part) return;
      e.preventDefault();
      menu(solo && selected ? selected : assemblyOf(part), part.name);
    };
  }
  canvas.onpointerdown = (e) => {
    tap = !tap && e.isPrimary && e.button === 0 ? e : undefined;
    tooltip.hidden = true;
  };
  canvas.onpointercancel = () => {
    tap = undefined;
  };
  canvas.onlostpointercapture = () => {
    tap = undefined;
  };
  canvas.onpointerup = (e) => {
    const down = tap;
    tap = undefined;
    if (
      !down ||
      down.pointerId !== e.pointerId ||
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) >= 5 ||
      e.button !== 0
    )
      return;
    // A click or tap dismisses Jess. Dragging the camera keeps the cue.
    dismissCue();
    const p = hit(e);
    if (p) {
      const slot=previewing() && equipment?.slot(p as Track["mesh"]);
      if (slot && !openingFor(p.userData.panel,appliedProfile) && (buildPick || !assemblyOf(p))) {
        buildPick?.(slot,p.name);
        return;
      }
      if(p.userData.kitItem){mount?.pick(p.userData.kitItem);return}
      if (inspection && p === inspection.tool) {
        inspection.onGauge();
        return;
      }
      if (diagnosis) {
        const pin = overlay?.owner.get(p as T.Mesh);
        if (pin) diagnosis.choose(pin);
      } else if (combination && layer?.inspect) {
        layer.inspect(assemblyOf(p) + "." + p.name, p.userData.cylinder || 0);
      } else if (solo) pickComponent(p.name, p.userData.visualStation);
      else if (!amount && !elevation && (bay || picked) && assemblyOf(p) === "bonnet") choose("bonnet", 0);
      else if (bay && !bay.open && underHood.includes(assemblyOf(p))) return;
      else if (assemblyOf(p) === "injectors" && !elevation)
        choose("injectors", p.userData.cylinder, "holder");
      else if (pickSurface && (p.userData.panel || p.userData.opening) && !amount && !elevation) {
        fromTap = true;
        pickSurface(p.userData.panel ?? p.userData.opening);
      } else choose(assemblyOf(p), undefined, p.name);
    }
  };
  canvas.onpointerleave = () => {
    tooltip.hidden = true;
  };
  canvas.onpointermove = (e) => {
    if (
      tap &&
      Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) >= 5
    )
      tap = undefined;
    if (e.buttons || e.pointerType === "touch") {
      tooltip.hidden = true;
      return;
    }
    const p = hit(e);
    if (p && bay && !bay.open && underHood.includes(assemblyOf(p))) {
      tooltip.hidden = true;
      return;
    }
    canvas.style.cursor = p ? "pointer" : "grab";
    tooltip.hidden = !p;
    if (!p) return;
    if(previewing() && !assemblyOf(p)){
      displayTip("cabin",e.offsetX,e.offsetY,p.name);
      return;
    }
    if(p.userData.kitItem){
      displayTip("turbo.intake",e.offsetX,e.offsetY,"Proposed · "+p.name);
      return;
    }
    if (p === inspection?.tool) {
      tooltip.hidden = true;
      return;
    }
    const id = assemblyOf(p);
    if (diagnosis) {
      const pin = overlay?.owner.get(p as T.Mesh);
      if (pin) displayTip(pin.target, e.offsetX, e.offsetY);
      return;
    }
    const panel =
      p.userData.panel && !solo && !amount && !elevation
        ? describePanel(p.userData.panel, appliedProfile)
        : undefined;
    const bridge = id === "turbo" && p.name === "intake";
    displayTip(
      panel?.target ?? (solo || bridge ? id + "." + p.name : id),
      e.offsetX,
      e.offsetY,
      panel?.label ?? (bridge ? "Turbo crossover pipe" : undefined),
    );
  };
  function displayTip(key: string, x: number, y: number, label?: string) {
    const info = lesson(key, appliedProfile, trainingBook);
    tooltip.hidden = false;
    const heading = document.createElement("strong");
    heading.textContent = label ?? info.name;
    const meta = document.createElement("small");
    meta.textContent = info.where;
    tooltip.replaceChildren(
      heading,
      document.createTextNode(
        [info.role, ...info.numbers, info.check, info.note]
          .filter(Boolean)
          .join("\n"),
      ),
      meta,
    );
    tooltip.style.left =
      Math.max(
        3,
        Math.min(x + 15, host.clientWidth - tooltip.offsetWidth - 5),
      ) + "px";
    const h = tooltip.offsetHeight;
    tooltip.style.top =
      Math.max(
        4,
        y > h + 15 ? y - h - 12 : Math.min(y + 20, host.clientHeight - h - 5),
      ) + "px";
  }
  function resize() {
    if (network) return;
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    density = Math.min(
      software ? 1 : Math.max(devicePixelRatio, 1.55),
      2.5,
      Math.sqrt(2400000 / (w * h)),
    );
    renderer.setDrawingBufferSize(w, h, density);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    if (movement) {
      pendingFit = true;
      requestDraw();
      return;
    }
    // The inspector and exploded list change the canvas box. Re-fitting the
    // bay here would overwrite the orbit centre just restored by update().
    if ((bay || openPanel) && camera === perspective) {
      framePerspective(w / h);
      requestDraw();
    } else fit();
  }
  function save() {
    settleView();
    // Temporarily supersample the current camera, without changing the
    // interactive canvas's CSS dimensions or requiring a second GL context.
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    const ratio = Math.min(3200 / Math.max(w, h), Math.sqrt(7500000 / (w * h)));
    const previousDensity = renderer.getPixelRatio();
    const name =
      [
        "lc80",
        ...(elevation
          ? [reference, elevation]
          : picked
            ? [
                reference,
                picked.id,
                picked.side === 0 ? "" : picked.side > 0 ? "LH" : "RH",
              ]
            : [selected, active]),
      ]
        .filter(Boolean)
        .join("-") + ".png";
    try {
      renderer.setDrawingBufferSize(w, h, ratio);
      renderer.setClearColor(0xf0f1ee, 1);
      draw();
      let output = canvas;
      if (elevation) {
        const dims = document.createElement("canvas");
        drawDimensions(dims, ortho, bodies[reference], elevation, w, h, ratio, imperial);
        output = document.createElement("canvas");
        output.width = canvas.width;
        output.height = canvas.height;
        const context = output.getContext("2d")!;
        context.drawImage(canvas, 0, 0);
        context.drawImage(dims, 0, 0);
      }
      output.toBlob((blob) => {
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
  // Lend the existing context to the modal. The vehicle camera, controls
  // and explosion transforms stay in place while the graph is inspected.
  function mountDrive(
    field: HTMLElement,
    route: Route,
    select: Parameters<typeof driveStage>[7],
    metering: boolean | "timer" | "running" = false,
  ) {
    tooltip.hidden = true;
    const before = canvas.nextSibling;
    settleView();
    const stage = driveStage(
      field,
      renderer,
      environment,
      (detailed ??= pumpLevel(true)),
      route,
      shading,
      software,
      select,
      metering,
    );
    network = stage;
    return {
      ...stage,
      dispose() {
        if (network !== stage) return;
        stage.dispose();
        network = undefined;
        host.insertBefore(canvas, before);
        resize();
        requestDraw();
      },
    };
  }
  function mountOntology(
    field: HTMLElement,
    profile: Profile,
    cylinder: number,
    bench?: BenchView,
    trial?: {assembly: Part; allowed: ReadonlySet<string>},
  ) {
    tooltip.hidden = true;
    settleView();
    // The ontology borrows geometry, but its instances need rest transforms.
    drive?.reset();
    const before = canvas.nextSibling;
    // A trial may show only resolved drawing aliases for this reference.
    // It never gets the illustrative defaults from closedProfile().
    const travel: TrialMotion | undefined = trial ? new Map() : undefined;
    if (trial && travel) {
      const {assembly, allowed} = trial;
      if (assembly === "pump") {
        for (const t of (detailed ??= pumpLevel(true)).tracks)
          if (allowed.has(t.id)) travel.set(t.mesh, t.travel);
      } else {
        loadDetails(assembly);
        if (assembly === "injectors") loadInjector(false);
        const tracks = items.get(assembly)!.tracks.filter(t =>
          allowed.has(t.mesh.name) &&
          (!t.cabinSide || (profile.fasciaSide !== undefined &&
            t.cabinSide === (profile.fasciaSide === "1" ? 1 : -1))) &&
          installed(t, bodies[reference], false, touringKit, profile.quarterType));
        const resolved = new Set(componentMeshes(assembly, tracks, profile, 0, false));
        for (const t of tracks) if(resolved.has(t.mesh)) travel.set(t.mesh,t.travel);
      }
    }
    const stage = ontologyStage(
      field,
      renderer,
      environment,
      (key) => {
        if (travel) return [...travel.keys()];
        const { assembly, id } = destination(key);
        if (assembly === "pump") {
          const full = (detailed ??= pumpLevel(true));
          return full.tracks
            .filter((t) => !id || t.id === id)
            .map((t) => t.mesh);
        }
        loadDetails(assembly);
        const cut = section && assembly === "injectors" && !id;
        if (assembly === "injectors") loadInjector(cut);
        const tracks = items
          .get(assembly)!
          .tracks.filter((t) =>
            installed(t, bodies[reference], exterior.touring, exterior.kit, profile.quarterType),
          );
        return componentMeshes(
          key,
          tracks,
          id
            ? profile
            : closedProfile(
                assembly,
                profile,
                selected === assembly ? active : null,
              ),
          cylinder,
          cut,
        );
      },
      shading.prepare,
      software,
      bench,
      travel,
    );
    network = stage;
    return {
      update: stage.update,
      pick: stage.pick,
      parts: travel ? [...new Set(Array.from(travel.keys(), mesh => mesh.name))] : [],
      dispose() {
        if (network !== stage) return;
        stage.dispose();
        network = undefined;
        host.insertBefore(canvas, before);
        resize();
        requestDraw();
      },
    };
  }
  const observer = new ResizeObserver(resize);
  controls.addEventListener("start", () => {
    if (inspection) inspection.autoFrame = false;
    interacting = true;
  });
  controls.addEventListener("end", () => {
    interacting = false;
  });
  controls.addEventListener("change", orbit);
  observer.observe(host);
  resize();
  reset();
  return {
    guide(key?:string, onDismiss?:()=>void) {
      cue=key ? {...destination(key),started:performance.now(),onDismiss} : undefined;
      requestDraw();
    },
    picture(thumbnail?:HTMLCanvasElement){
      settleView(false);
      draw();
      if (!thumbnail) return canvas.toDataURL("image/png");
      const ctx=thumbnail.getContext("2d");
      if(!ctx)throw new Error("Thumbnail unavailable");
      ctx.clearRect(0,0,thumbnail.width,thumbnail.height);
      ctx.drawImage(canvas,0,0,thumbnail.width,thumbnail.height);
      return thumbnail.toDataURL();
    },
    finish(color:string,inches:boolean){
      imperial=inches;
      for(const {mesh} of truckTracks){
        const material=mesh.material;
        if(material.name==="enamel")material.color.set(color);
        if(material.name==="edge")material.color.set(color).multiplyScalar(.075);
      }
      requestDraw();
    },
    span(panel:PanelPick){
      const box=new T.Box3();
      for(const {mesh} of truckTracks){
        const at=mesh.userData.panel;
        if(mesh.visible && at?.side===panel.side && at.id===panel.id){
          if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
          box.union(mesh.geometry.boundingBox!);
        }
      }
      return box.isEmpty()?undefined:box.getSize(new T.Vector3()).multiplyScalar(1000).toArray();
    },
    build(next?:Preview,pick?:typeof buildPick){
      preview=next;
      buildPick=pick;
      if(next){
        equipment??=buildLayer(world,truckTracks,bodies[reference],requestDraw,exterior.touring);
        equipment.update(next);
      }
      pins.bind(showLabels || model || splitView()?undefined:bay,shown,assemblyOf);
      renderer.shadowMap.needsUpdate=true;
      requestDraw();
    },
    orient(direction:number[]){
      if(elevation||network)return;
      settleView(false);
      const start=capture();
      const distance=camera.position.distanceTo(controls.target);
      camera.position.copy(controls.target).addScaledVector(new T.Vector3(...direction).normalize(),distance);
      controls.update();
      if(!prefersQuiet.matches && !solo && !amount){
        movement=moveBetween(start,capture(),new T.Vector3(),470);
        canvas.dataset.moving="true";
      }
      requestDraw();
    },
    mountOntology,
    mountDrive,
    timing(time: number, running: boolean, onGauge: () => void) {
      if (!inspection) {
        direct = true;
        update("pump", 0, true, null, false);
        inspection = pumpTiming(pump, onGauge);
        shown.splice(0, shown.length, ...inspection.meshes);
      }
      playing = running;
      if (inspection.set(time) && inspection.autoFrame) reset();
      requestDraw();
    },
    operate(at: number, running: boolean, n = 0, frame = turboAt(at)) {
      engineFrame = frame;
      nozzle = n;
      phase = at;
      playing = running;
      requestDraw();
    },
    trace(
      canvas: HTMLCanvasElement,
      ids: string[],
      layout: Layout,
      inspect?: (target: string, n: number) => void,
    ) {
      host.append(canvas);
      const current = { ids: new Set(ids), layout, inspect };
      layer = current;
      projectLayer();
      return () => {
        if (layer === current) layer = undefined;
        canvas.remove();
      };
    },
    diagnose(view: DiagnosticView, profile: Profile) {
      update(
        null,
        0,
        false,
        null,
        false,
        profile,
        false,
        false,
        0,
        undefined,
        defaultBody,
        undefined,
        undefined,
        touringKit,
        0,
        undefined,
        view,
      );
    },
    save,
    labels(value: boolean) {
      if (value && !showLabels) settleView();
      showLabels = value;
      pins.bind(showLabels || model ? undefined : bay, shown, assemblyOf);
      buildLabels();
      requestDraw();
    },
    update,
    scrub() {
      direct = true;
      settleView();
    },
    reset() {
      settleView();
      reset();
    },
    zoom: (factor: number) => {
      if (elevation) return;
      settleView();
      if (inspection) inspection.autoFrame = false;
      camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 0.56, 12);
      camera.updateProjectionMatrix();
      draw();
    },
    proposal(route?: MountPreview) {
      settleView();
      mount = route;
      paintProposal();
      pins.bind(showLabels || model ? undefined : bay, shown, assemblyOf);
      requestDraw();
    },
    dispose: () => {
      settleView(false);
      highlights.clear();
      equipment?.dispose();
      model?.dispose();
      tint.dispose();
      releaseStage();
      network?.dispose();
      network = undefined;
      clearTimeout(settle);
      cancelAnimationFrame(frame);
      pins.dispose();
      observer.disconnect();
      controls.dispose();
      tooltip.remove();
      labels.forEach((t) => t.remove());
      truckTracks.forEach(({ mesh }) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      overview.dispose();
      detailed?.dispose();
      guide.geometry.dispose();
      guide.material.dispose();
      panelGuide.geometry.dispose();
      panelGuide.material.dispose();
      grid.dispose();
      light.shadow.dispose();
      overlay?.dispose();
      coarse?.dispose();
      shading.dispose();
      map.dispose();
      buildMap?.dispose();
      environment.dispose();
      shadow.material.dispose();
      shadow.geometry.dispose();
      renderer.dispose();
      rulers.remove();
      canvas.remove();
      tags.forEach((tag) => tag.remove());
    },
  };
}
