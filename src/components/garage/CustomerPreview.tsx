"use client";
import { useRef, useState } from "react";
import type { CustomerDraft } from "../explorer/estimate";
import { units } from "../explorer/sourcing";
import s from "./catalog.module.css";
import css from "./estimate.module.css";

// The only data passed to either renderer is the customer projection.
// There are no links, remote fonts, logo requests, application DOM or source paths.
type Row = { left: string; right?: string; heading?: boolean };
function pages(d: CustomerDraft) {
  const rows: Row[] = [];
  const add = (left: string, right?: string, heading = false) => {
    const words = left.split(" ");
    let text = "";
    const limit = right ? 58 : 86;
    for (const word of words) {
      if (text && text.length + word.length >= limit) {
        rows.push({ left: text, heading });
        text = "";
      }
      text += (text ? " " : "") + word;
    }
    rows.push({ left: text, right, heading });
  };
  add("Included work", undefined, true);
  add(d.work.join("  /  ") || "Scope pending");
  const p = d.prices;
  if (p) {
    const fmt = (value: number) =>
      p.currency +
      " " +
      (value / 10 ** units(p.currency)).toFixed(units(p.currency));
    add(
      p.lines.length ? "Customer parts" : "Inspection only",
      "Quantity × price    /    Amount",
      true,
    );
    for (const line of [...p.lines].sort(
      (a, b) =>
        a.title.localeCompare(b.title, "en") ||
        a.positions.join().localeCompare(b.positions.join(), "en"),
    ))
      add(
        line.title + " · " + line.positions.join(", "),
        line.quantity +
          " " +
          (line.pack ? "pack of " + line.pack : line.unit) +
          " × " +
          (line.mode === "sell" ? fmt(line.unitMinor) : line.mode) +
          "   " +
          fmt(line.amount),
      );
    add("Parts subtotal", fmt(p.parts), true);
    add("Labor · " + p.minutes + " technician minutes", fmt(p.labor));
    add("Freight", fmt(p.freight));
    add("Other charges", fmt(p.fee));
    add("Discount", (p.discount ? "- " : "") + fmt(p.discount));
    add("Tax · " + (p.taxBps / 100).toFixed(2) + "%", fmt(p.tax));
    add("Customer total", fmt(p.total), true);
  } else add(d.status + " · Amounts withheld", undefined, true);
  add("Checks and exclusions", undefined, true);
  for (const text of [...d.checks, ...d.exclusions]) add(text);
  const result: Row[][] = [];
  // Avoid breaking the totals and checks across pages on a standard visit.
  for (let i = 0; i < rows.length; i += 46) result.push(rows.slice(i, i + 46));
  return result.map((lines, i) => ({
    title: d.label,
    banner:
      (d.synthetic ? "SYNTHETIC EXAMPLE  /  " : "") +
      d.status.toUpperCase() +
      "     ·     Option " +
      d.option +
      "    /    Revision " +
      d.revision,
    vehicle: d.vehicle,
    dates:
      "Pricing date " +
      d.date +
      "    /    Valid through " +
      (d.validThrough ?? "pending review"),
    page: i + 1 + " / " + result.length,
    lines,
  }));
}
const escape = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
function documentFor(d: CustomerDraft) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Draft estimate</title><style>
 @page{size:A4;margin:12mm}*{box-sizing:border-box}body{color:#2c2924;margin:0;font:14px/1.4 Archivo,"Helvetica Neue",Arial,sans-serif;background:#f5f0e6}article{margin:0 auto 12px;padding:4%;max-width:860px;background:white;break-after:page}article:last-child{break-after:auto}header{background:#252321;color:white;border-bottom:3px solid #ef792b;padding:14px;margin-bottom:10px}h1{font-size:1.3em;margin:0 0 6px}b{color:#8c4b12}div{display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid #dcd3c5}strong{display:block;color:#812713;padding-top:6px}span:last-child{text-align:right;font-variant-numeric:tabular-nums}span:first-child{text-align:left}small{float:right}@media(max-width:450px){body{font-size:12px}div{flex-wrap:wrap}span+span{margin-left:auto}}
 @media print{body{font:9pt/1.15 Arial;background:white}article{margin:0;padding:0}header{background:white;color:#2c2924;padding:5px 0}div{padding:2pt 0}strong{padding-top:2pt}}
 </style></head><body>${pages(d)
   .map(
     (p) =>
       `<article><header><small>${escape(p.page)}</small><h1>${escape(p.title)}</h1>${escape(p.vehicle)}<br>${escape(p.dates)}</header><b>${escape(p.banner)}</b>${p.lines.map((r) => `<div><span>${r.heading ? "<strong>" : ""}${escape(r.left)}${r.heading ? "</strong>" : ""}</span>${r.right ? "<span>" + escape(r.right) + "</span>" : ""}</div>`).join("")}</article>`,
   )
   .join("")}</body></html>`;
}

async function pdfFor(d: CustomerDraft) {
  const [{ PDFDocument, rgb }, { default: fontkit }] = await Promise.all([
    import("pdf-lib"),
    import("@pdf-lib/fontkit"),
  ]);
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.setTitle("Draft estimate");
  doc.registerFontkit(fontkit);
  // Both fonts ship with the application. Neither request carries session
  // credentials, referrer, visit parameters or text to be rendered.
  async function face(weight: "Regular" | "Bold") {
    const res = await fetch("/draft-fonts/NotoSans-" + weight + ".ttf", {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      mode: "same-origin",
    });
    if (!res.ok) throw Error("Draft typeface unavailable");
    return doc.embedFont(await res.arrayBuffer(), {
      customName: "NotoSans-" + weight,
    });
  }
  const [normal, bold] = await Promise.all([face("Regular"), face("Bold")]);
  const ink = rgb(0.09, 0.2, 0.19),
    teal = rgb(0.06, 0.34, 0.29),
    white = rgb(1, 1, 1);
  for (const p of pages(d)) {
    const sheet = doc.addPage([595, 842]);
    const draw = (
      text: string,
      x: number,
      y: number,
      size = 10,
      font = normal,
      color = ink,
    ) => sheet.drawText(text, { x, y, size, font, color });
    sheet.drawRectangle({ x: 32, y: 736, width: 531, height: 74, color: ink });
    draw(p.title, 46, 784, 17, bold, white);
    draw(p.page, 510, 785, 10, normal, white);
    draw(p.vehicle, 46, 764, 10, normal, white);
    draw(p.dates, 46, 749, 10, normal, white);
    draw(
      p.banner,
      40,
      715,
      11,
      bold,
      d.synthetic ? rgb(0.59, 0.24, 0.03) : teal,
    );
    let y = 690;
    for (const row of p.lines) {
      const font = row.heading ? bold : normal;
      if (row.heading)
        sheet.drawRectangle({
          x: 32,
          y: y - 3,
          width: 531,
          height: 14,
          color: rgb(0.9, 0.95, 0.93),
        });
      const right = row.right ?? "",
        start = 554 - font.widthOfTextAtSize(right, 9.5);
      draw(
        row.left,
        40,
        y,
        Math.min(9.5, (start - 50) / font.widthOfTextAtSize(row.left, 1)),
        font,
        row.heading ? teal : ink,
      );
      if (right) draw(right, start, y, 9.5, font);
      y -= 14;
    }
    draw(
      d.synthetic
        ? "SYNTHETIC EXAMPLE  /  Training only"
        : "Draft only  /  No work authorized",
      40,
      28,
      9,
      bold,
      teal,
    );
  }
  return new Blob([new Uint8Array(await doc.save())], {
    type: "application/pdf",
  });
}

export function CustomerPreview({
  draft,
  close,
}: {
  draft: CustomerDraft;
  close: () => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, loaded] = useState(false);
  const [error, fail] = useState(false);
  const current = () =>
    !!frame.current?.isConnected &&
    draft.complete &&
    !!draft.validThrough &&
    (draft.synthetic ||
      new Date().toISOString().slice(0, 10) <= draft.validThrough);
  async function download() {
    try {
      const blob = await pdfFor(draft);
      if (!current()) return;
      const a = document.createElement("a");
      a.download = "draft-estimate.pdf";
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      fail(true);
    }
  }
  return (
    <section className={s.card} aria-label="Customer preview">
      <div className={s.bar}>
        <button autoFocus onClick={close}>
          Close preview
        </button>
        {draft.complete && (
          <>
            <button
              disabled={!ready}
              onClick={() => {
                if (current()) frame.current?.contentWindow?.print();
              }}
            >
              Print draft
            </button>
            <button className={s.primary} onClick={download}>
              Save PDF
            </button>
          </>
        )}
      </div>
      {!draft.complete && (
        <p className={s.warn}>{draft.status} · Printing and prices withheld.</p>
      )}
      {error && (
        <p role="alert">
          Could not create PDF. Use Print draft to save locally.
        </p>
      )}
      <iframe
        title="Customer draft"
        ref={frame}
        referrerPolicy="no-referrer"
        sandbox="allow-same-origin allow-modals"
        onLoad={() => loaded(true)}
        className={css.paper}
        srcDoc={documentFor(draft)}
      />
    </section>
  );
}
