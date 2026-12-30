import { fitPipe } from "./fitBody";
import { modelRakes } from "./bodyProfile";
import { ExternalLink, Ruler } from "lucide-react";
import {
  bodies,
  sizeLabel,
  distanceLabel,
  bodyKeys,
  readBody,
  wheelbase,
  type BodyKey,
  type Elevation,
} from "./dimensions";
import styles from "./explorer.module.css";

type PickerProps = { imperial:boolean; body: BodyKey; change: (value: BodyKey) => void };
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
  imperial,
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
      <ReferencePicker imperial={imperial} {...picker} />
      <span aria-live="polite">
        {sizeLabel([b.length,b.width,b.height],imperial)}
        {(plane === "side" ? b.stationBasis : b.trackBasis) === "estimated"
          ? " · ≈ marks estimates"
          : ""}
      </span>
    </div>
  );
}

export function ReferenceData({
  imperial,
  measuring,
  ...picker
}: PickerProps & { measuring: boolean }) {
  const b = bodies[picker.body];
  const rake = modelRakes(fitPipe(b));
  const est = b.stationBasis === "estimated" ? "≈ " : "";
  const track = b.trackBasis === "estimated" ? "≈ " : "";
  const unit=(mm:number)=>distanceLabel(mm,imperial);
  const rows = [
    ["Length", unit(b.length)],
    ["Width", unit(b.width)],
    ["Height", unit(b.height)],
    ["Wheelbase", (b.trackBasis === "estimated" ? "≈ " : "") + unit(wheelbase)],
    [
      "Track · front / rear",
      track + unit(b.frontTrack) + " / " + track + unit(b.rearTrack),
    ],
    ["Overhang · front", est + unit(b.frontOverhang)],
    [
      b.spare ? "Rear incl. spare" : "Overhang · rear",
      est + unit((b.length - wheelbase - b.frontOverhang)),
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
        <ReferencePicker imperial={imperial} {...picker} />
      )}
      <details key={String(measuring)} open={measuring}>
        <summary>
          <Ruler size={14} />
          {measuring
            ? "Measurements and sources"
            : sizeLabel([b.length,b.width,b.height],imperial)}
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
          Stock reference in {imperial?"inches":"mm"}. Width excludes mirrors. Accessory dimensions are
          excluded. Panel shapes and trim are illustrative.
        </p>
        <p>Model angles from vertical · Windscreen ≈ {rake.windscreen}° · Rear glass ≈ {rake.backlight}°. Estimated from the side profile. Verify on the truck.</p>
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
