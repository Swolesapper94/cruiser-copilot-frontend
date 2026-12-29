import * as T from "three";

// Surface data belongs to the rigid piece, even when many materials move
// together in one selectable mesh. Pack normalized values in three bytes.
export type Finish = readonly [
  roughness: number,
  metalness: number,
  grain: number,
];
export const finishes = {
  paint: [0.236, 0.39, 0.136],
  vinyl: [0.51, 0.016, 0.442],
  weave: [0.87, 0, 0.89],
  suede: [0.776, 0, 0.68],
  sand: [0.89, 0, 0.55],
  chrome: [0.148, 0.923, 0.027],
  glass: [0.087, 0.12, 0.01],
  casting: [0.455, 0.81, 0.48],
  polished: [0.235, 0.96, 0.08],
  steel: [0.335, 0.92, 0.2],
  oxide: [0.45, 0.72, 0.34],
  brass: [0.285, 0.91, 0.16],
  copper: [0.32, 0.92, 0.26],
  seal: [0.77, 0.0, 0.35],
  coating: [0.49, 0.12, 0.26],
  plastic: [0.38, 0.01, 0.1],
} as const satisfies Record<string, Finish>;

export function applyFinish(geometry: T.BufferGeometry, finish: Finish) {
  const count = geometry.getAttribute("position").count;
  const data = new Uint8Array(count * 3);
  const r = Math.round(255 * finish[0]),
    m = Math.round(255 * finish[1]),
    g = Math.round(255 * finish[2]);
  for (let i = 0; i < data.length; i += 3) {
    data[i] = r;
    data[i + 1] = m;
    data[i + 2] = g;
  }
  geometry.setAttribute("surface", new T.BufferAttribute(data, 3, true));
}

// Anchor the microstructure to the model, so the grain follows a part
// through separation, rotation, inspection and high resolution export.
const grains = `
varying vec3 workshopPosition;
float fleck(vec3 p) {
  vec3 q=fract(floor(p)*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z)-0.5;
}
float grain(vec3 p) {
  float fade=1.0-smoothstep(.75,3.1,length(fwidth(p)));
  return (.55*fleck(p)+.45*fleck(p.yzx*1.59+vec3(.131,.257,.463)))*fade;
}
`;
function detail(
  mat: T.MeshStandardMaterial,
  layer: "paint" | "hardware" | "rubber",
  scale: number,
) {
  const packed = layer === "hardware";
  mat.customProgramCacheKey = () => layer + scale;
  mat.onBeforeCompile = (program) => {
    program.vertexShader =
      "varying vec3 workshopPosition;\n" +
      (packed ? "attribute vec3 surface; varying vec3 vSurface;\n" : "") +
      program.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
     workshopPosition=position*${scale.toFixed(2)};
     ${packed ? "vSurface=surface;" : ""}`,
      );
    program.fragmentShader =
      grains +
      (packed ? "varying vec3 vSurface;\n" : "") +
      program.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `
     #include <normal_fragment_maps>
     vec3 p=workshopPosition;
     float fine=grain(p*356.0);
     float medium=grain(p*128.0);
     float stipple=grain(p*53.0);
     float variation=.55*fine+.31*medium+.14*stipple;
     ${packed ? "roughnessFactor=vSurface.r;metalnessFactor=vSurface.g;" : ""}
     float relief=${packed ? "vSurface.b" : layer === "paint" ? "0.105" : "0.39"};
     roughnessFactor=clamp(roughnessFactor+variation*relief*.48,0.09,.98);
     diffuseColor.rgb*=1.0+variation*relief*.4;
     vec3 grit=vec3(variation,grain(p.yzx*166.0),grain(p.zxy*147.0));
     normal=normalize(normal+mat3(viewMatrix)*grit*relief*.38);
     ${
       layer === "paint"
         ? `
       // A fine metallic base under a smoother varnish. The footprint
       // suppresses subpixel glitter as the eye pulls back.
       float sparkle=pow(max(0.0,grain(p*815.0)*2.0),5.0);
       float grazing=1.0-abs(dot(normal,normalize(vViewPosition)));
       diffuseColor.rgb*=1.0+sparkle*.38-grazing*grazing*.15;
       roughnessFactor=max(.12,roughnessFactor-.048*sparkle);
     `
         : ""
     }
   `,
      );
  };
  return mat;
}
export function hardware(pump = false) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true });
  mat.name = pump ? "pump hardware" : "chassis hardware";
  return detail(mat, "hardware", pump ? 0.82 : 1.25);
}

const trim = {
  demister: [0x664531, 0.52, 0.35],
  enamel: [0x581525, 0.315, 0.41],
  steelWheel: [0x16191b, 0.42, 0.49],
  stepPlate: [0x212224, 0.68, 0.14],
  visor: [0x17151b, 0.148, 0.33],
  moulding: [0x544f47, 0.345, 0.44],
  edge: [0x23080c, 0.43, 0.19],
  black: [0x151616, 0.53, 0.08],
  rubber: [0x232326, 0.83, 0],
  tread: [0x232321, 0.74, 0],
  seal: [0x121415, 0.64, 0],
  charcoal: [0x343637, 0.38, 0.42],
  powder: [0x232628, 0.35, 0.32],
  glass: [0x102126, 0.116, 0],
  tint: [0x09161a, 0.135, 0],
  silver: [0xb3b2ac, 0.268, 0.88],
  chrome: [0xe8e9e6, 0.16, 0.98],
  alloy: [0xa09f9b, 0.29, 0.84],
  amber: [0xad4107, 0.21, 0.19],
  lamp: [0xb2c0c8, 0.275, 0.64],
  lens: [0xd9e5e8, 0.125, 0.08],
  ruby: [0xa10b06, 0.2, 0.24],
  gold: [0xb5a580, 0.39, 0.53],
  fabric: [0x343539, 0.9, 0],
} as const;
export type Trim = keyof typeof trim;
export function exterior(finish: Trim) {
  const [color, roughness, metalness] = trim[finish];
  const params = { color, roughness, metalness, side: T.DoubleSide };
  const mat =
    finish === "enamel"
      ? new T.MeshPhysicalMaterial({
          ...params,
          clearcoat: 0.86,
          clearcoatRoughness: 0.115,
          ior: 1.51,
        })
      : new T.MeshStandardMaterial(params);
  mat.name = finish;
  if (finish === "enamel") return detail(mat, "paint", 1.75);
  if (finish === "glass" || finish === "tint") mat.envMapIntensity = 0.4;
  if (finish === "rubber" || finish === "tread" || finish === "fabric")
    return detail(mat, "rubber", 1);
  if (
    finish === "visor" ||
    finish === "glass" ||
    finish === "tint" ||
    finish === "lens"
  ) {
    mat.transparent = true;
    mat.depthWrite = false;
    mat.forceSinglePass = true;
    mat.opacity =
      finish === "visor"
        ? 0.72
        : finish === "lens"
          ? 0.28
          : finish === "tint"
            ? 0.81
            : 0.59;
    mat.customProgramCacheKey = () => "glazing";
    mat.onBeforeCompile = (program) => {
      program.fragmentShader = program.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float incidence=clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0);
      float fresnel=pow(1.0-incidence,5.0);
      float through=pow(1.0-diffuseColor.a,1.0/max(incidence,.38));
      diffuseColor.a=1.0-through*(1.0-fresnel);
      // Preserve the reflected studio highlights over the dark interior.
      outgoingLight+=totalSpecular*(1.0/diffuseColor.a-1.0);
      #include <opaque_fragment>
    `,
      );
    };
  }
  return mat;
}
