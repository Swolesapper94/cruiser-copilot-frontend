"use client";
import { useRef, useState } from "react";
import { Camera, ChevronRight, Scan, Upload, X } from "lucide-react";
import { readPhotos, type PhotoBook } from "../records/photos";
import { destination } from "./graph";
import type { TruckRecord } from "../records/record";
import s from "./photos.module.css";

export function PhotoViews({
  truck,
  initial,
  follow,
}: {
  truck: TruckRecord;
  initial?: PhotoBook;
  follow: (target: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [loaded, load] = useState<PhotoBook>();
  const [message, report] = useState("");
  const [entry, choose] = useState("");
  const [full, showFull] = useState(false);
  const [hot, highlight] = useState(-1);
  const photos = truck.entries.filter((e) => e.kind === "photo");
  const book = loaded ?? initial;
  const views =
    book?.vehicle === truck.id
      ? book.views.filter((v) => photos.some((e) => e.id === v.entry))
      : [];
  const current = views.find((v) => v.entry === entry) ?? views[0];
  const record = photos.find((e) => e.id === current?.entry);
  const [l, t, w, h] = !full && current ? current.bounds : [0, 0, 1, 1];
  function go(target: string) {
    dialog.current?.close();
    follow(target);
  }
  if (!photos.length) return null;
  return (
    <div className={s.gallery}>
      <button
        className={s.trigger}
        onClick={() => {
          highlight(-1);
          dialog.current?.showModal();
        }}
      >
        <Camera size={16} />
        {views.length ? "Photos · " + views.length : "Link photos"}
      </button>
      <dialog className={s.panel} aria-label="Vehicle photographs" ref={dialog}>
        <header>
          <div>
            <small>PRIVATE PHOTOGRAPHS</small>
            <h2>{truck.name}</h2>
          </div>
          <button
            aria-label="Close photographs"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
        </header>
        {current && record ? (
          <>
            <nav>
              {views.map((v) => (
                <button
                  key={v.entry}
                  aria-pressed={v === current}
                  onClick={() => {
                    choose(v.entry);
                    highlight(-1);
                    showFull(false);
                  }}
                >
                  {v.label}
                </button>
              ))}
              <button onClick={() => showFull(!full)}>
                <Scan size={15} />
                {full ? "Fit vehicle" : "Full photo"}
              </button>
            </nav>
            <div className={s.body}>
              <div className={s.frame}>
                <div
                  className={s.picture}
                  style={{
                    aspectRatio: String((current.aspect * w) / h),
                    width:
                      "min(100%, " + (60 * current.aspect * w) / h + "dvh)",
                  }}
                >
                  {/* This local image stays on the device and bypasses image optimization services. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={current.image}
                    alt={record.title}
                    style={{
                      width: 100 / w + "%",
                      left: (-100 * l) / w + "%",
                      top: (-100 * t) / h + "%",
                      height: 100 / h + "%",
                    }}
                  />
                  {current.points.map((p, i) => (
                    <button
                      key={i}
                      title={destination(p.target).name}
                      aria-label={
                        "Locate " + destination(p.target).name + " in 3D"
                      }
                      className={s.pin}
                      data-hot={hot === i}
                      onMouseEnter={() => highlight(i)}
                      onMouseLeave={() => highlight(-1)}
                      onFocus={() => highlight(i)}
                      onBlur={() => highlight(-1)}
                      style={{
                        left: (100 * (p.x - l)) / w + "%",
                        top: (100 * (p.y - t)) / h + "%",
                      }}
                      onClick={() => go(p.target)}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              </div>
              <aside>
                <small>
                  {record.date ?? "Undated"} · {record.source}
                </small>
                <h3>Open in 3D</h3>
                {current.points.map((p, i) => (
                  <button
                    key={i}
                    onMouseEnter={() => highlight(i)}
                    onMouseLeave={() => highlight(-1)}
                    onFocus={() => highlight(i)}
                    onBlur={() => highlight(-1)}
                    data-hot={hot === i}
                    onClick={() => go(p.target)}
                  >
                    <b>{i + 1}</b>
                    {destination(p.target).name}
                    <ChevronRight size={15} />
                  </button>
                ))}
                <p>
                  {record.note ||
                    "Use the photo to locate visible parts. Confirm fitment separately."}
                </p>
              </aside>
            </div>
          </>
        ) : (
          <div className={s.import}>
            <h3>Load a private photo pack</h3>
            <p>
              Choose the .cruiser.json photo pack paired with this vehicle. The
              photos stay in this tab until you leave or switch vehicles.
            </p>
            <input
              ref={input}
              hidden
              type="file"
              accept=".json"
              aria-label="Photo pack"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  if (file.size > 24_000_000) throw Error();
                  load(readPhotos(JSON.parse(await file.text()), truck));
                  report("");
                } catch {
                  report(
                    "Check the file, its component links and the selected vehicle.",
                  );
                }
              }}
            />
            <button onClick={() => input.current?.click()}>
              <Upload size={15} />
              Choose photo pack
            </button>
            {message && <p role="alert">{message}</p>}
          </div>
        )}
      </dialog>
    </div>
  );
}
