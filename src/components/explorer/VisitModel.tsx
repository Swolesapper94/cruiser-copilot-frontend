import { useEffect, useRef, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import type { scene } from "./scene";
import { destination, systems, partDetail } from "./graph";
import type { BodyKey } from "./dimensions";
import type { Line } from "./shopQuote";
import { equipment, title } from "./visit";
import s from "./visit.module.css";

// An independent view keeps the user's position, camera and selection intact
// when the customer preview closes. Only the public proposal enters this view.
export function VisitModel({
  lines,
  selected,
  reference,
  onPick,
  body,
}: {
  lines: Line[];
  selected?: Line;
  reference?: string;
  onPick?: (key: string) => void;
  body: BodyKey;
}) {
  const picker = useRef({ onPick, reference });
  useEffect(() => {
    picker.current = { onPick, reference };
  }, [onPick, reference]);
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<ReturnType<typeof scene> | null>(null);
  const [state, setState] = useState("Loading 3D view…");
  const [original, compare] = useState(false);
  const [assembled, assemble] = useState(false);
  const target =
    reference ||
    (selected?.kind === "inspection" ? selected.target : undefined);
  const changes = JSON.stringify(equipment(lines));
  const upgrades = lines.some((l) => l.kind === "build");
  useEffect(() => {
    let live = true;
    const container = host.current!;
    import("./scene")
      .then(({ scene }) => {
        if (!live) return;
        const pick = (group: keyof typeof systems, id?: string) => {
          if (!Object.hasOwn(systems, group)) return;
          picker.current.onPick?.(
            id && partDetail(group, id) ? group + "." + id : group,
          );
        };
        stage.current = scene(
          container,
          (group, _, id) => pick(group, id),
          (id) => {
            const key = picker.current.reference;
            if (key) pick(destination(key).assembly, id);
          },
          undefined,
          pick,
          true,
        );
        stage.current.labels(false);
        setState("");
      })
      .catch(() => {
        if (live)
          setState(
            "3D requires WebGL 2. You can still review each line and its price.",
          );
      });
    return () => {
      live = false;
      stage.current?.dispose();
      stage.current = null;
      container.replaceChildren();
    };
  }, []);
  useEffect(() => {
    const model = stage.current;
    if (!model || state) return;
    const part = target ? destination(target) : undefined;
    model.scrub();
    model.build(undefined);
    model.update(
      part?.assembly ?? null,
      part && !assembled ? 76 : 0,
      !!part,
      part?.id ?? null,
      false,
      {},
      false,
      false,
      0,
      undefined,
      body,
    );
    if (!part && !original && upgrades)
      model.build({
        build: JSON.parse(changes),
        compare: false,
        separation: 0,
        travel: [0, 0, 0, 0],
      });
    // Fit after applying the proposal, including the first async mount.
    model.reset();
  }, [target, changes, body, original, assembled, state, upgrades]);
  return (
    <div className={s.model}>
      <div
        className={s.stage}
        ref={host}
        role="img"
        aria-label={
          reference
            ? destination(reference).name + " in 3D"
            : selected
              ? title(selected) + " in 3D"
              : "Land Cruiser in 3D"
        }
      />
      {state && <p className={s.loading}>{state}</p>}
      {!state && (
        <>
          <div className={s.switch}>
            {target ? (
              <>
                <button aria-pressed={assembled} onClick={() => assemble(true)}>
                  Assembled
                </button>
                <button
                  aria-pressed={!assembled}
                  onClick={() => assemble(false)}
                >
                  Exploded
                </button>
              </>
            ) : (
              upgrades && (
                <>
                  <button aria-pressed={original} onClick={() => compare(true)}>
                    Original
                  </button>
                  <button
                    aria-pressed={!original}
                    onClick={() => compare(false)}
                  >
                    Proposed
                  </button>
                </>
              )
            )}
          </div>
          <div className={s.camera}>
            <button
              aria-label="Zoom out of proposal"
              onClick={() => stage.current?.zoom(0.83)}
            >
              <ZoomOut />
            </button>
            <button
              aria-label="Reset proposal camera"
              onClick={() => stage.current?.reset()}
            >
              <RotateCcw />
            </button>
            <button
              aria-label="Zoom in to proposal"
              onClick={() => stage.current?.zoom(1.2)}
            >
              <ZoomIn />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
