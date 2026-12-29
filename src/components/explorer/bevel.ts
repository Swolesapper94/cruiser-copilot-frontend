import * as T from "three";
import { type machining, tau } from "./machining";

// Conical blanks and individually tapered teeth. The flanks are an illustration,
// not an involute cutter or a source for gear dimensions. Tooth counts define
// the explanatory animation, never the fitted axle ratio.
export function bevel(
  put: ReturnType<typeof machining>["put"],
  axis: "x" | "y" | "z", side: number, rear = false,
) {
  const output = axis === "x";
  const n = output ? 16 : 12;
  const r = (output ? 0.218 : 0.166) * (rear ? 0.968 : 1);
  const h = output ? 0.165 : 0.216;
  const bore = output ? (rear ? 0.107 : 0.133) : 0.056;
  const finish = output ? "steel" : "oxide";
  const orient = (g:T.BufferGeometry) => {
    if(side < 0) g.rotateX(Math.PI);
    if(axis === "x") g.rotateZ(-Math.PI/2);
    if(axis === "z") g.rotateX(Math.PI/2);
    put(g,finish,0,0);
  };
  const root = r * 0.91;
  const profile = [[bore,h*0.84],[root*0.75,h*0.8],[root,h+0.029],
    [root*1.08,h+0.067],[bore+0.018,h+0.083],[bore,h+0.083],[bore,h*0.84]];
  orient(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),48));
  // Small end faces the intersection of the two shafts.
  const vertices:number[] = [];
  for(let i=0;i<n;i++){
    const corners:number[][]=[];
    for(const end of [0.78,1.06])
      for(const tip of [0,1])
        for(const land of [-1,1]){
          const a=(i+land*(tip?0.147:0.315)+(output?0.5:0))*tau/n;
          const radius=(tip?1.048:0.855)*r*end;
          corners.push([radius*Math.sin(a),end*h+(tip?-0.012:0.041),radius*Math.cos(a)]);
        }
    for(const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])
      for(const j of [a,b,c,a,c,d])vertices.push(...corners[j]);
  }
  const teeth = new T.BufferGeometry();
  teeth.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  teeth.computeVertexNormals();
  orient(teeth);
}
