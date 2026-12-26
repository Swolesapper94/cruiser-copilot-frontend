import { useSyncExternalStore } from "react";
const motion = () => window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribe(fn: () => void) {
  const q = motion();
  q.addEventListener("change", fn);
  return () => q.removeEventListener("change", fn);
}
const reduced = () => motion().matches;
const server = () => true;

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, reduced, server);
}
