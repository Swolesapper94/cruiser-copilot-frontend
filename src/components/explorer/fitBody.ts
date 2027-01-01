import { touringKit, type ExteriorKit } from "./exteriorPanels";
import type { BufferGeometry } from "three";
import type { Track } from "./model";
import { stations, type BodyReference } from "./dimensions";
import type { Part } from "./parts";

// Authoring stations in coachwork.ts. Keep the unmodified vertices so changing
// the reference never applies a second conversion to already fitted geometry.
type Stock = { position: Float32Array; normal: Float32Array };
const originals = new WeakMap<BufferGeometry, Stock>();
type AssemblyMap = Map<Part, { tracks: Track[] }>;
const profileX = [
  -2.5495, -2.37, -2.03, -1.43, -0.877, 0.25, 1.43, 2.02, 2.32, 2.473,
];
const profileZ = [0, 0.73, 0.95, 1.033, 1.21];
const profileY = [0, 0.433, 0.602, 1.036, 1.326, 2.0075];

function mapStations(from: number[], to: number[]) {
  const slopes = from
    .slice(1)
    .map((b, i) => (to[i + 1] - to[i]) / (b - from[i]));
  return {
    segment(x: number) {
      let i = 0;
      while (i + 1 < slopes.length && x > from[i + 1]) i++;
      return i;
    },
    value(x: number, i: number) {
      return to[i] + slopes[i] * (x - from[i]);
    },
    slopes,
  };
}
function bodyMapping(b: BodyReference) {
  const { axle, nose, bumper, height, halfWidth, radius } = stations(b);
  // The front and rear bumpers move independently around the two axle
  // centres. Extra length for a carrier belongs behind the bumper.
  const longitudinal = mapStations(profileX, [
    nose,
    nose + 0.129,
    -1.958,
    -axle,
    -0.935,
    0.185,
    axle,
    1.958,
    bumper - 0.16,
    bumper,
  ]);
  const lateral = mapStations(profileZ, [
    0,
    0.699,
    0.891,
    halfWidth,
    halfWidth + 0.158,
  ]);
  const vertical = mapStations(profileY, [
    0,
    radius,
    0.54,
    0.908,
    height - 0.633,
    height,
  ]);
  return { axle, bumper, radius, longitudinal, lateral, vertical };
}
const tankLift = (y: number) =>
  Math.max(0, Math.min(1, (0.736 - y) / 0.305)) * 0.095;
