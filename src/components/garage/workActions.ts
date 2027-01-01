import type { TruckRecord } from "../records/record";
import type { HistoryAccess } from "../records/Records";
import {
  serviceOperations,
  type ServiceFamily,
  type ServiceInput,
} from "../explorer/servicePlan";
import type { MountPreview } from "../explorer/kitModel";
import type { Part } from "../explorer/parts";

export type Site = {
  part: Part | null;
  component?: string | null;
  cylinder?: number;
};
export type MapDesk = {
  host: HTMLDivElement | null;
  records?: HistoryAccess & { truck?: TruckRecord; warning?: string };
  preview?: MountPreview;
  site: Site;
  choose: (n: number) => void;
  inspect?: () => void;
  locate: (site: Site) => void;
  planning: boolean;
  highlightMount: (preview?: MountPreview) => void;
  open: () => void;
  request?: {
    count: number;
    project: () => void;
    shop: () => void;
    service: import("react").RefObject<((jobs: string[], add: boolean) => void) | null>;
    open: () => void;
    report: (jobs: string) => void;
    inspect?: () => void;
    symptom: () => void;
  };
};

const holder = serviceOperations.holder.target;
export function locationFor(job: string): Site {
  const station = /^injectors\.holder@([1-6])$/.exec(job);
  const family = station
    ? "holder"
    : job === "inspect" || job === "replace"
      ? "pump"
      : job;
  const operation = serviceOperations[family as ServiceFamily];
  if (!operation) return { part: null };
  const [part, component] = operation.target.split(".");
  return {
    part: part as Part,
    component,
    cylinder: station ? Number(station[1]) : undefined,
  };
}

// A site suggests operations. Only an explicit action supplies a job ID.
export function actionsFor({ part, component, cylinder }: Site) {
  switch (part) {
    case "injectors":
      return cylinder &&
        Number.isInteger(cylinder) &&
        cylinder >= 1 &&
        cylinder <= 6
        ? [holder + "@" + cylinder]
        : [];
    case "filter":
      return ["filter"];
    case "pump":
      return ["inspect", "replace"];
    case "radiator":
      return ["radiator"];
    case "turbo":
      return component === "intake" ? ["intercooler"] : [];
    default:
      return [];
  }
}

// Apply just the requested scope bit. Never replay a packet, journal or rate
// when undoing a change. All evidence is evaluated at the current revision.
export function editJob(
  work: ServiceInput,
  job: string,
  add: boolean,
): ServiceInput {
  const { cylinder } = locationFor(job);
  if (cylinder) {
    const holders = new Set(work.holders);
    if (add) holders.add(cylinder);
    else holders.delete(cylinder);
    return { ...work, holders: [...holders].sort() };
  }
  if (job === "inspect" || job === "replace") {
    const other = job === "inspect" ? "replace" : "inspect";
    const keep = work.pump === "both" || work.pump === other;
    return {
      ...work,
      pump: add ? (keep ? "both" : job) : keep ? other : "off",
    };
  }
  if (job === "intercooler")
    return { ...work, intercooler: add, chargeKit: undefined };
  if (job === "filter" || job === "radiator") return { ...work, [job]: add };
  throw Error("Unsupported service");
}
