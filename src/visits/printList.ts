import { type Wish, titleOf } from "./model";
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
    "img{display:block;object-fit:contain;max-width:100%;margin:auto}section{break-inside:avoid;display:flow-root}section img{float:right;width:120px;height:72px;margin-left:8px}small{color:#665b51}button:disabled{opacity:.6}p{white-space:pre-wrap}h3,p{margin:8px 0}hr{margin:15px 0;border:0;border-top:1px solid #cbbdab}button{font:inherit;color:white;background:#913419;padding:8px 16px;border:0;border-radius:6px;cursor:pointer}@media print{button{display:none}body{padding:0!important}}";
  doc.head.appendChild(style);
  const print = doc.createElement("button");
  print.disabled = true;
  print.textContent = "Preparing pictures…";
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
  const illustration = (key: string, alt: string) => {
    const img = doc.createElement("img");
    img.src = new URL(
      "/workspace/" + encodeURIComponent(key) + ".webp",
      location.origin,
    ).href;
    img.alt = alt;
    img.onerror = () => {
      img.hidden = true;
      img.style.display = "none";
    };
    return container.appendChild(img);
  };
  const truck = illustration("truck", "Vehicle reference");
  truck.height = 180;
  const parts: HTMLImageElement[] = [];
  for (const [i, l] of w.items.entries()) {
    container = doc.body.appendChild(doc.createElement("section"));
    tag("hr", "");
    parts.push(illustration(l.key.split(".")[0], "Assembly reference"));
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
  tag(
    "small",
    "Illustrations show the modeled vehicle and related assemblies. Confirm fit and equipment with the shop.",
  );
  win.focus();
  // Keep the original text and reference thumbnails printable without WebGL.
  void import("./illustrations")
    .then(({ illustrate }) => {
      if (!win.closed) illustrate(w, truck, parts);
    })
    .catch(() => {})
    .then(async () => {
      if (win.closed) return;
      await Promise.allSettled([truck, ...parts].map((img) => img.decode()));
      if (win.closed) return;
      print.disabled = false;
      print.textContent = "Print / Save PDF";
      win.print();
    });
}
