// Geometry and graph parity without a GPU. Run through npm run check:model.
import assert from "node:assert/strict";
import { makeTruck } from "../src/components/explorer/model";
import { makePump } from "../src/components/explorer/pumpModel";
import { ids } from "../src/components/explorer/parts";
import {
  systems,
  connections,
  destination,
} from "../src/components/explorer/graph";
import { pumpParts } from "../src/components/explorer/pumpParts";
const truck = makeTruck(),
  pump = makePump();
assert.deepEqual([...ids].sort(), Object.keys(systems).sort());
let parts = 0;
for (const group of ids) {
  const assembly = truck.get(group);
  if (assembly) assert(assembly.tracks.some((t) => t.view !== "detail"));
  const tracks =
    group === "pump"
      ? pump.tracks
      : assembly!.tracks.filter((t) => t.view !== "truck");
  const names = new Set(tracks.map((t) => t.mesh.name));
  assert.deepEqual(
    [...names].sort(),
    systems[group].parts.map((p) => p.id).sort(),
    group,
  );
  assert(
    new Set(tracks.map((t) => t.travel.toArray().join(","))).size > 1,
    group + " cannot separate",
  );
  for (const t of tracks) {
    const geometry = t.mesh.geometry;
    geometry.computeBoundingSphere();
    assert(
      Number.isFinite(geometry.boundingSphere?.radius) &&
        geometry.boundingSphere!.radius > 0,
    );
    assert(t.travel.toArray().every(Number.isFinite));
  }
  for (const part of systems[group].parts) {
    parts++;
    if (group === "pump")
      assert.equal(pumpParts[part.id as keyof typeof pumpParts], part.name);
    const links = connections(group, part.id);
    assert(links.length, group + "." + part.id);
    for (const e of links) {
      const d = destination(e.target);
      assert(systems[d.assembly].parts.some((p) => p.id === d.id));
    }
  }
}
console.log(
  ids.length,
  "assemblies and",
  parts,
  "component groups match selectable meshes and links.",
);
