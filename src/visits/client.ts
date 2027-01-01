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
export function printList(w: Wish) {
  const win = window.open("", "_blank");
  if (!win) throw new Error("Allow the print window and try again.");
  win.opener = null;
  const doc = win.document;
  doc.title = "Cruiser Copilot · Service request";
  const tag = (kind: string, value: string) => {
    const el = doc.createElement(kind);
    el.textContent = value;
    doc.body.appendChild(el);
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
      " items for review",
  );
  for (const [i, l] of w.items.entries()) {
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
  tag("hr", "");
  tag("p", w.notes);
  tag(
    "strong",
    "Please provide a quote. No work, purchase or charge is authorized.",
  );
  win.focus();
  win.print();
}
