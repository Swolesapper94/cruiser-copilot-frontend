import type { ServiceInput } from "../explorer/servicePlan";

// Explanations only. The service graph and sourcing rules own eligibility.
export function filterHold(
  piece: string,
  work: ServiceInput,
  matches: number,
  kind?: string,
) {
  if (matches > 1)
    return {
      title: "Check the exact position",
      reason: "More than one position matches. Verify the location before comparing products.",
    };
  if (piece === "drainRing" && kind === "inspect")
    return {
      title: "Inspect only",
      reason: "This small seal sits on the drain plug. The current plan calls for inspection only. No replacement is selected.",
    };
  if (piece === "head" || work.head === "modified")
    return {
      title: "Verify the filter head",
      reason: "Check the head marking, heater and connections. Confirm any modifications before choosing a part.",
      scope: true,
    };
  if (piece === "ring") {
    if (work.transfer === "no")
      return {
        title: "No switch transfer",
        reason: "The larger switch seal is outside this service plan. Check the switch arrangement if that changes.",
        scope: true,
      };
    if (kind === "conditional" || !work.transfer || work.transfer === "unknown")
      return {
        title: "Will the existing switch be transferred?",
        reason: "Confirm switch transfer in Scope before comparing the larger O-ring. The drain plug has a separate seal.",
        scope: true,
      };
  }
  if (piece === "gasket" || piece === "media")
    return {
      title: "Included in the filter element",
      reason: "The service counts one element with its gasket. Select the filter canister to review that unit.",
    };
  return {
    title: "No separate product selected",
    reason: "There is no supported purchase position for this piece in the current service. Confirm its identity and packaging.",
  };
}
