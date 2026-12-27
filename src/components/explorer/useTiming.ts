import { useEffect, useState } from "react";

// These are views of the inspection, independent of saved procedure steps.
export const timingViews = [
  {
    name: "Centre bolt",
    short: "Access",
    target: "pump.head",
    source: "EM-23",
    text: "The small plug bolt and its seal come out along the centreline. The large head plug and six delivery outlets stay in place.",
  },
  {
    name: "Fit the adapter",
    short: "Gauge",
    target: "pump.head",
    source: "EM-23",
    text: "The plunger stroke adapter (SST 09275-54011) fits the centre port. Its probe follows the plunger on the same axis.",
  },
  {
    name: "Follow the plunger",
    short: "Lift",
    target: "pump.plunger",
    source: "EM-24",
    text: "The head is hidden to show contact. As the cam rises, the plunger moves the probe and the needle turns. The dial shows relative movement only.",
  },
  {
    name: "Renew the gasket",
    short: "Refit",
    target: "pump.head",
    source: "EM-26",
    text: "The gauge and adapter withdraw first. The returning bolt seats against a new gasket. Verify the tightening specification before work.",
  },
] as const;
export function useTiming(
  start: number,
  enabled: boolean,
  initialPlay = false,
) {
  const [time, seek] = useState(start);
  const [active, play] = useState(initialPlay);
  const playing = active && time < 4;
  const chapter = Math.min(3, Math.floor(time));
  function jump(t: number) {
    play(false);
    seek(Math.max(0, Math.min(t, 4)));
  }
  useEffect(() => {
    if (!enabled || !playing) return;
    let last = performance.now();
    let frame: number;
    function tick(now: number) {
      const elapsed = Math.min(200, Math.max(0, now - last));
      last = now;
      seek((t) => Math.min(4, t + elapsed / 4600));
      frame = requestAnimationFrame(tick);
    }
    const hide = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", hide);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [enabled, playing]);
  function run(restart = false) {
    if (restart || time >= 4) seek(0);
    play(true);
  }
  return {
    time,
    chapter,
    playing,
    play,
    jump,
    run,
    clip: timingViews[chapter],
  };
}
