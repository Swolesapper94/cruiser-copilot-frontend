import type { PumpDiagnostics } from "../../types/pump";
import { readFuelBook } from "../explorer/fuelBook";
import { recordSchema } from "./record";
import { readPhotos } from "./photos";

// All validation runs in this browser. Only the app's public diagnostic graph
// determines the allowed fields and units for private reference rows.
export function readPrivateKit(value: unknown, graph: PumpDiagnostics) {
  if (
    !value ||
    typeof value !== "object" ||
    !("version" in value) ||
    value.version !== "cruiser.private.1" ||
    !("record" in value) ||
    !("photos" in value) ||
    !("reference" in value)
  )
    throw Error("Invalid kit");
  const record = recordSchema.parse(value.record);
  const photos = readPhotos(value.photos, record);
  const fuel = readFuelBook(JSON.stringify(value.reference), graph);
  return { record, photos, fuel };
}
