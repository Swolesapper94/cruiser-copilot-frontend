import {
  indexRequirements,
  matchOption,
} from "../../components/explorer/variantComparison";
export type Page = { manual: string; printedPage: string; pdfPage: number };
type Profile = {
  id: string;
  model: string;
  month?: string;
  market?: string;
  trim?: string;
  options: Record<string, number | undefined>;
};
type Mode = {
  id: string;
  name: string;
  parts: string[];
  observations: string[];
  direct: string[];
  alternatives: string[];
  supports: string;
  alternative: string;
};
type Check = {
  name: string;
  setting: string;
  observe: string;
  caution: string;
  sources: Page[];
  requires: string[];
};
type Edge = { relation: string; target: string };
type Route = {
  name: string;
  parts: string[];
  requires?: string[];
  sources?: Page[];
  detail?: string;
};
export type Pack = {
  id: string;
  label: string;
  release: string;
  engine: string;
  defaultProfile: string;
  profiles: Profile[];
  options: Record<string, string[]>;
  restrictions: Record<string, string[]>;
  compatibility?: Record<string, number[]>;
  systems: Record<
    string,
    {
      name: string;
      scope: string;
      sources: Page[];
      parts: { id: string; name: string; role: string }[];
    }
  >;
  links: Record<string, Edge[]>;
  aliases?: Record<string, string[]>;
  routes: Route[];
  animations: {
    id: string;
    name: string;
    assembly: string;
    paths: string[][];
    detail: string;
    requires: string[];
    sources: Page[];
  }[];
  circuits: {
    name: string;
    steps: { target: string }[];
    requires: string[];
    sources: Page[];
    condition: string;
  }[];
  symptoms: Record<string, string>;
  modes: Mode[];
  checks: Record<string, Check>;
  operations: {
    target: string;
    intent: string;
    checks: string[];
    callout?: string | null;
    view?: string | null;
  }[];
};
type Node = {
  key: string;
  name: string;
  group: string;
  role: string;
  labels: string[];
  words: string[][];
  terms: Set<string>;
};
export type View = { profile?: string; options?: Record<string, string> };
export type Walk = {
  title: string;
  keys: string[];
  steps: string[];
  detail?: string;
  sources?: Page[];
  pending?: string[];
};
export type Reference = {
  title: string;
  pages: Page[];
  summary?: string;
  limit?: string;
  parts: string[];
  requires: string[];
};
export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/\blh\b/g, "left")
    .replace(/\brh\b/g, "right")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export const tokens = (text: string) =>
  norm(text)
    .split(" ")
    .filter(
      (w) =>
        w &&
        !/^(a|an|and|any|at|be|by|can|did|do|doe|does|could|for|from|has|how|i|in|is|it|its|me|my|of|on|part|parts|please|show|that|the|this|to|truck|what|whats|where|which|will|with|without|you|your|doesnt|find|explain|locate|tell|function|connect|connected|connections|about|much|cost|price|total|included|service|work)$/.test(
          w,
        ),
    )
    .map((w) => (w.length > 4 ? w.replace(/s$/, "") : w));
