import type { Mesh } from "three";

// Leave source geometry intact for the truck and the ontology. Both engine
// and turbo views look into the +Z half of the same hardware.
export function turboSection(meshes: Mesh[], open: boolean) {
  const restore: (() => void)[] = [];
  const hot = meshes.find((m) => m.name === "turbine");
  for (const mesh of meshes) {
    const { name } = mesh;
    // Keep the pin, clevis and diaphragm together during a live explosion.
    if (hot && (name === "actuator" || name === "gate"))
      mesh.position.copy(hot.position);
    if (hot && name === "signal") mesh.position.copy(hot.position);
    if (!open || !["compressor", "turbine", "centre"].includes(name)) continue;
    const original = mesh.geometry,
      cut = original.clone();
    const position = cut.attributes.position,
      faces: number[] = [];
    for (let i = 0; i < position.count; i += 3) {
      const z =
        (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3;
      const y =
        (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3;
      if (z < -0.527 || y > 1.112) faces.push(i, i + 1, i + 2);
    }
    cut.setIndex(faces);
    mesh.geometry = cut;
    restore.push(() => {
      mesh.geometry = original;
      cut.dispose();
    });
  }
  return () => {
    for (const undo of restore) undo();
  };
}
