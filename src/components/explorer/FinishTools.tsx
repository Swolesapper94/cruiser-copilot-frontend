import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ImageDown, Palette, RotateCcw, Ruler, SlidersHorizontal, Tags, X } from "lucide-react";
import styles from "./finish.module.css";

const finishes = [
  ["Burgundy", "#771b29"], ["Forest", "#224c42"], ["Slate blue", "#375979"],
  ["Graphite", "#30363a"], ["Pewter", "#959995"], ["Sand", "#c6ad85"],
  ["Ivory", "#ede9dd"], ["White", "#f8f9f6"],
] as const;

type ViewProps = {
  paint: string;
  paintTruck: (color: string) => void;
  imperial: boolean;
  setImperial: (value: boolean) => void;
  steering?: ReactNode;
  measurements?: ReactNode;
  dimensions?: () => void;
  reset?: () => void;
  save?: () => void;
  markers?: { active: boolean; toggle: () => void };
  truck: boolean;
  ready: boolean;
};

export function FinishTools({
  paint, paintTruck, imperial, setImperial, steering, measurements,
  dimensions, reset, save, markers, truck, ready,
}: ViewProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  function close() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  return <div ref={root} className={styles.wrap} onKeyDown={e => {
    if (open && e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }}>
    <button ref={toggle} className={styles.toggle} disabled={!ready}
      aria-label="View options" aria-controls={open ? id : undefined} aria-expanded={open}
      title="View options" onClick={() => setOpen(!open)}>
      <SlidersHorizontal size={18} /><span>View</span>
    </button>
    {open && <div id={id} className={styles.menu} role="group" aria-label="View settings">
      <header>View options<button aria-label="Close view options" onClick={close}><X size={18} /></button></header>
      {measurements}
      <div className={styles.actions}>
        {reset && <button onClick={() => { close(); reset(); }}><RotateCcw />Reset view</button>}
        {markers && <button aria-label="Toggle part markers" aria-pressed={markers.active}
          onClick={() => { close(); markers.toggle(); }}><Tags />Markers{markers.active && <Check />}</button>}
        {dimensions && <button onClick={() => { close(); dimensions(); }}><Ruler />Dimensions</button>}
        <button disabled={!save} aria-label="Save high-resolution PNG"
          onClick={() => { close(); save?.(); }}><ImageDown />Save PNG</button>
      </div>
      {truck && <>
        {steering}
        <div className={styles.units} role="group" aria-label="Measurement units">
          {["Metric · mm", "US · in"].map((name, i) =>
            <button key={name} aria-pressed={imperial === !!i} onClick={() => setImperial(!!i)}>{name}</button>)}
        </div>
        {!save ? <small>Live paint needs WebGL 2</small> : <>
          <label><Palette size={16} />Paint preview<input aria-label="Custom color" type="color"
            value={paint} onChange={e => paintTruck(e.target.value)} /></label>
          <div className={styles.colors}>{finishes.map(([name, hex]) =>
            <button aria-label={name} title={name} key={hex} aria-pressed={paint === hex}
              style={{ background: hex }} onClick={() => paintTruck(hex)}>{paint === hex && <Check size={18} />}</button>)}</div>
        </>}
        <small>Preview only. No changes to Garage.</small>
      </>}
    </div>}
  </div>;
}
