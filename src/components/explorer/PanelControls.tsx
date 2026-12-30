import { Layers, ScanLine } from "lucide-react";
import {
  describePanel,
  panelIds,
  panelPick,
  paired,
  type PanelPick,
  type ExteriorKit,
} from "./exteriorPanels";
import type { Profile } from "./fuelBook";
import { systems } from "./graph";
import styles from "./explorer.module.css";

type PanelProps = { pick: PanelPick; profile: Profile };
export function PanelControls({
  pick,
  profile,
  choose,
  hinge, swing, pivot, blocked,
  open,
  detached,
  toggle,
}: PanelProps & {
  hinge?: "front"|"rear"|"gate"; swing:boolean; pivot:()=>void; blocked:boolean;
  choose: (p: PanelPick) => void;
  open: () => void;
  detached: boolean;
  toggle: () => void;
}) {
  const info = describePanel(pick, profile);
  return (
    <div className={styles.surfaceControls}>
      <div>
        <select
          aria-label="Exterior panel"
          className={styles.bodyChoice}
          value={pick.id}
          onChange={(e) => {
            const next = panelIds.find((key) => key === e.currentTarget.value);
            if (next) choose(panelPick(next, pick.side));
          }}
        >
          {panelIds.map((id) => (
            <option value={id} key={id}>
              {describePanel({ id, side: 0 }, profile).label}
            </option>
          ))}
        </select>
        {paired(pick.id) && (
          <div
            className={styles.paintOptions}
            role="group"
            aria-label="Vehicle side"
          >
            {([1, -1] as const).map((side) => (
              <button
                key={side}
                aria-pressed={pick.side === side}
                onClick={() => choose({ ...pick, side })}
              >
                {side === 1 ? "LH" : "RH"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={styles.surfaceActions}>
        {hinge && <button className={styles.pullPanel} aria-pressed={swing} onClick={pivot}>
          {swing?"Close":"Open"} {hinge==="gate"?"tailgate":"door"}
        </button>}
        {blocked && <span>Remove the spare preview to open</span>}
        <button
          className={styles.pullPanel}
          aria-pressed={detached}
          onClick={toggle}
        >
          {detached ? "Refit" : "Separate"}
        </button>
        <button
          className={styles.enterPanel}
          disabled={!info.enabled}
          onClick={open}
        >
          <Layers size={15} />
          {info.enabled
            ? "Explode " + info.label
            : "Unavailable for this variant"}
        </button>
      </div>
    </div>
  );
}
export function PanelDetails({
  pick,
  profile,
  kit,
  setKit,
  touring,
}: PanelProps & {
  kit: ExteriorKit;
  setKit: (next: ExteriorKit) => void;
  touring: boolean;
}) {
  const { label, part, enabled } = describePanel(pick, profile);
  return (
    <section className={styles.surfaceDetails} aria-label="Panel details">
      <h4>
        <ScanLine size={15} />
        Exterior panel
      </h4>
      <h2>{label}</h2>
      <p>
        {systems[part.assembly].name}
        {part.id ? " → " + part.name : ""}
      </p>
      {!enabled && (
        <p>
          This component conflicts with the current equipment selection. Review
          Variants before opening it.
        </p>
      )}
      {profile.gateType === "1" && (
        <p>
          The shell illustrates a split gate. The rear closure links open your
          swing-door comparison.
        </p>
      )}
      {pick.id === "quarterGlass" && (
        <p>{profile.quarterType === "1"
          ? "Sliding example · Center rail and latch. Check the glass and seal on this side."
          : profile.quarterType === "0"
            ? "Fixed example · Check the single pane and perimeter seal on this side."
            : "Glass type unverified. Showing a single pane for reference. Check for a sliding rail and latch."}</p>
      )}
      <p>
        Tap another surface or rotate the truck. LH and RH follow the direction
        of travel. The exploded view groups matching parts from either side.
      </p>
      {touring && (
        <fieldset>
          <legend>Touring equipment</legend>
          {(
            [
              ["bar", "Front bar"],
              ["spare", "Rear spare and carrier"],
              ["perforated", "Black perforated steps"],
            ] as const
          ).map(([key, name]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={kit[key]}
                onChange={(e) =>
                  setKit({ ...kit, [key]: e.currentTarget.checked })
                }
              />
              {name}
            </label>
          ))}
          <p>
            Clear the step option to see silver ribbed steps. These choices only
            change the illustration.
          </p>
        </fieldset>
      )}
      <p>
        Separation shows part locations, not a removal sequence. Selected
        contours use photographic landmarks. Mirrored surfaces, gaps and
        fastener locations are approximate.
      </p>
    </section>
  );
}
