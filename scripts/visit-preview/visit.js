import { JESS_PROMPT } from "../../src/lib/jessPrompt";
import { askJess } from "../../src/lib/jessClient";
import { scene } from "../../src/components/explorer/scene";
import { stock } from "../../src/components/explorer/buildChoices";
import {
  products,
  observed,
  expires,
} from "../../src/components/explorer/shopQuote";
import graph from "../../src/components/explorer/vehicle.json";
import kb from "../../src/components/explorer/fuel.json";
import configurationRegistry from "../../src/components/explorer/configurationRegistry.json";
const catalog = { products, observed, expires };
const images = new Proxy(
  { sprite: "/build/front0.webp" },
  { get: (a, k) => a[k] || "/workspace/" + k + ".webp" },
);
window.Cruiser = { scene, systems: graph.systems, stock };

const profile = configurationRegistry.profiles.find((p) => p.model === "HDJ81"),
  systems = graph.systems;
const raw = (s) => String(s ?? ""),
  E = (s) => raw(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"),
  usd = (n) =>
    (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" }),
  sum = (a, k) => a.reduce((t, r) => t + r[k], 0);
const totalFor = (a, rate = 825, tx = false) => {
  const part = sum(a, "part"),
    labor = sum(a, "labor"),
    tax = a.reduce(
      (n, l) => n + Math.round(((l.part + (tx ? l.labor : 0)) * rate) / 10000),
      0,
    );
  return { part, labor, tax, total: part + labor + tax };
};
const bear = "rearFull.leftInner",
  filter = "filter.can",
  bumper = "grille.bumper";
function describe(l) {
  if (l.key === bear && l.action === "Inspect")
    return "Left rear bearing inspection";
  if (l.key === filter && l.action === "Replace")
    return "Fuel filter replacement";
  if (l.key === bumper && l.action === "Upgrade")
    return "ARB Deluxe front bumper";
  return l.action + " · " + l.name;
}
const norm = (s) =>
  raw(s)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const words = (s) =>
  norm(s)
    .replace(/\b(left|right) hand\b/g, "$1")
    .replace(/\blh\b/g, "left")
    .replace(/\brh\b/g, "right")
    .split(" ")
    .filter(
      (t) =>
        t &&
        !/^(a|you|the|when|there|if|will|me|that|anything|were|would|tell|can|have|here|explain|this|any|more|show|to|what|whats|of|which|with|my|is|its|work|works|part|why|how|where|in|on|from|do|does|it|did|about|function|and|by|as|for|please|at|an|i|your|our|us|are|was|could|should|truck|vehicle|cruiser|land|doesnt|be|actually|need|this|other|parts|example|attached|connect|connected|connections|related|job|role|a|the|or|there|some|purpose|exactly)$/.test(
          t,
        ),
    )
    .map((t) => (t.length > 3 ? t.replace(/s$/, "") : t));
const nodes = {},
  idx = [],
  revLinks = {};
function indexName(key, name, bias = 0) {
  const w = words(name);
  if (w.length) idx.push({ key, w, bias });
}
for (const [k, s] of Object.entries(systems)) {
  nodes[k] = { k, a: k, name: s.name, role: s.scope };
  indexName(k, s.name, 1);
  for (const p of s.parts) {
    const key = k + "." + p.id;
    nodes[key] = { k: key, a: k, id: p.id, name: p.name, role: p.role };
    indexName(key, p.name);
    indexName(key, s.name + " " + p.name, -1);
  }
}
for (const [k, a] of Object.entries(graph.links))
  for (const edge of a)
    (revLinks[edge.target] ??= []).push({ relation: edge.relation, target: k });
const alias = {
  [filter]: [
    "fuel filter",
    "diesel filter",
    "filter",
    "filter element",
    "23303",
    "fuel filtration",
  ],
  [bear]: [
    "bearing",
    "rear bearing",
    "wheel bearing",
    "left rear bearing",
    "left rear wheel bearing",
    "rear wheel bearing",
    "rear hub bearing",
    "wheel noise",
    "bearing inspection",
    "grinding noise",
  ],
  "exhaust.silencer": ["muffler"],
  "oil.filter": ["oil filter", "engine oil filter"],
  [bumper]: [
    "winch",
    "bumper",
    "arb",
    "front bumper",
    "bull bar",
    "3411050",
    "arb deluxe",
  ],
  "rearFull.rightInner": ["right rear wheel bearing", "right rear bearing"],
  "filter.gasket": ["upper seal", "filter seal", "fuel filter gasket"],
  "filter.primer": ["primer", "hand primer"],
  "airBox.inlet": ["snorkel", "ss82r"],
  turbo: ["turbo", "turbocharger"],
  pump: ["injection pump", "diesel pump", "fuel pump", "pump", "injection"],
  brakes: ["brakes", "brake"],
  injectors: ["injector", "fuel injector", "injector nozzle"],
  radiator: ["radiator", "cooling system"],
  timing: ["timing belt"],
  automatic: ["transmission", "automatic transmission"],
  battery: ["battery"],
  starter: ["starter"],
  steering: ["steering"],
  glow: ["glow plug"],
  engine: ["engine", "1hd t"],
  rearDiff: ["rear diff", "diff", "differential"],
  frontAxle: ["front differential", "front diff"],
  airBox: ["air filter", "air intake"],
  oil: ["oil system"],
  alternator: ["alternator"],
  exhaust: ["exhaust"],
  tank: ["fuel tank"],
  transfer: ["transfer case"],
  wheels: ["tire", "tyres", "wheel"],
  chassis: ["frame"],
  bonnet: ["hood"],
  pipes: ["injector lines", "fuel rails", "fuel rail"],
};
for (const [key, names] of Object.entries(alias))
  for (const n of names) if (nodes[key]) indexName(key, n, 2);
function matchPart(q, last) {
  const w = words(q),
    contains = new Set(w);
  let best = -1,
    hits = [];
  for (const p of idx) {
    if (!p.w.every((t) => contains.has(t))) continue;
    const score =
      new Set(p.w).size * 12 +
      (w.length === p.w.length ? 4 : 0) +
      p.bias +
      (last && nodes[last]?.a === nodes[p.key].a ? 1 : 0);
    if (score > best) {
      best = score;
      hits = [p.key];
    } else if (score === best && !hits.includes(p.key)) hits.push(p.key);
  }
  if (hits.length) return hits.slice(0, 4);
  return [];
}
const lookup = (k) => nodes[k]?.name || "";

const $ = (id) => document.getElementById(id),
  B = (cmd, txt, c = "", off = false) =>
    `<button type="button" class="${c}" data-g="${cmd}" ${off ? "disabled" : ""}>${txt}</button>`,
  flag = (txt, cls = "") => `<span class="flag ${cls}">${txt}</span>`;
let screenMode = "shop",
  ready = false;
const V = {
  phase: "draft",
  rev: 1,
  rate: 825,
  taxLabor: false,
  lines: [],
  chosen: [],
  thread: [],
  dialog: [],
  last: "",
  done: [],
  checked: new Set(),
  channel: "text",
  showGuide: true,
  visits: [],
  test: new Set(),
};
const approve = () => ["responded", "closed"].includes(V.phase),
  amount = (a) => totalFor(a, V.rate, V.taxLabor),
  sel = () => V.lines.filter((l) => V.chosen.includes(l.id)),
  left = () => V.lines.filter((l) => !V.chosen.includes(l.id)),
  unread = () => V.thread.filter((q) => !q.reply).length;
const stepsDone = (k) => V.test.has(k),
  mark = (k) => {
    V.test.add(k);
    if (ready) updateHead();
  };
const official = `<a href="https://www.instagram.com/goodesoffroad/" rel="noreferrer" target="_blank">Instagram ↗</a> · <a href="https://www.facebook.com/Goodesoffroad/" rel="noreferrer" target="_blank">Facebook ↗</a>`;
function deskChanged() {
  if (V.phase !== "draft") {
    V.visits.push({
      rev: V.rev,
      phase: V.phase,
      approved: approve() ? usd(amount(sel()).total) : "Unanswered",
    });
    V.phase = "draft";
    V.lines = [];
    V.chosen = [];
    V.last = "";
    V.note = "";
    advisorDraft = assistantDraft = "";
    V.thread = [];
    V.dialog = [];
    V.checked.clear();
    V.test.clear();
    if (ready) Owner.reset();
  }
}
function release() {
  if (!Desk.valid()) return;
  if (V.phase === "draft") {
    V.lines = Desk.lines().map((l) =>
      Object.freeze({ ...l, title: describe(l) }),
    );
    V.rev = Desk.rev();
    V.rate = Desk.rate();
    V.taxLabor = Desk.taxLabor();
    V.phase = "shared";
    V.chosen = [];
    Owner.reset();
  }
  mark("sent");
  show("messages");
}
function show(where) {
  if (!["shop", "board"].includes(where) && V.phase === "draft") return;
  closePanels();
  screenMode = where;
  $("bay").hidden = where !== "shop";
  $("owner").hidden = !["messages", "owner", "review", "receipt"].includes(
    where,
  );
  $("out").hidden = where !== "board";
  if (where === "shop") Desk.move();
  else if (where === "board") board();
  else Owner.paint(where);
  updateHead();
  window.scrollTo(0, 0);
}
function closePanels() {
  for (const name of ["panel", "chat"]) if ($(name).open) $(name).close();
}
const dialog = (title, html, extra = "") => {
  closePanels();
  const p = $("panel");
  p.className = extra;
  p.innerHTML = `<div class="pophead"><h2 id="dlgTitle">${title}</h2>${B("close", "✕", "x")}</div><div class="popbody">${html}</div>`;
  p.setAttribute("aria-labelledby", "dlgTitle");
  p.showModal();
  p.scrollTop = 0;
};
const assistantSign = `<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="M20 15a9.5 9.5 0 1 1-11-12c-4 7 2 15 11 12Z"/><path fill="currentColor" d="M16 1l1.5 5L22 8l-4.5 1.5L16 14l-1.5-4.5L10 8l4.5-2z"/></svg>`;
const markShop = `<span class="goMark"><span class="gIcon">G</span><strong>GOODE’S <em>OFFROAD</em></strong></span>`;
const moneyBlock = (a, title = "Total", tax = true) => {
  const t = amount(a);
  return `<div class="prices"><div>Parts <b>${usd(t.part)}</b></div><div>Labor <b>${usd(t.labor)}</b></div><div>${tax ? "Estimated tax" : "Tax"} <b>${usd(t.tax)}</b></div><div>${title} <strong>${usd(t.total)}</strong></div></div>`;
};

const Desk = (() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "").replace(/[&"<>'`]/g, (c) => `&#${c.charCodeAt(0)};`);
  const paths = {
    search: "M19 19l-4-4 M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z",
    plus: "M12 5v14 M5 12h14",
    minus: "M5 12h14",
    reset: "M3 12a9 9 0 1 0 2.6-6.4L3 8 M3 3v5h5",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    close: "M6 6l12 12M18 6 6 18",
    tool: "M20 7l-4 4-3-3 4-4a5.8 5.8 0 0 0-7.5 7.5L3 18l3 3 6.5-6.5A5.8 5.8 0 0 0 20 7Z",
    eye: "M2 12Q12-3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    pencil: "M4 20l4-1 13-13-3-3L5 16l-1 4Z M14 7l3 3",
    arrowback: "M20 12H4m6-6-6 6 6 6",
    check: "m4 12 5 5 11-11",
    truck:
      "M2 16v-6l4-5h12l4 5v6h-2M8 16h8M3 10h18M8 16a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0m13 0a2.5 2.5 0 1 0-5 0 2.5 2.5 0 1 0 5 0",
    box: "M12 2 2 7v10l10 5 10-5V7L12 2ZM2 7l10 5 10-5M12 12v10",
    hand: "M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v6q0 8-7 8H9L2 13q1-3 4 0l2 2v-3",
    trash: "M4 6h16 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7m4-7v7",
  };
  const ic = (k) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`;
  const btn = (k, label, css = "", attr = "") =>
    `<button type="button" data-do="${k}" class="${css}" ${attr}>${label}</button>`;
  const sw = (k, name, active) => btn(k, name, "", `aria-pressed="${active}"`);
  const fmt = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }),
    money = (n) => (n == null ? "To quote" : fmt.format(n / 100));
  const parse = (v) =>
    /^\d{1,6}(\.\d{0,2})?$/.test(String(v).trim())
      ? Math.round(+v * 100)
      : null;
  const small = () => matchMedia("(max-width:865px)").matches;
  const focusOn = (id) => {
    if (small()) $(id).scrollIntoView({ block: "start" });
  };
  const C = window.Cruiser,
    systems = C.systems;
  const map = new Map();
  const special = {
    "filter.can": [
      "Fuel filter",
      "23303 fuel filter canister element diesel filter fuel filter replacement filter service",
    ],
    "rearFull.leftInner": [
      "Left rear inner bearing",
      "left rear wheel bearing lh hub wheel noise grinding bearing inspection",
    ],
    "rearFull.rightInner": [
      "Right rear inner bearing",
      "right rear wheel bearing rh hub",
    ],
    "grille.bumper": [
      "Front bumper",
      "bull bar front bumper arb deluxe 3411050 bumper upgrade",
    ],
    "airBox.inlet": ["Air intake", "safari raised air snorkel rspec ss82r"],
    "brakes.pads": ["Front brake pads", "pads front brake pad pair"],
    "panels.fender": ["Front fender", "wing"],
    "bonnet.panel": ["Hood panel", "bonnet hood"],
  };
  const slots = {
    front: "grille.bumper",
    snorkel: "airBox.inlet",
    rear: "cabin.rearBumper",
    side: "cabin.steps",
    roof: "cabin.roof",
  };
  const aliases = { "panels.step": "cabin.steps", "panels.roof": "cabin.roof" };
  const products = Object.fromEntries(
    catalog.products.map((p) => [slots[p.slot], p]),
  );
  const starter = [
    "grille.bumper",
    "filter.can",
    "rearFull.leftInner",
    "airBox.inlet",
  ];
  for (const [a, sys] of Object.entries(systems))
    for (const part of sys.parts) {
      const key = a + "." + part.id,
        pr = products[key],
        s = special[key],
        name = s?.[0] || part.name;
      const search = [
        name,
        sys.name,
        part.name,
        s?.[1],
        pr?.brand,
        pr?.name,
        pr?.sku,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      map.set(key, {
        a,
        id: part.id,
        key,
        name,
        role: part.role,
        system: sys.name,
        search,
        pr,
      });
    }
  const get = (k) => map.get(aliases[k] || k);
  const pic = (k) => images[get(k)?.a] || images.truck;
  const human = (l) =>
    l.action === "Upgrade" && get(l.key)?.pr
      ? get(l.key).pr.name
      : get(l.key).name;
  const verbs = (k) =>
    get(k)?.pr
      ? ["Inspect", "Repair", "Replace", "Upgrade"]
      : ["Inspect", "Service", "Repair", "Replace"];
  const defaults = (k) =>
    get(k).pr
      ? "Upgrade"
      : k === "filter.can"
        ? "Replace"
        : k === "radiator.core"
          ? "Replace"
          : "Inspect";
  const card = (k, action) => {
    const p = get(k);
    if (action === "Upgrade" && p.pr) {
      const r = p.pr;
      return {
        unit: r.cents,
        source: `${r.brand}${r.sku ? " · " + r.sku : ""} · ${r.observed}`,
        hours: r.slot === "front" ? "3.00" : r.slot === "snorkel" ? "2.00" : "",
        note:
          r.slot === "front"
            ? "Fit the ARB Deluxe bumper. Confirm chassis and airbag compatibility first."
            : `Fit the ${r.name.toLowerCase()}. Confirm fit and availability first.`,
      };
    }
    if (action === "Inspect")
      return {
        unit: 0,
        source: "Inspection only · No parts included",
        hours: "1.00",
        note:
          k === "rearFull.leftInner"
            ? "Investigate the grinding noise on left turns. Any replacement needs a separate estimate."
            : `Check the ${p.name.toLowerCase()} and report findings. Replacement is a separate decision.`,
      };
    if (action === "Replace" && k === "filter.can")
      return {
        unit: 4500,
        source: "Example shop price book · Filter and seal",
        hours: "0.68",
        note: "Replace the fuel filter and upper seal after confirming the filter head.",
      };
    return {
      unit: null,
      source: "No matched price · Enter a shop quote",
      hours: "",
      note: `${action} the ${p.name.toLowerCase()}.`,
    };
  };
  const draft = (key, action = defaults(key)) => {
    const c = card(key, action);
    return {
      key,
      action,
      unit: c.unit === null ? "" : (c.unit / 100).toFixed(2),
      qty: "1",
      hours: c.hours,
      rate: "125.00",
      note: c.note,
      flat: false,
      fee: "",
      included: true,
      optional: action === "Upgrade",
    };
  };
  const costs = (l) => {
    const qty = /^[1-9]\d{0,2}$/.test(l.qty) ? +l.qty : null,
      unit = parse(l.unit),
      hours = parse(l.hours),
      rate = parse(l.rate);
    const parts = qty && unit !== null ? unit * qty : null,
      labor = l.flat
        ? parse(l.fee)
        : hours === null || rate === null
          ? null
          : Math.round((hours * rate) / 100);
    return {
      parts,
      labor,
      amount: parts === null || labor === null ? null : parts + labor,
    };
  };
  let taxRate = 825,
    taxLabor = false,
    rows = [],
    revision = 1,
    role = "shop",
    mode = "list",
    selected = "",
    form = null,
    index = -1,
    notice = "",
    exploded = true,
    proposed = true,
    settings = false,
    received = false;
  let focusedLine = -1;
  let stage = null,
    lastView = "",
    fallback = false;
  const customer = () => role === "customer";
  const valid = () =>
    rows.length && rows.every((l) => costs(l).amount !== null);
  function totals() {
    const selectedRows = rows.filter((r) => !customer() || r.included);
    const c = selectedRows.map(costs),
      sum = (type) =>
        c.some((o) => o[type] === null)
          ? null
          : c.reduce((s, o) => s + o[type], 0);
    let parts = sum("parts"),
      labor = sum("labor"),
      tax =
        parts === null || (taxLabor && labor === null)
          ? null
          : c.reduce(
              (s, n) =>
                s +
                Math.round(
                  ((n.parts + (taxLabor ? n.labor : 0)) * taxRate) / 10000,
                ),
              0,
            );
    return {
      parts,
      labor,
      tax,
      total: [parts, labor, tax].includes(null) ? null : parts + labor + tax,
      count: c.length,
    };
  }
  function resetStudy() {
    rows = [draft("rearFull.leftInner"), draft("filter.can")];
    role = "shop";
    mode = "list";
    form = null;
    selected = "";
    proposed = true;
    exploded = true;
    taxRate = 825;
    taxLabor = false;
    revision = 1;
    notice = "";
    received = false;
    settings = false;
    render();
  }
  function resetChoices() {
    deskChanged();
    received = false;
    revision++;
    rows.forEach((l) => (l.included = true));
  }
  function activeBuild() {
    let build = { ...C.stock };
    for (const row of rows) {
      if (
        row.action !== "Upgrade" ||
        (customer() && !row.included) ||
        (form && rows[index] === row)
      )
        continue;
      const p = get(row.key).pr;
      if (p) build[p.slot] = p.variant;
    }
    if (customer() && selected && current().row?.action === "Upgrade") {
      const p = get(selected).pr;
      if (p) build[p.slot] = p.variant;
    }
    if (form?.action === "Upgrade" && !customer()) {
      const p = get(form.key).pr;
      if (p) build[p.slot] = p.variant;
    }
    return build;
  }
  function current() {
    const p = get(selected),
      row =
        form ||
        (rows[focusedLine]?.key === selected
          ? rows[focusedLine]
          : rows.find((x) => x.key === selected));
    return { p, row, whole: !p || (row?.action === "Upgrade" && !!p.pr) };
  }
  function viewModel() {
    const { p, whole } = current(),
      build = activeBuild(),
      changed = Object.values(build).some(Boolean);
    let key = JSON.stringify([selected, whole, exploded, proposed, build]);
    if (lastView === key) return;
    lastView = key;
    $("fallback").innerHTML =
      `<img alt="" src="${whole ? images.truck : pic(selected)}"><p>${fallback ? "Still view · Use search or the parts below" : "Loading the 3D model…"}</p>`;
    if (!stage) return;
    try {
      stage.scrub();
      stage.build(undefined);
      stage.update(
        whole ? null : p.a,
        whole ? 0 : exploded ? 74 : 0,
        !whole,
        whole ? null : p.id,
        false,
        {},
      );
      stage.finish("#771b29", false);
      if (whole && changed && proposed)
        stage.build(
          { build, compare: false, separation: 0, travel: [0, 0, 0, 0] },
          (slot) => {
            if (slots[slot]) pick(slots[slot]);
          },
        );
      stage.reset();
      stage.zoom(whole ? 0.92 : 0.94);
      $("fallback").hidden = true;
    } catch {
      fallback = true;
      $("model").hidden = true;
      $("fallback").hidden = false;
      $("fallback").innerHTML =
        `<img alt="" src="${whole ? images.truck : pic(selected)}"><p>Illustration · Select another part for a live view</p>`;
      lastView = "";
      return;
    }
    $("model").hidden = false;
  }
  function resolve(a, id, slot) {
    if (slot && slots[slot]) return slots[slot];
    const k = a + "." + id;
    return get(k)?.key || null;
  }
  function pick(k) {
    if (!k) return;
    if (customer()) {
      const found = rows.find((l) => l.key === k);
      if (found) {
        focusedLine = rows.indexOf(found);
        selected = k;
        render();
      }
      return;
    }
    openForm(k);
  }
  function init() {
    try {
      stage = C.scene(
        $("model"),
        (a, _c, id) => pick(resolve(a, id)),
        (id) => pick(resolve(get(selected)?.a, id)),
      );
      stage.labels(false);
      $("model").addEventListener("partmenu", (event) => {
        if (customer()) return;
        const { assembly, id, slot, x, y } = event.detail;
        const k = resolve(assembly, id, slot);
        if (k) menu(k, x, y);
      });
    } catch {
      fallback = true;
      $("model").replaceChildren();
    }
    lastView = "";
    render();
  }
  function menu(k, x, y) {
    if (!get(k) || customer()) return;
    const pop = $("pop");
    pop.innerHTML =
      `<strong>${esc(get(k).name)}</strong>` +
      verbs(k)
        .map((a) =>
          btn(
            "action:" + k + ":" + a,
            ic(a === "Inspect" ? "eye" : a === "Upgrade" ? "plus" : "tool") + a,
          ),
        )
        .join("");
    pop.hidden = false;
    pop.style.left =
      Math.max(6, Math.min(x, innerWidth - pop.offsetWidth - 10)) + "px";
    pop.style.top =
      Math.max(6, Math.min(y, innerHeight - pop.offsetHeight - 10)) + "px";
  }
  function hidePop() {
    $("pop").hidden = true;
  }
  function openForm(k, a, at = -1) {
    const p = get(k);
    if (!p || customer()) return;
    if (at < 0)
      at = rows.findIndex(
        (l) => l.key === p.key && l.action === (a || defaults(p.key)),
      );
    const existing = rows[at];
    form = existing ? { ...existing } : draft(p.key, a || defaults(p.key));
    index = at;
    mode = "edit";
    settings = false;
    selected = p.key;
    notice = "";
    proposed = true;
    exploded = true;
    hideHits();
    hidePop();
    render();
    focusOn("side");
  }
  function render() {
    const cust = customer(),
      { p, row, whole } = current(),
      changed = Object.values(activeBuild()).some(Boolean);
    $("shopMode").setAttribute("aria-pressed", String(!cust));
    $("customerMode").setAttribute("aria-pressed", String(cust));
    $("customerMode").disabled = (!valid() || mode === "edit") && !cust;
    $("hero").innerHTML =
      `<div><div class="kicker">Goode’s Offroad &nbsp;/&nbsp; Estimate 1048 &nbsp;·&nbsp; Rev ${revision}</div><h1>${cust ? "Your service estimate" : "1992 Land Cruiser 80"}</h1><p>${cust ? "Alex Rivera &nbsp;·&nbsp; 1992 Land Cruiser 80" : "Alex Rivera"} &nbsp; / &nbsp; HDJ81 &nbsp;·&nbsp; 1HD-T automatic</p></div><span class="badge ${cust || received ? "ok" : ""}">${cust ? "Customer preview" : received ? "Response received · Demo" : "" + (V.phase === "draft" ? "Shop draft" : V.phase === "shared" ? "Awaiting Alex" : "Customer responded") + ""}</span>`;
    $("searchStrip").hidden = cust;
    $("customerStrip").hidden = !cust;
    $("customerStrip").innerHTML =
      `<h3>${p ? esc(human(row)) : "Your Land Cruiser"}</h3>` +
      btn("truck", ic("truck") + "Whole truck", "outline");
    const buttons =
      whole && changed
        ? sw("original", "Original", !proposed) +
          sw("proposed", "Proposed", proposed)
        : !whole
          ? sw("assembled", "Assembled", !exploded) +
            sw("explode", "Exploded", exploded)
          : "";
    $("tools").innerHTML =
      `${buttons && !fallback ? `<div class="toggle">${buttons}</div>` : `<span class="hint">${ic("hand")}${fallback ? "Still view" : cust ? "Drag to rotate · Scroll to zoom" : "Drag to rotate · Right-click for actions"}</span>`}${fallback ? "" : `<div class="controls">${btn("minus", ic("minus"), "flat", 'aria-label="Zoom out"')}${btn("center", ic("reset"), "flat", 'aria-label="Reset camera"')}${btn("plus", ic("plus"), "flat", 'aria-label="Zoom in"')}</div>`}`;
    $("rail").innerHTML = cust
      ? `<h3>${p ? esc((row.included ? "" : "Deferred · ") + row.action + " · " + human(row)) : "Explore the proposed work"}</h3><p>${p ? esc(row.note || "View this component in the model.") : "Choose a line in the estimate to see its location, then include it or defer it for a later visit."}</p>`
      : `<div class="space"><small>${p ? esc(p.system) : "Try a part"}</small><span class="hint">${p ? esc(p.name) : "Select on the truck or search above"}</span></div><div class="chips">${starter.map((k, i) => btn("pick:" + k, `<img src="${pic(k)}" alt="">` + ["Front bumper", "Fuel filter", "Rear bearing", "Snorkel"][i], k === selected ? "active" : "", `data-part="${k}"`)).join("")}</div>`;
    $("side").innerHTML = mode === "edit" && !cust ? editor() : list();
    if (form && !cust) recalc();
    viewModel();
    if (ready) updateHead();
  }
  function editor() {
    const p = get(form.key),
      c = card(form.key, form.action);
    const field = (key, label, placeholder = "", value = form[key]) =>
      `<label>${label}<input inputmode="${key === "qty" ? "numeric" : "decimal"}" autocomplete="off" data-field="${key}" id="${key}" maxlength="9" value="${esc(value)}" placeholder="${esc(placeholder)}"></label>`;
    return `<div class="asideTitle space"><div><small>${esc(p.system)} &nbsp;/&nbsp; ${index < 0 ? "New line" : "Edit line"}</small><h2>${esc(p.name)}</h2></div>${btn("cancel", ic("close"), "outline flat", 'aria-label="Cancel edits"')}</div>
 <div class="pad deskForm"><label>Work type</label><div class="actions">${verbs(
   p.key,
 )
   .map((a) => sw("verb:" + a, a, form.action === a))
   .join("")}</div>
 <div class="source ${c.unit === null ? "warn" : ""}">${form.action === "Upgrade" ? `<b>${esc(p.pr.name)}</b><br>` : ""}${esc(c.source)}${c.unit !== null ? `<br>${money(c.unit)} per unit &nbsp; ${btn("restore", "Use reference")}` : ""}</div>
 <div class="fields three">${field("unit", "Part selling price · USD", "Enter price")}${field("qty", "Quantity")}</div>
 <div class="space"><b>Labor</b><div class="toggle">${sw("hourly", "Hourly", !form.flat)}${sw("fixed", "Flat fee", form.flat)}</div></div>
 <div class="fields">${form.flat ? field("fee", "Labor · USD", "Enter fee") : field("hours", "Hours", "Enter time") + field("rate", "Rate · USD/hr", "Enter rate")}</div>
 <label class="inline" style="margin-bottom:12px"><input id="optional" type="checkbox" ${form.optional ? "checked" : ""}>Optional work</label><label>What the customer will see<textarea id="note" rows="2" data-field="note" maxlength="280">${esc(form.note)}</textarea></label>
 <div class="space total"><span>Before tax</span><strong id="linePrice"></strong></div>
 <p id="message" style="margin-bottom:12px"></p>
 ${btn("save", (index < 0 ? "Add to Project" : "Save changes") + ic("arrow"), "cta big", 'id="save"')}
 <div class="space" style="margin-top:6px">${btn("cancel", ic("arrowback") + "Project", "link")}${index >= 0 ? btn("remove:" + index, ic("trash") + "Remove line", "link") : ""}</div>
 ${form.action === "Upgrade" ? `<p class="infoText">${esc(p.pr.check)} ${esc(p.pr.availability)}. Verify freight and availability.</p>` : ""}
 </div>`;
  }
  function recalc() {
    const n = costs(form),
      c = card(form.key, form.action);
    $("linePrice").textContent = money(n.amount);
    let bad = [
      "unit",
      "qty",
      ...(form.flat ? ["fee"] : ["rate", "hours"]),
    ].some((key) =>
      key === "qty"
        ? !/^[1-9]\d{0,2}$/.test(form.qty)
        : String(form[key]).trim() !== "" && parse(form[key]) === null,
    );
    const dupe = rows.some(
      (l, i) => i !== index && l.key === form.key && l.action === form.action,
    );
    $("save").disabled = bad || dupe;
    $("message").textContent = bad
      ? "Use a positive whole quantity and nonnegative USD amounts with up to two decimals."
      : dupe
        ? "This action is already in the project. Edit its line instead."
        : n.amount === null
          ? "You can save a draft. Complete both prices before customer review."
          : `${money(n.parts)} parts + ${money(n.labor)} labor${c.unit !== null && parse(form.unit) !== c.unit ? " · Shop price override" : ""}`;
  }

  function list() {
    const missing = rows.findIndex((l) => costs(l).amount === null),
      taxNote = `${(taxRate / 100).toFixed(2)}% on ${taxLabor ? "parts and labor" : "parts"}`,
      t = totals(),
      off = missing >= 0 || !rows.length;
    return `<div class="space asideTitle"><div><small>Service advisor</small><h2>Project <span style="color:#a59683">· ${rows.length}</span></h2></div>${btn("new", rows.length ? "Start blank" : "Load example", "outline")}</div>
 ${notice ? `<div id="status" role="status">${esc(notice)}</div>` : ""}
 ${V.phase !== "draft" ? `<div class="statusNote">${approve() ? `<b>${V.phase === "closed" ? "Closed" : "Response received"} · ${usd(amount(sel()).total)}</b><br>${sel().length} selected · ${left().length} deferred.` : "Estimate shared in the demo."} Saving an edit creates a new revision. Alex will need to review it again. ${B("board", "View response & messages →", "textLink")}</div>` : ""}
 ${rows
   .map((l, i) => {
     const n = costs(l),
       c = card(l.key, l.action),
       label = esc(l.action + " · " + human(l)),
       tag =
         n.amount === null
           ? "Needs pricing"
           : l.action === "Inspect" && n.parts === 0
             ? "Labor only"
             : c.unit !== null && parse(l.unit) !== c.unit
               ? "Shop override"
               : c.unit === null
                 ? "Shop quote"
                 : l.action === "Upgrade"
                   ? "Catalog reference"
                   : "Sample rate";
     return `<div class="item"><div class="row"><img class="thumb" alt="" src="${pic(l.key)}">${btn("focus:" + i, `<b>${label}</b><span>Parts ${money(n.parts)} · Labor ${money(n.labor)}</span>`, "name")}<strong class="amt">${money(n.amount)}</strong>${btn("edit:" + i, ic("pencil"), "flat", `aria-label="Edit ${label}"`)}</div><div class="meta"><span class="badge ${n.amount === null ? "warn" : ""}">${tag}</span>${l.optional ? '<span class="badge warn">Optional</span>' : ""} ${approve() ? `<span class="badge ${V.chosen.includes(i) ? "ok" : ""}">${V.chosen.includes(i) ? "Selected" : "Deferred"}</span>` : `<p style="font-size:12px">${l.flat ? "Flat labor" : l.hours && l.rate ? esc(l.hours) + " h × " + money(parse(l.rate)) + "/h" : "Enter labor"}</p>`}</div></div>`;
   })
   .join("")}
 ${!rows.length ? '<div class="empty"><h3>Choose a part</h3><p>Search, tap the model or right-click for actions.</p></div>' : ""}
 ${btn("find", ic("plus") + "Add another part", "link add")}
 ${
   rows.length
     ? `<div class="summary secondary">${
         off
           ? `<p>Finish the missing prices before sharing. A blank price never counts as zero.</p>${btn("edit:" + missing, "Price " + esc(human(rows[missing])), "cta big")}`
           : `<div class="space"><span>Parts</span><b>${money(t.parts)}</b></div><div class="space"><span>Labor</span><b>${money(t.labor)}</b></div><div class="space"><span>Tax · ${taxNote}</span><b>${money(t.tax)}</b></div>${btn("settings", settings ? "Close tax settings" : "Edit tax settings", "link edit")}
 ${settings ? `<div class="drawer"><label>Sample rate (%)<input type="number" id="tax" value="${(taxRate / 100).toFixed(2)}"></label><label class="inline"><input id="laborTax" type="checkbox" ${taxLabor ? "checked" : ""}>Also apply to labor</label>${btn("applyTax", "Apply rule", "outline")}<p id="taxError"></p></div>` : ""}
 <div class="space total"><span>All work</span><strong>${money(t.total)}</strong></div>
 ${B(approve() ? "board" : "share", approve() ? "See customer response →" : V.phase === "draft" ? "Prepare text & email →" : "View text & email →", "cta big", settings)}
 <p>Demo only. Check prices, tax, fit and availability before a real quote.</p>`
       }</div>`
     : ""
 }`;
  }

  function run(action) {
    hidePop();
    const [cmd, str, v] = action.split(":"),
      i = Number(str);
    switch (cmd) {
      case "reset":
        return;
      case "new":
        if (!rows.length) {
          resetChoices();
          rows = [draft("rearFull.leftInner"), draft("filter.can")];
          render();
          return;
        }
        rows = [];
        mode = "list";
        form = null;
        selected = "";
        resetChoices();
        notice = "Blank example · No changes are saved outside this tab.";
        break;
      case "pick":
        openForm(str);
        return;
      case "action":
        openForm(str, v);
        return;
      case "edit":
        openForm(rows[i].key, null, i);
        return;
      case "focus":
        focusedLine = i;
        selected = rows[i].key;
        proposed = true;
        exploded = true;
        render();
        focusOn("visual");
        return;
      case "find":
        focusOn("visual");
        $("search").focus();
        showHits();
        return;
      case "plus":
        stage?.zoom(1.17);
        return;
      case "minus":
        stage?.zoom(1 / 1.17);
        return;
      case "center":
        stage?.reset();
        stage?.zoom(current().whole ? 0.92 : 0.94);
        return;
      case "truck":
        selected = "";
        proposed = true;
        mode = "list";
        form = null;
        notice = "";
        break;
      case "original":
      case "proposed":
        proposed = cmd === "proposed";
        break;
      case "assembled":
      case "explode":
        exploded = cmd === "explode";
        break;
      case "cancel":
        mode = "list";
        form = null;
        selected = "";
        notice = "";
        break;
      case "verb":
        if (form.action === str) return;
        form = { ...draft(form.key, str), rate: form.rate };
        proposed = true;
        break;
      case "restore":
        form.unit = (card(form.key, form.action).unit / 100).toFixed(2);
        break;
      case "fixed":
      case "hourly":
        form.flat = cmd === "fixed";
        break;
      case "settings":
        settings = !settings;
        break;
      case "applyTax": {
        const rate = parse($("tax").value);
        if (rate === null || rate > 10000) {
          $("taxError").textContent = "Enter a rate between 0 and 100.";
          return;
        }
        taxRate = rate;
        taxLabor = $("laborTax").checked;
        settings = false;
        resetChoices();
        notice = "Example tax rule updated.";
        break;
      }
      case "save":
        if ($("save").disabled) return;
        form.optional = $("optional").checked;
        if (index >= 0) rows[index] = { ...form };
        else rows.push({ ...form });
        notice =
          costs(form).amount === null
            ? ""
            : (index < 0 ? "Added " : "Updated ") + human(form) + ".";
        resetChoices();
        form = null;
        mode = "list";
        selected = "";
        proposed = true;
        render();
        focusOn("side");
        return;
      case "remove":
        rows.splice(i, 1);
        resetChoices();
        mode = "list";
        selected = "";
        form = null;
        notice = "Line removed.";
        break;
    }
    render();
  }
  let activeHit = -1,
    hits = [];
  function hideHits() {
    $("hits").hidden = true;
    $("search").setAttribute("aria-expanded", "false");
    $("search").value = "";
    activeHit = -1;
  }
  function showHits() {
    const txt = $("search").value.toLowerCase().trim().replaceAll("-", " "),
      terms = txt.split(/\s+/).filter(Boolean);
    const rank = (p) =>
      p.pr?.sku?.toLowerCase() === txt
        ? 0
        : p.name.toLowerCase() === txt
          ? 1
          : starter.includes(p.key)
            ? 2
            : p.name.toLowerCase().startsWith(txt)
              ? 3
              : 4;
    hits = txt
      ? [...map.values()]
          .filter((p) =>
            terms.every((t) => p.search.replaceAll("-", " ").includes(t)),
          )
          .sort((a, b) => rank(a) - rank(b))
      : starter
          .concat(["radiator.core", "brakes.pads", "pump.body", "cabin.roof"])
          .map(get);
    activeHit = hits.length ? 0 : -1;
    paintHits();
  }
  function paintHits() {
    const box = $("hits");
    box.hidden = false;
    $("search").setAttribute("aria-expanded", "true");
    const i = Math.max(0, activeHit - 5);
    box.innerHTML =
      `<p>${$("search").value ? `${hits.length} ${hits.length === 1 ? "match" : "matches"} · ↑ ↓ to browse` : "Quick picks · Start typing to search the model"}</p>` +
      (hits.length
        ? hits
            .slice(i, i + 9)
            .map((p, j) =>
              btn(
                "pick:" + p.key,
                `<img alt="" src="${pic(p.key)}"><span><b>${esc(p.name)}</b>${esc(p.system)}${p.pr ? " · " + esc(p.pr.name) + " " + esc(p.pr.sku || "") : ""}</span>`,
                i + j === activeHit ? "active" : "",
                `data-part="${p.key}"`,
              ),
            )
            .join("")
        : `<p>Try “fuel filter”, “rear bearing” or “3411050”.</p>`);
    box.querySelector(".active")?.scrollIntoView({ block: "nearest" });
  }
  $("lens").outerHTML = ic("search");
  $("truck").innerHTML = ic("truck") + "Truck";
  $("shopMode").innerHTML = ic("tool") + "Shop";
  $("customerMode").innerHTML = ic("eye") + "Customer view";
  $("search").addEventListener("focus", showHits);
  $("search").addEventListener("input", showHits);
  $("search").addEventListener("keydown", (e) => {
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      activeHit = Math.max(
        0,
        Math.min(hits.length - 1, activeHit + (e.key === "ArrowDown" ? 1 : -1)),
      );
      paintHits();
    }
    if (e.key === "Enter" && hits[activeHit]) {
      e.preventDefault();
      openForm(hits[activeHit].key);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (screenMode !== "shop" || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") {
      if (!$("pop").hidden) hidePop();
      else if (!$("hits").hidden) {
        hideHits();
        $("search").blur();
      } else if (form) run("cancel");
    }
    if (
      e.key === "/" &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) &&
      !customer()
    ) {
      e.preventDefault();
      $("search").focus();
      showHits();
    }
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#pop")) hidePop();
    if (!e.target.closest(".search")) hideHits();
  });
  document.addEventListener("contextmenu", (e) => {
    const part = e.target.closest("[data-part]");
    if (part) {
      e.preventDefault();
      menu(part.dataset.part, e.clientX, e.clientY);
    }
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]");
    if (b && !b.disabled) run(b.dataset.do);
  });
  $("side").addEventListener("input", (e) => {
    const key = e.target.dataset.field;
    if (form && key) {
      form[key] = e.target.value;
      recalc();
    }
  });
  $("side").addEventListener("change", (e) => {
    if (form && e.target.id === "optional") form.optional = e.target.checked;
  });
  resetStudy();
  requestAnimationFrame(init);
  return {
    render,
    run,
    openForm,
    get,
    costs,
    init,
    rows: () => rows,
    rev: () => revision,
    valid: () => !!valid() && !form,
    editing: () => !!form,
    rate: () => taxRate,
    taxLabor: () => taxLabor,
    lines: () =>
      rows.map((l, i) => ({
        id: i,
        key: l.key,
        action: l.action,
        name: human(l),
        note: l.note,
        qty: +l.qty,
        optional: !!l.optional,
        slot: l.action === "Upgrade" ? get(l.key).pr?.slot : null,
        variant: get(l.key)?.pr?.variant,
        part: costs(l).parts,
        labor: costs(l).labor,
      })),
    move: () => {
      lastView = "";
      render();
    },
  };
})();
const Owner = (() => {
  const icons = {
    sms: "M21 11a9 8 0 0 1-9 8q-2 0-4-.8L3 20l1.3-4.7A9 8 0 1 1 21 11Z",
    mail: "M3 5h18v14H3ZM3 6l9 7 9-7",
    link: "M10 14l4-4m-2 6-3 3a4 4 0 0 1-6-6l3-3m5-3 4-4a4.3 4.3 0 1 1 6 6l-3 3",
    cube: "M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5M12 12v10",
    reset: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5",
    right: "M4 12h16m-6-6 6 6-6 6",
    back: "M20 12H4m6 6-6-6 6-6",
    check: "M4 12l5 5L20 6",
    plus: "M4 12h16M12 4v16",
    minus: "M4 12h16",
    close: "M5 5l14 14M5 19 19 5",
    shield: "M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6",
    arrow: "M9 5l7 7-7 7",
    rise: "M5 12h14M12 5l7 7-7 7",
    car: "M3 15V9l3-4h12l3 4v6h-2M8 15h8M3 10h18M8 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  };
  const ico = (k) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
  const b = (key, txt, cls = "", attr = "") =>
      `<button type="button" class="${cls}" data-a="${key}" ${attr}>${txt}</button>`,
    toggle = (key, label, active) =>
      b(key, label, "", `aria-pressed="${active}"`),
    mini = (key, label, icon) =>
      b(key, ico(icon), "icon", `aria-label="${label}"`);

  const pics = images,
    avatar = `<span class="avatar"><b style="font-size:21px;font-style:italic;color:#ffd58d">G</b></span>`,
    brand = markShop;
  let model,
    still = false,
    focus = -1,
    exploded = true,
    viewKey = "",
    lastView = "";
  const chosen = (i) => V.chosen.includes(i),
    optLines = () => V.lines.filter((l) => l.optional),
    requested = () => V.lines.filter((l) => !l.optional);
  const reset = () => {
    focus = -1;
    viewKey = "";
    exploded = true;
    lastView = "";
  };
  const access = () =>
    `<div class="shopTop between">${brand}<div class="row"><small>Estimate #1048 · Rev ${V.rev}</small>${B("assistant", assistantSign + "Ask Jess", "assistantBtn")}${B("ask", "Ask the shop" + (V.thread.length ? " · " + V.thread.length : ""), "outline")}</div></div>`;
  function letters() {
    const opt = optLines(),
      req = requested();
    $("messages").dataset.tab = V.channel;
    $("messages").innerHTML =
      `<div class="intro"><h1>Alex’s inbox</h1><p>Open the link in either preview. Both show revision ${V.rev} of the same estimate.</p><div class="toggle narrow" style="margin-top:10px">${toggle("text", "Text", V.channel === "text") + toggle("email", "Email", V.channel === "email")}</div></div>
 <div class="channels"> <article class="channel" id="textPanel"><div class="between cap"><span class="row">${ico("sms")} Text message</span><span class="muted">Short notification</span></div>
 <div class="phone">
 <div class="phoneTop"><div class="between status"><b>9:41</b><svg viewBox="0 0 55 15" style="width:52px" fill="currentColor"><path d="M0 13V9h3v4zm5 0V7h3v6zm5 0V4h3v9zm5 0V1h3v12zM20 4q7-6 14 0l-2 2q-5-4-10 0zM23 7q4-4 8 0l-2 2q-2-2-4 0zm2 3q2-2 4 0l-2 3z"/><rect x="36" width="17" height="10" y="3" fill="none" stroke="currentColor" rx="2"/><rect x="38" width="12" height="6" y="5" rx="1"/></svg></div>${avatar}<strong>Goode’s Offroad</strong></div>
 <div class="conversation"><span class="time">Text Message · Today, 9:41 AM</span>
 <div class="bubble"><p>Hi Alex, this is Goode’s Offroad. Your Land Cruiser estimate is ready. ${opt.length ? "Optional work is listed separately." : ""}</p><p>See the work in 3D and choose what you’d like us to do.</p>${b("smslink", "goodesoffroad.example/e/1048")}</div>
 ${b("smslink", `<div class="richArt"><img alt="1992 Land Cruiser" src="${pics.truck}"></div><div class="richMeta">Review your estimate<span>Goode’s Offroad &nbsp; ${ico("link")}</span></div>`, "rich")}
 </div><div class="phoneBottom row" aria-hidden="true"><div class="dot">${ico("plus")}</div><span>Text Message</span></div><div class="handle"></div></div></article>
 <article id="emailPanel" class="channel"><div class="between cap"><span class="row">${ico("mail")}Email</span><span class="muted">Summary and pricing</span></div>
 <div class="mail"><div class="mailInfo"><h2>Your Land Cruiser estimate is ready</h2><div class="between"><div class="row">${avatar}<div><strong>Goode’s Offroad</strong><small>To Alex Rivera</small></div></div><small>9:41 AM</small></div></div>
 <div class="paper">${brand}<div class="titleArt"><div><div class="eyebrow">Estimate #1048 · Rev ${V.rev}</div><h2>1992 Land Cruiser</h2><small>80 Series &nbsp;·&nbsp; 1HD-T</small></div><img src="${pics.truck}" alt="Burgundy Land Cruiser"></div>

 <p>Hi Alex,</p><p>Here’s the estimate for your Land Cruiser. Tap a service to see what’s involved. ${opt.length ? "I’ve separated the optional work so you can decide on it later." : ""}</p>
 <div class="offer">${[...req, ...opt].map((l) => `<div class="between"><span>${l.optional ? "Optional · " : ""}${E(l.title)}</span><b>${usd(amount([l]).total)}</b></div>`).join("")}${req.length ? `<div class="between"><b>Requested work</b><strong>${usd(amount(req).total)}</strong></div>` : ""}
 <small>Includes estimated tax. ${req.length && opt.length ? "Requested work excludes options." : ""}</small></div>
 ${b("emaillink", "Review estimate in 3D " + ico("right"), "primary wide")}
 <p>I’ll wait for your decision before starting work. You can ask me a question right from the estimate.</p><div class="sender"><b>Service advisor</b> · Goode’s Offroad</div></div></div></article></div>
 <p class="reviewHint">Sample messages · No delivery to a phone or inbox · ${official}</p>`;
  }
  function details() {
    const l = V.lines[focus],
      node = nodes[viewKey],
      whole = !node || l?.slot,
      other = node && !l;
    const title = l ? l.title : node ? node.name : "1992 Land Cruiser 80",
      changed = l?.slot || (!node && sel().some((x) => x.slot));
    $("viewTitle").innerHTML =
      `<div><small>${l ? (l.optional ? "Optional upgrade" : "Requested work") : other ? "Vehicle reference · " + E(systems[node.a].name) : "Alex Rivera · Estimate #1048"}</small><strong>${E(title)}</strong></div>` +
      (node
        ? b("whole", "Truck " + ico("car"), "outline")
        : '<span class="tag">HDJ81</span>');
    $("view").setAttribute("aria-label", title + " · 3D illustration");
    $("toolbar").innerHTML =
      `${(changed || !whole) && !still ? `<div class="toggle">${toggle("before", whole ? "Original" : "Assembled", !exploded) + toggle("after", whole ? "Proposed" : "Exploded", exploded)}</div>` : `<span class="muted">${still ? "Reference image" : "Drag to rotate"}</span>`}${still ? "" : `<div class="row zoom">${mini("minus", "Zoom out", "minus") + mini("center", "Reset view", "reset") + mini("plus", "Zoom in", "plus")}</div>`}`;
    const req = requested(),
      opt = optLines();
    const context = l
      ? `<h3>${l.action === "Inspect" ? "What’s being checked?" : l.slot ? "How would it look?" : "What’s included?"}</h3><p>${E(l.note || l.title)}</p>
 <p class="subtle">${l.action === "Inspect" ? "An inspection doesn’t include a replacement. Further work requires your approval." : l.key === bumper && l.slot ? "The winch is sold separately. The model illustrates appearance only." : E(node.role)}</p>
 <div class="row"><strong>${usd(amount([l]).total)} <small>incl. tax</small></strong>${b("change:" + l.id, chosen(l.id) ? "Selected · Remove" : "Select this work", chosen(l.id) ? "outline" : "primary")}</div>`
      : other
        ? `<h3>${E(node.name)}</h3><p>${E(node.role)}</p><p class="subtle">Vehicle reference only. Viewing this part doesn’t change your estimate.</p>`
        : `<h3>Hi Alex, here’s what we propose.</h3><p>${req.length ? `Your requested work comes to <b>${usd(amount(req).total)}</b> including estimated tax. ` : ""}${opt.length ? "Optional work is priced separately." : ""}</p><p class="subtle">Viewing a part doesn’t select it. You decide which services to approve.</p>`;
    $("context").innerHTML =
      context +
      `<div class="between wrap" style="margin-top:11px">${B("assistant", assistantSign + (node ? "Explain this part" : "Ask about the work"), "assistantBtn liteJess")}${b("scrollwork", "See services " + ico("right"), "txt")}</div>` +
      (V.thread.length
        ? B(
            "ask",
            V.thread.at(-1).reply
              ? "Read the shop’s reply →"
              : "Your question for the shop →",
            "txt",
          )
        : "");
    const build = { ...window.Cruiser.stock };
    if (whole && exploded) {
      for (const a of sel()) if (a.slot) build[a.slot] = a.variant;
      if (l?.slot) build[l.slot] = l.variant;
    }
    const stamp = JSON.stringify([viewKey, exploded, build, focus]);
    if (lastView === stamp) return;
    lastView = stamp;
    const poster = $("still");
    poster.innerHTML = whole
      ? `<div class="truckPic" role="img" aria-label="Land Cruiser" style="background-image:url(${pics.sprite});background-position:${build.front === 2 ? 100 : 0}% 0%"></div>`
      : `<img alt="${E(title)}" src="${pics[node.a] || pics.truck}">`;
    if (still) return;
    try {
      if (!model) {
        model = window.Cruiser.scene(
          $("view"),
          (a, c, id) => {
            const work = V.lines.find((p) => p.key === a + "." + id);
            if (work) view(work.id);
          },
          () => {},
        );
        model.labels(false);
      }
      model.scrub();
      model.build(undefined);
      model.update(
        whole ? null : node.a,
        whole ? 0 : exploded ? 74 : 0,
        !whole,
        whole ? null : node.id || null,
        false,
        {},
      );
      model.finish("#771b29", false);
      if (whole && exploded && changed)
        model.build({
          build,
          compare: false,
          separation: 0,
          travel: [0, 0, 0, 0],
        });
      model.reset();
      model.zoom(whole ? 0.92 : 0.95);
      poster.hidden = true;
    } catch {
      still = true;
      poster.hidden = false;
      $("view").hidden = true;
      lastView = "";
      details();
    }
  }
  function view(i, k) {
    focus = i;
    viewKey = k || V.lines[i]?.key || "";
    exploded = true;
    details();
    lines();
    if (viewKey) mark("view");
    $("vehicle").scrollIntoView({ block: "nearest" });
  }
  function prices(done = false) {
    const t = amount(sel());
    return `<div class="sum">
 <div class="between"><span>Parts</span><b>${usd(t.part)}</b></div>
 <div class="between"><span>Labor</span><b>${usd(t.labor)}</b></div>
 <div class="between"><span>Estimated tax <small>· ${V.rate / 100}% on ${V.taxLabor ? "parts + labor" : "parts"}</small></span><b>${usd(t.tax)}</b></div>
 <div class="between due" aria-live="polite"><span>${done ? (sel().length ? "Approved in demo" : "No work authorized") : "Selected total"}</span><strong>${usd(t.total)}</strong></div>
 ${screenMode === "owner" ? b("review", sel().length ? "Review my choices →" : "Review deferral →", "primary wide") + "<p>All unselected work stays off your total.</p>" : ""}</div>`;
  }
  const breakdown = (l) =>
    [
      l.part
        ? "Parts " +
          usd(l.part) +
          (l.qty > 1 ? " · " + l.qty + " units total" : "")
        : "",
      l.labor || !l.part ? "Labor " + usd(l.labor) : "",
      amount([l]).tax ? "Tax " + usd(amount([l]).tax) : "",
    ]
      .filter(Boolean)
      .join(" · ");
  const imgFor = (l) => pics[nodes[l.key].a] || pics.truck;
  function lines() {
    const line = (
      l,
    ) => `<div class="service${l.id === focus ? " active" : ""}">${b("view:" + l.id, `<img alt="" src="${imgFor(l)}"><span class="name">${E(l.title)}<small>${breakdown(l)}</small></span><strong>${usd(amount([l]).total)}</strong>`, "pick")}
 <div class="between">${b("view:" + l.id, ico("cube") + (l.slot ? "Compare in 3D" : "See in 3D"), "txt", `aria-label="View ${E(l.title)} in 3D"`)}
 ${b("change:" + l.id, chosen(l.id) ? ico("check") + "Selected" : ico("plus") + "Select", "choose", `aria-pressed="${chosen(l.id)}" aria-label="${chosen(l.id) ? "Remove" : "Select"} ${E(l.title)}"`)}</div></div>`;
    const req = requested(),
      opt = optLines(),
      all = req.every((l) => chosen(l.id)),
      n = sel().length;
    $("work").innerHTML =
      `<div class="heading"><h2>Choose your services</h2><p>Each price includes parts, labor and estimated tax.</p></div>
 ${req.length ? `<div class="groupTitle"><span class="eyebrow">Requested work</span>${req.length > 1 ? b("requested", all ? "Clear requested" : (req.length === 2 ? "Select both" : "Select requested") + " · " + usd(amount(req).total), "txt") : ""}</div>${req.map(line).join("")}` : ""}
 ${opt.length ? `<div class="groupTitle"><span class="eyebrow">Optional work</span><small>Decide separately</small></div>${opt.map(line).join("")}` : ""}
 ${prices()}`;
    $("mobile").innerHTML =
      `<div aria-live="polite"><small>${n} of ${V.lines.length} selected · Incl. tax</small><strong>${usd(amount(sel()).total)}</strong></div>` +
      b(
        "review",
        (n ? "Review choices" : "Review deferral") + ico("right"),
        "primary",
      );
  }
  function confirmation(done) {
    const n = sel().length,
      t = usd(amount(sel()).total),
      closed = V.phase === "closed",
      row = (l) =>
        `<div class="line"><img src="${imgFor(l)}" alt=""><strong>${E(l.title)}<small>${chosen(l.id) ? breakdown(l) : "Left for later"}</small></strong>${chosen(l.id) ? `<b class="money">${usd(amount([l]).total)}</b>` : ""}</div>`;
    $("final").innerHTML =
      access() +
      `<div class="confirm"><div class="top">${done ? `<span class="badgeCheck">${ico("check")}</span>` : b("open", ico("back") + "Edit choices", "txt")}
 <h2>${closed ? "Visit summary" : done ? "Your response" : "Review your choices"}</h2>
 <p>Alex Rivera · 1992 Land Cruiser 80<br>Estimate #1048 · Revision ${V.rev} · Demo</p></div>
 <div class="lines">${n ? `<div class="eyebrow">${closed ? "Completed in demo" : done ? "Approved in demo" : "Selected work"} · ${n}</div>` + sel().map(row).join("") : ""}
 ${left().length ? `<div class="eyebrow">Deferred · ${left().length}</div>` + left().map(row).join("") : ""}</div>
 ${prices(done)}<div class="approval">
 ${
   done
     ? `<div class="receipt"><b>${n ? `${n} ${n === 1 ? "item" : "items"} ${closed ? "completed" : "approved"} · ${t}` : "All work deferred"}</b><br>${sel().some((l) => l.action === "Inspect") ? "Inspection only. No additional repairs were authorized. " : ""}${closed ? "Visit closed. No payment was collected." : "the shop can now see your choices in the demo."}</div>
 ${closed && V.note ? `<div class="endnote"><b>From the shop</b><p>${E(V.note)}</p></div>` : ""}
 ${V.thread.length ? B("ask", "View conversation with the shop", "txt") : ""}
 ${B(closed ? "finish" : "board", closed ? "View test results →" : "See the shop’s response screen →", "primary wide")}
 <p>Simulation only. No work order, charge or external message.</p>`
     : `<label><input type="checkbox" id="agree"><span>${n ? `I approve only the selected work for <b>${t}</b>, including estimated tax. ${sel().some((l) => l.action === "Inspect") ? "Inspection does not include replacement. " : ""}Ask me before changing the scope or price.` : "I want to defer all work. I’m not authorizing a repair."}</span></label>
 ${b("submit", n ? "Confirm in demo · " + t : "Defer all in demo", "primary wide", 'id="submit" disabled')}
 <p>Demo only. No actual authorization or payment.</p>`
 }</div></div><p class="reviewHint">Goode’s Offroad · Powered by Cruiser Copilot</p>`;
  }
  function paint(mode) {
    $("messages").hidden = mode !== "messages";
    $("quote").hidden = mode !== "owner";
    $("final").hidden = !["review", "receipt"].includes(mode);
    if (mode === "messages") letters();
    else if (mode === "owner") {
      $("identity").innerHTML = access();
      lastView = "";
      details();
      lines();
    } else {
      confirmation(mode === "receipt");
      if (V.phase === "closed") mark("final");
    }
  }
  function act(action) {
    const [cmd, arg] = action.split(":"),
      i = Number(arg);
    switch (cmd) {
      case "text":
      case "email":
        V.channel = cmd;
        letters();
        return;
      case "smslink":
      case "emaillink":
        V.channel = cmd === "smslink" ? "text" : "email";
        mark("opened");
        mark(V.channel);
        show(approve() ? "receipt" : "owner");
        return;
      case "open":
        show(approve() ? "receipt" : "owner");
        return;
      case "view":
        view(i);
        return;
      case "whole":
        view(-1);
        return;
      case "scrollwork":
        $("work").scrollIntoView({ block: "start" });
        return;
      case "change":
        if (approve()) return;
        V.chosen = chosen(i)
          ? V.chosen.filter((j) => j !== i)
          : V.chosen.concat(i);
        break;
      case "requested":
        if (approve()) return;
        const a = requested(),
          clear = a.every((l) => chosen(l.id));
        V.chosen = optLines()
          .filter((l) => chosen(l.id))
          .concat(clear ? [] : a)
          .map((l) => l.id);
        break;
      case "before":
      case "after":
        exploded = cmd === "after";
        details();
        return;
      case "plus":
      case "minus":
        model?.zoom(cmd === "plus" ? 1.16 : 1 / 1.16);
        return;
      case "center":
        model?.reset();
        model?.zoom(0.93);
        return;
      case "review":
        if (!approve()) show("review");
        return;
      case "submit":
        if ($("agree")?.checked && V.phase === "shared") {
          V.phase = "responded";
          mark("decision");
          show("receipt");
        }
        return;
    }
    details();
    lines();
    updateHead();
  }
  $("owner").addEventListener("change", (e) => {
    if (e.target.id === "agree") $("submit").disabled = !e.target.checked;
  });
  $("owner").addEventListener("click", (e) => {
    const node = e.target.closest("button[data-a]");
    if (node && !node.disabled) act(node.dataset.a);
  });
  return {
    header: access,
    paint,
    reset,
    view,
    key: () => viewKey,
    focus: () => focus,
    openKey(k) {
      if (!nodes[k] || approve()) return;
      const s = V.lines.findIndex((l) => l.key === k);
      if (screenMode !== "owner") show("owner");
      view(s, k);
    },
  };
})();

const guided = [
  [
    "project",
    "Build the estimate",
    "Choose Front bumper, keep Upgrade, then Add to Project. The sample already includes the rear bearing inspection and fuel filter.",
    "The optional ARB line adds $1,998.70 with sample tax, bringing the full estimate to $2,257.41.",
    "Find front bumper",
  ],
  [
    "sent",
    "Prepare delivery",
    "Review parts, labor and tax. Click Prepare text & email, then Create demo messages.",
    "Only customer-facing descriptions and prices carry through. No text or email is sent.",
    "Review the draft",
  ],
  [
    "opened",
    "Open Alex’s link",
    "Tap the link in the text or Review estimate in 3D in the email.",
    "Both channels open this revision. No work starts selected.",
    "Go to inbox",
  ],
  [
    "view",
    "Explore a part",
    "Open the filter or the bumper and compare the two 3D views.",
    "The model changes. The selected dollar amount stays the same.",
    "Show fuel filter",
  ],
  [
    "assistant",
    "Ask Jess",
    "Try “What does the fuel filter do?” then “What does it connect to?” or ask about a different part.",
    "The answer names the reference or quote. Show in 3D opens that component without changing the quote.",
    "Open Jess",
  ],
  [
    "ask",
    "Hand off to the shop",
    "Ask “Will the inspection fee count toward a repair?” then choose Ask the shop and send it within the demo. Or ask the shop directly.",
    "Only the question you forward and its linked part reach the demo shop. No approval occurs.",
    "Ask about the fee",
  ],
  [
    "reply",
    "Reply as the shop",
    "Open Shop inbox, enter an answer or use a sample reply, and send it back in the demo.",
    "Alex can read the response. A message cannot change the price or approve work.",
    "Open shop inbox",
  ],
  [
    "decision",
    "Choose the work",
    "As Alex, read the reply. Select both requested services, leave the bumper out, review, check the box and confirm.",
    "For the unchanged sample, $45 parts + $210 labor + $3.71 tax = $258.71. The bumper stays deferred.",
    "Return to Alex",
  ],
  [
    "closed",
    "Close the visit",
    "Open the shop response. Verify the choices and mark each selected item complete in the simulation. Add a note and close the visit.",
    "Deferred work stays out of the work list. No charge, real service or order is created.",
    "Check shop response",
  ],
  [
    "final",
    "Read the final summary",
    "Open the customer summary. Reconcile completed work, deferred work, the shop’s note and the final amount.",
    "The customer’s total matches the approved amount. If all work was deferred, both totals are $0.00.",
    "Open summary",
  ],
];
const checkStep = (k) =>
  k === "project"
    ? !!Desk.rows().find(
        (l) =>
          l.key === bumper &&
          l.action === "Upgrade" &&
          l.optional &&
          Desk.costs(l).amount !== null,
      )
    : stepsDone(k);
function activeStep() {
  if (V.phase === "draft") return checkStep("project") ? 1 : 0;
  if (V.phase === "closed") return checkStep("final") ? 10 : 9;
  if (approve()) return 8;
  if (unread()) return 6;
  for (let i = 2; i < 7; i++) if (!checkStep(guided[i][0])) return i;
  return 7;
}
const stepCount = () => guided.filter((s) => checkStep(s[0])).length;
function updateHead() {
  const active =
      screenMode === "shop"
        ? "shop"
        : screenMode === "messages"
          ? "messages"
          : screenMode === "board"
            ? "board"
            : "owner",
    idx = activeStep(),
    count = stepCount(),
    lock = V.phase === "draft";
  const nav = (m, n) => B(m, n, active === m ? "on" : "", m !== "shop" && lock);
  $("mast").innerHTML =
    `<div class="mastInner"><div class="ident"><i></i><span>CRUISER <b>COPILOT</b></span></div><nav aria-label="Visit simulator">${nav("shop", "Shop")}${nav("messages", "Delivery")}${nav("owner", "Customer")}${nav("board", "Shop inbox" + (unread() ? " (" + unread() + ")" : ""))}</nav><div class="rightCtl">${B("plan", `Test plan <b>${count}/10</b>`, "planOpen")}${B("reset", "↺ <span>Reset</span>", "reseter")}</div></div><div class="progress"><div style="width:${count * 10}%"></div></div>`;
  const hint = [
    "Add the front bumper as an optional upgrade.",
    "Review your estimate and prepare sample messages.",
    "Open the text or email link as Alex.",
    "Tap a service to see it in 3D.",
    "Ask Jess how a part works.",
    "Send a question to the shop in the demo.",
    "Reply in the shop inbox.",
    "Choose work as Alex, then review the total.",
    "Close only the selected work in the shop inbox.",
    "Check Alex’s visit summary.",
    "Visit closed. Review what you tested.",
  ][idx];
  const step = guided[idx],
    mini = Desk.editing()
      ? "Save the line or return to the project."
      : screenMode === "review"
        ? "Review the selected work before confirming."
        : hint;
  $("cue").innerHTML =
    `<div class="cueInner">${B("plan", `<span>${idx < 10 ? "STEP " + String(idx + 1).padStart(2, "0") : "RESULTS"}</span> ${mini}`, "guideHint")}${Desk.editing() || screenMode === "review" ? B("plan", "Plan →", "subAction") : B(idx === 10 ? "finish" : "step:" + idx, ((idx === 2 && screenMode === "messages" ? "Open estimate" : step?.[4]) || "View results") + " →", "subAction")}</div>`;
}
function plan() {
  const a = activeStep();
  dialog(
    "Clickable test plan",
    `<div class="planIntro"><b>${stepCount()} of 10 milestones reached</b><p>One fictional visit at Goode’s Offroad, Rowlett, TX. The advisor, Alex, the work and the prices are examples. All actions stay in this tab.</p></div>
 ${guided.map(([k, n, how, expect, action], i) => `<div class="checkpoint ${checkStep(k) ? "ok" : ""} ${i === a ? "cur" : ""}"><div class="sequence">${checkStep(k) ? "✓" : i + 1}</div><div><h3>${n}</h3><p>${how}</p><p class="expect"><b>Check</b> · ${expect}</p>${B("step:" + i, (i === 2 && screenMode === "messages" ? "Open estimate" : action) + " →", "textLink", (i >= 2 && V.phase === "draft") || (i === 9 && V.phase !== "closed") || (i >= 3 && i <= 7 && approve()) || (i < 2 && V.phase !== "draft") || (i === 6 && !V.thread.length) || (i === 8 && !approve()))}</div></div>`).join("")}
 <details><summary>Additional test cases</summary><ul><li>Change the filter selling price to $50. The requested total becomes $264.13 at the sample rate.</li><li>Ask Jess about a turbocharger, then ask if it’s safe to drive. Look for a referral to the shop.</li><li>Start with no selection and confirm deferral. The work list should be empty.</li><li>Change a shared price and save it. The prior decision should be archived and the new revision should need a fresh review.</li></ul><p>Reset the demo for a fresh test. Loading another file or refreshing also starts over.</p></details>
 <details><summary>Data and shop references</summary><p>${official}</p><p>Independent demonstration. No shop endorsement. The badge is a sample design. ${profile.model} · January 1992 Japan VX automatic · 1HD-T. Public references from Cruiser Copilot’s ${E(graph.version)} and ${E(kb.version)} snapshots. ${Object.keys(systems).length} assemblies, ${Object.keys(nodes).length - Object.keys(systems).length} components, ${Object.values(graph.links).flat().length.toLocaleString("en-US")} links. Demo visit. Jess can send questions and public reference IDs to OpenAI. Omit personal details.</p></details>`,
    "planSheet",
  );
  const current = $("panel").querySelector(".cur");
  if (current && a > 0) current.scrollIntoView({ block: "nearest" });
}
function step(i) {
  closePanels();
  if (i === 0) {
    show("shop");
    if (!Desk.editing()) Desk.openForm(bumper, "Upgrade");
    return;
  }
  if (i === 1) {
    show("shop");
    $("side").scrollIntoView({ block: "nearest" });
    if (Desk.valid()) shareDialog();
    return;
  }
  if (i === 2) {
    if (screenMode === "messages") {
      mark("opened");
      mark(V.channel);
      return show("owner");
    }
    return show("messages");
  }
  if (i === 6 || i === 8) return show("board");
  if (i === 9 || approve()) return show("receipt");
  if (screenMode !== "owner") show("owner");
  if (i === 3) {
    const l = V.lines.find((l) => l.key === filter) || V.lines[0];
    return Owner.view(l.id);
  }
  if (i === 4) return openChat("assistant");
  if (i === 5) {
    openChat("assistant");
    askGuide("Will the inspection fee count toward a repair?");
    return;
  }
  if (i === 7) {
    if (V.thread.some((q) => q.reply)) openChat("advisor");
    else $("work").scrollIntoView({ block: "start" });
  }
}
function shareDialog() {
  if (!Desk.valid()) return;
  const a = Desk.lines(),
    r = Desk.rate(),
    tl = Desk.taxLabor();
  dialog(
    "Prepare text & email",
    `<div class="receiver">${markShop}<p>Alex Rivera · 1992 Land Cruiser 80<br>Estimate #1048 · Rev ${Desk.rev()}</p></div>
 ${a.map((l) => `<div class="lineRow"><span>${E(describe(l))}<small>${l.optional ? "Optional" : "Requested"} · includes tax</small></span><b>${usd(totalFor([l], r, tl).total)}</b></div>`).join("")}
 <div class="lineRow"><strong>All work</strong><strong>${usd(totalFor(a, r, tl).total)}</strong></div>
 <p>Both previews link to this revision. This demo has no real recipient, delivery or payment.</p>${B("release", "Create demo messages →", "solid full")}`,
  );
}
function results() {
  const complete = V.phase === "closed",
    base =
      V.lines.length === 3 &&
      V.lines
        .map((l) => l.key)
        .sort()
        .join() === [filter, bear, bumper].sort().join() &&
      amount(V.lines).total === 225741;
  dialog(
    "Visit test results",
    `<div class="planIntro"><b>${stepCount()}/10 milestones · ${complete ? "Visit closed" : "In progress"}</b><p>Events come from your actions in this tab. A check indicates a step was exercised.</p></div>
 ${guided.map(([k, n], i) => `<div class="lineRow"><span>${i + 1}. ${n}</span>${flag(checkStep(k) ? "✓ Done" : "Skipped", checkStep(k) ? "green" : "")}</div>`).join("")}
 <div class="endnote"><b>${base ? "Original three-item totals" : "Custom test run"}</b><p>${sel().length} selected · ${left().length} left for later · ${usd(amount(sel()).total)} with tax.</p><p>${V.dialog.length} Jess ${V.dialog.length === 1 ? "exchange" : "exchanges"} · ${V.thread.length} ${V.thread.length === 1 ? "question" : "questions"} for the shop · ${unread()} pending.</p><p>Preview links used · ${["text", "email"].filter(stepsDone).join(", ") || "None"}</p><p>${complete && V.closedTotal === amount(sel()).total && V.checked.size === sel().length ? "Closed total reconciles with the customer’s decision." : "Check the shop response to reconcile this visit."}</p></div>${B("plan", "Review test plan", "solid full")}${B("reset", "Start another test", "textLink full")}`,
  );
}

function browse() {
  const box = $("browse");
  if ($("lookupNode")) {
    box.innerHTML = B("browse", "Browse vehicle parts  +", "textLink");
    return;
  }
  box.innerHTML =
    '<div class="brRow"><input type="search" aria-label="Find a vehicle part" id="lookupNode" placeholder="Search 1,414 parts or 89 assemblies">' +
    B("browse", "✕", "x") +
    '</div><div id="browseResults"></div>';
  const inp = $("lookupNode"),
    render = () => {
      const w = words(inp.value);
      const items = Object.values(nodes).filter((p) => {
        if (!w.length) return !p.id;
        const t = words(
          systems[p.a].name + " " + p.name + " " + (alias[p.k] || []).join(" "),
        ).join(" ");
        return w.every((i) => t.includes(i));
      });
      const best = matchPart(inp.value, V.last);
      items.sort(
        (p, q) => Number(best.includes(q.k)) - Number(best.includes(p.k)),
      );
      $("browseResults").innerHTML =
        items
          .map((p) =>
            B(
              "rel:" + p.k,
              E(p.name) +
                "<small>" +
                E(p.id ? systems[p.a].name : "Assembly") +
                "</small>",
              "brOpt",
            ),
          )
          .join("") || "<p>Try “filter”, “turbo” or “rear hub”.</p>";
    };
  inp.oninput = render;
  render();
  inp.focus();
}
const sampleQ = "Will the inspection fee count toward a repair?",
  exampleReply =
    "The inspection is separate in this example. I’ll show you what we find and quote any additional repair before you decide.";
let modeChat = "assistant",
  advisorDraft = "",
  assistantDraft = "",
  topic = "";
function openChat(kind, forward, about) {
  closePanels();
  modeChat = kind;
  topic = about !== undefined ? about : Owner.key() || "";
  if (forward) advisorDraft = forward;
  if (kind === "assistant" && topic && V.last !== topic) V.last = topic;
  const box = $("chat");
  box.setAttribute(
    "aria-label",
    kind === "assistant" ? "Ask Jess" : "Ask the shop",
  );
  box.innerHTML = `<div class="chatHead"><div><span class="miniBrand">GOODE’S OFFROAD · #1048 / ${V.rev}</span><h2>${kind === "assistant" ? assistantSign + " Ask Jess" : "Service advisor"}</h2></div>${B("close", "✕", "x")}</div><div class="chatNav">${B("assistant", "Ask Jess", kind === "assistant" ? "chosen" : "")}${B("ask", "Ask the shop" + (V.thread.length ? " (" + V.thread.length + ")" : ""), kind === "advisor" ? "chosen" : "")}</div><div id="browse"></div><div id="log" role="log" aria-live="polite"></div><div id="typeHere"></div>`;
  box.showModal();
  paintChat();
}
function paintChat() {
  const bot = modeChat === "assistant",
    active = nodes[V.last],
    ended = V.phase === "closed";
  const example = active
    ? `What does the ${active.k === filter ? "fuel filter" : active.name.toLowerCase()} do?`
    : "What does the fuel filter do?";
  const qs = V.dialog.length
    ? [
        active ? "What does it connect to?" : example,
        "How much without the bumper?",
        sampleQ,
      ]
    : [
        example,
        "Does the bearing inspection cover replacement?",
        "How much without the bumper?",
      ];
  const bubble = (text, own = false) =>
    `<div class="bubbleChat ${own ? "own" : ""}">${E(text)}</div>`;
  $("log").innerHTML = bot
    ? `${!V.dialog.length ? `<div class="welcome">${assistantSign}<h3>What would you like to understand?</h3><p>I can explain ${E(active?.name || "a part")}, show what it connects to or check the math on your estimate.</p><p>HDJ81 guide · ${Object.keys(nodes).length - Object.keys(systems).length} reference parts. I can’t inspect your truck or approve work.</p><details><summary>View Jess’s instructions</summary><p style="text-align:left;white-space:pre-line">${E(JESS_PROMPT)}</p></details></div>` : ""}
 ${V.dialog
   .map(
     (
       { q, r },
       i,
     ) => `${bubble(q, true)}<div class="answer"><b>Jess</b>${bubble(r.body)}
 <div class="sourceLine">${E(r.source)}</div>
 ${r.related.length ? `<div class="related">${r.related.map((k) => B("rel:" + k, E(lookup(k)) + (r.key ? "" : " · " + E(systems[nodes[k].a].name)), "chip")).join("")}</div>` : ""}
 <div class="chatLinks">${r.key && !approve() ? B("part:" + r.key, "Show in 3D →", "textLink") : ""}${!ended ? B("forward:" + i, r.handoff ? "Ask the shop about this →" : "Ask the shop", r.handoff ? "solid" : "textLink") : ""}</div></div>`,
   )
   .join("")}
 <div id="promptRow">${qs.map((q, i) => B("prompt:" + i, E(q), "bubbleQ")).join("")}</div>`
    : `<div class="welcome"><h3>Talk to the shop</h3><p>Only the question you send and the linked part reach the demo inbox. Your other questions aren’t forwarded to the shop.</p></div>${V.thread.map((t) => `<div class="chatmeta">Rev ${t.rev} · ${E(t.about)}</div>${bubble(t.q, true)}${t.reply ? '<div class="fromAdvisor">Shop advisor</div>' + bubble(t.reply) : '<span class="pending">Waiting for the shop · Demo inbox</span>'}`).join("")}
 ${unread() ? B("board", "Reply in the shop inbox →", "solid full") : V.thread.length ? B("backOwner", "Back to estimate →", "solid full") : ""}`;
  const label = bot ? "Ask Jess a question" : "Question for the shop";
  $("typeHere").innerHTML =
    ended && !bot
      ? "<p>This demonstration visit is closed.</p>"
      : `${!bot ? `<label for="askAbout">About</label><select id="askAbout"><option value="">This estimate</option>${[...new Set(V.lines.map((l) => l.key).concat(topic ? [topic] : []))].map((k) => `<option value="${k}" ${k === topic ? "selected" : ""}>${E(V.lines.find((l) => l.key === k)?.title || lookup(k))}</option>`).join("")}</select>${B("sampleQ", "Use sample question", "textLink")}` : ""}
 <form id="writeIt"><input id="askText" autocomplete="off" maxlength="340" aria-label="${label}" placeholder="${bot ? "Ask about a part or price…" : "Write to the shop…"}" value="${E(bot ? assistantDraft : advisorDraft)}"><button class="solid" type="submit">${bot ? "Ask" : "Send in demo"}</button></form><p>${bot ? "Questions and reference IDs may go to OpenAI. Omit personal details." : "No external messages. Your selections stay unchanged."}</p>`;
  const area = $("log");
  area.scrollTop = area.scrollHeight;
  $("browse").innerHTML = bot
    ? B("browse", "Browse vehicle parts  +", "textLink")
    : "";
  if (bot && V.dialog.length) {
    const latest =
      area.querySelector(".answer:last-of-type") ||
      area.querySelectorAll(".answer")[V.dialog.length - 1];
    if (latest && latest.offsetHeight > area.clientHeight - 95)
      area.scrollTop +=
        latest.getBoundingClientRect().top -
        area.getBoundingClientRect().top -
        28;
  }
  if (bot) {
    $("promptRow")
      .querySelectorAll("button")
      .forEach((b, i) => (b.dataset.question = qs[i]));
  }
  const input = $("askText");
  if (input) {
    input.oninput = () => {
      if (bot) assistantDraft = input.value;
      else advisorDraft = input.value;
    };
    $("writeIt").onsubmit = (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      if (bot) askGuide(q);
      else if (V.phase !== "closed") {
        const k = $("askAbout").value;
        V.thread.push({
          key: k,
          about:
            V.lines.find((l) => l.key === k)?.title ||
            lookup(k) ||
            "This estimate",
          rev: V.rev,
          q,
          reply: "",
        });
        mark("ask");
        advisorDraft = "";
        topic = k;
        paintChat();
        $("identity").innerHTML = OwnerHeader();
      }
    };
  }
}
let waiting = false;
async function askGuide(q, explicit) {
  if (waiting) return;
  const chat = V.dialog,
    last = explicit || V.last || Owner.key() || "";
  const lines = V.lines.map((l) => ({
    ...l,
    selected: V.chosen.includes(l.id),
    note:
      l.note +
      (l.action === "Inspect"
        ? " This inspection does not include replacement."
        : ""),
  }));
  waiting = true;
  const status = document.createElement("p");
  status.textContent = "Checking the reference…";
  $("log").append(status);
  status.scrollIntoView({ block: "nearest" });
  try {
    const result = await askJess(
      explicit ? "What does this part do?" : q,
      last,
      { lines, revision: V.rev, tax: { rate: V.rate, labor: V.taxLabor } },
    );
    if (chat !== V.dialog) return;
    const r = { ...result, source: result.engine + " · " + result.source };
    V.last = r.key || last;
    chat.push({ q, r });
    assistantDraft = "";
    mark("assistant");
    if ($("chat").open && modeChat === "assistant") paintChat();
  } catch {
    status.textContent =
      "Jess couldn’t reach the reference. Try again in a moment.";
  } finally {
    waiting = false;
  }
}
function OwnerHeader() {
  return Owner.header();
}

function board() {
  const done = V.phase === "closed",
    chosen = sel(),
    deferred = left();
  const messages = V.thread
    .map(
      (m, i) =>
        `<div class="questionCard"><small>${E(m.about)} · Rev ${m.rev}</small><p><b>Alex</b><br>${E(m.q)}</p>${m.reply ? `<p class="replied"><b>Shop advisor</b><br>${E(m.reply)}</p>` : `<label>Reply as the shop<textarea id="reply${i}" maxlength="540" rows="3" placeholder="Write a reply for Alex…">${E(m.draft || "")}</textarea></label><div class="replyActions">${B("suggest:" + i, "Use sample reply", "textLink")}${B("reply:" + i, "Send demo reply →", "solid")}</div>`}</div>`,
    )
    .join("");
  const showLine = (l, pending = false) =>
    `<div class="lineRow"><span>${E(l.title)}<small>${E(l.note)}</small></span>${pending ? flag("Deferred") : `<b>${usd(amount([l]).total)}</b>`}</div>`;
  $("out").innerHTML =
    `<div class="boardTop"><div>${markShop}<h1>${done ? "Visit closed" : approve() ? "Alex’s decision" : "Shop inbox"}</h1><p>Alex Rivera · 1992 Land Cruiser 80 · Estimate #1048 · Rev ${V.rev}</p></div>
 ${B("owner", done ? "Open customer summary →" : approve() ? "View customer decision →" : "Return to customer →", "solid")}</div><div class="boardGrid">
 <section class="whiteBox"><small>Customer messages</small><h2>${unread() ? unread() + " waiting for the shop" : "Advisor conversation"}</h2>
 ${messages || "<p>No questions for the shop yet. Only messages sent to the advisor appear here.</p>"}
 ${V.thread.some((q) => q.reply) && !approve() ? B("customerReply", "Read the reply as Alex →", "solid full") : ""}<div class="endnote">Only forwarded questions appear in this simulated inbox. The test file lets you play both roles.</div></section>
 <section class="whiteBox"><small>${done ? "Visit summary" : approve() ? "Work list" : "Waiting for Alex"}</small>
 ${
   approve()
     ? `<h2>${chosen.length ? (done ? "Completed" : "Approved") + " in demo · " + chosen.length : "All work deferred"}</h2>
 ${chosen.map((l) => `<label class="tickline"><input type="checkbox" data-check="${l.id}" ${V.checked.has(l.id) ? "checked" : ""} ${done ? "disabled" : ""}><span>${E(l.title)}<small>${l.action === "Inspect" ? "Inspection only · No replacement" : E(l.note)}</small></span><b>${usd(amount([l]).total)}</b></label>`).join("")}
 ${deferred.length ? `<h3>Left for later</h3>` + deferred.map((l) => showLine(l, true)).join("") : ""}
 ${moneyBlock(chosen, chosen.length ? "Approved total" : "No work authorized")}
 ${
   done
     ? `<div class="endnote">${E(V.note || "No closing note.")}</div>`
     : `<label>Note for Alex <textarea id="closing" rows="2" maxlength="360" placeholder="Optional visit summary">${E(V.note || "")}</textarea></label>
 <p id="closeWhy"></p>${B("complete", "Close demo visit →", "solid full")}<p>Mark only the selected work complete in this simulation. No invoice, real service or charge.</p>`
 }`
     : `<h2>Shared estimate</h2>${V.lines.map((l) => showLine(l)).join("")}${moneyBlock(V.lines, "All work")}<p>The customer has not confirmed any work.</p>`
 }
 ${V.visits.length ? `<details><summary>Prior revisions</summary>${V.visits.map((a) => `<p>Rev ${a.rev} · ${a.phase} · ${a.approved} · Superseded</p>`).join("")}</details>` : ""}</section></div>`;
  refreshReady();
}
function refreshReady() {
  const c = $("out").querySelector("[data-g=complete]");
  if (!c) return;
  c.disabled = !!unread() || sel().some((l) => !V.checked.has(l.id));
  $("closeWhy").textContent = unread()
    ? "Reply to the open question first."
    : c.disabled
      ? "Tick each selected item to simulate completion."
      : sel().length
        ? "All selected items are marked complete."
        : "This visit will close without any work.";
}
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.check === undefined || V.phase !== "responded") return;
  const i = Number(el.dataset.check);
  if (!V.chosen.includes(i)) return;
  if (el.checked) V.checked.add(i);
  else V.checked.delete(i);
  refreshReady();
});
$("out").addEventListener("input", (e) => {
  if (e.target.id === "closing") V.note = e.target.value;
  else if (e.target.id.startsWith("reply"))
    V.thread[+e.target.id.slice(5)].draft = e.target.value;
});
function command(el) {
  const [cmd, v] = el.dataset.g.split(":"),
    i = Number(v);
  switch (cmd) {
    case "plan":
      plan();
      break;
    case "step":
      step(i);
      break;
    case "finish":
      results();
      break;
    case "close":
      closePanels();
      break;
    case "share":
      if (V.phase === "draft") shareDialog();
      else show("messages");
      break;
    case "release":
      release();
      break;
    case "messages":
    case "shop":
    case "board":
      show(cmd);
      break;
    case "owner":
    case "backOwner":
      show(approve() ? "receipt" : "owner");
      break;
    case "customerReply":
      show(approve() ? "receipt" : "owner");
      openChat("advisor");
      break;
    case "reset":
      dialog(
        "Start a fresh test?",
        `<p>This clears the simulated visit, its messages and the test checklist in this tab.</p>${B("start", "Reset demo", "solid full")}${B("close", "Keep this visit", "textLink full")}`,
      );
      break;
    case "start":
      location.reload();
      break;
    case "browse":
      browse();
      break;
    case "assistant":
      openChat("assistant");
      break;
    case "ask":
      openChat("advisor");
      break;
    case "prompt":
      askGuide(el.dataset.question);
      break;
    case "forward": {
      const d = V.dialog[i];
      openChat("advisor", d.q, d.r.key || "");
      break;
    }
    case "sampleQ":
      advisorDraft = sampleQ;
      $("askText").value = advisorDraft;
      $("askText").focus();
      break;
    case "rel":
      askGuide("Tell me about " + lookup(v), v);
      break;
    case "part":
      closePanels();
      Owner.openKey(v);
      break;
    case "suggest": {
      const m = V.thread[i];
      m.draft = /inspection fee/i.test(m.q)
        ? exampleReply
        : "Thanks for checking. I’ll review this with the technician and follow up before any changes. Your current estimate stays the same.";
      $("reply" + i).value = m.draft;
      $("reply" + i).focus();
      break;
    }
    case "reply": {
      const s = $("reply" + i);
      if (!s.value.trim()) {
        s.required = true;
        s.reportValidity();
        return;
      }
      V.thread[i].reply = s.value.trim();
      mark("reply");
      board();
      $("out")
        .querySelector("[data-g=customerReply]")
        ?.scrollIntoView({ block: "nearest" });
      break;
    }
    case "complete":
      if (
        V.phase !== "responded" ||
        unread() ||
        sel().some((l) => !V.checked.has(l.id))
      )
        return;
      V.phase = "closed";
      V.closedTotal = amount(sel()).total;
      mark("closed");
      show("board");
      break;
  }
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("button[data-g]");
  if (el && !el.disabled) command(el);
});

ready = true;
show("shop");
