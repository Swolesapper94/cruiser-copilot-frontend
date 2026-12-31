import type { Inspection } from "./shopQuote";
import { serviceOperations } from "./servicePlan";

// The shop accepts assessment requests, never a priced Work estimate. Whitelist
// job IDs instead of serializing a visit, equipment answers or private evidence.
export function requestOptions(jobs: string): Inspection[] {
  const ids = new Set(jobs.split(","));
  const options: Inspection[] = [];
  function propose(key: keyof typeof serviceOperations, name: string, check: string) {
    options.push({
      target: serviceOperations[key].target,
      symptom: "Proposed work: " + name + ". Please assess and quote only.",
      equipment: check,
    });
  }
  if (ids.has("filter"))
    propose("filter", "Fuel filter service", "Verify filter head, heater and warning switch");
  if (ids.has("radiator"))
    propose("radiator", "Radiator replacement review", "Verify cooler routing and supports");
  if (ids.has("intercooler"))
    propose("intercooler", "Intercooler proposal", "Verify route, clearances and mounting");
  if (ids.has("inspect") || ids.has("replace"))
    propose("pump", ids.has("replace") ? (ids.has("inspect") ? "Pump inspection and possible replacement" : "Pump replacement review") : "Pump inspection and timing check", "Verify pump identification and timing procedure");
  const positions = [1,2,3,4,5,6].filter(n => ids.has("injectors.holder@" + n));
  if (positions.length)
    propose("holder", "Injector holder review " + positions.map(n=>"C"+n).join(", "), "Verify holder positions and shared return hardware");
  return options;
}
