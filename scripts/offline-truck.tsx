import { readPhotos } from "../src/components/records/photos";
import { recordSchema } from "../src/components/records/record";
import { createRoot } from "react-dom/client";
import { VehicleMap } from "../src/components/explorer/VehicleMap";
import { readFuelBook } from "../src/components/explorer/fuelBook";
import { readPumpBook } from "../src/components/explorer/pumpBook";
import type { PumpReference } from "../src/types/pump";
const raw = document.getElementById("reference")!.textContent!;
const {
  assembly: pump,
  fuel: data,
  privateRecord: profile,
  privatePhotos,
} = JSON.parse(raw) as {
  assembly: PumpReference;
  fuel?: unknown;
  privateRecord?: unknown;
  privatePhotos?: unknown;
};
if (!pump.diagnostics) throw Error("Missing pump reference");
const fuel = data ? readFuelBook(raw, pump.diagnostics) : undefined;

const truck = profile ? recordSchema.parse(profile) : undefined;
const photos =
  truck && privatePhotos ? readPhotos(privatePhotos, truck) : undefined;
const facts = fuel?.pumpFacts ?? readPumpBook(raw, pump.diagnostics);
createRoot(document.getElementById("app")!).render(
  <main id="truck">
    <div id="caption">
      <b>Land Cruiser 80 / 1HD-T</b>
      <span>
        Offline · Schematic · Factory reference · Fitment requires evidence
      </span>
    </div>
    <VehicleMap local={{ pump, facts, fuel, truck, photos }} />
  </main>,
);
