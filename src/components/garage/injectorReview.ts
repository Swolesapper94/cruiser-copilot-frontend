import type { Edition, Sheet, Call } from "./catalogReview";
import { period } from "./fitmentReview";
import { holderSite } from "../records/positionHistory";

export const nozzleSheet = "2201-0002",
  mountSheet = "5251-0001";
export const cylinders = [1, 2, 3, 4, 5, 6] as const;
export type SiteNote = {
  title: string;
  classification:
    "set" | "interface" | "internal" | "drawing" | "reference" | "blocked";
  targets: string[];
  reason: string;
  source: string;
  stack?: string;
};
const note = (
  title: string,
  classification: SiteNote["classification"],
  targets: string[],
  reason: string,
  source: string,
  stack?: string,
): SiteNote => ({ title, classification, targets, reason, source, stack });
const stack = "RM172E FU-18 · PDF 157 · FU2880",
  mount = "RM172E FU-17 / 26 · PDF 156 / 165 · removal 4, installation 1",
  back = "RM172E FU-16 / 26 · PDF 155 / 165 · removal 3, installation 2";
// Group and box matter. A site here is a feature on a drawing, never proof of cylinder identity.
export function injectorSite(
  id: string,
  code: string,
  box: number,
  n: number,
): SiteNote | undefined {
  if (
    id !== nozzleSheet ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 6 ||
    box < 0 ||
    !Number.isInteger(box) ||
    box >= (["23600", "23627B", "23631", "23770C"].includes(code) ? 2 : 1)
  )
    return;
  const internal = (title: string, t: string, why: string) =>
    note(title, "internal", ["injectors." + t], why, stack);
  const loose =
    "Drawing only · verify the exact identifier and replacement rule.";
  switch (code) {
    case "11176":
      return note(
        "Nozzle seat",
        "interface",
        ["injectors.seat", "engine.head"],
        "One new seat per disturbed holder under this procedure.",
        mount,
        "Holder → seat → head",
      );
    case "23600":
      return note(
        box ? "Installed arrangement" : "Set boundary",
        "set",
        ["injectors.holder", "pipes.line" + n],
        "Select the cylinder explicitly. The inset and installed view describe the same set.",
        mount,
        "Pipe union → holder → seat → head",
      );
    case "23618":
      return internal(
        "No. 1 pressure spring",
        "spring",
        "Internal spring bears on the pressure pin. Exclude from complete set scope.",
      );
    case "23619":
      return internal(
        "Pressure pin",
        "pin",
        "Transfers spring load within the holder. Verify wear during specialist service.",
      );
    case "23620":
      return note(
        "Matched nozzle and needle",
        "internal",
        ["injectors.nozzle", "injectors.needle"],
        "Treat as a matched assembly. Do not order two children for one nozzle.",
        stack + " · FU-19 inspection 2",
        "Distance piece → nozzle body and needle → retaining nut",
      );
    case "23624":
      return note(
        "Retaining nut",
        "internal",
        ["injectors.nut", "injectors.holder"],
        "Internal assembly only. Test fixture and assembled conditions differ.",
        "RM172E FU-23 / 24 · PDF 162 / 163 · 2c and 3b",
        "Holder thread ↔ nut enclosing nozzle stack",
      );
    case "23627A":
      return note(
        "Hollow return bolt",
        "interface",
        ["pipes.bolts", "pipes.leakage", "injectors.holder"],
        "One per return banjo. Inspect separately from clamp bolts.",
        back,
        "Bolt → upper gasket → return eye → lower gasket → holder",
      );
    case "23627B":
      return note(
        box ? "Upper return seal" : "Lower return seal",
        "interface",
        ["pipes.washers", "pipes.bolts", "pipes.leakage"],
        "Two gaskets per return eye. Replace all disturbed gaskets under this procedure.",
        back,
        box ? "Hollow bolt ↔ return eye" : "Return eye ↔ holder",
      );
    case "23631":
      return note(
        box ? "Spring shim" : "Capsule shim",
        "blocked",
        box
          ? ["injectors.shim", "injectors.spring"]
          : ["injectors.adjust", "injectors.capsule"],
        box
          ? "First opening setting. Thickness requires the assembled test."
          : "Pre-lift setting. Thickness requires the capsule measurement.",
        stack + (box ? " · FU-24–25 step 3" : " · FU-20–22 step 1"),
        box ? "Capsule → shim → spring" : "Holder → shim → capsule",
      );
    case "23659":
      return internal(
        "Distance piece",
        "distance",
        "Positioned by straight pins at the nozzle. Keep the original stack together.",
      );
    case "23661":
      return internal(
        "Capsule subassembly",
        "capsule",
        "Second opening uses a distinct fixture state. Preserve the separate plug screw procedure.",
      );
    case "23695":
      return note(
        "Holder clamp",
        "interface",
        ["injectors.clamp", "injectors.holder"],
        "One per holder. Renewal requires evidence.",
        mount,
        "Clamp bears on holder and cylinder head",
      );
    case "23760":
      return note(
        "Shared leakage pipe",
        "interface",
        ["pipes.leakage", "pipes.tail"],
        "One shared assembly. Six banjos are disturbed under the manual removal sequence.",
        back,
        "Return eyes → common line → hose",
      );
    case "23770":
      return note(
        "Return line interface",
        "blocked",
        ["pipes.returnPipe", "pipes.tail", "lines.frontReturn"],
        "Separate pipe from hose. June boundary needs part-specific review.",
        "2201 → 7751 · confirm routing",
      );
    case "23770B":
      return note(
        "Return hose",
        "interface",
        ["pipes.tail", "pipes.leakage"],
        "Check original length, replacements and routing.",
        back,
        "Leakage pipe ↔ hose ↔ return pipe",
      );
    case "23770C":
      return note(
        box ? "Hose clip · lower" : "Hose clip · upper",
        "blocked",
        ["pipes.tailClips", "pipes.tail"],
        "One at each end of the short hose. No verified reuse rule.",
        "2201 · return hose detail",
      );
    case "7751":
      return note(
        "Fuel tank and tube",
        "reference",
        ["tank"],
        "Group pointer to return plumbing. Excluded from order.",
        "2201 → 7751",
      );
    case "straightPin":
      return note(
        "Straight pins",
        "drawing",
        ["injectors.dowels", "injectors.distance"],
        "Paired alignment pins in the internal stack. " + loose,
        stack,
      );
    case "clampBolt":
      return note(
        "Clamp bolt",
        "drawing",
        ["injectors.bolt", "injectors.clamp", "engine.head"],
        "One per clamp. " + loose,
        mount,
        "Bolt → washer → clamp → head",
      );
    case "clampWasher":
      return note(
        "Clamp washer",
        "drawing",
        ["injectors.washer", "injectors.bolt"],
        "Separate from the return seals. " + loose,
        mount,
        "Bolt head ↔ clamp",
      );
    case "holderRing":
      return note(
        "Holder O-ring",
        "drawing",
        ["injectors.seal", "injectors.holder"],
        "New for disturbed holders. Confirm the installed seal and contents of the set.",
        mount,
        "Holder circumference ↔ head bore",
      );
  }
}
export function catalogueLine(pack: Edition, c: Call) {
  return pack.examples.find(
    (x) =>
      x.group === "2201" &&
      (x.callout ?? x.part_number.replaceAll("-", "")) === c.code,
  );
}
export function sourceCandidates(c: Call, month?: string) {
  return c.candidates.filter((r) => period(r, month) !== "Excluded");
}
export const joints = [
  [
    "Clamp to head",
    "injectors.bolt",
    "seating/53",
    "FU-26 · 165 · 1c",
    "Washer and holder clamp in place",
  ],
  [
    "Leakage pipe to holder",
    "pipes.bolts",
    "leakoff/52",
    "FU-26 · 165 · 2a",
    "New gaskets on both sides of each eye",
  ],
  [
    "Line to holder",
    "pipes.unions",
    "pipe/46",
    "FU-26 · 165 · 3",
    "Nozzle end only. Pump end has a different locator.",
  ],
  [
    "Nut to holder",
    "injectors.nut",
    "stack/60",
    "FU-23 / 24 · 162 / 163 · 2c / 3b",
    "Internal repair only. Separate capsule fixture and complete stack.",
  ],
] as const;
export const serviceChecks = [
  [
    "seating",
    "FU-16–17 / 26 · PDF 155–156 / 165",
    "Preserve positions. Review intake access, six pipe unions, shared return and holder hardware.",
  ],
  [
    "stack",
    "FU-18–19 · PDF 157–158",
    "Internal parts, matched nozzle inspection and cleanliness.",
  ],
  [
    "second",
    "FU-20–23 · PDF 159–162",
    "Pre-lift measurement and second opening check with specialist tooling.",
  ],
  [
    "first",
    "FU-24–25 · PDF 163–164",
    "Restore the full stack for first opening.",
  ],
  [
    "leakoff",
    "FU-26 · PDF 165 · steps 1–5",
    "Review new sealing parts, return line, pipe unions, intake and leak check.",
  ],
] as const;
// Service exposure and purchasing are separate. In FU-16 all six unions are
// disconnected and the common return removed even for a single review.
export function operation(sheet: Sheet, n: number, all = false) {
  if (sheet.id !== nozzleSheet || !Number.isInteger(n) || n < 1 || n > 6)
    throw Error("Unknown holder position");
  const sites = (all ? cylinders : [n]).map(holderSite);
  const q = sites.length;
  const plan = [
    [
      "23600",
      "Complete holder set",
      q,
      "per selected cylinder",
      "Confirm installed revision and set contents",
    ],
    [
      "11176",
      "Seat",
      q,
      "per disturbed holder",
      "New per FU-26 · check inclusion",
    ],
    [
      "holderRing",
      "O-ring",
      q,
      "per disturbed holder",
      "New per FU-26 · verify inclusion and fit",
    ],
    ["23695", "Clamp", q, "per holder", "Reuse decision open"],
    [
      "clampBolt",
      "Clamp bolt",
      q,
      "per clamp",
      "Grade, dimensions and renewal open",
    ],
    [
      "clampWasher",
      "Clamp washer",
      q,
      "per clamp",
      "Dimensions and renewal open",
    ],
    [
      "23760",
      "Leakage pipe",
      1,
      "shared assembly",
      "Check routing and condition",
    ],
    ["23627A", "Hollow bolts", 6, "common return removed", "Renewal open"],
    [
      "23627B",
      "Return gaskets",
      12,
      "two per eye × six",
      "New per FU-26 · verify supply quantity",
    ],
    [
      "",
      "Pipe unions",
      6,
      "six lines · FU-16 step 2",
      "Existing interfaces only, no purchase implied",
    ],
  ] as const;
  const lines = plan.map(([key, title, qty, basis, blocker]) => {
    const row = sheet.rows.find((c) => c.labelKey === key);
    if (key && !row) throw Error("Missing operation line");
    return {
      code: row?.code ?? "",
      title,
      qty,
      basis,
      blocker,
      row,
      orderable: false,
    };
  });
  return {
    sites,
    lines,
    ready: false,
    excluded: sheet.rows.filter((c) => !lines.some((l) => l.code === c.code)),
  };
}
