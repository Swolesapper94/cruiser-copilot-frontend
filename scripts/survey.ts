// Offline only. Work in one existing SIMPLE_RADIAL reconstruction at a
// time. Solve for a landmark closest to the sight lines of all its views.
// No attempt to infer physical scale from pixels or camera translations.
import { Matrix3, Vector3 } from "three";

type CameraRun = {
  model: string;
  width: number;
  height: number;
  parameters_f_cx_cy_k: number[];
  world_to_camera_by_frame: Record<string, number[][]>;
};
type Observations = Record<string, [number, number]>;
const fail = (): never => {
  throw new Error("Unsupported or inconsistent survey geometry");
};

export function landmark(run: CameraRun, observations: Observations) {
  const [f, cx, cy, k] = run.parameters_f_cx_cy_k;
  if (
    run.model !== "SIMPLE_RADIAL" ||
    ![f, cx, cy, k, run.width, run.height].every(Number.isFinite) ||
    f <= 0 ||
    Object.keys(observations).length < 3
  )
    fail();

  const normal = new Matrix3().multiplyScalar(0);
  const rhs = new Vector3();
  const rays = Object.entries(observations).map(([frame, [u, v]]) => {
    const pose = run.world_to_camera_by_frame[frame];
    if (
      !pose ||
      pose.length !== 3 ||
      pose.some((row) => row.length !== 4 || !row.every(Number.isFinite)) ||
      !(u >= 0 && v >= 0 && u < run.width && v < run.height)
    )
      fail();
    const [a, b, c] = pose;
    const rotation = new Matrix3().set(
      a[0],
      a[1],
      a[2],
      b[0],
      b[1],
      b[2],
      c[0],
      c[1],
      c[2],
    );
    const inverse = rotation.clone().transpose();
    const translation = new Vector3(a[3], b[3], c[3]);
    const center = translation.clone().negate().applyMatrix3(inverse);
    const dx = (u - cx) / f,
      dy = (v - cy) / f;
    let radial = 1;
    for (let i = 0; i < 12; i++)
      radial = 1 + (k * (dx * dx + dy * dy)) / (radial * radial);
    if (!(radial > 0)) fail();
    const direction = new Vector3(dx / radial, dy / radial, 1)
      .applyMatrix3(inverse)
      .normalize();
    const { x, y, z } = direction;
    const projection = new Matrix3().set(
      1 - x * x,
      -x * y,
      -x * z,
      -x * y,
      1 - y * y,
      -y * z,
      -x * z,
      -y * z,
      1 - z * z,
    );
    projection.elements.forEach((n, i) => {
      normal.elements[i] += n;
    });
    rhs.add(center.applyMatrix3(projection));
    return { direction, rotation, translation, u, v };
  });

  let spread = 0;
  for (const a of rays)
    for (const b of rays)
      spread = Math.max(
        spread,
        (Math.acos(Math.min(1, Math.abs(a.direction.dot(b.direction)))) * 180) /
          Math.PI,
      );
  if (!(spread >= 5 && normal.determinant() > 1e-8)) fail();
  const point = rhs.applyMatrix3(normal.invert());
  const residuals = rays.map(({ rotation, translation, u, v }) => {
    const p = point.clone().applyMatrix3(rotation).add(translation);
    if (!(p.z > 0)) fail();
    const x = p.x / p.z,
      y = p.y / p.z,
      scale = f * (1 + k * (x * x + y * y));
    return Math.hypot(cx + x * scale - u, cy + y * scale - v);
  });
  const rms = Math.sqrt(
    residuals.reduce((sum, e) => sum + e * e, 0) / rays.length,
  );
  if (!(rms <= 3 && Math.max(...residuals) <= 6)) fail();
  return { point, rms, spread };
}

// Estimate only the projected slope. Sideways lean is excluded from the
// rake angle by projecting into the plane of the reference landmarks.
export function surveyRake(
  run: CameraRun,
  marks: Record<"beltA" | "beltB" | "high" | "lower" | "upper", Observations>,
) {
  const read = (key: keyof typeof marks) => landmark(run, marks[key]);
  const a = read("beltA"),
    b = read("beltB"),
    high = read("high");
  const lower = read("lower"),
    upper = read("upper");
  const x = b.point.clone().sub(a.point).normalize();
  const y = high.point.clone().sub(a.point);
  y.addScaledVector(x, -y.dot(x)).normalize();
  const chord = upper.point.clone().sub(lower.point);
  if (x.lengthSq() < 0.99 || !(chord.dot(y) > 0)) fail();
  return {
    degreesFromSideVertical:
      (Math.atan2(Math.abs(chord.dot(x)), chord.dot(y)) * 180) / Math.PI,
    worstRmsPx: Math.max(...[a, b, high, lower, upper].map((m) => m.rms)),
    minimumSpreadDegrees: Math.min(
      ...[a, b, high, lower, upper].map((m) => m.spread),
    ),
  };
}
