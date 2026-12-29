import { requirements, type Profile } from "./fuelBook";
import type { Part } from "./parts";

export function closedProfile(
  id: Part | null,
  profile: Profile,
  active: string | null,
  subset?: string[],
  previousHub?: Profile["coupling"],
) {
  const bodyOptions: Partial<Record<Part, keyof Profile>> = {
    frontDoor: "windows",
    rearDoor: "windows",
    seals: "quarterType",
    frontSeat: "seatDrive",
    rearSeats: "thirdRow",
    restraints: "beltType",
    headlamp: "opticsType",
    switchgear: "beamCircuit",
    meters: "cluster",
    wash: "taildoor",
    blower: "fanType",
    climate: "climatePanel",
  };
  const option =
    id && bodyOptions[id]
      ? bodyOptions[id]
      : id === "alternator"
        ? "brushstyle"
        : id === "preheat"
          ? "preheattype"
          : id === "startControl"
            ? "cranking"
            : id === "rearDiff"
              ? "rearcarrier"
              : id === "transfer"
                ? "transfercase"
                : id === "bottom"
                  ? "transmission"
                  : id === "hub"
                    ? "coupling"
                    : id === "frontAxle"
                      ? "carrier"
                      : null;
  // An active optional part takes precedence over the example in a closed view.
  const defaultPart = subset?.includes("slider")
    ? "slider"
    : subset?.includes("jump")
      ? "jump"
      : subset?.includes("bench")
        ? "bench"
        : subset?.includes("room")
          ? "room"
          : subset?.includes("fixed")
            ? "fixed"
            : subset?.includes("clutches")
              ? "clutches"
              : subset?.includes("sleeve")
                ? "sleeve"
                : "";
  const choice = (part: string) =>
    requirements(id + "." + part)
      .find((r) => r.startsWith(option + ":"))
      ?.split(":")[1]
      .split(",")[0];
  return option && !profile[option]
    ? {
        ...profile,
        [option]: choice(active ?? "") ?? choice(defaultPart) ??
          (option === "coupling" ? previousHub : undefined) ?? "0",
      }
    : profile;
}
