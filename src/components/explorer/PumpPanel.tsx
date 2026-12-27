import { PumpSection } from "./PumpSection";
import { createPortal } from "react-dom";
import { type Profile } from "./fuelBook";
import { PumpAtlas } from "./PumpAtlas";
import atlas from "./atlas.module.css";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  ScanSearch,
  ClipboardList,
} from "lucide-react";
import { api } from "@/lib/client/api";
import type { PumpReference, PumpCandidate, PumpFact } from "@/types/pump";
import { pumpIds, pumpParts, partNumber, type PumpId } from "./pumpParts";
import styles from "./explorer.module.css";

type Selection = { active: PumpId | null; pick: (id: PumpId | null) => void };

function Candidate({ code, month }: { code: string; month: string }) {
  const [candidate, setCandidate] = useState<PumpCandidate | null>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    let alive = true;
    api
      .pumpCatalogue(code, month)
      .then(({ candidate }) => {
        if (alive) setCandidate(candidate);
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, [code, month]);
  if (failed)
    return <p>Catalogue lookup unavailable. Check the API connection.</p>;
  if (candidate === undefined) return <p>Checking catalogue…</p>;
  if (!candidate)
    return (
      <p>
        No supported entry for this month and model. Check the engine and plate.
      </p>
    );
  return (
    <>
      <p>
        <b>Catalogue candidate{candidate.number && " · " + candidate.number}</b>
        <br />
        {candidate.from} to {candidate.to}. Verify against the fitted pump tag
        and a frame-specific Toyota listing.
      </p>
      <a href={candidate.source} target="_blank" rel="noreferrer">
        ToyoDIY · Group 22-02 <ExternalLink size={12} />
      </a>
    </>
  );
}

function Catalogue({ catalogue }: { catalogue: PumpReference["catalogue"] }) {
  const [code, setCode] = useState("");
  const [month, setMonth] = useState("");
  return (
    <details className={styles.lookup}>
      <summary>
        <ClipboardList size={14} /> HDJ81V pump lookup
      </summary>
      <p>
        ToyoDIY · Japan · 1HD-T only. Use the model plate and production month.
        Registration dates can differ.
      </p>
      <label>
        Model code
        <select value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="">Choose exact code</option>
          {catalogue.map((m) => (
            <option key={m.code} value={m.code}>
              {m.code} · {m.transmission}
            </option>
          ))}
        </select>
      </label>
      <label>
        Build month
        <input
          type="month"
          placeholder="YYYY-MM"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
      </label>
      <div aria-live="polite">
        {code && month && (
          <Candidate key={code + month} code={code} month={month} />
        )}
      </div>
      <p>This lookup leaves your case and specifications unchanged.</p>
    </details>
  );
}

export function PumpPanel({
  active,
  pick,
  children,
  local,
  profile,
  book,
}: Selection & {
  children: ReactNode;
  profile: Profile;
  book?: PumpFact[];
  local?: { pump: PumpReference; facts: PumpFact[] };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const [data, setData] = useState<PumpReference | null>(local?.pump ?? null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (local) return;
    let alive = true;
    api
      .pumpReference()
      .then((result) => {
        if (!alive) return;
        if (
          result.id !== "1hd-t/injection-pump" ||
          result.status !== "reference-only" ||
          !pumpIds.every((id) => result.components.some((n) => n.id === id))
        )
          throw Error("Reference mismatch");
        setData(result);
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, [local]);
  const node = data?.components.find((n) => n.id === active);
  return (
    <div className={styles.info}>
      <div aria-live="polite">
        <h4>
          {active
            ? "Component " + partNumber(active) + " / " + pumpIds.length
            : "Fuel system · 1HD-T"}
        </h4>
        <h2>{active ? pumpParts[active] : "Injection pump"}</h2>
        <PumpSection
          key={active ?? "all"}
          initial={active ?? "feed"}
          follow={pick}
          withoutCold={profile.acsd === "1"}
        />
        {!active && (
          <p>
            One rotating plunger supplies six delivery valves. Select a
            component to follow the mechanism and see its manual references.
          </p>
        )}
        {failed ? (
          <p role="status">
            Manual links and catalogue unavailable. The model is still
            interactive.
          </p>
        ) : !data ? (
          <p>Loading manual references…</p>
        ) : node ? (
          <>
            <p>{node.role}</p>
            <details className={styles.sources} key={node.id}>
              <summary>
                <BookOpen size={14} /> {data.manual} ·{" "}
                {node.sources[0].printedPage}{" "}
                <span>+{node.sources.length - 1}</span>
              </summary>
              {node.sources.map((s) => (
                <p key={s.printedPage}>
                  {s.printedPage} · PDF page {s.pdfPage}
                </p>
              ))}
            </details>
            <div className={styles.topics}>
              Diagnostic context
              <p>
                {node.topics
                  .map((t) => t.hypothesis?.replaceAll("-", " ") ?? t.component)
                  .join(" · ")}
              </p>
            </div>
          </>
        ) : (
          <p className={styles.prompt}>
            Toyota {data.manual} · FU-3, FU-30–32
            <br />
            VE pump layout · Dimensions approximate
          </p>
        )}
      </div>
      {data?.diagnostics && (
        <>
          <button
            className={atlas.open}
            onClick={() => {
              setOpened(true);
              dialog.current?.showModal();
            }}
          >
            <ScanSearch size={16} /> Failure modes &amp; specs{" "}
            <ArrowRight size={16} />
          </button>
          {createPortal(
            <dialog
              className={atlas.modal}
              aria-label="Pump diagnostics"
              ref={dialog}
              onClose={() => setOpened(false)}
            >
              {opened && (
                <PumpAtlas
                  graph={data.diagnostics}
                  initialFacts={book ?? local?.facts}
                  profile={profile}
                  initial={active}
                  onClose={() => dialog.current?.close()}
                  onPick={(id) => {
                    pick(id);
                    dialog.current?.close();
                  }}
                />
              )}
            </dialog>,
            document.body,
          )}
        </>
      )}
      {children}
      {data && !local && profile.engine !== "1" && (
        <Catalogue catalogue={data.catalogue} />
      )}
      <p className={styles.limit}>
        Reference only. Verify fitment before service. Use a diesel specialist
        for calibration.
      </p>
    </div>
  );
}
