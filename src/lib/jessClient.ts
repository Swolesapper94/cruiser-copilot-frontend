import type { ReferenceSelection } from "./jess/reference";
import type { answer } from "./jess";
export type Reply = Awaited<ReturnType<typeof answer>>;
export type Estimate = {
  revision: number;
  lines: {
    key: string;
    title: string;
    note: string;
    part: number | null;
    labor: number | null;
    selected: boolean;
  }[];
  tax?: { rate: number; labor: boolean };
};
const usd = (n: number) =>
  (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
// Prices, notes, tax policy and customer choices are read only in this browser.
export function renderEstimate(r: Reply, estimate: Estimate) {
  const { lines, revision, tax } = estimate;
  const { intent, key } = r;
  if (!["price", "selected", "exclude", "scope", "all"].includes(intent))
    return r;
  const match = lines.filter((l) => l.key === key);
  const source = "Estimate · Revision " + revision;
  if (
    (key && match.length !== 1) ||
    (!key && ["price", "exclude"].includes(intent))
  )
    return {
      ...r,
      body: "Please check the individual service lines with the shop.",
      source,
      handoff: true,
    };
  if (intent === "scope")
    return {
      ...r,
      source,
      body: (key ? match : lines)
        .map((l) => l.title + " — " + l.note)
        .join("\n"),
    };
  const subset =
    intent === "price"
      ? match
      : intent === "selected"
        ? lines.filter((l) => l.selected)
        : intent === "exclude"
          ? lines.filter((l) => l.key !== key)
          : lines;
  let parts = 0,
    labor = 0,
    taxes = 0;
  for (const l of subset) {
    if (l.part === null || l.labor === null)
      return {
        ...r,
        source,
        body: "The shop still needs to complete pricing.",
        handoff: true,
      };
    parts += l.part;
    labor += l.labor;
    if (tax)
      taxes += Math.round(
        ((l.part + (tax.labor ? l.labor : 0)) * tax.rate) / 10000,
      );
  }
  const heading =
    intent === "price"
      ? match[0].title
      : intent === "exclude"
        ? "Full estimate without " + match[0].title
        : intent === "selected"
          ? "Current selection"
          : "Full estimate";
  const breakdown =
    usd(parts) +
    " parts + " +
    usd(labor) +
    " labor" +
    (tax ? " + " + usd(taxes) + " estimated tax" : "");
  return {
    ...r,
    source,
    body:
      heading +
      "\n" +
      breakdown +
      " = " +
      usd(parts + labor + taxes) +
      (tax ? "." : " before tax.") +
      (intent === "exclude" ? " Your choices are unchanged." : ""),
  };
}
export async function askJess(
  question: string,
  current: string,
  estimate?: Estimate,
  reference?: ReferenceSelection,
): Promise<Reply> {
  const res = await fetch("/jess/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      reference,
      question,
      current,
      surface: estimate ? "customer" : "explore",
      quoted: [...new Set(estimate?.lines.map((l) => l.key) ?? [])],
    }),
    signal: AbortSignal.timeout(29000),
  });
  if (!res.ok) throw Error("Lookup unavailable");
  const r: Reply = await res.json();
  return estimate ? renderEstimate(r, estimate) : r;
}
