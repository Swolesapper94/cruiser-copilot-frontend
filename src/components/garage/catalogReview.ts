import type { Drawing, Atlas } from "./referenceIndex";
import { resolveDrawing } from "./callouts";
import graph from "../explorer/vehicle.json";

export type Call = Drawing["callouts"][number];
type Plate = {
  id: string;
  group: string;
  subject: string;
  applicability: string;
  option: string;
  owner_reference_ids: string[];
  source_page: number;
  catalog_page: number | null;
  source_drawing_sha256: string;
  status: string;
  in_frame_group: boolean;
  month_in_range: boolean;
};
export type Prior = {
  targets: string[];
  page: number;
  groups: string[];
  period: string;
  links: Record<string, string>;
};
export type Edition = {
  version: 1;
  vehicleKey: string;
  valveTable?: Record<string, { mark: string; kind: string; quantity: number }>;
  valveJoints?: [string, string, string, string][];
  injectorLabels: Record<string, string>;
  vehicle: {
    model_code: string;
    market: string;
    production_month: string;
    catalog_family: string;
    engine: string;
    paint_code: string;
    transmission: string;
    grade_as_listed: string;
  };
  edition: string;
  asOf: string;
  drawings: Plate[];
  views: Record<string, Call[]>;
  usage: string[];
  pixels: Record<string, [number, number]>;
  images: Record<string, string>;
  examples: {
    group: string;
    callout: string | null;
    part_number: string;
    catalog_quantity: number;
    quantity_source: string;
    item: string;
  }[];
  queue: {
    id: string;
    name: string;
    ask: string;
    fields_to_review: string[];
    guidance: string;
    related_catalog_groups: string[];
  }[];
  checks: Record<string, string>;
  archiveGroups: unknown[];
  prior: Record<string, Prior>;
  original: string;
  inspectionLeads: { id: string; groups: string[]; targets: string[] }[];
};
// The original A6 prompt covers axle type, but its field list predates
// rearend. Extend the displayed checklist only. Never change the source
// edition or infer a wheel end from a differential or brake choice.
export function inspectionFields(task: Pick<Edition["queue"][number], "id" | "fields_to_review">) {
  const keys = task.fields_to_review;
  return task.id === "A6" && !keys.includes("rearend") ? [...keys, "rearend"] : keys;
}
export const digest = async (bytes: ArrayBuffer) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
// Only an offline, independently checked edition can provide artwork, links or vehicle scope.
export async function readEdition(
  bytes: ArrayBuffer,
  id: string,
): Promise<Edition> {
  if (
    bytes.byteLength > 24000000 ||
    ![
      "50d1947a02d888c8dcead52bc2c14a0303af2601f34af02f22ab782f0bd7350d",
      "8dd2d014f23df9ae32225a06a345b9a6b48c0fde3ce810f9ea0c5a219e1a9ef4",
    ].includes(await digest(bytes))
  )
    throw Error("Unrecognized edition");
  const pack: Edition = JSON.parse(new TextDecoder().decode(bytes));
  if (
    !id ||
    pack.vehicleKey !==
      (await digest(new TextEncoder().encode("scope:" + id).buffer))
  )
    throw Error("Vehicle mismatch");
  return pack;
}
export function classify(code: string, groups: Set<string>) {
  if (groups.has(code)) return "Group reference";
  if (/^[A-Z0-9]{10}$/.test(code)) return "Printed number · applicability open";
  if (/^\d{5}[A-Z]?$/.test(code)) return "Callout";
  return "Unresolved label";
}
const valid = (t: string) => Object.hasOwn(graph.links, t);
// The raw layer is on a 3:5 grid relative to the PDF artwork. Never edit
// source boxes. Omit uncertain overlays and retain their row in the index.
export function rectangle(b: number[], width: number, height: number) {
  const [x, y, r, d] = b.map((n) => Math.round((n * 5) / 3));
  if (
    b.length !== 4 ||
    b.some((n) => !Number.isFinite(n) || n < 0) ||
    x >= r ||
    y >= d ||
    r > width + 1 ||
    d > height + 1
  )
    return;
  return [x, y, Math.min(width, r) - x, Math.min(height, d) - y];
}
export function mapping(c: Call, prior?: Prior, group?: string) {
  const old = prior?.links[c.code];
  if (old && (!valid(old) || !group || !prior.groups.includes(group)))
    return "Stale";
  if (
    old &&
    ((c.target && c.target !== old) || (c.choices && !c.choices.includes(old)))
  )
    return "Conflict";
  if (old) return "Existing";
  if (c.choices) return "Ambiguous";
  return c.target ? "New suggestion" : c.family ? "Family only" : "Unmapped";
}
export function reconcile(pack: Edition, prior = pack.prior) {
  const groups = new Set(pack.drawings.map((d) => d.group));
  const seen = new Set<string>();
  return pack.drawings.map((d) => {
    const { id, group } = d;
    if (
      seen.has(id) ||
      !pack.views[id] ||
      !pack.pixels[id] ||
      !pack.images[d.source_drawing_sha256]
    )
      throw Error("Incomplete drawing");
    seen.add(id);
    const [width, height] = pack.pixels[id];
    const raw = pack.views[id];
    const bare = resolveDrawing({
      groups: [group],
      targets: [] as string[],
      callouts: raw,
    });
    const before = prior[id];
    const compatible =
      before?.groups.includes(group) && before.page === d.source_page;
    const targets = compatible ? before.targets.filter(valid) : [];
    const links = compatible ? before.links : {};
    const contextual = resolveDrawing({
      groups: [group],
      targets,
      callouts: raw.map((c) => {
        const target = links[c.code];
        return target && valid(target) ? { ...c, target } : c;
      }),
    });
    const rows = bare.callouts.map((c, i) => {
      const kind = classify(c.code, groups);
      const status: ReturnType<typeof mapping> =
        before && !compatible ? "Stale" : mapping(c, before, group);
      const rule = contextual.callouts[i];
      const target =
        status === "Stale" ||
        status === "Conflict" ||
        kind === "Group reference"
          ? undefined
          : rule.target;
      return {
        ...c,
        labelKey:
          id === "2201-0002" ? (pack.injectorLabels[c.code] ?? c.code) : c.code,
        kind,
        status: status as ReturnType<typeof mapping>,
        prior: before?.links[c.code],
        target,
        rule: c,
        contextFamily: rule.family,
        rectangles: c.boxes.map((b) => rectangle(b, width, height)),
      };
    });
    return {
      ...d,
      width,
      height,
      rows,
      prior: before,
      archived: d.catalog_page === null,
    };
  });
}
export type Sheet = ReturnType<typeof reconcile>[number];
export function counts(sheets: Sheet[]) {
  const rows = sheets.flatMap((d) => d.rows);
  const number = (fn: (c: (typeof rows)[number]) => boolean) =>
    rows.filter(fn).length;
  return {
    views: sheets.length,
    unique_artwork: new Set(sheets.map((d) => d.source_drawing_sha256)).size,
    codes: rows.length,
    boxes: rows.reduce((n, c) => n + c.boxes.length, 0),
    candidate_rows: rows.reduce((n, c) => n + c.candidates.length, 0),
    direct: number((c) => !!c.rule.target),
    ambiguous: number((c) => !!c.rule.choices),
    family: number((c) => !!c.rule.family),
    no_link: number((c) => !c.rule.target && !c.rule.choices && !c.rule.family),
    ten_character_codes: number((c) => c.code.length === 10),
  };
}

