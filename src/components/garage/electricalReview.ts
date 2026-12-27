import type { Sheet } from "./catalogReview";
import { linkedEquipment, type Profile } from "../explorer/fuelBook";

// Callout locators apply only to these early drawings. Block layout alone
// cannot identify a blade rating, conductor, connector cavity or fitted option.
export const clusterPlate = "8301-0002",
  socketPlate = "8301-0005",
  relayPlate = "8401-0006";
const locations: Record<string, Record<string, string[]>> = {
  [clusterPlate]: {
    "83110": ["meters.speed", "meters.odo"],
    "83242": ["meters.tach"],
    "83132": ["meters.case"],
    "83134": ["meters.lens", "meters.mask"],
    "83247": ["meters.board"],
    "83145": ["meters.warning"],
    "83145A": ["meters.warning"],
  },
  [socketPlate]: { "83101": ["meters.bulbs"], "83101B": ["meters.bulbs"] },
  [relayPlate]: {
    "82611": ["distribution"],
    "82661": ["distribution.cover"],
    "82610A": ["distribution.block"],
    "82600F": ["distribution"],
    "27790": ["distribution.cubeRelay"],
    "85916P": ["distribution.cubeRelay", "switchgear.relay"],
    "85931B": ["distribution.canRelay"],
    "86530": ["distribution.canRelay"],
    "88630H": ["distribution.canRelay"],
  },
};
export function electricalSite(
  d: Sheet,
  code: string,
  box: number,
  p: Profile,
) {
  if (
    d.archived ||
    !Object.hasOwn(locations, d.id) ||
    d.group !== d.id.slice(0, 4) ||
    !d.rows.find((r) => r.code === code)?.rectangles[box]
  )
    return;
  const nodes = locations[d.id][code];
  if (!nodes) return;
  const targets = nodes.filter((k) => linkedEquipment(p, k));
  return {
    targets,
    prompt: d.id === relayPlate ? "B2" : "B6",
    excluded: targets.length !== nodes.length,
  };
}
