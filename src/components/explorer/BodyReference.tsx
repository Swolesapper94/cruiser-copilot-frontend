import { ExternalLink, Ruler } from "lucide-react";
import {
  bodies,
  bodyKeys,
  readBody,
  wheelbase,
  type BodyKey,
  type Elevation,
} from "./dimensions";
import styles from "./explorer.module.css";

type PickerProps = { body: BodyKey; change: (value: BodyKey) => void };
function ReferencePicker({ body, change }: PickerProps) {
  return (
    <select
      aria-label="Body reference"
      className={styles.bodyChoice}
      value={body}
      onChange={(e) => change(readBody(e.currentTarget.value))}
    >
      {bodyKeys.map((k) => (
        <option value={k} key={k}>
          {bodies[k].label}
          {bodies[k].spare ? " · Spare" : ""}
        </option>
      ))}
    </select>
  );
}
export function ElevationControls({
  plane,
  choose,
  ...picker
}: PickerProps & { plane: Elevation; choose: (value: Elevation) => void }) {
  const b = bodies[picker.body];
  return (
    <div className={styles.elevationControls}>
      <div
        className={styles.paintOptions}
        role="group"
        aria-label="Orthographic view"
      >
        {(["front", "side", "rear"] as const).map((key) => (
          <button
            key={key}
            aria-pressed={plane === key}
            onClick={() => choose(key)}
          >
            {key.charAt(0).toUpperCase() + key.slice(1)}
          </button>
        ))}
      </div>
      <ReferencePicker {...picker} />
      <span aria-live="polite">
        {b.length} × {b.width} × {b.height} mm
        {(plane === "side" ? b.stationBasis : b.trackBasis) === "estimated"
          ? " · ≈ marks estimates"
          : ""}
      </span>
    </div>
  );
}

export function ReferenceData({
  measuring,
  ...picker
}: PickerProps & { measuring: boolean }) {
  const b = bodies[picker.body];
  const est = b.stationBasis === "estimated" ? "≈ " : "";
  const track = b.trackBasis === "estimated" ? "≈ " : "";
  const rows = [
    ["Length", b.length],
    ["Width", b.width],
    ["Height", b.height],
    ["Wheelbase", (b.trackBasis === "estimated" ? "≈ " : "") + wheelbase],
    [
      "Track · front / rear",
      track + b.frontTrack + " / " + track + b.rearTrack,
    ],
    ["Overhang · front", est + b.frontOverhang],
    [
      b.spare ? "Rear incl. spare" : "Overhang · rear",
      est + (b.length - wheelbase - b.frontOverhang),
    ],
    ["Tyres", b.tyre],
    [
      "Wheels",
      b.wheel === "steel"
        ? "Steel"
        : b.optionalAlloy
          ? "Alloy (option)"
          : "Alloy",
    ],
    ["Engine", b.engine],
  ];
  return (
    <section className={styles.bodyInfo} aria-label="Body dimensions">
      {measuring ? (
        <strong>
          {b.label}
          {b.spare ? " · Rear spare" : ""}
        </strong>
      ) : (
        <ReferencePicker {...picker} />
      )}
      <details key={String(measuring)} open={measuring}>
        <summary>
          <Ruler size={14} />
          {measuring
            ? "Measurements and sources"
            : b.length + " × " + b.width + " × " + b.height + " mm"}
        </summary>
        <dl>
          {rows.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>
          Stock reference in mm. Width excludes mirrors. Touring accessories are
          excluded. Panel shapes and trim are illustrative.
        </p>
        <p>{b.note}</p>
        {[b, b.secondary].map(
          (source) =>
            source && (
              <a
                href={source.url}
                key={source.url}
                target="_blank"
                rel="noreferrer"
              >
                {source.source}
                <ExternalLink size={12} />
              </a>
            ),
        )}
      </details>
      <small>
        For comparison only. Your garage and diagnostics stay unchanged.
      </small>
    </section>
  );
}
