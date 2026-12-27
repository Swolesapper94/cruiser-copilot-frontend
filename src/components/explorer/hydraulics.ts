import graph from "./vehicle.json";
import type { Route } from "./motion";

export const ranges = graph.motion.hydraulic;
export const selectorOrder = ["P", "R", "N", "D", "3", "2", "L"];
export function hydraulicState(route: Route) {
  return route.domain === "hydraulic"
    ? ranges.find((s) => s.id === route.id)
    : undefined;
}
export function selectorTravel(selector: string) {
  const n = selectorOrder.indexOf(selector);
  if (n < 0) throw Error("Unknown selector range");
  return (n - 3) * 0.026;
}
