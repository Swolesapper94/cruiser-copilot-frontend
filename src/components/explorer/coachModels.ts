import { panels, seals } from "./shellModel";
import { sideDoor } from "./sideDoorModel";
import { liftGate, swingGate } from "./tailgateModel";
import { roofSlide, trimPack, dashPanel } from "./interiorModel";
import { frontSeat, rearSeats, restraints } from "./seatModel";
import { mounts } from "./mountModel";

export const coachBuilders = {
  panels,
  frontDoor: () => sideDoor(false),
  rearDoor: () => sideDoor(true),
  liftGate,
  swingGate,
  seals,
  roofSlide,
  trimPack,
  dashPanel,
  frontSeat,
  rearSeats,
  restraints,
  mounts,
};
