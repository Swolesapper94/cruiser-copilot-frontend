import type { Command, Output } from "./store";
import { requestSchema, type Wish, titleOf } from "./model";
export const fresh = () => crypto.randomUUID().replaceAll("-", "");
const key = "cruiser.visit.preview.desk.v1";
export function operator() {
  const prev = localStorage.getItem(key);
  if (prev && /^[a-f0-9]{32}$/.test(prev)) return prev;
  const next = fresh();
  localStorage.setItem(key, next);
  return next;
}
export const customerURL = (access: string) =>
  location.origin + "/customer/estimate#" + access;
export const intakeURL = (intake: string) =>
  location.origin + "/?visit=project#inbox=" + intake;
export async function call(request: Command): Promise<Output> {
  const r = await fetch("/visits/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    cache: "no-store",
    signal: AbortSignal.timeout(17000),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data)
    throw new Error(
      data?.error ??
        "Cannot sync this preview. Check your connection and try again.",
    );
  return data;
}
export function download(w: Wish) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(requestSchema.parse(w), null, 2)], {
      type: "application/json",
    }),
  );
  a.download =
    "Cruiser-Project-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function importList(file: File) {
  if (file.size > 120000)
    throw new Error("Choose a Cruiser project file under 120 KB.");
  try {
    return requestSchema.parse(JSON.parse(await file.text()));
  } catch {
    throw new Error("Choose a valid Cruiser project JSON file.");
  }
}
export function requestText(w: Wish) {
  const wish = requestSchema.parse(w);
  return [
    "Service request · " + wish.label,
    wish.vehicle + " · Airbags " + wish.airbags,
    "",
    ...wish.items.map(
      (item, index) =>
        index +
        1 +
        ". " +
        titleOf(item) +
        " (" +
        item.priority +
        ")" +
        (item.note ? "\n" + item.note : ""),
    ),
    wish.notes && "Visit notes · " + wish.notes,
    "",
    "Please quote parts, labor and tax separately. This request does not authorize work or purchases.",
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}
export function printList(w: Wish) {
  const win = window.open("", "_blank");
  if (!win) throw new Error("Allow the print window and try again.");
  win.opener = null;
  const doc = win.document;
  doc.title = "Cruiser Copilot · Service request";
  const meta = doc.createElement("meta");
  meta.name = "viewport";
  meta.content = "width=device-width, initial-scale=1";
  doc.head.appendChild(meta);
  const style = doc.createElement("style");
  style.textContent =
    "section{break-inside:avoid}p{white-space:pre-wrap}h3,p{margin:8px 0}hr{margin:15px 0;border:0;border-top:1px solid #cbbdab}button{font:inherit;color:white;background:#913419;padding:8px 16px;border:0;border-radius:6px;cursor:pointer}@media print{button{display:none}body{padding:0!important}}";
  doc.head.appendChild(style);
  const print = doc.createElement("button");
  print.textContent = "Print / Save PDF";
  print.onclick = () => win.print();
  doc.body.append(print, doc.createElement("hr"));
  let container: HTMLElement = doc.body;
  const tag = (kind: string, value: string) => {
    const el = doc.createElement(kind);
    el.textContent = value;
    container.appendChild(el);
  };
  doc.body.style.cssText =
    "font:16px/1.55 system-ui;color:#27221f;padding:5%;max-width:780px;margin:auto;overflow-wrap:anywhere";
  tag(
    "strong",
    "CRUISER COPILOT   /   SERVICE REQUEST   ·   " +
      new Date().toLocaleDateString(),
  );
  tag("h1", w.label);
  tag("h3", w.vehicle);
  tag(
    "p",
    "Airbags · " +
      w.airbags +
      "    /    " +
      w.items.length +
      (w.items.length === 1 ? " item for review" : " items for review"),
  );
  for (const [i, l] of w.items.entries()) {
    container = doc.body.appendChild(doc.createElement("section"));
    tag("hr", "");
    tag("h3", "☐  " + (i + 1) + ". " + titleOf(l));
    tag("p", l.priority + (l.note ? " — " + l.note : ""));
    tag(
      "small",
      "Model reference · " +
        l.key +
        "     /     Shop notes _____________________________________",
    );
  }
  container = doc.body;
  tag("hr", "");
  tag("p", w.notes);
  tag(
    "strong",
    "Please provide a quote. No work, purchase or charge is authorized.",
  );
  win.focus();
  win.print();
}
