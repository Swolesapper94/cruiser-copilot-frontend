import * as T from "three";

type Camera = T.PerspectiveCamera | T.OrthographicCamera;
type Finish = T.Material & { emissive?: T.Color };
type Item = T.Object3D & { material?: Finish | Finish[] };

function positionOf(object: Item) {
  const m = Array.isArray(object.material) ? undefined : object.material;
  return {
    p: object.position.clone(),
    q: object.quaternion.clone(),
    glow: m?.emissive?.clone(),
    opacity: m?.opacity ?? 1,
    transparent: m?.transparent,
    visible: object.visible,
    m,
  };
}

function viewOf(camera: Camera, target: T.Vector3) {
  // Match the visible height at the orbit centre on both sides of a
  // perspective / orthographic change. Interpolating just zoom jumps here.
  const slope = camera instanceof T.PerspectiveCamera
    ? 1 / camera.projectionMatrix.elements[5]
    : 0;
  return {
    center: target.clone(),
    q: camera.quaternion.clone(),
    slope,
    half: slope
      ? slope * camera.position.distanceTo(target)
      : 1 / camera.projectionMatrix.elements[5],
  };
}

export function takePose(
  objects: Iterable<Item>,
  camera: Camera,
  target: T.Vector3,
  amount: number,
) {
  const poses = new Map<Item, ReturnType<typeof positionOf>>();
  for (const object of objects) if (object.visible) poses.set(object, positionOf(object));
  return { poses, view: viewOf(camera, target), amount };
}

type Pose = ReturnType<typeof takePose>;
const ease = (u: number) => T.MathUtils.smootherstep(u, 0, 1);
const mix = T.MathUtils.lerp;

// The scene has already resolved visibility, eligibility and framing. Only
// move the render objects. No React updates, URL writes or fitting per frame.
export function moveBetween(
  start: Pose,
  end: Pose,
  hinge: T.Vector3,
  duration: number,
) {
  const from = start.view;
  const to = end.view;
  const orbit = new T.PerspectiveCamera();
  const cameraChanges =
    from.center.distanceToSquared(to.center) > 1e-12 ||
    from.q.angleTo(to.q) > 0.00001 ||
    Math.abs(from.half - to.half) > 0.00001 ||
    from.slope !== to.slope;
  const all = new Set([...start.poses.keys(), ...end.poses.keys()]);
  const tracks: {
    object: Item;
    initial: ReturnType<typeof positionOf>;
    last: ReturnType<typeof positionOf>;
    p0: T.Vector3;
    p1: T.Vector3;
    pin?: T.Vector3;
    fade: boolean;
    entering: boolean;
    leaving: boolean;
  }[] = [];
  for (const object of all) {
    const a = start.poses.get(object);
    const b = end.poses.get(object);
    const initial = a ?? { ...b!, opacity: 0 };
    const last = b ?? positionOf(object);
    const fade = !a || !b || initial.opacity !== last.opacity;
    const rotate = !initial.q.equals(last.q);
    if (!fade && !rotate && initial.p.equals(last.p) &&
        (!initial.glow || (last.glow && initial.glow.equals(last.glow)))) continue;
    const pin: T.Vector3 | undefined = rotate
      ? object.userData.hingePivot ?? (object.userData.assembly === "bonnet" ? hinge : undefined)
      : undefined;
    const pivot = (q: T.Quaternion) => pin!.clone().applyQuaternion(q).sub(pin!);
    const p0 = pin ? initial.p.clone().add(pivot(initial.q)) : initial.p;
    const p1 = pin ? last.p.clone().add(pivot(last.q)) : last.p;
    tracks.push({ object, initial, last, p0, p1, pin, fade, entering: !a, leaving: !b });
  }

  // Only stage an actual carrier/leaf pair. During a mid-swing reversal
  // one side can already be at rest. In that case move the other immediately.
  const carrier=tracks.find(t=>t.pin && t.object.userData.gateRole==="carrier");
  const staged=!!carrier && tracks.some(t=>t.pin && t.object.userData.gateRole==="leaf");
  const opening=carrier && Math.abs(carrier.last.q.y)>Math.abs(carrier.initial.q.y);
  if(staged)duration*=1.9;
  const offset = new T.Vector3();
  const center = new T.Vector3();
  let previous: number | undefined;
  let elapsed = 0;
  let view = from;
  let amount = start.amount;
  function advance(time: number, aspect: number) {
    // Do not jump over a stroke when a shader compiles or a tab resumes.
    // The steepest slope of smootherstep is 1.875. This caps travel at 15%.
    elapsed += T.MathUtils.clamp(time - (previous ?? time), 0, duration * (staged ? 0.04 : 0.08));
    previous = time;
    const t = elapsed / duration;
    if (t >= 1) return false;
    const k = ease(t);
    amount = mix(start.amount, end.amount, k);
    for (const { object, initial, last, p0, p1, pin, fade, entering, leaving } of tracks) {
      const role=staged && pin && object.userData.gateRole;
      const travel=role ? ease(2*t - ((role==="carrier")===opening ? 0 : 1)) : k;
      object.position.lerpVectors(p0, p1, travel);
      object.quaternion.slerpQuaternions(initial.q, last.q, travel);
      if (pin)
        object.position.add(pin).sub(offset.copy(pin).applyQuaternion(object.quaternion));
      const m = last.m;
      if (m?.emissive && initial.glow && last.glow)
        m.emissive.lerpColors(initial.glow, last.glow, k);
      if (fade && m) {
        const blend = leaving ? ease(t / 0.55) : entering ? ease((t - 0.22) / 0.78) : k;
        m.opacity = mix(initial.opacity, leaving ? 0 : last.opacity, blend);
        m.transparent = true;
        object.visible = m.opacity > 0.004;
      }
    }
    if (cameraChanges) {
      const half = mix(from.half, to.half, k);
      const slope = mix(from.slope, to.slope, k);
      center.lerpVectors(from.center, to.center, k);
      orbit.quaternion.slerpQuaternions(from.q, to.q, k);
      // A long lens approaches the orthographic endpoint. Keep the clip
      // planes near the model so tiny seals retain their depth precision.
      const lens = Math.max(0.0001, slope);
      const distance = half / lens;
      orbit.position.set(0, 0, distance).applyQuaternion(orbit.quaternion).add(center);
      orbit.fov = 2 * T.MathUtils.radToDeg(Math.atan(lens));
      orbit.aspect = aspect;
      orbit.near = Math.max(0.001, distance - 50);
      orbit.far = distance + 70;
      orbit.updateProjectionMatrix();
      orbit.updateMatrixWorld();
      view = { center, q: orbit.quaternion, half, slope };
    }
    return true;
  }
  return {
    advance,
    large: all.size > 240,
    camera: cameraChanges ? orbit : undefined,
    get amount() { return amount },
    // On reversal, start at the last displayed pose, including fading parts.
    sample(): Pose {
      const poses = new Map<Item, ReturnType<typeof positionOf>>();
      for (const object of all) if (object.visible) poses.set(object, positionOf(object));
      return { poses, amount, view: { ...view, q: view.q.clone(), center: view.center.clone() } };
    },
    finish() {
      for (const { object, last } of tracks) {
        object.position.copy(last.p);
        object.quaternion.copy(last.q);
        object.visible = last.visible;
        if (last.m) {
          if (last.glow) last.m.emissive?.copy(last.glow);
          last.m.opacity = last.opacity;
          last.m.transparent = !!last.transparent;
        }
      }
    },
  };
}
