import { parseRegistry } from "../../components/explorer/catalogProfiles";
import type { ReferenceSelection } from "./reference";
import vehicle from "../../components/explorer/vehicle.json";
import fuel from "../../components/explorer/fuel.json";
import registry from "../../components/explorer/configurationRegistry.json";
import { VehicleGraph, type Pack } from "./graph";

const alias: Record<string, string[]> = {
  "tank.screen": ["tank screen", "fuel pickup screen"],
  "pump.feed": ["pump feed", "feed pump", "injection pump feed"],
  "filter.can": [
    "fuel filter",
    "diesel filter",
    "fuel filter element",
    "23303",
  ],
  "rearFull.leftInner": [
    "left rear inner wheel bearing",
    "left rear wheel bearing inspection",
  ],
  "rearFull.rightInner": ["right rear inner wheel bearing"],
  "grille.bumper": ["front bumper", "arb deluxe", "bull bar", "3411050"],
  "radiator.water": ["water pump"],
  "radiator.thermostat": ["thermostat"],
  "exhaust.silencer": ["muffler"],
  "oil.filter": ["engine oil filter"],
  "filter.gasket": ["fuel filter gasket", "fuel filter upper seal"],
  "airBox.inlet": ["snorkel"],
  turbo: ["turbocharger"],
  pump: ["diesel injection pump", "injection pump"],
  injectors: ["fuel injector"],
  radiator: ["cooling system"],
  timing: ["timing belt"],
  automatic: ["automatic transmission"],
  glow: ["glow plugs"],
  rearDiff: ["rear diff", "rear differential"],
  frontAxle: ["front diff"],
  airBox: ["air intake"],
  wheels: ["tires"],
  bonnet: ["hood"],
  pipes: ["injector lines"],
};

// Only this adapter knows the explorer's export format. References select
// options inside one dataset. A different platform registers its own pack.
export const cruiser: Pack = {
  id: registry.platform,
  label: "Land Cruiser 80",
  release: registry.release,
  engine: registry.engine,
  defaultProfile: registry.profiles[0].id,
  profiles: registry.profiles,
  options: fuel.options,
  restrictions: fuel.optionalParts,
  compatibility: { engine: [0] },
  systems: vehicle.systems,
  links: vehicle.links,
  aliases: alias,
  routes: fuel.routes,
  animations: vehicle.motion.routes,
  circuits: vehicle.motion.circuits,
  symptoms: fuel.symptoms,
  modes: fuel.modes,
  checks: fuel.checks,
  operations: Object.values(vehicle.serviceOperations),
};
export function library(packs: Pack[]) {
  const out = new Map<string, VehicleGraph>();
  for (const pack of packs) {
    if (out.has(pack.id)) throw Error("Duplicate vehicle pack");
    out.set(pack.id, new VehicleGraph(pack));
  }
  return out;
}
export const catalog = library([cruiser]);

// Match compatible profiles added by the paired catalog after this export.
// Do not forward questions, cookies or customer-supplied URLs to that service.
export async function resolveReference(selection?: ReferenceSelection) {
  const graph = catalog.get(selection?.pack ?? cruiser.id);
  if (!graph) return;
  const profile = selection?.profile;
  if (!profile || graph.data.profiles.some((p) => p.id === profile))
    return graph.resolve(selection);
  const base = process.env.CRUISER_API_ORIGIN;
  if (!base || graph.data.id !== registry.platform) return;
  try {
    const url = new URL(base);
    if (url.protocol !== "https:" || url.origin !== base) return;
    const response = await fetch(url.origin + "/api/catalog/v1/registry", {
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(3000),
      next: { revalidate: 120 },
    });
    if (!response.ok) return;
    const remote = parseRegistry(await response.json());
    return graph.resolve(selection, remote.profiles);
  } catch {
    return;
  }
}
