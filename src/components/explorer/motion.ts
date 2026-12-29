import graph from "./vehicle.json";
import { restriction, type Profile } from "./fuelBook";

export type Route = (typeof graph.motion.routes)[number];
export const routes = graph.motion.routes;
export const engineModes = graph.motion.running.modes.map((id) =>
  routes.find((r) => r.id === id)!,
);
export function optionsFor(assembly: string, profile: Profile) {
  return routes.filter(
    (r) =>
      r.assembly === assembly && !restriction(profile, r.requires).conflict,
  );
}
// Use a single coherent example at every separation. Unknown fitment remains
// unknown in the garage and the comparison ends when the layer is closed.
export function illustratedProfile(profile: Profile, route?: Route) {
  if (!route) return profile;
  const sample = { ...profile };
  for (const rule of route.requires) {
    const [key, value] = rule.split(":") as [keyof Profile, string];
    if (!sample[key] && !value.includes(",")) sample[key] = value;
  }
  if (route.assembly === "bottom" && !sample.transmission)
    sample.transmission = "0";
  return sample;
}
export function timeline(route: Route) {
  if (route.id === "cycle") return route.paths.map((path) => [path[0]]);
  const steps: string[][] = [];
  for (const path of route.paths)
    for (const [i, key] of path.entries()) {
      const slot = (steps[i] ??= []);
      if (!slot.includes(key)) slot.push(key);
    }
  return steps;
}
export type Point = { x: number; y: number };
export type Layout = (positions: Map<string, Point>) => void;

// Functional links across separated parts. Never infer wire routing, a
// gear ratio, a rotation direction or a physical shaft from a layout gap.
export function pathPainter(canvas: HTMLCanvasElement, route: Route) {
  const ctx = canvas.getContext("2d")!;
  const edges = route.paths.flatMap((path) =>
    path.slice(1).map((to, i) => ({ from: path[i], to, i })),
  );
  const keys = [...new Set(route.paths.flat())];
  const stages = timeline(route);
  const ink = (
    {
      hydraulic: "#b34b17",
      torque: "#086586",
      mechanical: "#056b63",
      induction: "#187d66",
      electrical: "#94551a",
      diesel: "#086871",
    } as Record<string, string>
  )[route.domain];
  let coords = new Map<string, Point>();
  function layout(points: Map<string, Point>) {
    coords = points;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * scale),
      h = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }
  function dot(
    p: Point,
    r: number,
    fill: string,
    outline: string,
    width = 1.5,
  ) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function draw(
    time: number,
    state?: { stopped: boolean; gateOpen: boolean; needleClosed: boolean },
  ) {
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    if (keys.some((k) => !coords.has(k))) return;
    const step = Math.floor(time),
      progress = time - step;
    const drawn = new Set<string>();
    const heads: Point[] = [];
    const enabled = new Set<string>();
    for (const { from, to, i } of edges) {
      if (state) {
        // The dashed overlay must agree with the moving hardware.
        if (state.needleClosed && route.id === "needle" && i >= 2) continue;
        if (route.id === "boost") {
          const exhaust = from === "turbo.manifold";
          const bypass =
            from === "turbo.gate" ||
            (from === "turbo.turbine" && to === "turbo.gate");
          if (bypass ? !state.gateOpen : !exhaust && state.stopped) continue;
        }
      }
      enabled.add(from);
      enabled.add(to);
      if (drawn.has(from + to)) continue;
      drawn.add(from + to);
      const a = coords.get(from)!,
        b = coords.get(to)!;
      const dx = b.x - a.x,
        dy = b.y - a.y,
        len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const bend = (i % 2 ? 1 : -1) * Math.min(45, len * 0.24);
      const c = {
        x: (a.x + b.x) / 2 - (bend * dy) / len,
        y: (a.y + b.y) / 2 + (bend * dx) / len,
      };
      const at = (t: number) => ({
        x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * c.x + t * t * b.x,
        y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * c.y + t * t * b.y,
      });
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(c.x, c.y, b.x, b.y);
      ctx.lineWidth = i === step ? 6 : 4;
      ctx.strokeStyle = "#ffffffac";
      ctx.stroke();
      ctx.lineWidth = i === step ? 3 : 1.9;
      ctx.strokeStyle = i <= step ? ink : "#36636ba0";
      if (i > step) ctx.setLineDash([4, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (len > 42) {
        const mid = at(0.5);
        ctx.save();
        ctx.translate(mid.x, mid.y);
        ctx.rotate(Math.atan2(dy, dx));
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        ctx.lineTo(2, 0);
        ctx.lineTo(-4, 4);
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      }
      if (i === step)
        heads.push(at(Math.max(0, Math.min(1, (progress - 0.12) * 1.2))));
    }
    for (const [i, stage] of stages.entries())
      for (const id of stage) {
        if (!enabled.has(id)) continue;
        const p = coords.get(id)!;
        if (step === i) dot(p, 13 + progress * 6, "#fcb95648", "#e97a1a", 2);
        dot(p, i === step ? 6 : 4, i === step ? "#ed7711" : ink, "#ffffff", 2);
      }
    if (route.domain === "hydraulic") {
      // Label the applied members, not a fabricated sequence between them.
      const placed: { x: number; y: number }[] = [];
      for (const key of stages.at(-1) ?? []) {
        const { x, y } = coords.get(key)!;
        const u = Math.max(16, Math.min(canvas.clientWidth - 16, x));
        let v = Math.max(14, y - 31);
        for (let i = 0; i < placed.length; i++) {
          if (
            placed.some((a) => Math.abs(a.x - u) < 33 && Math.abs(a.y - v) < 22)
          )
            v += 23;
        }
        placed.push({ x: u, y: v });
        if (v > canvas.clientHeight - 12) continue;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(u, v);
        ctx.lineWidth = 1;
        ctx.strokeStyle = "#89470d";
        ctx.stroke();
        ctx.fillStyle = "#472515";
        ctx.beginPath();
        ctx.roundRect(u - 15, v - 10, 30, 20, 5);
        ctx.fill();
        ctx.textAlign = "center";
        ctx.font = "bold 12px monospace";
        ctx.fillStyle = "#ffdab0";
        ctx.fillText(key.split(".")[1].toUpperCase(), u, v + 4);
      }
    }
    for (const p of heads) dot(p, 5, "#f7b13b", "#382e20", 2);
  }
  return { draw, layout };
}
