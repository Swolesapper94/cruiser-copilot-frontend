// Node-only timing probe. No drawing, network, private records or service writes.
import {
  choicesOf,
  defaultRegistry,
  labelOf,
} from "../src/components/explorer/catalogProfiles";
import { bodies, defaultBody } from "../src/components/explorer/dimensions";
import { installed } from "../src/components/explorer/fitBody";
import {
  available,
  linkedEquipment,
  requirements,
  restriction,
} from "../src/components/explorer/fuelBook";
import {
  connections,
  incoming,
  partDetail,
  systems,
} from "../src/components/explorer/graph";
import { makeTruck } from "../src/components/explorer/model";

const { release, profiles } = defaultRegistry;
const selections = [
  ["pump", "delivery"],
  ["injectors", "holder"],
  ["manual", "case"],
  ["automatic", "converter"],
  ["turbo", "intake"],
  ["steerBox", "solenoid"],
] as const;
const truck = makeTruck(false);
const cases = profiles.map((entry) => {
  const profile = choicesOf(entry);
  // Replay the stock whole-truck equipment checks from scene.update. Keep
  // repeated tracks, including each cylinder. Exclude geometry construction.
  const tracks = [...truck].flatMap(([group, { tracks }]) =>
    tracks
      .filter(
        (t) =>
          (!t.cabinSide ||
            t.cabinSide === (profile.fasciaSide === "1" ? 1 : -1)) &&
          (!t.mesh.userData.transfercase ||
            t.mesh.userData.transfercase === profile.transfercase) &&
          t.mesh.userData.drive !== "belt" &&
          t.mesh.userData.section === undefined &&
          installed(
            t,
            bodies[defaultBody],
            false,
            undefined,
            profile.quarterType,
          ),
      )
      .map((t) => ({ group, alias: group + "." + t.mesh.name, view: t.view })),
  );
  return { entry, profile, tracks };
});

let checksum = 0;
function measure(label: string, count: number, read: (i: number) => number) {
  const samples = [];
  for (let pass = 0; pass < 10; pass++) {
    const start = performance.now();
    for (let i = 0; i < count; i++) checksum += read(i);
    if (pass) samples.push(((performance.now() - start) * 1000) / count);
  }
  console.log(label, samples.sort((a, b) => a - b)[4].toFixed(3), "µs");
}

console.log(
  release,
  cases.map(({ entry, tracks }) => [entry.id, tracks.length]),
);
measure("Part, links and profile eligibility", 3600, (i) => {
  const [group, id] = selections[i % selections.length];
  const target = group + "." + id;
  const { profile } = cases[Math.floor(i / selections.length) % cases.length];
  return (
    (partDetail(group, id)?.name.length ?? 0) +
    connections(group, id).length +
    incoming(target).length +
    Number(linkedEquipment(profile, target))
  );
});
measure("Profile selection and label", 9000, (i) => {
  const id = cases[i % cases.length].entry.id;
  const entry = profiles.find((p) => p.id === id)!;
  return Object.keys(choicesOf(entry)).length + labelOf(entry).length;
});
measure("Assembly list with two rule reads per row", 180, (i) => {
  const [group] = selections[i % selections.length];
  let n = 0;
  for (const part of systems[group].parts) {
    const target = group + "." + part.id;
    n += requirements(target).length + requirements(target).length;
  }
  return n;
});
measure("Whole-truck equipment checks, rotating profiles", 9, (i) => {
  const { profile, tracks } = cases[i % cases.length];
  let visible = 0;
  for (const { group, alias, view } of tracks) {
    if (
      available(profile, alias) &&
      view !== "detail" &&
      available(profile, group) &&
      !restriction(profile, requirements(group)).pending &&
      !restriction(profile, requirements(alias)).pending
    )
      visible++;
  }
  return visible;
});
console.log("Checksum", checksum);
