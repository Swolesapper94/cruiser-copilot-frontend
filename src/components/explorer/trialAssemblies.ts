import type { compareVariants, reviewEquipment } from "./variantComparison";
import type { Part } from "./parts";
type Base = ReturnType<typeof compareVariants>;
type Report = ReturnType<typeof reviewEquipment>;

// Resolve each side independently. Trial rows override only the unresolved
// subset. Unchanged, permitted hardware provides the rest of the assembly.
export function groupsFor(
  base: Base,
  report: Report,
  field: string,
  side: "a" | "b",
) {
  const decisions = new Map(report.rows.map((r) => [r.alias, r]));
  const affected = new Set(
    base.rows
      .filter(
        (r) =>
          r[side] === "unknown" && decisions.get(r.alias)?.keys.includes(field),
      )
      .map((r) => r.assembly),
  );
  const groups = new Map<Part, Set<string>>();
  for (const row of base.rows) {
    if (!affected.has(row.assembly)) continue;
    const status = (decisions.get(row.alias) ?? row)[side];
    if (status !== "reference") continue;
    const id = row.assembly as Part;
    if (row.alias === id) groups.set(id, new Set());
    else groups.get(id)?.add(row.alias.slice(id.length + 1));
  }
  return groups;
}
