import type { Profile } from "../explorer/fuelBook";
import type { Edition, Sheet } from "./catalogReview";
import { period } from "./fitmentReview";

export const driveViews = {
  "3512-0002": ["Hydraulic stack", "A442F", "AT-30–33", "valve"],
  "3512-0003": [
    "Front upper body",
    "A440F / A442F",
    "AT-30–32 · assembly only",
    "frontBody",
  ],
  "3512-0004": [
    "Rear upper body",
    "A440F / A442F",
    "AT-30–32 · assembly only",
    "rearBody",
  ],
  "3512-0006": ["Lower body", "A442F", "AT-30–32 · assembly only", "lowerBody"],
  "3512-0008": [
    "Set bolts and washers",
    "A442F",
    "MC K674 · set hardware",
    "setBolts",
  ],
  "3608-0001": ["Assembly choices", "HF1A / HF2A / HF2AV", "TF-2", ""],
  "3609-0001": ["Part-time housing", "HF1A", "TF-49 / 71 / 75", "case"],
  "3609-0002": ["Full-time housing", "HF2A", "TF-4 / 29 / 33", "case"],
  "3610-0001": ["Part-time gear train", "HF1A", "TF-59 / 63 / 65", "input"],
  "3610-0003": ["Full-time gear train", "HF2A", "TF-12 / 16 / 20", "input"],
  "3611-0001": ["Shift linkage", "Verify linkage", "TF-4 / 49", "rangeFork"],
} as const;
export const drivePlates = Object.keys(driveViews);
export const driveView = (id: string) =>
  Object.hasOwn(driveViews, id)
    ? driveViews[id as keyof typeof driveViews]
    : undefined;

export { transferContexts, controlHolds } from "../explorer/driveGroups";
const valve: Record<string, string> = {
  "35440": "frontBody",
  "35430": "rearBody",
  "35420": "lowerBody",
  "35434": "separator",
  "35432": "separator",
  "35433": "separator",
  "35303": "strainer",
  "35339": "pickupSeal",
};
const train: Record<string, string> = {
  "36211": "input",
  "36212": "inputGear",
  "36212A": "bearings",
  "36212F": "bearings",
  "36212C": "snapRings",
  "36212D": "snapRings",
  "36213B": "snapRings",
  "36221": "idler",
  "36221G": "tapers",
  "36221H": "tapers",
  "33481P": "speed",
};
const full: Record<string, string> = {
  "36224": "idlerLow",
  "36235A": "lowSleeve",
  "41311M": "carrier",
  "41341A": "spider",
  "41342C": "spider",
};
export function driveSite(
  d: Sheet,
  code: string,
  box: number,
  profile: Profile,
  month: string,
  pack: Edition,
  conflict = false,
) {
  const view = driveView(d.id),
    r = d.rows.find((c) => c.code === code);
  if (
    !view ||
    d.archived ||
    !r ||
    !r.rectangles[box] ||
    d.group !== d.id.slice(0, 4)
  )
    return;
  const [title, variant, source, parent] = view;
  const auto = d.group === "3512",
    option = auto ? profile.autocode : profile.transfercase;
  const selected =
    option === undefined
      ? undefined
      : (auto ? ["A442F", "A440F"] : ["HF2A", "HF1A"])[Number(option)];
  const excluded =
    conflict ||
    (auto && profile.transmission === "0") ||
    (option !== undefined &&
      (!selected || (d.group !== "3611" && !variant.includes(selected))));
  const hardware = d.id === "3512-0008" ? pack.valveTable?.[code] : undefined;
  let node: string | undefined;
  if (d.id === "3512-0002") node = valve[code];
  if (hardware) node = "setBolts";
  if (d.group === "3610")
    node = train[code] ?? (d.id === "3610-0003" ? full[code] : undefined);
  const root = auto ? "automatic" : "transfer";
  const targets = excluded
    ? []
    : [...new Set([node, parent].filter(Boolean).map((id) => root + "." + id))];
  if (!excluded && !parent) targets.push(root);
  if (!excluded && d.id === "3610-0003" && code === "41331B")
    targets.push("transfer.frontSide", "transfer.rearSide");
  const inPeriod = r.candidates.filter(
    (c) => c.application.includes("HDJ81") && period(c, month) !== "Excluded",
  );
  return {
    title,
    variant,
    source,
    excluded,
    hardware,
    targets,
    inPeriod,
    auto,
    status: excluded
      ? "Excluded by comparison"
      : node
        ? "Drawing relationship"
        : "Assembly context only",
    blocker: excluded
      ? "Check comparison filters and replacements"
      : !selected
        ? "A5 · Verify tags and control generation"
        : "A5 · Comparison only. Verify installed revision, options and service literature",
    orderable: false,
    serviceReady: false,
  };
}
