import * as T from "three";

// Illustrative 1HD-T charge pipe. These are stations in the engine author's
// frame, not Toyota dimensions. Start on the compressor's tangential port,
// flatten across the rocker cover, then turn down into the inlet plenum.
// x, y, z, half-width, half-height, pitch in the YZ plane, roundness.
const sections = [
  [-1.513, 1.137, -.329, .046, .046, 0, 1],
  [-1.513, 1.138, -.302, .046, .046, .15, 1],
  [-1.505, 1.146, -.277, .045, .044, .53, 1],
  [-1.483, 1.166, -.259, .042, .041, 1.13, 1],
  [-1.443, 1.193, -.256, .041, .04, 1.59, 1],
  [-1.389, 1.222, -.273, .041, .038, 1.92, 1],
  [-1.359, 1.252, -.291, .042, .037, 1.86, 1],
  [-1.35, 1.291, -.297, .043, .036, 1.51, .95],
  [-1.35, 1.326, -.288, .045, .034, 1.12, .85],
  [-1.35, 1.352, -.266, .049, .031, .61, .73],
  [-1.35, 1.368, -.229, .053, .029, .23, .55],
  [-1.35, 1.374, -.181, .056, .028, 0, .48],
  [-1.35, 1.374, .199, .056, .028, 0, .48],
  [-1.345, 1.37, .247, .056, .03, -.16, .51],
  [-1.334, 1.359, .282, .055, .034, -.45, .58],
  [-1.322, 1.337, .313, .054, .037, -.85, .73],
  [-1.316, 1.307, .332, .053, .04, -1.2, .9],
  [-1.313, 1.269, .34, .053, .045, -1.51, 1],
  [-1.313, 1.229, .34, .054, .051, -Math.PI/2, 1],
];

export function crossoverCasting() {
  const vertices: number[] = [], faces: number[] = [];
  const sides = 32;
  // Hollow ends stay visible when the pipe is separated.
  const rings = [...sections, ...sections.slice().reverse()];
  for (const [i,[x,y,z,w,h,pitch,exponent]] of rings.entries()) {
    const wall = i < sections.length ? 0 : .006;
    const power = (v:number) => Math.sign(v) * Math.abs(v) ** exponent;
    for (let k=0; k<sides; k++) {
      const t = 2*Math.PI*k/sides;
      const v = (h-wall)*power(Math.sin(t));
      vertices.push(x+(w-wall)*power(Math.cos(t)), y+v*Math.cos(pitch), z-v*Math.sin(pitch));
      const a = i*sides, b = (i+1)%rings.length*sides, next = (k+1)%sides;
      faces.push(a+k,a+next,b+k, a+next,b+next,b+k);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

export const padOrigin = [-1.35, 1.405, .01] as const;

// Cast, recessed lettering on a raised land. Original contours, no external
// texture, font request, canvas or separate hit target.
export function crossoverPad() {
  const pad = new T.Shape();
  pad.moveTo(-3,-2).lineTo(52,-2).lineTo(52,11).lineTo(-3,11).closePath();
  const t = new T.Path();
  t.moveTo(1,9).lineTo(3.6,9).lineTo(3.6,7).lineTo(8,7).lineTo(8,5)
    .lineTo(3.6,5).lineTo(3.6,3).quadraticCurveTo(3.6,2,5,2)
    .lineTo(8,2).lineTo(8,0).lineTo(4,0).quadraticCurveTo(1,0,1,3)
    .lineTo(1,5).lineTo(0,5).lineTo(0,7).lineTo(1,7).closePath();
  const u = new T.Path();
  u.moveTo(9,7).lineTo(11.6,7).lineTo(11.6,3).quadraticCurveTo(11.6,2,13,2)
    .lineTo(15.4,2).lineTo(15.4,7).lineTo(18,7).lineTo(18,0)
    .lineTo(12,0).quadraticCurveTo(9,0,9,3).closePath();
  const r = new T.Path();
  r.moveTo(19.5,0).lineTo(19.5,4).quadraticCurveTo(19.5,7,23,7)
    .lineTo(27.5,7).lineTo(27.5,5).lineTo(23.5,5)
    .quadraticCurveTo(22,5,22,3.8).lineTo(22,0).closePath();
  const b = new T.Path();
  b.moveTo(28.5,9).lineTo(31,9).lineTo(31,7).lineTo(34,7)
    .bezierCurveTo(39.6,7,39.6,0,34,0).lineTo(28.5,0).closePath();
  const o = new T.Path();
  o.moveTo(43,0).bezierCurveTo(37.6,0,37.6,7,43,7).lineTo(45,7)
    .bezierCurveTo(50.5,7,50.5,0,45,0).closePath();
  pad.holes.push(t,u,r,b,o);
  const bowl = new T.Shape(), oval = new T.Shape();
  bowl.moveTo(31,2).lineTo(31,5).lineTo(33.8,5).bezierCurveTo(36.4,5,36.4,2,33.8,2).closePath();
  oval.moveTo(43.3,2).bezierCurveTo(40.8,2,40.8,5,43.3,5).lineTo(44.7,5)
    .bezierCurveTo(47.2,5,47.2,2,44.7,2).closePath();
  return new T.ExtrudeGeometry([pad,bowl,oval], {
    curveSegments:6, depth:.52, bevelSegments:1, bevelSize:.085, bevelThickness:.085,
  }).translate(-24.5,-4.5,0).scale(.0055,.0055,.0055).applyMatrix4(
    new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(1,0,0),new T.Vector3(0,1,0)),
  );
}
