import * as T from "three";
import { crankStation } from "./crankGeometry";
import {
  combustion,
  cycleAt,
  crankAngle,
  type EngineFrame,
} from "./engineCycle";

// A qualitative heat envelope, bounded by the moving crown and the head.
// These visual aids never enter the part picker or the ontology.
export function chambers(world: T.Object3D, meshes: T.Mesh[]) {
  const geometry = new T.SphereGeometry(1, 36, 22);
  const cells = meshes
    .filter((m) => /^piston[1-6]$/.test(m.name))
    .map((piston) => {
      const n = piston.userData.station as number;
      const position = crankStation(n, 0);
      const material = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { heat: { value: 0 }, age: { value: 0 } },
        vertexShader: `
        varying vec3 local;
        varying vec3 eye;
        void main(){
          local=position;
          eye=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
        fragmentShader: `
        varying vec3 local;
        varying vec3 eye;
        uniform float heat;
        uniform float age;
        void main(){
          float a=atan(local.z,local.x+0.0001);
          float r=length(local.xz);
          float folds=sin(7.*a-4.*r+age*4.)*.12+sin(13.*a+7.*local.y-age*8.)*.07;
          float core=1.-smoothstep(.04,.97,r*.52+abs(local.y)*.67+folds);
          float fade=smoothstep(0.,.7,abs(normalize(eye).z));
          vec3 amber=mix(vec3(1.,.19,.015),vec3(1.,.67,.07),core);
          vec3 hot=mix(amber,vec3(1.,.98,.73),smoothstep(.48,1.,heat*core));
          gl_FragColor=vec4(hot,fade*sqrt(heat)*(.4+.6*core));
        }`,
      });
      const gas = new T.Mesh(geometry, material);
      gas.name = "combustion" + n;
      gas.renderOrder = 1;
      world.add(gas);
      return { piston, gas, n, position };
    });
  return {
    set(t: number, frame: EngineFrame) {
      for (const { piston, gas, n, position } of cells) {
        const heat = combustion(t, n, frame.miss, frame.pump);
        gas.visible = heat > 0.001;
        if (!gas.visible) continue;
        // Follow the same independent translation as the exploded piston.
        const crown = position.p + piston.position.y + 0.378;
        const height = 2.06 - crankStation(n, crankAngle(t)).p - 0.378;
        const age = cycleAt(t, n) / 160;
        const radius = 0.29 + 0.17 * Math.min(1, age * 6);
        gas.position.set(
          (n - 3.5) * 1.12 + piston.position.x,
          crown + height * 0.48,
          piston.position.z,
        );
        gas.scale.set(radius, height * 0.58, radius);
        gas.material.uniforms.heat.value = heat * (0.64 + 0.36 * frame.load);
        gas.material.uniforms.age.value = age;
      }
    },
    dispose() {
      for (const { gas } of cells) {
        gas.removeFromParent();
        gas.material.dispose();
      }
      geometry.dispose();
    },
  };
}
