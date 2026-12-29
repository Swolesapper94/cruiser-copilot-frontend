import { accessories, dimensions } from "./buildGeometry";
import type { Build } from "./buildChoices";
import { stations, type BodyReference } from "./dimensions";
import { fitPipe } from "./fitBody";
import { contour, flareLip } from "./wheelOpening";

// Compare the circular tyre cross-section with the same tessellated lip
// as the coachwork. This is a side projection with the steering centred.
// Wheel travel is in mm. Positive travel moves the hub toward the body.
export function wheelReview(body:BodyReference,build:Build,travel:number[]){
  const d=dimensions(build,body);
  const stock=stations(body);
  const fit=fitPipe(body);
  const [rx,ry,depth]=flareLip;
  return ["Front RH","Front LH","Rear RH","Rear LH"].map((name,k)=>{
    const rear=k>1, side=rear?1:-1;
    const halfTrack=(rear?body.rearTrack:body.frontTrack)/2000;
    const hubY=stock.radius-d.lift+(travel[k]??0)/1000;
    let gap=Infinity;
    let last:[number,number]|undefined;
    for(let j=0;j<=76;j++){
      const u=-Math.cos(j*Math.PI/76);
      const [x,y]=fit(side*1.43+rx*u,0.59+ry*contour(u,rear),depth);
      const dx=x-side*stock.axle, dy=y-hubY;
      if(last){
        const [a,b]=last, vx=dx-a,vy=dy-b;
        const t=Math.max(0,Math.min(1,-(a*vx+b*vy)/(vx*vx+vy*vy||1)));
        gap=Math.min(gap,Math.hypot(a+t*vx,b+t*vy)-d.radius);
      }
      last=[dx,dy];
    }
    return {name,gap:Math.floor(gap*1000),outside:Math.ceil(1000*(halfTrack+d.outset+d.width/2-stock.halfWidth))};
  });
}

// Derive projections from the actual simplified accessory meshes. No supplier
// CAD or bolt-hole coordinates are assumed. Never use these to approve a quote.
export function accessoryReview(body:BodyReference,build:Build) {
  const ref=stations(body);
  const d=dimensions(build,body);
  const rise=d.radius-ref.radius+d.lift;
  const kit=accessories(build,body);
  let top=ref.height, front=ref.nose, rear=ref.tail, width=ref.halfWidth;
  for (const {mesh} of kit) {
    if(!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const {min,max}=mesh.geometry.boundingBox!;
    top=Math.max(top,max.y);
    front=Math.min(front,min.x);
    rear=Math.max(rear,max.x);
    width=Math.max(width,max.z,-min.z);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  return {
    height:Math.ceil((top+rise)*1000-0.0001),
    front:Math.ceil((ref.nose-front)*1000),
    rear:Math.ceil((rear-ref.tail)*1000),
    width:Math.ceil((width-ref.halfWidth)*1000),
  };
}
