import { CatmullRomCurve3, Vector3, type Camera } from "three";
import { bodies, defaultBody } from "./dimensions";
import { fitPipe } from "./fitBody";
import {
  pickup,
  mainRun,
  inletRun,
  cleanRun,
  deliveryRun,
  filterX,
  filterZ,
  injectorX,
  type Point3,
} from "./fuelRuns";
import {
  cylinders,
  fillEnd,
  indexAt,
  start,
  pulseAt,
  tones,
  type FuelEvidence,
} from "./flowState";

const transform = fitPipe(bodies[defaultBody]);
function curve(run: Point3[], tank = false, samples = 48) {
  // The pipe mesh uses the same spline. Transform samples rather than control
  // points because the body fit is piecewise, especially above the rear axle.
  const c = new CatmullRomCurve3(run.map((p) => new Vector3(...p)));
  return c
    .getSpacedPoints(samples)
    .map((p) => new Vector3(...transform(p.x, p.y, p.z, tank)));
}
export function flowGeometry() {
  const fx = filterX,
    fz = filterZ;
  // Internal routes explain the direction of travel. They do not model the
  // pump drillings or assign the six physical outlets to cylinder numbers.
  const filter = curve([
    inletRun.at(-1)!,
    [fx + 0.064, 1.102, fz],
    [fx + 0.06, 0.97, fz],
    [fx, 0.936, fz],
    [fx, 1.085, fz],
    cleanRun[0],
  ]);
  const pump = curve([
    cleanRun.at(-1)!,
    [-1.59, 0.899, 0.43],
    [-1.5, 0.86, 0.418],
    [-1.36, 0.86, 0.41],
  ]);
  const feed = [
    curve(pickup(1), true),
    [...curve(mainRun), ...curve(inletRun, false, 10).slice(1)],
    filter,
    curve(cleanRun),
    pump,
  ];
  const steel = cylinders.map((n) => [
    pump.at(-1)!,
    ...curve(deliveryRun(n - 1)),
  ]);
  const nozzles = steel.map((line, i) => {
    const p = line.at(-1)!,
      x = injectorX(i);
    return [
      p,
      ...curve([
        deliveryRun(i).at(-1)!,
        [x, 1.218, -0.214],
        [x, 1.147, -0.214],
        [x, 1.069, -0.214],
      ]).slice(1),
    ];
  });
  return { feed, steel, nozzles };
}
type XY = { x: number; y: number };
export function stageTitle(t: number, e: FuelEvidence, n?: number) {
  if (e.leak) return "Leak reported";
  if (t >= fillEnd)
    return e.blockDelivery
      ? "Delivery on hold"
      : n
        ? "Cylinder " + n
        : "Branch on hold";
  const i = indexAt(t);
  if (e.stopAt >= 0 && i >= e.stopAt)
    return e.stopAt === 4 ? "Pump on hold" : "Supply on hold";
  return [
    "Tank pickup",
    "Supply line",
    "Filtration",
    "Clean feed",
    "Distribution",
  ][i];
}

