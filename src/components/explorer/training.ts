import { catalogueReference } from "./catalogue";
import {
  checks,
  format,
  restriction,
  requirements,
  showValues,
  type FuelBook,
  type Profile,
} from "./fuelBook";
import fuel from "./fuel.json";
import { destination, systems, partDetail } from "./graph";

// Only exact component -> quantity bindings may show a number. A related
// failure mode or a shared page is not evidence for a fastener value.
const bindings: Record<string, string[]> = {
  "injectors.bolt": ["seating/53"],
  "injectors.nut": ["stack/60"],
  "pipes.unions": ["pipe/46", "pipe/47"],
  "pipes.bolts": ["leakoff/52"],
  "tank.straps": ["shell/1"],
  "tank.plug": ["drain/2"],
  "tank.flange": ["drain/5"],
  "tank.guard": ["shell/6"],
  "tank.filler": ["fill/4"],
  "tank.breather": ["fill/3"],
  "filter.can": ["element/34"],
  "filter.heater": ["heater/37", "heater/39"],
  "filter.vacuum": ["vacuum/38", "vacuum/40"],
  "filter.relay": ["relay/41", "relay/42"],
  "filter.switch": ["float/35"],
  "lines.clips": ["trace/8", "trace/9"],
  "tank.sender": ["mainLevel/11", "mainLevel/13"],
  "tank.subSender": ["auxLevel/22", "auxLevel/24"],
  "injectors.plug": ["second/71"],
};
export function specificationKeys(target: string): readonly string[] {
  return bindings[target] ?? [];
}
const procedures: Record<string, string> = {
  "battery.posts": "restraint",
  "battery.case": "bankId",
  "earth.strap": "returnPath",
  "starter.switch": "pullIn",
  "startControl.key": "keyPath",
  "filter.primer": "prime",
  "pump.solenoid": "stopFeed",
  "glow.rail": "railTest",
  "engine.head": "compression",
};
export function faults(target: string, profile: Profile) {
  return fuel.modes.filter(
    (m) =>
      m.parts.some((p) => p === target || p.startsWith(target + ".")) &&
      m.direct.some((k) => !restriction(profile, checks[k].requires).conflict),
  );
}
export function lesson(target: string, profile: Profile, book?: FuelBook) {
  const { assembly, id, name } = destination(target);
  const part = partDetail(assembly, id);
  const scope = systems[assembly];
  const role = part?.role ?? scope.scope;
  const ref = catalogueReference(assembly, id);
  const fit = restriction(profile, [
    ...requirements(assembly),
    ...requirements(target),
  ]);
  const ids = specificationKeys(target);
  const checkKey =
    ids[0]?.split("/")[0] ??
    procedures[target] ??
    faults(target, profile)
      .flatMap((m) => m.direct)
      .find((k) => !restriction(profile, checks[k].requires).conflict);
  const check = checks[checkKey];

  const rows =
    book?.facts.filter((row) => {
      if (
        !ids.includes(row.id) ||
        row.check !== row.id.split("/")[0] ||
        !showValues(profile, row.check) ||
        fit.pending ||
        fit.conflict
      )
        return false;
      if (profile.engine !== "0" || profile.chassis === "2") return false;
      if (
        assembly === "tank" &&
        (!["0", "1"].includes(profile.chassis ?? "") ||
          !["0", "1"].includes(profile.tanks ?? ""))
      )
        return false;
      if (row.check === "second" && !["0", "1"].includes(profile.nozzle ?? ""))
        return false;
      const rule = restriction(profile, [
        ...row.requires,
        ...checks[row.check].requires,
      ]);
      return !rule.conflict && !rule.pending;
    }) ?? [];
  const source =
    check?.sources.find((s) =>
      rows.some((row) => row.sources.includes(s.printedPage)),
    ) ??
    check?.sources[0] ??
    scope.sources[0];
  const numbers = rows.map(
    (row) =>
      row.quantity +
      " · " +
      format(row) +
      "\n" +
      row.condition +
      " · " +
      row.sources.join(" / "),
  );
  const tool = rows.some((row) => row.unit === "N·m")
    ? "Calibrated torque wrench"
    : check?.tool;
  const pending = check ? restriction(profile, check.requires) : undefined;
  const locator = source ? source.manual + " · " + source.printedPage : "";
  const where = [
    target === "axles.diff" ? "Choose front 43-01 or rear 41-01" :
    assembly === "damper" ? "Twin-tube principle only" :
    ref.code ? "Callout " + ref.code : "Group " + ref.label,
    locator,
  ]
    .filter(Boolean)
    .join("  /  ");
  const note =
    fit.conflict || pending?.conflict
      ? "Check the selected variant"
      : fit.pending
        ? "Confirm " + fit.label
        : pending?.pending
          ? "Confirm " + pending.label
          : numbers.length
            ? "Manual reference only · verify installed hardware."
            : ids.length &&
                book &&
                assembly === "tank" &&
                (!profile.chassis || !profile.tanks)
              ? "Select chassis and tank layout in Variants."
              : ids.length
                ? "Verify fitment and the private manual before using a value."
                : "";
  return {
    name,
    role,
    where,
    hasReference: ids.length > 0,
    check: check ? check.name + " · " + tool : "",
    numbers,
    note,
    hint: [
      name,
      role,
      ...numbers,
      check ? "Tool / check · " + tool : "",
      note,
      where,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
