import { destination } from "./graph";
import { ranges, selectorOrder } from "./hydraulics";
import s from "./referenceLab.module.css";

const packs = ["c0", "c1", "c2", "b0", "b2", "b3"];
const reactions = ["f0", "f2"];

export function HydraulicControls({
  id,
  change,
  inspect,
  explore,
}: {
  id: string;
  change: (id: string) => void;
  inspect: (key: string) => void;
  explore: (key: string) => void;
}) {
  const state = ranges.find((r) => r.id === id)!;
  const gears = ranges.filter((r) => r.selector === state.selector);
  function part(id: string, applied: boolean) {
    const key = "automatic." + id;
    const name = destination(key).name;
    return (
      <button
        type="button"
        key={id}
        data-current={applied}
        title={name}
        aria-label={name + (applied ? " operating" : " inactive")}
        onClick={() => inspect(key)}
      >
        {id.toUpperCase()}
      </button>
    );
  }
  return (
    <section className={s.hyd} aria-label="Early A442F hydraulic reference">
      <div className={s.cap}>
        <strong>Range selector</strong>
        <small>HDJ80 · comparison</small>
      </div>
      <div className={s.segments}>
        {selectorOrder.map((pos) => (
          <button
            key={pos}
            aria-label={"Range " + pos}
            aria-pressed={state.selector === pos}
            onClick={() => {
              if (state.selector !== pos)
                change(ranges.find((r) => r.selector === pos)!.id);
            }}
          >
            {pos}
          </button>
        ))}
      </div>
      <button
        className={s.selector}
        onClick={() => inspect("automatic.manualValve")}
        aria-label="Inspect manual selector valve"
      >
        <svg viewBox="0 0 280 37" aria-hidden="true">
          <defs>
            <linearGradient id="selectorSteel" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#829394" />
              <stop stopColor="#f1ffff" offset=".27" />
              <stop stopColor="#9db2b4" offset=".56" />
              <stop stopColor="#435657" offset="1" />
            </linearGradient>
          </defs>
          <rect x="4" width="272" y="5" rx="7" height="27" fill="#091f22" />
          <g
            className={s.rod}
            style={{
              transform:
                "translateX(" +
                (selectorOrder.indexOf(state.selector) - 3) * 9 +
                "px)",
            }}
            fill="url(#selectorSteel)"
          >
            <rect x="35" y="14" width="210" height="9" />
            {[49, 90, 134, 177, 214].map((x) => (
              <rect key={x} x={x} width="15" height="19" rx="2" y="9" />
            ))}
            <path d="M136 2h10l-5 7Z" fill="#6cf5c0" />
          </g>
        </svg>
      </button>
      {gears.length > 1 && (
        <div className={s.segments}>
          {gears.map((r) => (
            <button
              key={r.id}
              aria-label={"Gear " + r.gear}
              aria-pressed={r.id === id}
              onClick={() => change(r.id)}
            >
              {r.gear === "OD" ? "O/D" : "Gear " + r.gear}
            </button>
          ))}
        </div>
      )}
      <div className={s.cap}>
        <strong>Hydraulic apply</strong>
        <small>One-way</small>
      </div>
      <div className={s.elements}>
        {packs.map((k) => part(k, state.apply.includes(k)))}
        <span />
        {reactions.map((k) => part(k, state.mechanical.includes(k)))}
      </div>
      <p aria-live="polite">
        {state.selector === "D"
          ? "The manual valve stays in D as the gear changes. "
          : state.selector === "N" || state.selector === "P"
            ? "C0 alone does not transmit output drive. "
            : state.selector === "L"
              ? "B3 adds a holding brake in L. "
              : ""}
        Amber marks hydraulic application. Blue marks mechanical reaction.
      </p>
      <div className={s.links}>
        <button onClick={() => inspect("automatic.spools")}>
          Valve spools
        </button>
        <button onClick={() => explore("automatic.valve")}>
          View component map
        </button>
      </div>
      <small>
        ATH021F · diagram 2, item 34. Selector travel is symbolic. Individual
        shift spool strokes are unknown.
      </small>
    </section>
  );
}
