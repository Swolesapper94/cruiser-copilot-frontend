import { distanceLabel } from "./dimensions";
import * as T from "three";
import {
  stations,
  wheelbase,
  type BodyReference,
  type Elevation,
} from "./dimensions";

// This fit is shared by the on-screen view and PNG export. Keep the camera
// orthographic and the extension lines anchored to actual model coordinates.
export function alignElevation(
  camera: T.OrthographicCamera,
  target: T.Vector3,
  b: BodyReference,
  view: Elevation,
  w: number,
  h: number,
) {
  const { height, nose, tail } = stations(b);
  const side = view === "side";
  const margin = w < 460 ? 38 : 64;
  const scale = Math.max(
    0.01,
    Math.min(
      (w - margin * 1.55) / (side ? tail - nose : 2.28),
      (h - margin * 1.82) / height,
    ),
  );
  const half = w / (2 * scale);
  camera.left = -half;
  camera.right = half;
  camera.top = h / (2 * scale);
  camera.bottom = -camera.top;
  camera.zoom = 1;
  const offset = (margin * 0.32) / scale;
  const dir = side
    ? new T.Vector3(0, 0, 1)
    : new T.Vector3(view === "front" ? -1 : 1, 0, 0);
  target.copy(new T.Vector3(0, 1, 0).cross(dir)).multiplyScalar(offset);
  if (side) target.x += (nose + tail) / 2;
  target.y = height / 2;
  camera.position.copy(target).addScaledVector(dir, 12);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

export function drawDimensions(
  canvas: HTMLCanvasElement,
  camera: T.OrthographicCamera,
  b: BodyReference,
  view: Elevation,
  w: number,
  h: number,
  ratio: number,
  inches = false,
) {
  const length=(mm:number)=>distanceLabel(mm,inches)+(inches?" in":" mm");
  const context = canvas.getContext("2d");
  if (!context) return;
  const c = context;
  const W = Math.round(w * ratio),
    H = Math.round(h * ratio);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.clearRect(0, 0, w, h);
  const { height, nose, tail, axle, halfWidth, radius } = stations(b);
  const side = view === "side",
    front = view === "front";
  const project = (x: number, y: number) => {
    const p = (
      side ? new T.Vector3(x, y, 0) : new T.Vector3(0, y, front ? x : -x)
    ).project(camera);
    return [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2];
  };
  const [left, bottom] = project(side ? nose : -halfWidth, 0);
  const [right, top] = project(side ? tail : halfWidth, height);
  const small = w < 460 || h < 350;
  const gap = small ? 21 : 34,
    font = small ? 10 : Math.min(15, Math.max(12, w / 69));
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "600 " + font + "px ui-monospace, monospace";
  const ink = "#143d38",
    light = "#638780",
    estimate = "#9c501c";
  function line(
    x: number,
    y: number,
    u: number,
    v: number,
    color = light,
    dashed = false,
  ) {
    c.lineWidth = 1;
    c.strokeStyle = color;
    c.setLineDash(dashed ? [3, 4] : []);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function dimension(
    x: number,
    u: number,
    y: number,
    label: string,
    est = false,
  ) {
    const color = est ? estimate : ink;
    line(x, y, u, y, color);
    for (const pos of [x, u]) line(pos - 3, y + 4, pos + 3, y - 4, color);
    const mid = (x + u) / 2;
    const ww = c.measureText(label).width + 8;
    c.fillStyle = "#f1f4f1";
    c.beginPath();
    c.roundRect(mid - ww / 2, y - font * 0.78, ww, font * 1.56, 3);
    c.fill();
    c.fillStyle = color;
    c.fillText(label, mid, y + 0.5);
  }

  const y = top - gap;
  for (const x of [left, right])
    line(x, y - 5, x, bottom + gap + 6, light, true);
  dimension(left, right, y, length(side ? b.length : b.width));
  const x = right + (small ? 19 : 32);
  for (const level of [bottom, top]) line(right + 1, level, x + 5, level);
  c.save();
  c.translate(x, 0);
  c.rotate(Math.PI / 2);
  dimension(top, bottom, 0, length(b.height));
  c.restore();
  const centre = side ? axle : (front ? b.frontTrack : b.rearTrack) / 2000;
  const [a, cy] = project(-centre, radius),
    [d] = project(centre, radius);
  for (const u of [a, d]) {
    line(u, cy + 5, u, bottom + gap + 5, light, true);
    c.fillStyle = "#fafaf5";
    c.strokeStyle = ink;
    c.setLineDash([]);
    c.beginPath();
    c.arc(u, cy, 3.3, 0, 2 * Math.PI);
    c.fill();
    c.stroke();
  }
  const est = b.trackBasis === "estimated";
  dimension(
    a,
    d,
    bottom + gap,
    (est ? "≈" : "") +
      distanceLabel(side ? wheelbase : front ? b.frontTrack : b.rearTrack,inches) +
      (small ? "" : side ? " wheelbase" : " track"),
    est,
  );
  if (side) {
    const assumed = b.stationBasis === "estimated";
    for (const [p, q, mm] of [
      [left, a, b.frontOverhang],
      [d, right, b.length - wheelbase - b.frontOverhang],
    ]) {
      const label = (assumed ? "≈" : "") + distanceLabel(mm,inches);
      if (q - p > c.measureText(label).width + 14)
        dimension(p, q, bottom + gap, label, assumed);
    }
  }
}
