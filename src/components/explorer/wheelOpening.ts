// Shared inner flare profile in coachwork authoring coordinates.
const {abs}=Math;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const sat=(t:number)=>Math.min(1,Math.max(0,t));
export const flareLip=[0.527,0.424,0.987] as const;
  const rearContour = [
    [-1, 0],
    [-0.962, 0.285],
    [-0.901, 0.53],
    [-0.77, 0.762],
    [-0.604, 0.88],
    [-0.39, 0.965],
    [-0.18, 0.996],
    [0.065, 1],
    [0.36, 0.979],
    [0.57, 0.921],
    [0.735, 0.841],
    [0.891, 0.65],
    [1, 0.34],
  ];
  export function contour(u: number, rear: boolean) {
    if (!rear) return Math.pow(Math.max(0, 1 - abs(u) ** 2.55), 1 / 2.21);
    const i = Math.max(
      1,
      rearContour.findIndex(([x]) => x >= u),
    );
    const [x, y] = rearContour[i - 1],
      [end, z] = rearContour[i];
    const t = sat((u - x) / (end - x));
    const slope = (k: number) => {
      const a = rearContour[Math.max(0, k - 1)],
        b = rearContour[Math.min(rearContour.length - 1, k + 1)];
      return (b[1] - a[1]) / (b[0] - a[0]);
    };
    return (
      mix(y, z, t * t * (3 - 2 * t)) +
      (end - x) * t * (1 - t) * ((1 - t) * slope(i - 1) - t * slope(i))
    );
  }
