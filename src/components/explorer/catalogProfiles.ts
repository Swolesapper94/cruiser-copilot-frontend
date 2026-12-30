import { z } from "zod";
import bundled from "./configurationRegistry.json";
import fuel from "./fuel.json";
import type { Profile } from "./fuelBook";

// A profile may select existing options only. Neither a new renderer nor a
// revised option dictionary can silently take over an older viewer.
const configuration = z
  .strictObject({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,90}$/),
    model: z.enum(["HDJ80", "HDJ81"]),
    trim: z.string().trim().min(1).max(180).optional(),
    market: z.string().trim().min(1).max(180).optional(),
    month: z
      .string()
      .regex(/^[12]\d{3}-(0[1-9]|1[0-2])$/)
      .optional(),
    options: z.record(z.string(), z.number().int().nonnegative()),
  })
  .refine(
    (p) =>
      p.options.engine === 0 &&
      Object.entries(p.options).every(
        ([k, v]) =>
          Object.hasOwn(fuel.options, k) &&
          v < fuel.options[k as keyof typeof fuel.options].length,
      ) &&
      (p.options.chassis === undefined ||
        fuel.options.chassis[p.options.chassis].startsWith(p.model)),
  );
const schema = z
  .strictObject({
    schema: z.literal(bundled.schema),
    platform: z.literal(bundled.platform),
    engine: z.literal(bundled.engine),
    template: z.literal(bundled.template),
    viewerRevision: z.literal(bundled.viewerRevision),
    release: z.string().regex(/^lc80-[0-9a-f]{24}$/),
    profiles: z.array(configuration).min(1).max(1000),
  })
  .refine(
    (r) => new Set(r.profiles.map((x) => x.id)).size === r.profiles.length,
  );
export type FactoryReference = z.infer<typeof configuration>;
export function parseRegistry(value: unknown) {
  return schema.parse(value);
}
export const defaultRegistry = parseRegistry(bundled);
export const labelOf = (c: FactoryReference) =>
  [
    c.model,
    c.trim,
    c.market,
    c.month,
    c.options.transmission === undefined
      ? "Transmission open"
      : fuel.options.transmission[c.options.transmission],
  ]
    .filter(Boolean)
    .join(" · ");
export function choicesOf(c: FactoryReference): Profile {
  return {
    ...Object.fromEntries(
      Object.entries(c.options).map(([k, v]) => [k, String(v)]),
    ),
    ...(c.month ? { month: c.month } : {}),
  };
}
export async function fetchRegistry(signal: AbortSignal) {
  const base = (
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
  ).replace(/\/$/, "");
  const res = await fetch(base + "/api/catalog/v1/registry", {
    signal,
    credentials: "omit",
    cache: "no-store",
  });
  if (!res.ok) throw Error("Catalog unavailable");
  return parseRegistry(await res.json());
}
