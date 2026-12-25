// Built separately from Next.js. This entry point never runs on the server.
import { createRoot } from "react-dom/client";
import { useRef, useState } from "react";
import { PumpAtlas } from "../src/components/explorer/PumpAtlas";
import { readPumpBook } from "../src/components/explorer/pumpBook";
import {
  pumpParts,
  pumpIds,
  type PumpId,
} from "../src/components/explorer/pumpParts";
import { scene } from "../src/components/explorer/scene";
import type { PumpReference } from "../src/types/pump";

const data = document.getElementById("reference")!.textContent!;
const pump: PumpReference = JSON.parse(data).assembly;
if (
  pump?.id !== "1hd-t/injection-pump" ||
  !pump.diagnostics ||
  !pump.diagnostics.specificationLocked
)
  throw Error("Missing reference graph");
const graph = pump.diagnostics;
const facts = readPumpBook(data, graph);

function Viewer() {
  const [initial, select] = useState<PumpId | null>(null);
  const [revision, refresh] = useState(0);
  const [active, setActive] = useState<PumpId>("body");
  const [amount, setAmount] = useState(75);
  const [fallback, fail] = useState(false);
  const popup = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof scene> | null>(null);
  const range = useRef<HTMLInputElement>(null);
  function focus(id: PumpId) {
    setActive(id);
    view.current?.update(
      "pump",
      range.current?.valueAsNumber ?? 75,
      true,
      id,
      false,
    );
  }
  function show(id: PumpId) {
    popup.current?.showModal();
    try {
      view.current = scene(
        host.current!,
        () => {},
        (id) => focus(id as PumpId),
      );
    } catch {
      fail(true);
    }
    focus(id);
  }
  return (
    <>
      <PumpAtlas
        key={revision}
        graph={graph}
        initialFacts={facts}
        initial={initial}
        onPick={show}
      />
      <dialog
        id="model"
        ref={popup}
        onClose={() => {
          view.current?.dispose();
          view.current = null;
        }}
      >
        <div className="bar">
          <strong>1HD-T · Exploded pump</strong>
          <button onClick={() => popup.current?.close()}>Close</button>
        </div>
        <div id="drawing" ref={host}>
          {fallback && <p>WebGL is unavailable. Choose a component below.</p>}
        </div>
        <p>Drag to rotate · Select a part · Approximate geometry</p>
        <div className="bar">
          <select
            aria-label="Component"
            value={active}
            onChange={(e) => focus(e.target.value as PumpId)}
          >
            {pumpIds.map((id) => (
              <option value={id} key={id}>
                {pumpParts[id]}
              </option>
            ))}
          </select>
          <label>
            Separation{" "}
            <input
              type="range"
              ref={range}
              min="0"
              max="100"
              value={amount}
              onChange={(e) => {
                const n = e.target.valueAsNumber;
                setAmount(n);
                view.current?.update("pump", n, true, active, false);
              }}
            />
          </label>
          <button
            onClick={() => {
              select(active);
              refresh((n) => n + 1);
              popup.current?.close();
            }}
          >
            Explore {pumpParts[active]} →
          </button>
        </div>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("app")!).render(<Viewer />);
