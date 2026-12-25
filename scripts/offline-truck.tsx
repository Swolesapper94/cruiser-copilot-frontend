import { createRoot } from "react-dom/client";
import { VehicleMap } from "../src/components/explorer/VehicleMap";
import { readFuelBook } from "../src/components/explorer/fuelBook";
import { readPumpBook } from "../src/components/explorer/pumpBook";
import type { PumpReference } from "../src/types/pump";
const raw = document.getElementById("reference")!.textContent!;
const pump: PumpReference = JSON.parse(raw).assembly;
if (!pump.diagnostics) throw Error("Missing pump reference");
const fuel = JSON.parse(raw).fuel
  ? readFuelBook(raw, pump.diagnostics)
  : undefined;
const facts = readPumpBook(raw, pump.diagnostics);
createRoot(document.getElementById("app")!).render(
  <main id="truck">
    <div id="caption">
      <b>Land Cruiser 80 / 1HD-T</b>
      <span>Offline · Schematic · Vehicle and pump unverified</span>
    </div>
    <VehicleMap local={{ pump, facts, fuel }} />
  </main>,
);
