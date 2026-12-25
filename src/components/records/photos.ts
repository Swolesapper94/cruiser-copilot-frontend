import { z } from "zod";
import snapshot from "../explorer/vehicle.json";
import type { TruckRecord } from "./record";

const unit = z.number().min(0).max(1);
const photo = z
  .strictObject({
    entry: z.string().min(1).max(80),
    label: z.string().trim().min(1).max(35),
    // Fractional bounds in the original, upright photograph.
    bounds: z.tuple([unit, unit, unit, unit]),
    aspect: z.number().min(0.2).max(5),
    image: z
      .string()
      .max(9500000)
      .refine(
        (s) =>
          s.startsWith("data:image/jpeg;base64,/9j/") ||
          s === "/api/garage/files/side" ||
          s === "/api/garage/files/front",
      ),
    points: z
      .array(
        z.strictObject({
          target: z.string().refine((t) => Object.hasOwn(snapshot.links, t)),
          x: unit,
          y: unit,
        }),
      )
      .min(1)
      .max(14),
  })
  .refine(
    ({ bounds: [l, t, w, h], points }) =>
      w > 0.08 &&
      h > 0.08 &&
      l + w <= 1 &&
      t + h <= 1 &&
      points.every((p) => p.x >= l && p.x <= l + w && p.y >= t && p.y <= t + h),
  );
const schema = z
  .strictObject({
    version: z.literal("cruiser.photos.1"),
    vehicle: z.string().min(1).max(80),
    views: z.array(photo).min(1).max(12),
  })
  .refine((p) => new Set(p.views.map((v) => v.entry)).size === p.views.length);
export type PhotoBook = z.infer<typeof schema>;
export function readPhotos(
  value: unknown,
  truck: TruckRecord,
  cloud = false,
): PhotoBook {
  const book = schema.parse(value);
  if (
    book.vehicle !== truck.id ||
    !book.views.every((v) =>
      v.image.startsWith(cloud ? "/api/garage/files/" : "data:"),
    ) ||
    (!cloud &&
      !book.views.every((p) =>
        truck.entries.some((e) => e.kind === "photo" && e.id === p.entry),
      ))
  )
    throw Error("Profile mismatch");
  // A removed history entry hides just that photo. Keep the other
  // provisioned views and the truck's manual tables available.
  if (cloud)
    return {
      ...book,
      views: book.views.filter((p) =>
        truck.entries.some((e) => e.kind === "photo" && e.id === p.entry),
      ),
    };
  return book;
}