// Preserve all source dates in the private library. This comparison projects
// only the minimum fields that the drawing join can use.
export function ownerLinks(atlas: Atlas, id: string) {
  if (!id || atlas.vehicle !== id) throw Error("Vehicle mismatch");
  const prior: Record<string, Prior> = Object.create(null);
  const leads: Edition["inspectionLeads"] = [];
  for (const item of atlas.items) {
    if (item.kind === "photo") {
      leads.push({ id: item.id, groups: item.groups, targets: item.targets });
      continue;
    }
    if (Object.hasOwn(prior, item.id)) throw Error("Duplicate drawing");
    const links: Record<string, string> = Object.create(null);
    for (const row of item.callouts) {
      if (!row.target || row.catalogue) continue;
      if (links[row.code] && links[row.code] !== row.target)
        throw Error("Conflicting source links");
      links[row.code] = row.target;
    }
    prior[item.id] = {
      targets: item.targets,
      groups: item.groups,
      page: item.page,
      period: item.period,
      links,
    };
  }
  return { prior, leads };
}
export function linkSummary(sheets: Sheet[], previous: Edition["prior"]) {
  const byId = new Map(sheets.map((d) => [d.id, d]));
  const results = {
    Existing: 0,
    "New suggestion": 0,
    Ambiguous: 0,
    "Family only": 0,
    Unmapped: 0,
    Stale: 0,
    Conflict: 0,
  };
  for (const d of sheets) for (const row of d.rows) results[row.status]++;
  const unresolved = Object.entries(previous).flatMap(([id, data]) => {
    const drawing = byId.get(id);
    if (!drawing) return [id];
    return Object.keys(data.links)
      .filter((code) => !drawing.rows.some((c) => c.code === code))
      .map((code) => id + " · " + code);
  });
  return { results, unresolved };
}
