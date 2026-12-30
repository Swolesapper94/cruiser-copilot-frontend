// Pick IDs are also nodes of the backend 1hd-t/injection-pump graph.
// Labels stay available when the reference API or WebGL is unavailable.
export const pumpParts = {
  body: "Pump body",
  shaft: "Drive shaft",
  feed: "Feed pump",
  rollers: "Roller ring",
  cam: "Face camplate",
  plunger: "Plunger & spill ring",
  head: "Distributive head",
  delivery: "Delivery valves",
  timer: "Hydraulic timer",
  governor: "Governor",
  boost: "Boost compensator",
  solenoid: "Fuel cut solenoid",
  acsd: "Cold start device (ACSD)",
};
export type PumpId = keyof typeof pumpParts;
export const pumpIds = Object.keys(pumpParts) as PumpId[];
export const partNumber = (id: PumpId) =>
  String(pumpIds.indexOf(id) + 1).padStart(2, "0");

// Axial seat of the injection pipe at each threaded holder.
export const deliverySeat = 2.106;

// Looking into the head from +X, A is upper right and B is upper left.
// FU-41 identifies physical sites, not cylinder numbers.
export const outlets = Array.from("ABCDEF", (label, i) => {
  const angle = ((i + 1) * Math.PI) / 3;
  return { label, y: 0.455 * Math.sin(angle), z: -0.455 * Math.cos(angle) };
});

// Radial distance in model units from the shaft to the eccentric liner.
export const vaneRadius = (a: number) =>
  Math.sqrt(0.414 ** 2 - (0.039 * Math.sin(a)) ** 2) + 0.039 * Math.cos(a);
