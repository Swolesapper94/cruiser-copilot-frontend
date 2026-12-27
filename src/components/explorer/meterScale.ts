// The travel comes from the very same two spill settings as the cross port.
export const lowSetting = 0.28,
  highSetting = 0.78;
// FU-84–85 show a lower full-load limit, a rising region and a plateau.
// Normalized stops illustrate this shape ONLY. There is no conversion to kPa,
// test stand volume or a destination-specific pump calibration.
export const boostLimit = (travel: number) => 0.32 + 0.68 * travel;

export const diaphragmTravel = (pressure: number) =>
  Math.max(0, Math.min(1, (pressure - 0.1) / 0.8));
export const closed = 0.1;
// Effective stroke from port closure to spill, in relative drawing units.
export const chargeAtLimit = (boost: number) =>
  (lowSetting +
    (highSetting - lowSetting) * boostLimit(diaphragmTravel(boost)) -
    closed) /
  (highSetting - closed);
export const demandForCharge = (charge: number) =>
  Math.max(
    0,
    Math.min(
      1,
      (closed + charge * (highSetting - closed) - lowSetting) /
        (highSetting - lowSetting),
    ),
  );
