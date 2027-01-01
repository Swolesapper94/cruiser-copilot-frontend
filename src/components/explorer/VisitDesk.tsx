"use client";
import {OwnerList,type Choices} from "@/visits/OwnerList";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Store,
  Trash2,
  X,
  Pencil,
  Box,
  ChevronRight,
} from "lucide-react";
import {
  addRepair,
  modify,
  removeRepair,
  supported,
  usd,
  type ShopDraft,
} from "./shopDraft";
import { keyOf, type Line } from "./shopQuote";
import { bodies, type BodyKey } from "./dimensions";
import type { Slot } from "./buildChoices";
import { destination } from "./graph";
import { requestOptions } from "./serviceRequest";
import { Delivery } from "./QuotePanels";
import { VisitModel } from "./VisitModel";
import {
  bearing,
  filter,
  bumper,
  partsPrice,
  projectFor,
  title,
} from "./visit";
import { ShopVisit } from "./ShopVisit";
import s from "./visit.module.css";

export type Entry = {
  page: "project" | "shop" | "customer" | "inspection";
  target?: string;
};
type Props = {
  ownerList:Choices;
  editOwnerList:(v:Choices)=>void;
  entry: Entry;
  draft: ShopDraft;
  save: (next: ShopDraft) => void;
  workJobs: string;
  service: RefObject<((jobs: string[], add: boolean) => void) | null>;
  inspect: (target: string) => void;
  openBuild: (slot: Slot) => void;
  dismiss: () => void;
  remember: (code: string) => void;
  body: BodyKey;
};

