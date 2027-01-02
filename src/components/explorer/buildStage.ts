import * as T from "three";
import { installed } from "./fitBody";
import type { Track } from "./model";
import type { BodyReference } from "./dimensions";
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

// The preview borrows the fitted shell, paint and open panels. Only split
// running gear and added accessories belong to this layer. Restore the base
// pose after each draw/pick so inspection and measurement use stock geometry.
export function buildLayer(world:T.Scene, tracks:Track[], body:BodyReference, queue:()=>void, touring:boolean) {
  const baseline=dimensions(stock,body);
  const originals:Mesh[]=[];
  const slots=new Map<Mesh,Slot>();
  const shell:Mesh[]=[],wheels:Wheel[]=[],axles:{mesh:Mesh;corner:number}[]=[],springs:typeof axles=[];
  const stockParts:Partial<Record<Slot,Mesh[]>>={front:[],rear:[],side:[]};
  const group:Record<string,Slot>={"grille.bumper":"front","cabin.rearBumper":"rear","cabin.steps":"side","cabin.roof":"roof","cabin.arches":"tyre","grille.lights":"lights"};
  for(const track of tracks){
    const m=track.mesh,id=m.userData.assembly;
    if(track.view==="detail" || (id==="wheels" && !installed(track,body,touring)))continue;
    if(id==="wheels" || id==="brakes" || id==="axles" ||
        (id==="chassis"&&["springs","dampers"].includes(m.name))) originals.push(m);
    if(id==="wheels"){
      slots.set(m,m.name==="tyre"?"tyre":"wheels");
      const tire=m.name==="tyre";
      for(const part of split(m)){
        wheels.push({...part,tire,custom:false,travel:tire?.633:m.name==="nuts"?.427:.228});
        part.mesh.userData.slot=tire?"tyre":"wheels";part.mesh.visible=false;world.add(part.mesh);
      }
    }else if(id==="chassis"&&["springs","dampers"].includes(m.name)){
      for(const part of split(m)){
        part.mesh.geometry.computeBoundingBox();
        part.mesh.userData.slot="lift";
        springs.push(part);part.mesh.visible=false;world.add(part.mesh);
      }
    }else if(id==="brakes"||id==="axles"){
      for(const part of split(m,true)){
        part.mesh.userData.slot="lift";
        axles.push(part);part.mesh.visible=false;world.add(part.mesh);
      }
    }else{
      const slot=track.option==="carrier"?"rear":group[id+"."+m.name];
      if(slot){stockParts[slot]?.push(m);slots.set(m,slot);}
      shell.push(m);
    }
  }
  let kit:Piece[]=[],custom:Wheel[]=[],old:Piece[]=[];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let plan:Preview={build:stock,compare:false,separation:0,travel:[0,0,0,0]};
  const home={...baseline,separation:0,travel:[0,0,0,0]};
  let from=home,now=home,to=home,changed=new Set<Slot>(),since=-1000;
  let first=true;
  const replace=(next:Build)=>{
    changed=new Set((Object.keys(stock) as Slot[]).filter(k=>plan.build[k]!==next[k]));
    if(changed.has("front"))changed.add("lights");
    if(!changed.size)return;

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
      item.mesh.visible=false;world.add(item.mesh);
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
        mesh.visible=false;world.add(mesh);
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
  function pose(progress:number){
    const b=plan.build;
    const d=now;
    const raise=d.radius-baseline.radius+d.lift, amount=d.separation;
    for(const m of shell){
      if(m.visible)m.position.y+=raise;
    }
    for(const k of ["front","rear","side"] as const)for(const m of stockParts[k]!){
      m.visible=m.visible&&!b[k];
      if(!m.visible)continue;
      if(k==="side")m.position.y-=.235*amount;
      else m.position.x=amount*(k==="front"?-.452:.405);
    }
    for(const item of [...kit,...old]){
      const m=item.mesh,leaving=old.includes(item);
      m.visible=!leaving||progress<1;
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

  }

  let progress=1;
  function advance(time:number){
    const easing=(t:number)=>reduced.matches?1:T.MathUtils.smootherstep(t,0,1);
    const p=easing((time-since)/460);
    const mix=(a:number,b:number)=>T.MathUtils.lerp(a,b,p);
    now={
      radius:mix(from.radius,to.radius),width:mix(from.width,to.width),rim:mix(from.rim,to.rim),
      outset:mix(from.outset,to.outset),lift:mix(from.lift,to.lift),separation:mix(from.separation,to.separation),
      travel:from.travel.map((v,i)=>mix(v,to.travel[i])),
    };
    progress=p;
    if(p<1)queue();
    else if(old.length){
      for(const item of old){world.remove(item.mesh);dispose(item.mesh)}
      old=[];
    }
    return p<1;
  }

  function withBuild<T>(render:(targets:Mesh[])=>T):T{
    const state=shell.filter(m=>m.visible).map(m=>({m,x:m.position.x,y:m.position.y}));
    const hidden=originals.filter(m=>m.visible);
    for(const m of hidden)m.visible=false;
    const added=[...wheels,...axles,...springs,...custom,...kit,...old].map(p=>p.mesh);
    try{
      for(const m of added)m.visible=true;
      pose(progress);
      return render(added.filter(m=>m.visible));
    }finally{
      for(const {m,x,y} of state){m.visible=true;m.position.x=x;m.position.y=y}
      for(const m of hidden)m.visible=true;
      for(const m of added)m.visible=false;
    }
  }
  return {update,advance,withBuild,touring,
    settle(){since=-1000;advance(performance.now())},
    footprint:()=>({width:now.width, outset:now.outset}),
    moving:()=>!reduced.matches && performance.now()-since<460,
    modified:()=>plan.compare || !!plan.separation || plan.travel.some(Boolean) ||
      Object.values(plan.build).some(Boolean) || old.length>0 || now.lift!==to.lift || now.radius!==to.radius,
    slot:(m:Mesh):Slot|undefined=>slots.get(m)??m.userData.slot,
    dispose(){
      for(const {mesh} of [...wheels,...axles,...springs]){world.remove(mesh);mesh.geometry.dispose()}
      for(const {mesh} of [...kit,...old]){world.remove(mesh);dispose(mesh)}
      for(const {mesh,corner} of custom){world.remove(mesh);if(!corner)dispose(mesh)}
    }
  };
}
