import { Quaternion, Vector3, type Mesh } from "three";
import type { Route } from "./motion";

// Study coordinates are local to each assembly. All animations are functions
// of absolute player time, applied after reset and before exploded translation.
const xAxis = new Vector3(1,0,0);
const pivotRotation = new Quaternion();
const key = (value: string, names: string) => (" "+names+" ").includes(" "+value+" ");
export function differential(id: string, carrier: number) {
  const slip = id.endsWith("-left") ? -0.24 : id.endsWith("-right") ? 0.24 : 0;
  const delta = carrier * slip;
  return {
    carrier, left: carrier + delta, right: carrier - delta,
    pinion: -carrier * 46 / 12,
    spider: delta * 16 / 12,
  };
}
export const axleRoute = (a:string) => a === "frontAxle" || a === "rearDiff";
const moving = new Set(["frontAxle","rearDiff","knuckle","hub","frontRide","rearRide","damper",
  "frontProp","rearProp","rearFull","rearSemi","steerBox","steerPump","vacuum",
  "frontBrake","rearDisc","rearDrum"]);
export function runningPose(route:Route, mesh:Mesh) {
  const {assembly:a,id} = route;
  if(!moving.has(a)) return;
  const n=mesh.name, p=mesh.position, q=mesh.quaternion;
  if(!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const center=mesh.geometry.boundingBox!.getCenter(new Vector3());
  const side = Math.sign(center.x);
  const pivot = new Vector3();
  const period = Math.max(...route.paths.map(l=>l.length));
  function about(x:number,y:number,z:number) {
    pivot.set(x,y,z).applyQuaternion(q);
    p.x+=x-pivot.x; p.y+=y-pivot.y; p.z+=z-pivot.z;
  }
  return (t:number) => {
    const phase = 2*Math.PI*t / period;
    const turn = 1.68*t;
    const stroke = (1-Math.cos(phase))/2;
    switch(a) {
      case "frontAxle":
      case "rearDiff": {
        const front = a==="frontAxle";
        const state=differential(id,turn);
        if(key(n,"flange nut flangeNut pinion slinger deflector")) {
          mesh.rotation.z=state.pinion;
          about(0,-0.244,0);
        } else if(key(n,"leftGear left")) mesh.rotation.x=state.left;
        else if(key(n,"rightGear right")) mesh.rotation.x=state.right;
        else if(key(n,"sides axle")) mesh.rotation.x=(front?side>0:side<0)?state.left:state.right;
        else if(key(n,"spiders extra")){
          // Spin in the case frame before orbiting about the axle.
          if(n==="spiders") mesh.rotation.y=(front?-1:1)*state.spider;
          else mesh.rotation.z=(front?-1:1)*state.spider;
          q.premultiply(pivotRotation.setFromAxisAngle(xAxis,turn));
        } else if(key(n,"case ring ringBolts bolts pinShaft shaft cross spiderCross sideWashers pinWashers washers dog sleeve"))
          mesh.rotation.x=turn;
        if(id.endsWith("-locked") && key(n,"sleeve fork")) p.x-=0.072;
        break;
      }
      case "knuckle": {
        if(key(n,"ball wiper felt retainer top bottom")) break;
        const yaw=0.36*Math.sin(phase);
        const steer=key(n,"race clips")?0:key(n,"cage balls")?yaw/2:yaw;
        // A moving joint with the inner race held on the beam axis.
        mesh.rotation.set(key(n,"race clips cage balls bell")?turn:0,steer,0,"YXZ");
        about(-0.09,0,0);
        break;
      }
      case "hub":
        if(key(n,"disc barrel studs cap flange cone snap clutch dial seal inCup outCup"))mesh.rotation.x=turn;
        else if(key(n,"inner outer"))mesh.rotation.x=turn*0.5;
        break;
      case "frontRide":
      case "rearRide": {
        const rise=0.304*stroke;
        if(n==="coil"){
          const length=a==="frontRide"?1.888:1.805;
          mesh.scale.y=1-rise/length;
          p.y+=(length-0.602)*(1-mesh.scale.y);
        }
        if(key(n,"seat shock foot"))p.y+=rise;
        break;
      }
      case "damper":
        if(key(n,"shaft piston valves nut")) p.y-=0.35*stroke;
        break;
      case "frontProp":
      case "rearProp": mesh.rotation.x=turn; break;
      case "rearFull":
      case "rearSemi":
        if(/(Shaft|Gasket|Studs|Hub|Cones|Nuts|Cup|Grease|Drum|Lock|Deflector)$/.test(n))mesh.rotation.x=turn;
        break;
      case "steerBox": {
        const input=Math.sin(phase);
        if(key(n,"rotary worm"))mesh.rotation.x=input*3.3;
        if(key(n,"piston rings balls"))p.x+=0.093*input;
        if(key(n,"sector pitman")){mesh.rotation.y=-0.27*input;about(0.19,0,0.661)}
        break;
      }
      case "steerPump":
      case "vacuum": {
        const vacuum=a==="vacuum", y=vacuum?-0.114:0;
        if(!key(n,"drive gear key nut shaft rotor vanes blades"))break;
        mesh.rotation.x=turn;
        about(0,y,0);
        if(key(n,"vanes blades")){
          const at = Math.atan2(y-center.y,center.z);
          const radius = (u:number) => vacuum
            ? Math.sqrt(0.585**2-(y*Math.cos(u))**2)+y*Math.sin(u)
            : 0.509+0.038*Math.cos(2*u);
          const delta=radius(at+turn)-radius(at);
          p.y-=delta*Math.sin(at+turn);p.z+=delta*Math.cos(at+turn);
        }
        break;
      }
      case "frontBrake":
      case "rearDisc": {
        const release=0.048*(1-stroke);
        if(key(n,"inner wear in1 in2 piston"))p.x-=release;
        if(key(n,"outer out1 out2") || (a==="rearDisc" && n==="body"))p.x+=release;
        if(key(n,"shim shims"))p.x+=side*release;
        break;
      }
      case "rearDrum":
        if(key(n,"front rear")){
          mesh.rotation.x=(n==="front"?1:-1)*stroke*0.023;
          about(0,-0.924,0);
        }
        if(key(n,"cups pistons boots"))p.z+=Math.sign(center.z)*stroke*0.044;
        break;
    }
  };
}
