import * as T from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import {motionDetail} from "./motionDetail";
import {makeTruck, type Track} from "./model";
import {bodies, type BodyKey} from "./dimensions";
import {installed} from "./fitBody";
import {contactMap, studioEnvironment} from "./studio";
import {accessories, dimensions, wheelKit, type Piece} from "./buildGeometry";
import {stock, type Build, type Slot} from "./buildChoices";

export type Preview = {build:Build; compare:boolean; separation:number; travel:number[]};
type Mesh = Track["mesh"];
type Wheel = {mesh:Mesh; corner:number; travel:number; custom:boolean; tire:boolean};
const positions=[[-1,-1],[-1,1],[1,-1],[1,1]];
const dispose=(mesh:Mesh)=>{mesh.geometry.dispose(); mesh.material.dispose()};

// The truck batches repeated geometry by material. Split index lists once so
// that all four wheel ends and their springs can articulate independently.
function split(mesh:Mesh, axleOnly=false) {
  const src=mesh.geometry, pos=src.attributes.position;
  const indices:number[][]=[[],[],[],[]];
  for(let i=0;i<(src.index?.count??pos.count);i+=3) {
    const v=src.index?.getX(i)??i;
    const k=(pos.getX(v)>0?2:0)+(axleOnly||pos.getZ(v)<0?0:1);
    indices[k].push(v,src.index?.getX(i+1)??i+1,src.index?.getX(i+2)??i+2);
  }
  return indices.flatMap((list,corner)=>{
    if(!list.length)return [];
    const g=new T.BufferGeometry();
    for(const key in src.attributes)g.setAttribute(key,src.attributes[key]);
    g.setIndex(list);
    const item=new T.Mesh(g,mesh.material);
    item.name=mesh.name;
    item.userData={...mesh.userData};
    return [{mesh:item,corner}];
  });
}

