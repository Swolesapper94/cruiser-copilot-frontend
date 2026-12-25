import snapshot from "./vehicle.json";
import type { Part } from "./parts";

export const systems = snapshot.systems;
const edges: Record<string, { relation: string; target: string }[]> =
  snapshot.links;
export const connections = (group: Part, component: string | null = null) =>
  edges[group + (component ? "." + component : "")] ?? [];
export const partDetail = (group: Part, id: string | null) =>
  systems[group].parts.find((p) => p.id === id);
export function destination(target: string) {
  const [group, id] = target.split(".");
  const assembly = group as Part;
  return {
    assembly,
    id: id ?? null,
    name: partDetail(assembly, id)?.name ?? systems[assembly].name,
  };
}