// Draw the travelling highlights in a transparent layer projected from the
// same 3D camera. Reuse the expensive shaded frame while the camera is still.
export function painter(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const world = flowGeometry();
  const pos = new Vector3();
  let w = 0,
    h = 0;
  const project = (v: Vector3): XY => {
    pos.copy(v).project(camera);
    return { x: ((pos.x + 1) * w) / 2, y: ((1 - pos.y) * h) / 2 };
  };
  let camera: Camera;
  let feed: XY[][] = [],
    steel: XY[][] = [],
    nozzles: XY[][] = [];
  function layout(cam: Camera) {
    camera = cam;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    if (
      canvas.width !== Math.round(w * scale) ||
      canvas.height !== Math.round(h * scale)
    ) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    feed = world.feed.map((path) => path.map(project));
    steel = world.steel.map((path) => path.map(project));
    nozzles = world.nozzles.map((path) => path.map(project));
  }
  function at(path: XY[], u: number) {
    const f = Math.min(1, Math.max(0, u)) * (path.length - 1);
    const k = Math.min(path.length - 2, Math.floor(f)),
      a = path[k],
      b = path[k + 1];
    return { x: a.x + (b.x - a.x) * (f - k), y: a.y + (b.y - a.y) * (f - k) };
  }
  function stroke(path: XY[], color: string, width: number, alpha: number) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    ctx.stroke();
  }
  function light(p: XY, color: string, r: number, alpha = 1) {
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
    grad.addColorStop(0, color);
    grad.addColorStop(0.3, color + "8a");
    grad.addColorStop(1, color + "00");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = "#fafffc";
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.72, 0, 2 * Math.PI);
    ctx.fill();
  }
  function pulse(path: XY[], t: number, color: string, width: number) {
    for (let i = 10; i > 0; i--) {
      const p = t - i * 0.017;
      if (p >= 0)
        stroke(
          [at(path, p), at(path, p + 0.017)],
          color,
          width * i * -0.23 + width * 3,
          1 - i * 0.084,
        );
    }
    light(at(path, t), color, width * 1.7);
  }
  function arrow(path: XY[], u: number, color: string) {
    const p = at(path, u),
      q = at(path, u - 0.04);
    if (Math.hypot(p.x - q.x, p.y - q.y) < 2) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.y - q.y, p.x - q.x));
    const points = [
      { x: -4, y: -4 },
      { x: 1, y: 0 },
      { x: -4, y: 4 },
    ];
    stroke(points, "#09282e", 4, 0.85);
    stroke(points, color, 2.2, 1);
    ctx.restore();
  }
  function label(p: XY, x: number, y: number, color: string) {
    if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) return;
    ctx.setLineDash([3, 4]);
    stroke([{ x, y }, p], color, 1, 0.68);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "#08252a";
    ctx.stroke();
  }
  function draw(
    t: number,
    e: FuelEvidence,
    order: number[],
    single: number,
    bay: boolean,
  ) {
    if (!feed.length || !w || !h) return;
    ctx.clearRect(0, 0, w, h);
    const shot = pulseAt(t, order, single, e);
    const thick = bay ? 3 : w < 510 ? 1.8 : 2.45;
    const tracer = (path: XY[], color: string, emphasis: boolean) => {
      stroke(path, "#001c26", thick * 2, 0.72);
      stroke(path, color, thick * 3.4, emphasis ? 0.3 : 0.095);
      stroke(
        path,
        color,
        emphasis ? thick * 1.38 : thick * 0.71,
        emphasis ? 1 : 0.64,
      );
    };
    for (let i = 0; i < feed.length; i++) {
      const color = tones[e.circuit[i]];
      tracer(feed[i], color, i === indexAt(t) || e.circuit[i] !== "waiting");
      if (!e.leak && (e.stopAt < 0 || i < e.stopAt)) {
        if (i === 1) {
          arrow(feed[i], 0.25, color);
          arrow(feed[i], 0.64, color);
        }
        if (i === 3 && bay) arrow(feed[i], 0.54, color);
        // Continuous suction after the initial pass.
        const local = (t - start[i]) / (start[i + 1] - start[i]);
        if (local >= 0 && local < 1) pulse(feed[i], local, color, thick);
        if (t >= 1.32 + start[i]) {
          for (let back = t - 1.32; back >= start[i]; back -= 1.32) {
            if (back > start[i + 1]) continue;
            pulse(
              feed[i],
              (back - start[i]) / (start[i + 1] - start[i]),
              color,
              thick * 0.72,
            );
          }
        }
      }
    }
    for (const n of cylinders) {
      const i = n - 1,
        active = n === shot?.n || n === single;
      const line = e.steel[i],
        steelColor = tones[line];
      const strong = active || line === "concern" || line === "uncertain";
      tracer(steel[i], steelColor, strong);
      tracer(nozzles[i], tones[e.nozzle], strong || e.nozzle !== "waiting");
      const end = steel[i].at(-1)!;
      ctx.globalAlpha = 1;
      ctx.fillStyle = tones[e.delivery];
      ctx.beginPath();
      ctx.arc(end.x, end.y, bay ? 4 : 2.4, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (shot) {
      const k = shot.n - 1;
      const color = e.steel[k] === "waiting" ? "#f9e1a4" : tones[e.steel[k]];
      if (bay) arrow(steel[k], 0.58, color);
      if (shot.progress < 0.82)
        pulse(steel[k], shot.progress / 0.82, color, thick);
      else if (!e.blockNozzle)
        pulse(
          nozzles[k],
          (shot.progress - 0.82) / 0.18,
          tones[e.nozzle],
          thick,
        );
      else light(steel[k].at(-1)!, tones[e.nozzle], thick * 1.6);
    }
    if (bay) {
      for (let i = 0; i < 6; i++)
        label(steel[i].at(-1)!, (w * (i + 0.5)) / 6, 27, tones[e.delivery]);
    } else {
      const anchors = [
        steel[0].at(-1)!,
        feed[4][32],
        feed[2][18],
        feed[1][17],
        feed[0][18],
      ];
      anchors.forEach((p, i) =>
        label(
          p,
          (w * (i + 0.5)) / 5,
          i % 2 ? h - 26 : 26,
          i === 0 ? tones[e.delivery] : tones[e.circuit[[0, 4, 2, 1, 0][i]]],
        ),
      );
    }
    ctx.globalAlpha = 1;
  }
  return { layout, draw };
}
