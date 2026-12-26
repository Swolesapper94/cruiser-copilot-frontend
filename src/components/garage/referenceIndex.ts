import { z } from "zod";
import { destination, systems } from "../explorer/graph";
import type { Part } from "../explorer/parts";

const target = z.string().refine((value) => {
  const [group, id, ...rest] = value.split(".");
  return (
    !rest.length &&
    Object.hasOwn(systems, group) &&
    (id === undefined || systems[group as Part].parts.some((p) => p.id === id))
  );
});
const drive = z.url({ protocol: /^https$/, hostname: /^drive\.google\.com$/ });
const key = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const common = z.object({
  id: key,
  title: z.string(),
  note: z.string(),
  category: z.string(),
  groups: z.array(z.string()),
  targets: z.array(target).min(1),
  url: drive,
});
const coord = z.number().nonnegative();
const photo = common.extend({
  kind: z.literal("photo"),
  asset: z.string().regex(/^[a-f0-9]{64}\.webp$/),
});
const diagram = common.extend({
  kind: z.literal("diagram"),
  asset: z.string().regex(/^[a-f0-9]{64}\.gif$/),
  page: z.number().int().positive(),
  period: z.enum(["overlaps_1992", "outside_1992", "check_build_month"]),
  width: z.number().positive(),
  height: z.number().positive(),
  callouts: z.array(
    z.object({
      code: z.string(),
      target: target.optional(),
      // The resolver derives these locally, after validating the library.
      catalogue: z.boolean().optional(),
      family: target.optional(),
      choices: z.array(target).optional(),
      boxes: z.array(z.tuple([coord, coord, coord, coord])),
      candidates: z.array(
        z.object({
          part_number: z.string(),
          period: z.string(),
          application: z.string(),
        }),
      ),
    }),
  ),
});
export const referenceIndex = z.object({
  schema: z.literal(1),
  vehicle: key,
  collection: drive,
  items: z.array(z.discriminatedUnion("kind", [photo, diagram])).min(1),
});
export type Atlas = z.infer<typeof referenceIndex>;
export type Entry = Atlas["items"][number];
export type Drawing = z.infer<typeof diagram>;
export function matchScope(entry: Entry, path: string) {
  return (
    !path || entry.targets.some((t) => t === path || t.startsWith(path + "."))
  );
}
export const normalise = (s: string) => s.toLowerCase().replace(/[\s-]+/g, "");
export function related(a: Entry, b: Entry) {
  return (
    a.kind !== b.kind &&
    (a.groups.some((g) => b.groups.includes(g)) ||
      a.targets.some((k) => b.targets.includes(k)))
  );
}
export function searchable(entry: Entry) {
  const { title, note, id, targets, groups, category } = entry;
  return normalise(
    [
      id,
      title,
      note,
      ...groups,
      category,
      ...targets.flatMap((t) => {
        const d = destination(t);
        return [d.name, systems[d.assembly].name];
      }),
      ...(entry.kind === "diagram"
        ? entry.callouts.flatMap((c) => [
            c.code,
            ...c.candidates.map((p) => p.part_number),
          ])
        : []),
    ].join("|"),
  );
}
export function targetURL(t: string) {
  const { assembly, id } = destination(t);
  return "/?assembly=" + assembly + (id ? "&component=" + id : "");
}
export function calloutIndex(entry: Drawing, term: string) {
  return term
    ? entry.callouts.findIndex(
        (c) =>
          normalise(c.code).includes(term) ||
          c.candidates.some((p) => normalise(p.part_number).includes(term)),
      )
    : -1;
}
