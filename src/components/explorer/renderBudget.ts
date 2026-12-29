// Use actual display cadence while the scene is moving. A gap between
// gestures, a background tab or a single shader compilation is a poor
// estimate of steady GPU throughput. Leave stills and PNG exports alone.
export function motionBudget(software: boolean) {
  const steps = [0.6, 0.78, 0.94, 1.1, 1.28, 1.5];
  let level = 3;
  let previous = 0;
  let slow = 0,
    spare = 0;
  return (time: number, moving: boolean, density: number) => {
    const elapsed = time - previous;
    const sampling = moving && previous > 0 && elapsed > 0 && elapsed < 200;
    previous = moving ? time : 0;
    if (!sampling) slow = spare = 0;
    if (!moving) return density;
    if (software) return Math.min(0.64, density);
    if (sampling) {
      slow = elapsed > 28 ? slow + 1 : Math.max(0, slow - 1);
      spare = elapsed < 19 ? spare + 1 : 0;
      // Shed pixels promptly under sustained load. Increase the budget only
      // after a longer run of smooth frames to avoid oscillating at 30 Hz.
      if (slow >= 5 || spare >= 28) {
        level = Math.min(
          steps.length - 1,
          Math.max(0, level + (slow >= 5 ? -1 : 1)),
        );
        slow = spare = 0;
      }
    }
    return Math.min(density, steps[level]);
  };
}
