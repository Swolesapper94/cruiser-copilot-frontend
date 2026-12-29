import * as T from "three";
import type { MeshoptSimplifier } from "three/examples/jsm/libs/meshopt_simplifier.module.js";

// Whole-vehicle motion can submit over a million triangles per frame.
// Use the simplifier shipped with Three only on software WebGL. Swapping
// the index for the color pass leaves ray tests and geometry bounds intact.
export function motionDetail() {
  let simplify: typeof MeshoptSimplifier.simplifySloppy | undefined;
  void import("three/examples/jsm/libs/meshopt_simplifier.module.js")
    .then(async ({ MeshoptSimplifier: lib }) => {
      if (!lib.supported) return;
      await lib.ready;
      simplify = lib.simplifySloppy;
    })
    .catch(() => { /* WebAssembly may be disabled. Keep full geometry. */ });
  const cache = new Map<T.BufferGeometry, {
    version: number;
    proxy?: T.BufferGeometry;
  }>();
  function proxyFor(source: T.BufferGeometry) {
    const position = source.getAttribute("position");
    if (!simplify || !(position instanceof T.BufferAttribute) ||
      !(position.array instanceof Float32Array) || position.itemSize !== 3 ||
      source.groups.length || position.count < 1200) return;
    const previous = cache.get(source);
    if (previous?.version === position.version) return previous.proxy;
    previous?.proxy?.dispose();
    cache.set(source, { version: position.version });
    const triangles = source.index ?
      new Uint32Array(source.index.array) :
      Uint32Array.from({ length: position.count }, (_, i) => i);
    if (triangles.length % 3) return;
    const target = 3 * Math.max(120, Math.floor(triangles.length / 54));
    const [indices] = simplify(triangles, position.array, 3, null, target, 0.018);
    if (!indices.length || indices.length >= 0.85 * triangles.length) return;
    const proxy = new T.BufferGeometry();
    for (const [key, attr] of Object.entries(source.attributes))
      proxy.setAttribute(key, attr);
    proxy.boundingBox = source.boundingBox;
    proxy.boundingSphere = source.boundingSphere;
    proxy.setIndex(new T.BufferAttribute(indices, 1));
    cache.set(source, { version: position.version, proxy });
    return proxy;
  }

  const original = new Map<T.Mesh, T.BufferGeometry>();
  return {
    render(world: T.Scene, paint: () => void) {
      try {
        world.traverseVisible((mesh) => {
          if (!(mesh instanceof T.Mesh) || Array.isArray(mesh.material)) return;
          const proxy = proxyFor(mesh.geometry);
          if (!proxy) return;
          original.set(mesh, mesh.geometry);
          mesh.geometry = proxy;
        });
        paint();
      } finally {
        for (const [mesh, geo] of original) mesh.geometry = geo;
        original.clear();
      }
    },
    dispose() {
      for (const { proxy } of cache.values()) proxy?.dispose();
      cache.clear();
    },
  };
}