function add<T>(map: Map<string, T[]>, id: string, value: T) {
  const list = map.get(id) ?? [];
  list.push(value);
  map.set(id, list);
}
const unique = <T>(v: T[]) => [...new Set(v)];
export class VehicleGraph {
  readonly nodes = new Map<string, Node>();
  readonly incoming = new Map<string, { relation: string; from: string }[]>();
  readonly failures = new Map<string, Mode[]>();
  readonly operations = new Map<string, string[]>();
  readonly documents: Reference[] = [];
  readonly routes: Route[];
  readonly rules: (key: string) => string[];
  readonly bySymptom = new Map<string, Mode[]>();
  constructor(readonly data: Pack) {
    const d = data;
    this.rules = indexRequirements(d.restrictions);
    if (
      !d.profiles.some((p) => p.id === d.defaultProfile) ||
      new Set(d.profiles.map((p) => p.id)).size !== d.profiles.length
    )
      throw Error("Invalid reference profiles");
    const record = (group: string, key: string, name: string, role: string) => {
      if (this.nodes.has(key)) throw Error("Duplicate component key");
      const labels = [
        ...(d.aliases?.[key] ?? []),
        name,
        d.systems[group].name + " " + name,
        key,
      ].map(norm);
      this.nodes.set(key, {
        key,
        name,
        group,
        role,
        labels,
        words: labels.map(tokens),
        terms: new Set(tokens(role)),
      });
    };
    for (const [group, s] of Object.entries(d.systems)) {
      record(group, group, s.name, s.scope);
      for (const p of s.parts)
        record(group, group + "." + p.id, p.name, p.role);
      if (s.sources.length)
        this.documents.push({
          title: s.name + " · assembly",
          pages: s.sources,
          parts: [group],
          requires: [],
        });
    }
    for (const [from, edges] of Object.entries(d.links)) {
      for (const e of edges)
        if (this.nodes.has(e.target) && this.nodes.has(from))
          add(this.incoming, e.target, { from, relation: e.relation });
    }
    const targets = new Map<string, string[]>();
    for (const mode of d.modes) {
      for (const part of mode.parts) add(this.failures, part, mode);
      for (const k of mode.observations) add(this.bySymptom, k, mode);
      for (const check of [...mode.direct, ...mode.alternatives])
        for (const key of mode.parts) add(targets, check, key);
    }
    for (const op of d.operations)
      for (const id of op.checks) {
        add(this.operations, op.target, id);
        add(targets, id, op.target);
      }
    for (const [id, c] of Object.entries(d.checks)) {
      if (c.sources.length)
        this.documents.push({
          title: c.name,
          pages: c.sources,
          parts: unique(targets.get(id) ?? []),
          requires: c.requires,
          limit: c.caution,
        });
    }
    this.routes = [
      ...d.routes,
      ...d.circuits.map((c) => ({
        name: c.name,
        parts: c.steps.map((s) => s.target),
        detail: c.condition,
        sources: c.sources,
        requires: c.requires,
      })),
      ...d.animations.flatMap((r) =>
        r.paths.map((parts) => ({
          name: r.name,
          parts,
          sources: r.sources,
          detail: r.detail,
          requires: r.requires,
        })),
      ),
    ];
    for (const r of [
      ...d.circuits.map((c) => ({
        name: c.name,
        parts: c.steps.map((s) => s.target),
        sources: c.sources,
        requires: c.requires,
      })),
      ...d.animations.map((r) => ({
        name: r.name,
        parts: [r.assembly, ...r.paths.flat()],
        sources: r.sources,
        requires: r.requires,
      })),
    ]) {
      if (r.sources?.length)
        this.documents.push({
          title: r.name,
          pages: r.sources,
          parts: unique(r.parts),
          requires: r.requires,
        });
    }
  }
  resolve(view: View = {}, profiles: Profile[] = this.data.profiles) {
    const id = view.profile ?? this.data.defaultProfile;
    const p = profiles.find((p) => p.id === id);
    if (id && !p) return;
    const options: Record<string, string> = {};
    for (const [name, value] of Object.entries({
      ...p?.options,
      ...view.options,
    })) {
      if (value === undefined || value === "") continue;
      if (name === "month" && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(String(value)))
        continue;
      if (
        !Object.hasOwn(this.data.options, name) ||
        !/^\d{1,3}$/.test(String(value)) ||
        !this.data.options[name][Number(value)]
      )
        return;
      if (p?.options[name] !== undefined && p.options[name] !== Number(value))
        return;
      if (
        this.data.compatibility?.[name] &&
        !this.data.compatibility[name].includes(Number(value))
      )
        return;
      options[name] = String(value);
    }
    return new Context(this, options, p);
  }
}
export class Context {
  readonly states = new Map<string, ReturnType<Context["status"]>>();
  readonly config;
  readonly label: string;
  constructor(
    readonly graph: VehicleGraph,
    readonly options: Record<string, string>,
    readonly profile?: Profile,
  ) {
    const d = graph.data;
    const selected = Object.fromEntries(
      Object.entries(options).map(([name, val]) => [
        name,
        d.options[name][Number(val)],
      ]),
    );
    this.label = [
      d.label,
      profile?.model,
      profile?.trim,
      profile?.market,
      profile?.month,
      d.engine,
      selected.transmission,
    ]
      .filter(Boolean)
      .join(" · ");
    this.config = {
      reference: this.label,
      pack: d.id,
      release: d.release,
      profile: profile?.id ?? "unconfirmed",
      selected,
    };
  }
  get data() {
    return this.graph.data;
  }
  get nodes() {
    return this.graph.nodes;
  }
  status(rules: string[]) {
    const missing: string[] = [],
      conflicts: string[] = [];
    for (const rule of unique(rules)) {
      const [name, values] = rule.split(":");
      const result = matchOption(this.options[name], values);
      const label = values
        .split(",")
        .map(
          (v) => this.data.options[name]?.[Number(v)] ?? "unspecified option",
        )
        .join(" or ");
      if (result === "excluded") conflicts.push(label);
      if (result === "unknown") missing.push(label);
    }
    return { missing, conflicts };
  }
  fit(key: string) {
    const n = this.nodes.get(key);
    if (!n) return { conflicts: ["unrecognized component"], missing: [] };
    if (!this.states.has(key))
      this.states.set(
        key,
        this.status([...this.graph.rules(n.group), ...this.graph.rules(key)]),
      );
    return this.states.get(key)!;
  }
  allows(key: string) {
    return !this.fit(key).conflicts.length;
  }
  name(key: string) {
    return this.nodes.get(key)?.name ?? "";
  }
  search(text: string, quoted: string[] = []) {
    const w = new Set(tokens(text)),
      q = norm(text);
    const ranked = [];
    for (const n of this.nodes.values()) {
      let score = 0;
      for (const t of n.words) {
        const uniq = unique(t);
        const count = uniq.filter((k) => w.has(k)).length;
        if (count)
          score = Math.max(
            score,
            count * 12 -
              (uniq.length - count) * 2 +
              (count === uniq.length ? 5 : 0) +
              (count === w.size ? 3 : 0),
          );
      }
      const hit = score > 0;
      if (hit && this.data.aliases?.[n.key]?.some((a) => q.includes(norm(a))))
        score++;
      if (!hit)
        score = Math.min(6, [...w].filter((t) => n.terms.has(t)).length * 2);
      if (score && quoted.includes(n.key)) score += 4;
      if (score > 0) ranked.push({ key: n.key, score, hit });
    }
    return ranked.sort((a, b) => b.score - a.score);
  }
  brief(key: string) {
    const n = this.nodes.get(key)!;
    return {
      id: key,
      assembly: this.name(n.group),
      name: n.name,
      role: n.role.slice(0, 350),
      unconfirmed: this.fit(key).missing,
    };
  }
  connections(key: string) {
    return [
      ...(this.data.links[key] ?? []).map((e) => ({
        from: key,
        to: e.target,
        relation: e.relation,
        next: e.target,
      })),
      ...(this.graph.incoming.get(key) ?? []).map((e) => ({
        from: e.from,
        to: key,
        relation: e.relation,
        next: e.from,
      })),
    ].filter((e) => this.allows(e.next));
  }
  describe(key: string) {
    return {
      ...this.brief(key),
      links: this.connections(key)
        .slice(0, 18)
        .map((e) => [e.from, e.relation, e.to, this.name(e.next)]),
      routes: this.routesFor(key)
        .slice(0, 5)
        .map((r) => r.name),
      failures: this.modes(key)
        .map((m) => m.name)
        .slice(0, 6),
      checks: this.checks(key)
        .map((c) => c.name)
        .slice(0, 6),
      manual: this.data.systems[this.nodes.get(key)!.group].sources.slice(0, 5),
    };
  }
  routesFor(key: string) {
    return this.graph.routes.filter(
      (r) =>
        r.parts.includes(key) &&
        !this.status(r.requires ?? []).conflicts.length &&
        r.parts.every((k) => this.allows(k)),
    );
  }
  animation(key: string) {
    return this.data.animations.find(
      (r) =>
        (r.assembly === key || r.paths.some((path) => path.includes(key))) &&
        this.allows(r.assembly) &&
        !this.status(r.requires).conflicts.length,
    );
  }
  // A published route has its own order. The fallback walks recorded links in
  // either direction, retaining the original subjects and predicates on screen.
  trace(from: string, to = "", depth = 5, routeName = ""): Walk | undefined {
    if (!this.allows(from) || (to && !this.allows(to))) return;
    // A request may name the assembly instead of its exact entry point.
    // Stop at the first recorded member along the path, without inventing an edge.
    if (to && this.nodes.get(to)?.group === to) {
      const through = this.routesFor(from).find(
        (r) =>
          (!routeName || norm(r.name) === norm(routeName)) &&
          r.parts.some(
            (k) => this.nodes.get(k)?.group === to && k !== to && k !== from,
          ),
      );
      const point = through?.parts
        .filter(
          (k) => this.nodes.get(k)?.group === to && k !== to && k !== from,
        )
        .sort(
          (a, b) =>
            Math.abs(through.parts.indexOf(a) - through.parts.indexOf(from)) -
            Math.abs(through.parts.indexOf(b) - through.parts.indexOf(from)),
        )[0];
      if (point) return this.trace(from, point, depth, through?.name);
    }
    const route = this.routesFor(from).find(
      (r) =>
        (!routeName || norm(r.name) === norm(routeName)) &&
        (!to || r.parts.includes(to)) &&
        r.parts.length > 1,
    );
    if (route) {
      let keys = route.parts;
      if (to) {
        const i = keys.indexOf(from),
          j = keys.indexOf(to);
        keys = keys.slice(Math.min(i, j), Math.max(i, j) + 1);
      }
      if (keys.length <= 24 && keys.length > 1)
        return {
          title: route.name,
          keys,
          steps: [],
          detail: route.detail,
          sources: route.sources,
          pending: this.status(route.requires ?? []).missing,
        };
    }
    if (routeName || to === from) return;
    const seen = new Set([from]),
      queue = [{ keys: [from], steps: [] as string[] }];
    for (let i = 0; i < queue.length && i < 1600; i++) {
      const item = queue[i];
      if (item.steps.length >= Math.min(depth, 6)) continue;
      const k = item.keys.at(-1)!;
      for (const e of this.connections(k)) {
        if (seen.has(e.next)) continue;
        seen.add(e.next);
        const segment =
          this.name(e.from) + " · " + e.relation + " · " + this.name(e.to);
        const next = {
          keys: [...item.keys, e.next],
          steps: [...item.steps, segment],
        };
        if (to ? e.next === to : next.steps.length === Math.min(depth, 3))
          return { title: "Recorded relationships", ...next };
        queue.push(next);
      }
    }
  }
  modes(key: string, question = "") {
    const list = this.graph.failures.get(key) ?? [];
    const words = tokens(question);
    const score = (m: Mode) =>
      tokens(
        m.name +
          " " +
          m.observations.map((k) => this.data.symptoms[k]).join(" "),
      ).filter((t) => words.includes(t)).length;
    return [...list].sort((a, b) => score(b) - score(a));
  }
  checks(key: string, q = "") {
    // Assembly questions must include checks on eligible components.
    // Keep component questions scoped to the exact part.
    const children =
      key === this.nodes.get(key)?.group
        ? [...this.nodes.values()]
            .filter(
              (n) => n.group === key && n.key !== key && this.allows(n.key),
            )
            .map((n) => n.key)
        : [];
    const codes = unique(
      [key, ...children].flatMap((k) => {
        const list = this.modes(k, q);
        return [
          ...(this.graph.operations.get(k) ?? []),
          ...list.flatMap((m) => m.direct),
          ...list.flatMap((m) => m.alternatives),
        ];
      }),
    );
    return codes.flatMap((id) => {
      const c = this.data.checks[id];
      if (!c || this.status(c.requires).conflicts.length) return [];
      return [{ id, ...c, missing: this.status(c.requires).missing }];
    });
  }
  failure(m: Mode) {
    const allowed = (id: string) => {
      const c = this.data.checks[id];
      return c && !this.status(c.requires).conflicts.length ? [c.name] : [];
    };
    return {
      id: m.id,
      topic: m.name,
      observations: m.observations.map((k) => this.data.symptoms[k]),
      parts: m.parts.filter((k) => this.allows(k)).slice(0, 12),
      supports: m.supports,
      alternative: m.alternative,
      checks: m.direct.flatMap(allowed),
      otherChecks: m.alternatives.flatMap(allowed),
    };
  }
  symptoms(term: string) {
    const words = tokens(term);
    const results = Object.entries(this.data.symptoms)
      .map(([key, name]) => ({
        key,
        name,
        score: tokens(name).filter((t) => words.includes(t)).length,
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    return results.slice(0, 3).map((s) => ({
      symptom: s.name,
      topics: (this.graph.bySymptom.get(s.key) ?? [])
        .filter((m) => m.parts.some((k) => this.allows(k)))
        .map((m) => this.failure(m))
        .slice(0, 4),
    }));
  }
  references(term: string) {
    const words = tokens(term),
      q = norm(term);
    if (!words.length) return [];
    return this.graph.documents
      .flatMap((d) => {
        if (this.status(d.requires).conflicts.length) return [];
        const ids = d.parts.filter((k) => this.allows(k));
        if (!ids.length) return [];
        const score = tokens(d.title).filter((t) => words.includes(t)).length;
        const pages = d.pages.filter(
          (p) =>
            q.includes(norm(p.manual + " " + p.printedPage)) &&
            (" " + q + " ").includes(" " + norm(p.printedPage) + " "),
        );
        if (!score && !pages.length) return [];
        return [
          {
            title: d.title,
            parts: ids.slice(0, 8),
            pages: (pages.length ? pages : d.pages).slice(0, 6),
            score: pages.length ? 100 : score,
            limit: d.limit,
          },
        ];
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }
}