// Apply the same piecewise body fit to a pipe centreline as to its vertices.
export function fitPipe(b: BodyReference) {
  const { longitudinal: xMap, lateral: zMap, vertical: yMap } = bodyMapping(b);
  return (
    x: number,
    y: number,
    z: number,
    tank = false,
  ): [number, number, number] => [
    xMap.value(x, xMap.segment(x)),
    yMap.value(y, yMap.segment(y)) + (tank ? tankLift(y) : 0),
    Math.sign(z) * zMap.value(Math.abs(z), zMap.segment(Math.abs(z))),
  ];
}
export function fitBody(items: AssemblyMap, b: BodyReference) {
  const { axle, bumper, radius, longitudinal, lateral, vertical } =
    bodyMapping(b);
  for (const [id, item] of items)
    for (const track of item.tracks) {
      if (track.view === "detail") continue;
      const { mesh } = track,
        geo = mesh.geometry;
      let stock = originals.get(geo);
      const p = geo.getAttribute("position"),
        n = geo.getAttribute("normal");
      if (!stock) {
        stock = {
          position: new Float32Array(p.array),
          normal: new Float32Array(n.array),
        };
        originals.set(geo, stock);
      }
      const source = stock.position,
        normals = stock.normal;
      const wheel = id === "wheels",
        axleParts = id === "axles" || id === "brakes";
      const rimRatio = b.rim / 422;
      for (let i = 0; i < p.count; i++) {
        const x = source[3 * i],
          y = source[3 * i + 1],
          z = source[3 * i + 2];
        const side = Math.sign(z),
          end = Math.sign(x);
        let X: number, Y: number, Z: number, sx: number, sy: number, sz: number;
        if (wheel) {
          const trackWidth = (x < 0 ? b.frontTrack : b.rearTrack) / 1000;
          const dx = x - end * 1.43,
            dy = y - 0.433;
          // Keep rim and tyre circular in the axle plane. Move each bead
          // with its own rim and retain a common tread radius at ground level.
          let scale = rimRatio;
          if (mesh.name === "tyre") {
            const r = Math.hypot(dx, dy);
            if (r > 0.211)
              scale =
                (0.211 * rimRatio +
                  (radius - 0.211 * rimRatio) *
                    Math.min(1, (r - 0.211) / 0.222)) /
                r;
          }
          sx = sy = scale;
          sz = b.section / 1000 / 0.324;
          if (mesh.name === "hub") sz *= 0.93;
          X = end * axle + dx * scale;
          Y = Math.max(0, radius + dy * scale - 0.0003);
          Z = (side * trackWidth) / 2 + (z - side * 0.881) * sz;
        } else if (id === "brakes") {
          // Only fit the truck illustration. The isolated service model keeps
          // its original proportions. Center both ends on the wheel datum
          // and keep the entire casting inside the smallest 15-inch barrel.
          sx = sy = 0.71;
          sz = 0.66;
          X = end * axle + (x - end * 1.43) * sx;
          Y = radius + (y - 0.423) * sy;
          Z = side * (b.frontTrack / 2000 - 0.038) + (z - side * 0.888) * sz;
        } else if (axleParts) {
          sx = sy = 1;
          sz = (x < 0 ? b.frontTrack : b.rearTrack) / 1762;
          X = x + end * (axle - 1.43);
          Y = y - 0.409 + radius;
          Z = z * sz;
        } else {
          const ix = longitudinal.segment(x),
            iy = vertical.segment(y),
            iz = lateral.segment(Math.abs(z));
          sx = longitudinal.slopes[ix];
          sy = vertical.slopes[iy];
          sz = lateral.slopes[iz];
          X = longitudinal.value(x, ix);
          Y = vertical.value(y, iy);
          Z = side * lateral.value(Math.abs(z), iz);
          // Running boards tuck inside the flares. Mirrors are outside the
          // published width. Accessories can extend beyond the stock envelope.
          if (id === "exhaust") {
            if (x > 2.23) X -= 0.23 * (x - 2.23);
            Y += Math.max(0, Math.min(1, (0.745 - y) / 0.28)) * 0.128;
          }
          if (id === "tank") Y += tankLift(y);
          if (mesh.name === "steps") {
            sz = 0.849;
            Z = z * sz;
          }
          if (track.option === "carrier") {
            X = bumper + x - 2.473;
            Y = y;
            Z = z;
            sx = sy = sz = 1;
          }
        }
        p.setXYZ(i, X, Y, Z);
        const a = normals[3 * i] / sx,
          c = normals[3 * i + 1] / sy,
          d = normals[3 * i + 2] / sz;
        const m = Math.sqrt(a * a + c * c + d * d) || 1;
        n.setXYZ(i, a / m, c / m, d / m);
      }
      p.needsUpdate = true;
      n.needsUpdate = true;
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
    }
}
export function installed(
  track: Track,
  b: BodyReference,
  touring: boolean,
  kit: ExteriorKit = touringKit,
  quarterType?: string,
) {
  const trim =
    touring &&
    (track.mesh.name === "steps"
      ? kit.perforated
      : track.mesh.name === "bumper"
        ? kit.bar
        : true);

  if (track.kit && track.kit !== (trim ? "touring" : "standard")) return false;
  switch (track.option) {
    case "quarterSlider":
      return quarterType === "1";
    case "carrier":
      return touring ? kit.spare : !!b.spare;
    case "oval":
      return !!b.facelift;
    case "letters":
      return !b.facelift;
    case "steel":
    case "alloy":
      return b.wheel === track.option;
    default:
      return true;
  }
}