export function buildStage(canvas:HTMLCanvasElement, key:BodyKey, pick:(slot:Slot,label:string)=>void, direction?:number[], remember?:(view:number[])=>void) {
  const body=bodies[key], baseline=dimensions(stock,body);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});
  const gl=renderer.getContext();
  const debug=gl.getExtension("WEBGL_debug_renderer_info");
  const software=!!debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const coarse=software?motionDetail():undefined;
  const density=Math.min(window.devicePixelRatio,software?1:1.65);
  renderer.setPixelRatio(density);
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=.94;
  const world=new T.Scene(),env=studioEnvironment();
  world.environment=env;
  world.environmentIntensity=.67;
  const light=new T.DirectionalLight(0xfff5eb,2.15);
  light.position.set(-4,8,3);
  const rim=new T.DirectionalLight(0xdce9ff,1.23);
  rim.position.set(4,2,-4);
  world.add(light,rim,new T.HemisphereLight(0xffffff,0x898f97,.21));
  const map=contactMap(),shadow=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.015;world.add(shadow);
  const camera=new T.OrthographicCamera(-3,3,2,-2,.02,100);
  const controls=new OrbitControls(camera,canvas);
  controls.target.set(.124,1.075,0);
  controls.enableDamping=!software;
  controls.dampingFactor=.156;
  controls.enablePan=false;
  controls.minZoom=.62;controls.maxZoom=4.8;
  controls.maxPolarAngle=Math.PI*.613;
  const front=direction?new T.Vector3().fromArray(direction).normalize():new T.Vector3(-.92,.213,1).normalize();
  camera.position.copy(controls.target).addScaledVector(front,18);
  controls.update();
  const shell:Mesh[]=[],wheels:Wheel[]=[],axles:{mesh:Mesh;corner:number}[]=[],springs:typeof axles=[];
  const stockParts:Partial<Record<Slot,Mesh[]>>={front:[],rear:[],side:[]};
  const group:Record<string,Slot>={"grille.bumper":"front","cabin.rearBumper":"rear","cabin.steps":"side","cabin.roof":"roof","cabin.arches":"tyre","grille.lights":"lights"};
  const truck=makeTruck(false,key);
  for(const [id,a] of truck)for(const track of a.tracks){
    const m=track.mesh;
    if(track.view==="detail"||!installed(track,body,false)||
       !["cabin","grille","bonnet","chassis","axles","brakes","wheels","exhaust","radiator","engine","tank","gearbox"].includes(id)){
      dispose(m);
      continue;
    }
    if(id==="wheels"){
      const tire=m.name==="tyre";
      for(const part of split(m)){
        wheels.push({...part,tire,custom:false,travel:tire?.633:m.name==="nuts"?.427:.228});
        part.mesh.userData.slot=tire?"tyre":"wheels";world.add(part.mesh);
      }
    }else if(id==="chassis"&&["springs","dampers"].includes(m.name)){
      for(const part of split(m)){
        part.mesh.geometry.computeBoundingBox();
        part.mesh.userData.slot="lift";
        springs.push(part);world.add(part.mesh);
      }
    }else if(id==="brakes"||id==="axles"){
      for(const part of split(m,true)){
        part.mesh.userData.slot="lift";
        axles.push(part);world.add(part.mesh);
      }
    }else{
      const slot=track.option==="carrier"?"rear":group[id+"."+m.name];
      if(slot){stockParts[slot]?.push(m);m.userData.slot=slot;}
      shell.push(m);world.add(m);
    }
  }
  let kit:Piece[]=[],custom:Wheel[]=[],old:Piece[]=[];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let plan:Preview={build:stock,compare:false,separation:0,travel:[0,0,0,0]};
  const home={...baseline,separation:0,travel:[0,0,0,0]};
  let from=home,now=home,to=home,changed=new Set<Slot>(),since=-1000;
  let first=true,frame=0,w=0,h=0,stack=false,paused=false;
  const queue=()=>{if(!frame&&!paused)frame=requestAnimationFrame(draw)};
  controls.addEventListener("change",queue);
  const observer=new ResizeObserver(queue);
  observer.observe(canvas);
  const replace=(next:Build)=>{
    changed=new Set((Object.keys(stock) as Slot[]).filter(k=>plan.build[k]!==next[k]));
    if(changed.has("front"))changed.add("lights");
    if(!changed.size)return;
    coarse?.dispose();
    // Height and offset use the fitted meshes without rebuilding the kit.
    if([...changed].every(k=>k==="lift"||k==="offset"))return;
    for(const item of old){world.remove(item.mesh);dispose(item.mesh)}
    old=[];
    for(const item of kit){
      if(changed.has(item.slot))old.push(item);
      else{world.remove(item.mesh);dispose(item.mesh)}
    }
    kit=accessories(next,body);
    for(const item of kit){
      item.mesh.userData.slot=item.slot;
      world.add(item.mesh);
    }
    if(["wheels","finish","rim","width","tread","tyre"].some(k=>changed.has(k as Slot))){
      for(const item of custom){
        world.remove(item.mesh);
        if(!item.corner)dispose(item.mesh);
      }
      custom=wheelKit(next,body).flatMap(t=>positions.map(([,s],corner)=>{
        const mesh=t.mesh.clone(),tire=t.mesh.name==="Tyre";
        mesh.rotation.y=s<0?Math.PI:0;
        mesh.userData.slot=tire?"tyre":"wheels";
        world.add(mesh);
        return {corner,mesh,tire,travel:t.travel.z,custom:true};
      }));
    }
  };

  function update(p:Preview){
    // Switching the split view changes the viewport, not the physical pose.
    if(!first&&plan.build===p.build&&plan.separation===p.separation&&p.travel.every((v,i)=>v===plan.travel[i])){
      plan=p;queue();return;
    }
    if(plan.build!==p.build)replace(p.build);
    to={...dimensions(p.build,body),separation:p.separation,travel:[...p.travel]};
    from=first?to:now;
    since=first?-1000:performance.now();
    plan=p;
    first=false;
    queue();
  }
  function pose(reference:boolean,progress:number){
    const b=reference?stock:plan.build;
    const d=reference?home:now;
    const raise=d.radius-baseline.radius+d.lift, amount=d.separation;
    for(const m of shell){
      m.position.set(0,raise,0);
    }
    for(const k of ["front","rear","side"] as const)for(const m of stockParts[k]!){
      m.visible=!b[k];
      if(!m.visible)continue;
      if(k==="side")m.position.y-=.235*amount;
      else m.position.x=amount*(k==="front"?-.452:.405);
    }
    for(const item of [...kit,...old]){
      const m=item.mesh,leaving=old.includes(item);
      m.visible=!reference && (!leaving||progress<1);
      if(!m.visible)continue;
      const fade=leaving?1-progress:changed.has(item.slot)?progress:1;
      m.position.copy(item.travel).multiplyScalar(amount+.39*(1-fade));
      m.position.y+=raise;
      m.material.transparent=fade<1;m.material.opacity=fade;
      m.material.depthWrite=fade>=.8;
    }
    const newTyre=!!(b.tyre||b.width||b.tread||b.rim);
    for(const item of [...wheels,...custom]){
      const {mesh,corner,custom:after,tire}=item;
      mesh.visible=after===(tire?newTyre:!!b.wheels);
      if(!mesh.visible)continue;
      const [end,side]=positions[corner];
      const z=(end<0?body.frontTrack:body.rearTrack)/2000;
      const dz=side*(d.outset+item.travel*amount);
      const y=d.radius+d.travel[corner];
      if(after){
        mesh.position.set(1.425*end,y,side*z+dz);
        const scale=tire?d.radius/to.radius:d.rim/to.rim;
        mesh.scale.set(scale,scale,d.width/to.width);
      }else mesh.position.set(0,y-baseline.radius,dz);
    }
    for(const {mesh,corner} of axles){
      const offset=(d.travel[corner]+d.travel[corner+1])/2;
      const width=(corner===0?body.frontTrack:body.rearTrack)/1000;
      const tilt=Math.atan2(d.travel[corner]-d.travel[corner+1],width);
      mesh.rotation.x=tilt;
      mesh.position.set(0,d.radius+offset-baseline.radius*Math.cos(tilt),-baseline.radius*Math.sin(tilt));
    }
    for(const {mesh,corner} of springs){
      const bounds=mesh.geometry.boundingBox!;
      const wheel=d.travel[corner]+d.radius-baseline.radius;
      const length=bounds.max.y-bounds.min.y;
      mesh.scale.y=1+(raise-wheel)/length;
      mesh.position.y=wheel+bounds.min.y*(1-mesh.scale.y);
    }
    shadow.material.opacity=amount>.1?.74:1;
  }
  let orbitStart=0;
  const origin=new T.Quaternion(),goal=new T.Quaternion();
  function orient(direction:number[]){
    origin.copy(camera.quaternion);
    const view=camera.clone();
    view.position.copy(controls.target).addScaledVector(new T.Vector3(...direction).normalize(),18);
    view.lookAt(controls.target);
    goal.copy(view.quaternion);
    orbitStart=performance.now();
    queue();
  }
  const cancelOrbit=()=>{orbitStart=0};
  controls.addEventListener("start",cancelOrbit);
  function draw(time:number){
    frame=0;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    if(w!==width||h!==height){w=width;h=height;renderer.setSize(w,h,false)}
    stack=w<715;
    const ww=plan.compare&&!stack?w/2:w,hh=plan.compare&&stack?h/2:h;
    const aspect=ww/hh;
    const easing=(t:number)=>reduced.matches?1:T.MathUtils.smootherstep(t,0,1);
    const p=easing((time-since)/460);
    const mix=(a:number,b:number)=>T.MathUtils.lerp(a,b,p);
    now={
      radius:mix(from.radius,to.radius),width:mix(from.width,to.width),rim:mix(from.rim,to.rim),
      outset:mix(from.outset,to.outset),lift:mix(from.lift,to.lift),separation:mix(from.separation,to.separation),
      travel:from.travel.map((v,i)=>mix(v,to.travel[i])),
    };
    if(orbitStart){
      const a=easing((time-orbitStart)/540);
      camera.quaternion.slerpQuaternions(origin,goal,a);
      camera.position.set(0,0,18).applyQuaternion(camera.quaternion).add(controls.target);
      if(a>=1)orbitStart=0;
    }
    const half=Math.max(1.727+now.separation*.431,(3.03+.655*now.separation)/aspect);
    Object.assign(camera,{left:-aspect*half,right:aspect*half,top:half,bottom:-half});
    camera.updateProjectionMatrix();
    controls.update();
    remember?.(camera.position.clone().sub(controls.target).normalize().toArray());
    const moving=p<1||!!orbitStart;
    const scale=moving&&software?Math.min(.64,density):density;
    if(renderer.getPixelRatio()!==scale)renderer.setPixelRatio(scale);
    renderer.setScissorTest(true);
    const render=(x:number,y:number,ref:boolean)=>{
      renderer.setViewport(x,y,ww,hh);
      renderer.setScissor(x,y,ww,hh);
      pose(ref,p);
      const drawScene=()=>renderer.render(world,camera);
      if(coarse&&moving)coarse.render(world,drawScene);
      else drawScene();
    };
    if(plan.compare)render(0,stack?hh:0,true);
    render(plan.compare&&!stack?ww:0,0,false);
    if(p<1||orbitStart)queue();
    else if(old.length){
      for(const item of old){world.remove(item.mesh);dispose(item.mesh)}
      old=[];
    }
  }
  let start=[0,0];
  function down(e:PointerEvent){start=[e.clientX,e.clientY]}
  function up(e:PointerEvent){
    if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
    const rect=canvas.getBoundingClientRect();
    let x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
    if(plan.compare){
      if(stack)y=2*y-1;else x=2*x-1;
      if(x<0||y<0)return;
    }
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),camera);
    const hit=ray.intersectObjects(world.children,false).find(({object})=>object.visible && object!==shadow);
    if(hit?.object.userData.slot)pick(hit.object.userData.slot,hit.object.name);
  }
  canvas.addEventListener("pointerdown",down);
  canvas.addEventListener("pointerup",up);
  queue();
  return {update,orient,align(direction:number[]){
    orbitStart=0;
    camera.position.copy(controls.target).addScaledVector(new T.Vector3().fromArray(direction),18);
    controls.update();queue();
  },pause(value:boolean){
    paused=value;
    if(paused){cancelAnimationFrame(frame);frame=0;}
    else queue();
  },dispose(){
    observer.disconnect();
    canvas.removeEventListener("pointerdown",down);
    canvas.removeEventListener("pointerup",up);
    controls.removeEventListener("change",queue);
    controls.removeEventListener("start",cancelOrbit);
    controls.dispose();
    cancelAnimationFrame(frame);
    world.traverse(m=>{if(m instanceof T.Mesh)dispose(m as Mesh)});
    coarse?.dispose();map.dispose();env.dispose();renderer.dispose();
  }};
}
