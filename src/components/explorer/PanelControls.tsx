import type { ReactNode } from "react";
import { ArrowLeft, Eye, Layers, ScanLine } from "lucide-react";
import {
  describePanel,
  panelIds,
  panelPick,
  paired,
  type PanelPick,
} from "./exteriorPanels";
import type { Profile } from "./fuelBook";
import { systems } from "./graph";
import styles from "./explorer.module.css";

type PanelProps = { pick: PanelPick; profile: Profile };
export function PanelControls({
  pick,
  profile,
  choose,
  hinge, swing, pivot, back, open, inside, look, steering,
}: PanelProps & {
  hinge?: "front" | "rear" | "gate";
  swing: boolean;
  pivot: () => void;
  back: () => void;
  choose: (p: PanelPick) => void;
  open: () => void;
  inside: boolean;
  look?: () => void;
  steering?: ReactNode;
}) {
  const info = describePanel(pick, profile);
  return (
    <div className={styles.surfaceControls}>
      <div className={styles.panelPicker}>
        <button className={styles.returnTruck} aria-label="Back to 3D" title="Back to truck" onClick={back}>
          <ArrowLeft size={17} /><span>Truck</span>
        </button>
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
        {hinge && <button onClick={pivot}>
          {swing ? "Close" : "Open"} {hinge === "gate" ? "tailgate" : "door"}
        </button>}
        {look && <button className={styles.lookInside} onClick={look}>
          <Eye size={16} />{inside ? "Back outside" : "Look inside"}
        </button>}
        {inside && steering}
        {!inside && <button
          className={styles.enterPanel}
          aria-label={info.enabled ? "Explode " + info.label : "Unavailable for this variant"}
          title={info.enabled ? "Open exploded assembly" : "Unavailable for this variant"}
          disabled={!info.enabled}
          onClick={open}
        >
          <Layers size={16} />{info.enabled ? "View parts" : "Unavailable"}
        </button>}
      </div>
    </div>
  );
}

export function PanelDetails({ pick, profile }: PanelProps) {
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
      <p>
        Separation shows part locations, not a removal sequence. Selected
        contours use photographic landmarks. Mirrored surfaces, gaps and
        fastener locations are approximate.
      </p>
    </section>
  );
}
