// The approved private edition retains the raw printed labels and rectangles.
// A site is one rectangle, never a whole part-number family or a cylinder.
export const filterView = "2302-0001",
  tankView = "7751-0001",
  tubesView = "7751-0003",
  assemblyView = "2202-0002",
  pumpView = "2203-0001",
  controlView = "2203-0003";
export type PickSite = { id: string; code: string; box: number };
export type FuelSite = {
  title: string;
  targets: string[];
  detail: string;
  scope: "part" | "context" | "pointer";
  condition?: string;
  jump?: PickSite;
  source?: string;
  feature?: string;
  station?: number;
  until?: string;
  from?: string;
};
export type SiteIndex = Record<string, FuelSite | FuelSite[]>;
export function part(
  title: string,
  targets: string,
  detail: string,
  condition?: string,
): FuelSite {
  return {
    title,
    targets: targets.split(" ").filter(Boolean),
    detail,
    condition,
    scope: "part",
  };
}
export function context(
  title: string,
  targets: string,
  detail: string,
  condition?: string,
): FuelSite {
  return { ...part(title, targets, detail, condition), scope: "context" };
}
export function pointer(
  title: string,
  targets: string,
  id?: string,
  code = "",
  box = 0,
): FuelSite {
  return {
    ...part(
      title,
      targets,
      "Drawing reference only. Follow the mating end before identifying hardware.",
    ),
    scope: "pointer",
    jump: id ? { id, code, box } : undefined,
  };
}