export function VisitDesk({
  ownerList, editOwnerList,
  entry,
  draft,
  save,
  workJobs,
  service,
  inspect,
  openBuild,
  dismiss,
  remember,
  body,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [page, go] = useState<Entry["page"] | "share">(entry.page);
  const [target, select] = useState(entry.target ?? bearing);
  const [note, write] = useState(
    () => draft.repairs.find((r) => r.target === target)?.symptom ?? "",
  );
  const [notice, report] = useState("");
  const { lines, proposed, share } = projectFor(draft, workJobs);
  const existing = draft.repairs.find((r) => r.target === target);
  const inspection: Line = {
    kind: "inspection",
    target,
    symptom: note,
    equipment: "",
  };
  const inspectionView = page === "inspection";
  const owner = page === "project" || inspectionView;
  const known = lines.map(partsPrice).filter((p) => p !== null);
  const has = (key: string) => lines.some((l) => keyOf(l) === key);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  useLayoutEffect(() => {
    content.current?.scrollTo(0, 0);
  }, [page]);
  function change(id: string) {
    report("");
    select(id);
    write(draft.repairs.find((r) => r.target === id)?.symptom ?? "");
    go("inspection");
  }
  function add() {
    const next = addRepair(draft, target);
    if (!next.repairs.some((r) => r.target === target)) {
      report(
        "Review existing inspections before adding another. The limit is 12.",
      );
      return;
    }
    save({
      ...next,
      repairs: next.repairs.map((r) =>
        r.target === target ? { ...r, symptom: note.trim() } : r,
      ),
    });
    report("Inspection saved. Nothing has been sent.");
    go("project");
  }
  function remove(line: Line) {
    if (line.kind === "build") {
      save(modify(draft, line.slot as Slot, 0));
      return;
    }
    const jobs = workJobs
      .split(",")
      .filter((id) =>
        requestOptions(id).some((item) => item.target === line.target),
      );
    if (jobs.length) service.current?.(jobs, false);
    if (draft.repairs.some((r) => r.target === line.target))
      save(removeRepair(draft, line.target));
  }
  const inspectionTarget = destination(target);
  return createPortal(
    <dialog
      className={s.desk}
      ref={dialog}
      aria-label="Visit preview"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className={s.top}>
        <div>
          <span className={s.stripes} />
          <strong>
            Cruiser <span>Copilot</span>
          </strong>
        </div>
        <span>
          {owner
            ? "My Project"
            : page === "share"
              ? "Share project"
              : "Estimate preview"}
        </span>
        <button onClick={dismiss} aria-label="Close visit">
          <X />
        </button>
      </header>
      <div className={s.content} ref={content}>
        {page==="project" && process.env.NEXT_PUBLIC_JESS_PREVIEW!=="off" ?
          <OwnerList choices={ownerList} save={editOwnerList} lines={lines} body={body} airbags={draft.truck.airbags}
            vehicle={[draft.truck.year,draft.truck.chassis,draft.truck.engine,draft.truck.market].filter(Boolean).join(" · ")}
            remove={remove} build={()=>openBuild("front")} share={share.request?()=>go("share"):undefined} />
          : owner && (
          <>
            <div className={s.heading}>
              <div>
                <small>Owner &nbsp; / &nbsp; {bodies[body].label}</small>
                <h2>
                  {inspectionView ? "Request an inspection" : "My Project"}
                </h2>
              </div>
              <button className={s.btn} onClick={() => process.env.NEXT_PUBLIC_JESS_PREVIEW==="off"?go("shop"):window.open("/workshop","_blank","noopener")}>
                <Store /> Shop view
              </button>
            </div>
            <div className={s.split}>
              <div className={s.visual}>
                <VisitModel
                  lines={lines}
                  selected={inspectionView ? inspection : undefined}
                  body={body}
                />
                <div className={s.caption}>
                  <Box />
                  {inspectionView
                    ? inspectionTarget.name
                    : "Land Cruiser 80 · Illustrative build"}
                  <span>Drag to rotate</span>
                </div>
              </div>
              {inspectionView ? (
                <section className={s.card}>
                  <small>Inspection only</small>
                  <h3>{inspectionTarget.name}</h3>
                  <p>
                    Describe what you noticed. The shop can investigate before
                    you decide whether to replace anything.
                  </p>
                  <label>
                    Your observation
                    <input
                      placeholder="Grinding noise when turning left"
                      value={note}
                      maxLength={160}
                      onChange={(e) => write(e.target.value)}
                    />
                  </label>
                  <button className={s.primary} onClick={add}>
                    {existing
                      ? "Save observation"
                      : "Add inspection to My Project"}
                    <ArrowRight />
                  </button>
                  <button className={s.textBtn} onClick={() => go("project")}>
                    Back to My Project
                  </button>
                  {notice && <p role="status">{notice}</p>}
                </section>
              ) : (
                <section className={s.card}>
                  <div className={s.between}>
                    <h3>One visit · {lines.length}</h3>
                    <span className={s.badge}>Private draft</span>
                  </div>
                  {!lines.length && (
                    <p>
                      Start with a concern, a service or an upgrade. You can add
                      all three here.
                    </p>
                  )}
                  {lines.map((line) => {
                    const id = keyOf(line);
                    const work =
                      line.kind === "inspection" &&
                      proposed.some((p) => p.target === id);
                    return (
                      <div className={s.projectRow} key={id}>
                        <button
                          className={s.rowName}
                          onClick={() =>
                            line.kind === "build"
                              ? openBuild(line.slot as Slot)
                              : inspect(id)
                          }
                        >
                          <strong>
                            {title(line)} <ChevronRight />
                          </strong>
                          <span>
                            {line.kind === "build"
                              ? "Upgrade"
                              : work
                                ? "Service · Work"
                                : "Inspection"}
                          </span>
                        </button>
                        <b>
                          {partsPrice(line) === null
                            ? "To quote"
                            : usd(partsPrice(line))}
                        </b>
                        {line.kind === "inspection" &&
                          draft.repairs.some((r) => r.target === id) && (
                            <button
                              aria-label={"Edit " + title(line)}
                              onClick={() => change(id)}
                            >
                              <Pencil />
                            </button>
                          )}
                        <button
                          aria-label={"Remove " + title(line)}
                          onClick={() => {
                            remove(line);
                            report("");
                          }}
                        >
                          <Trash2 />
                        </button>
                        {line.kind === "inspection" && line.symptom && (
                          <p>{line.symptom}</p>
                        )}
                      </div>
                    );
                  })}
                  <div className={s.quick}>
                    {!has(bearing) && (
                      <button className={s.btn} onClick={() => change(bearing)}>
                        <Plus /> Left rear bearing inspection
                      </button>
                    )}
                    {!has(filter) && (
                      <button
                        className={s.btn}
                        onClick={() => {
                          if (service.current) {
                            service.current(["filter"], true);
                            report("Fuel filter service added to Work.");
                          } else
                            report(
                              "Return to your regular Work plan and verify your vehicle before adding a service.",
                            );
                        }}
                      >
                        <Plus /> Add fuel filter service
                      </button>
                    )}
                    {!has("front") && supported(draft.truck, bumper) && (
                      <button
                        className={s.btn}
                        onClick={() => {
                          save(modify(draft, "front", bumper.variant, bumper));
                          report(
                            "ARB excludes vehicles with airbags. Confirm equipment and fit before ordering.",
                          );
                        }}
                      >
                        <Plus /> Add ARB Deluxe bumper
                      </button>
                    )}
                    <button
                      className={s.textBtn}
                      onClick={() => openBuild("front")}
                    >
                      Customize in Build <ArrowRight />
                    </button>
                  </div>
                  {!!lines.length && (
                    <>
                      <div className={s.summary}>
                        <div className={s.between}>
                          <strong>Known parts subtotal</strong>
                          <b>
                            {known.length
                              ? usd(known.reduce<number>((a, b) => a + b, 0))
                              : "Awaiting quote"}
                          </b>
                        </div>
                        <p>
                          {known.length} of {lines.length} items have reference
                          prices. Confirm fit, labor, freight and tax with your
                          shop.
                        </p>
                      </div>
                      <button
                        className={s.primary}
                        disabled={!share.request}
                        onClick={() => go("share")}
                      >
                        Review sharing options <ArrowRight />
                      </button>
                      {!share.request && (
                        <p role="alert">
                          {draft.repairs.length + proposed.length > 12
                            ? "A request allows up to 12 inspection locations."
                            : "Check the vehicle and shorten any combined inspection notes before sharing."}
                        </p>
                      )}
                    </>
                  )}
                  {notice && <p role="status">{notice}</p>}
                </section>
              )}
            </div>
          </>
        )}
        {page === "share" && share.request && (
          <>
            <div className={s.heading}>
              <div>
                <small>Owner / Request for pricing</small>
                <h2>Choose your mechanic</h2>
              </div>
              <button className={s.btn} onClick={() => go("project")}>
                <ArrowLeft /> My Project
              </button>
            </div>
            <div className={s.split}>
              <section className={s.card}>
                <small>Any shop</small>
                <h3>Take a copy to your mechanic</h3>
                <p>
                  Preview the summary, print a PDF or open an email draft. You
                  choose the recipient.
                </p>
                <p>
                  <Check /> No shop is connected automatically. Your private
                  rates, evidence and Garage photos stay here.
                </p>
                <small>Connected shop</small>
                <p>
                  Have an invitation? Use the code below the summary to confirm
                  the recipient. A request never authorizes repairs.
                </p>
                <button className={s.btn} onClick={() => process.env.NEXT_PUBLIC_JESS_PREVIEW==="off"?go("shop"):window.open("/workshop","_blank","noopener")}>
                  Preview the shop inbox <ArrowRight />
                </button>
              </section>
              <section className={s.card}>
                <Delivery
                  request={share.request}
                  active
                  close={() => go("project")}
                  remember={remember}
                  onExport={() => {}}
                />
              </section>
            </div>
          </>
        )}
        {(page === "shop" || page === "customer") && (
          <ShopVisit
            lines={lines}
            body={body}
            customer={page === "customer"}
            back={() => go("project")}
            scroll={() => content.current?.scrollTo(0, 0)}
          />
        )}
      </div>
    </dialog>,
    document.body,
  );
}
