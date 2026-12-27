import { recordSchema } from "../src/components/records/record";
import { readPhotos } from "../src/components/records/photos";

// Match only the inert JSON emitted by build-pump-book.mjs. This is an
// owner-input adapter, never a replacement for the edition or bench checks.
export function readOwnerInput(text: string) {
  const raw = text.trimStart();
  if (raw.length > 32000000) throw Error("Owner input too large");
  let profile: unknown;
  let photos: unknown;
  if (raw.startsWith("<")) {
    const tag = '<script id="reference" type="application/json">';
    const start = raw.indexOf(tag);
    const end = raw.indexOf("</script>", start + tag.length);
    if (start < 0 || start !== raw.lastIndexOf(tag) || end < 0)
      throw Error("Missing or ambiguous offline data");
    const source = JSON.parse(raw.slice(start + tag.length, end));
    if (source.version !== "rm172e.pump.1" ||
        source.assembly?.diagnostics?.version !== source.version ||
        source.vehicleMatched !== false || source.status !== "reference-only")
      throw Error("Unsupported offline edition");
    profile = source.privateRecord;
    photos = source.privatePhotos;
  } else {
    const kit = JSON.parse(raw);
    if (kit.version !== "cruiser.private.1") throw Error("Expected a private kit");
    profile = kit.record;
    photos = kit.photos;
  }
  const truck = recordSchema.parse(profile);
  if (photos !== undefined) readPhotos(photos, truck);
  return truck;
}
