import * as T from "three";
import type { Part } from "./parts";
import type { InspectionState } from "@/types";

export type PinTone = Exclude<InspectionState, "reopened"> | "next" | "waiting";
export type Pin = {
  key: string;
  target: string;
  related: string[];
  tone: PinTone;
  selected: boolean;
  cylinder?: number;
};
export type DiagnosticView = {
  mode: "truck" | "bay";
  projectFlow?: (camera: T.Camera) => void;
  pins: Pin[];
  choose: (pin: Pin) => void;
  // Update the projected coordinates without rendering React on every orbit.
  position: (pin: Pin, x: number, y: number, visible: boolean) => void;
};
const palette = {
  next: 0xf28217,
  waiting: 0x086d80,
  clear: 0x129757,
  concern: 0xe42922,
  uncertain: 0x8a56e1,
};

// Layer 0 is the intact vehicle. Layer 1 is reserved for contact shading.
// Reuse the same meshes for a depth-independent second pass and raycast
// only those meshes. No transparency sorting or cloned truck geometry.
export function diagnosticOverlay() {
  const veil = new T.Scene();
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      color: 0x091f26,
      transparent: true,
      opacity: 0.64,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  veil.add(quad);
  const owner = new Map<T.Mesh, Pin>();
  const locations = new Map<Pin, T.Vector3>();
  const original = new Map<T.MeshStandardMaterial, T.Color>();
  const point = new T.Vector3();
  const box = new T.Box3();
  const priority = (p: Pin) =>
    p.selected
      ? 4
      : p.tone === "next" || p.tone === "concern"
        ? 3
        : p.tone === "waiting"
          ? 1
          : 2;
  function bind(
    pins: Pin[],
    meshes: T.Mesh[],
    assemblyOf: (m: T.Mesh) => Part,
    tracing = false,
  ) {
    for (const mesh of owner.keys()) mesh.layers.disable(2);
    owner.clear();
    locations.clear();
    const groups = new Map<string, T.Mesh[]>();
    for (const mesh of meshes) {
      const group = assemblyOf(mesh);
      for (const key of [group, group + "." + mesh.name]) {
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(mesh);
      }
    }
    for (const pin of [...pins].sort((a, b) => priority(a) - priority(b))) {
      const group = pin.target.split(".")[0];
      if (tracing) {
        // A trace selects one pipe and its installed holder, without tinting
        // the neighbouring pipes, the return circuit or every injector.
        for (const key of [pin.target, ...pin.related]) {
          for (const mesh of groups.get(key) ?? []) {
            if (
              !pin.cylinder ||
              !mesh.userData.cylinder ||
              mesh.userData.cylinder === pin.cylinder
            )
              owner.set(mesh, pin);
          }
        }
        continue;
      }
      // Installed representations may have one housing for several internals.
      // Locate their parent in the truck, then use the exact ID in detail.
      const anchor = groups.get(pin.target) ?? groups.get(group);
      if (!anchor) continue;
      box.makeEmpty();
      for (const mesh of anchor) box.expandByObject(mesh);
      locations.set(pin, box.getCenter(new T.Vector3()));
      for (const related of pin.related) {
        const keys = groups.get(related) ?? groups.get(related.split(".")[0]);
        for (const mesh of keys ?? [])
          if (!owner.has(mesh)) owner.set(mesh, pin);
      }
      for (const mesh of groups.get(group) ?? []) owner.set(mesh, pin);
    }
    // Prefer a part-specific hit over its parent when multiple checks on one
    // assembly are on screen (e.g. the glow rail and the plugs).
    if (!tracing)
      for (const pin of pins)
        for (const mesh of groups.get(pin.target) ?? []) {
          const last = owner.get(mesh);
          if (!last?.selected || pin.selected) owner.set(mesh, pin);
        }
    for (const mesh of owner.keys()) mesh.layers.enable(2);
  }
  function paint(
    view: DiagnosticView,
    renderer: T.WebGLRenderer,
    world: T.Scene,
    camera: T.Camera,
  ) {
    const mask = camera.layers.mask,
      autoClear = renderer.autoClear;
    try {
      renderer.autoClear = false;
      renderer.render(veil, screen);
      renderer.clearDepth();
      camera.layers.set(2);
      for (const [mesh, pin] of owner) {
        const material = mesh.material as T.MeshStandardMaterial;
        if (!original.has(material))
          original.set(material, material.emissive.clone());
        material.emissive
          .setHex(palette[pin.tone])
          .multiplyScalar(
            view.projectFlow
              ? pin.selected
                ? 0.59
                : 0.24
              : pin.selected
                ? 1.4
                : 0.7,
          );
      }
      renderer.render(world, camera);
    } finally {
      for (const [mat, c] of original) mat.emissive.copy(c);
      original.clear();
      renderer.autoClear = autoClear;
      camera.layers.mask = mask;
    }
    if (view.projectFlow) return view.projectFlow(camera);
    for (const pin of view.pins) {
      const p = locations.get(pin);
      if (!p) {
        view.position(pin, 0, 0, false);
        continue;
      }
      point.copy(p).project(camera);
      view.position(
        pin,
        (1 + point.x) * 50,
        (1 - point.y) * 50,
        Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1,
      );
    }
  }
  return {
    bind,
    paint,
    owner,
    dispose() {
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
