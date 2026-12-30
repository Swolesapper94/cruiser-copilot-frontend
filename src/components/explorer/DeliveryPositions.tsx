import rig from "./deliveryRig.json";
import s from "./explorer.module.css";
import type { Part } from "./parts";

export function DeliveryPositions({
  assembly,
  component,
  station,
  holderControls,
  choose,
  visit,
}: {
  assembly: Part | null;
  component: string | null;
  station: number;
  holderControls: boolean;
  choose: (n: number) => void;
  visit: (part: Part, id: string, n: number) => void;
}) {
  const pipe =
    assembly === "pipes"
      ? rig.stations.find((x) => x.pipe === "pipes." + component)
      : undefined;
  const pump = assembly === "pump" && component === "delivery";
  const injector =
    assembly === "injectors" &&
    ["holder", "nozzle", "needle"].includes(component ?? "");
  if (!pipe && !pump && !injector) return null;
  const row = pipe ?? rig.stations.find((x) => x.station === station);
  return (
    <div
      className={s.cylinders + " " + s.deliveryPath}
      role="group"
      aria-label="Fuel delivery path"
    >
      <h4>
        {row ? "Cylinder " + row.station + " · Fuel path" : "Trace a cylinder"}
      </h4>
      {!pipe && !(injector && holderControls) && (
        <div>
          {[0, ...rig.stations.map((t) => t.station)].map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={station === n}
              onClick={() => choose(n)}
            >
              {n || "All"}
            </button>
          ))}
        </div>
      )}
      {row && (
        <>
          <div>
            {!pump && (
              <button
                type="button"
                onClick={() => visit("pump", "delivery", row.station)}
              >
                Valve
              </button>
            )}
            {!pipe && (
              <button
                type="button"
                onClick={() => visit("pipes", row.pipe.slice(6), row.station)}
              >
                Pipe {row.station}
              </button>
            )}
            {!injector && (
              <button
                type="button"
                onClick={() => visit("injectors", "holder", row.station)}
              >
                Injector {row.station}
              </button>
            )}
          </div>
          <p>
            Illustrative routing. Confirm the pump outlet before fitting a pipe.
          </p>
        </>
      )}
    </div>
  );
}
