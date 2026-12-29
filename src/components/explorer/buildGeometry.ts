import * as T from "three";
import { machining, type Finish } from "./machining";
import { stations, type BodyReference } from "./dimensions";
import type { Build, Slot } from "./buildChoices";
import type { Track } from "./model";

const sides = [-1,1];
export function dimensions(b:Build, body:BodyReference){
  return {
    radius:b.tyre ? (29+2*b.tyre)*.0127 : body.diameter/2000,
    width:b.width ? [0,.265,.285,.315][b.width] : body.section/1000,
    rim:b.rim ? (14+b.rim)*.0127 : body.rim/2000,
    lift:b.lift ? (b.lift+1)*.0254 : 0,
    outset:[0,.012,.025,-.012][b.offset],
  };
}

export type Piece = Track & {slot:Slot};
export function accessories(b:Build, body:BodyReference){
  const {nose:n,bumper:r,height:h,halfWidth:w}=stations(body);
  const m=machining("build");
  const {box,put,tube,sleeve,fasteners,radial}=m;
  const result:Piece[]=[];
  function part(slot:Slot,name:string,x:number,y:number,z:number){
    m.group(name,y,x,z);
    result.push({...m.tracks.pop()!,slot});
  }
  const f=n-.075, tail=r+.011;
  if(b.front){
    for(const s of sides){
      box("steel",n+.052,.57,.442*s,.363,.126,.087);
      for(const x of [n+.073,n+.155])sleeve("polished",x,.57,.026,0,.117,"z",.442*s,6);
    }
    part("front","Chassis brackets",-.14,-.032,0);
    box("oxide",f,.634,0,.226,.219,1.086,.023);
    box("resin",f-.115,.639,0,.017,.112,.93);
    for(const k of sides) {
      put(new T.BoxGeometry(.218,.184,.442).rotateX(-k*.102).rotateY(.34*k),
        "oxide",f+.062,.666,k*.707);
      box("seal",f+.173,.71,.889*k,.258,.09,.066);
      box("steel",f-.06,.683,.663*k,.03,.085,.179);
      box("amber",f-.078,.682,.663*k,.015,.059,.148);
      for(const z of [.276,.438])
        sleeve("polished",f-.131,.642,.016,0,.013,"x",z*k,6);
    }
    part("front","Bumper and wings",-.392,0,0);
    if(b.front===2){
      for(const k of sides){
        tube("resin",.032,[[f,.718,k*.416],[f-.069,.891,k*.409],[f-.039,1.148,k*.379],[f-.03,1.194,k*.307],[f-.02,1.194,0]]);
        tube("oxide",.024,[[f-.045,1.074,k*.393],[f+.027,1.124,k*.744],[f+.096,1.064,k*.884],[f+.138,.816,k*.893],[f+.121,.739,k*.875]]);
        tube("oxide",.019,[[f-.047,.883,k*.411],[f+.126,.883,k*.881]]);
        box("resin",f-.061,.861,k*.414,.069,.189,.082,.023);
      }
      part("front","Centre hoop and lamp guards",-.401,.32,0);
    }
  }
  if(b.winch){
    sleeve("oxide",f-.031,.704,.086,0,.455,"z");
    for(let i=-10;i<=10;i++)sleeve("steel",f-.031,.704,.095,.082,.011,"z",i*.012);
    for(const s of sides)sleeve("resin",f-.031,.704,.118,0,.041,"z",.158*s);
    part("winch","Cable drum",-.618,.146,0);
    box("steel",f-.147,.636,0,.041,.092,.359,.016);
    box("resin",f-.17,.636,0,.011,.052,.267,.014);
    put(new T.TorusGeometry(.028,.009,8,24),"red",f-.211,.611,0);
    part("winch","Fairlead and hook",-.72,-.071,0);
  }
  if(b.rear){
    box("oxide",tail-.086,.571,0,.241,.177,1.781,.027);
    for(const k of sides){
      box("resin",tail-.209,.604,k*.862,.427,.125,.096);
      box("red",tail+.038,.581,k*.681,.018,.054,.163);
      for(const z of [.41,.463]) sleeve("polished",tail+.035,.55,.016,0,.025,"x",k*z,6);
    }
    box("steel",tail+.032,.51,0,.105,.102,.122);
    box("resin",tail+.089,.506,0,.015,.069,.082);
    part("rear","Rear bar and receiver",.291,0,0);
    for(const k of sides){
      if(b.rear===1 || (k<0 && b.rear===2))continue;
      sleeve("steel",tail,.752,.073,0,.223,"y",k*.747);
      sleeve("resin",tail,.853,.076,0,.025,"y",k*.747);
      box("oxide",tail+.034,.76,.415*k,.109,.083,.782);
      tube("oxide",.041,[[tail,.763,.717*k],[tail,1.116,.459*k],[tail,1.116,.309*k],[tail,.767,.084*k]]);
      part("rear",k>0?"Spare carrier hinge and arm":"Cargo hinge and arm",.447,.154,.248*k);
      if(k===1){
        const x=tail+.19;
        m.turn("seal",x,1.116,[[.195,-.093],[.279,-.133],[.344,-.123],[.381,-.09],[.381,.09],[.351,.131],[.263,.134],[.195,.092]],"x",.406,64);
        for(const band of [-1,0,1])radial(48,(c,s,a)=>put(new T.BoxGeometry(.073,.026,.042).rotateY(.197*band).rotateX(a),"resin",x+band*.071,1.116+.383*c,.406+.383*s),band*.061);
        for(const radius of [.241,.316])sleeve("resin",x+.133,1.116,radius,radius-.005,.007,"x",.406,54);
        sleeve("steel",x+.031,1.116,.207,.174,.204,"x",.406,44);
        sleeve("oxide",x+.092,1.116,.181,.048,.033,"x",.406,36);
        fasteners("x",x+.126,1.116,.406,.078,6,.015);
      }else{
        for(const z of [-.255,-.565]){
          box("coating",tail+.145,1.031,z,.19,.448,.288,.027);
          box("oxide",tail+.133,1.259,z,.092,.05,.172);
          for(const sign of sides)put(new T.BoxGeometry(.018,.384,.027).rotateX(sign*.61),"paint",tail+.245,1.031,z);
        }
        box("oxide",tail+.273,1.048,-.403,.036,.059,.669);
      }
      part("rear",k>0?"Rear spare":"Cargo cradle",.756,.178,.248*k);
    }
  }
  for(const k of sides){
    if(b.side===1 || b.side===2 || b.side===4){
      for(const x of [-.697,0,.658])box("oxide",x,.483,.714*k,.079,.055,.504);
      part("side","Sill brackets",0,-.092,.137*k);
      if(b.side===1 || b.side===4){
        tube("oxide",.032,[[-.919,.512,k*(w-.098)],[-.781,.487,k*(w+.051)],[0,.487,k*(w+.063)],[.732,.487,k*(w+.068)],[.897,.531,k*(w-.095)]]);
        if(b.side===4)tube("oxide",.034,[[.106,.49,k*(w+.059)],[.498,.485,k*(w+.169)],[.74,.49,k*(w+.135)],[.826,.497,k*(w+.032)]]);
        box("resin",-.01,.501,(w-.065)*k,1.806,.082,.083);
        for(let i=-4;i<=4;i++)
          box("steel",i*.178,.506,k*w,.039,.032,.131);
      }else{
        box("paint",-.021,.514,(w-.061)*k,1.833,.157,.128,.033);
        box("resin",-.021,.453,(w-.01)*k,1.824,.037,.064);
      }
      part("side",b.side!==2?"Slider rails":"Skirt panel",0,-.094,k*.372);
    }
    if(b.recovery){
      sleeve("red",n-.138,.517,.046,.025,.046,"z",k*.419);
      box("red",n-.048,.517,.419*k,.161,.061,.046);
      part("recovery","Recovery eye",-.421,-.243,.119*k);
    }
  }
  if(b.protection){
    for(const [i,x] of [-1.753,-.977,-.125].entries()){
      put(new T.BoxGeometry(.702,.036,.812).rotateZ(i===0?-.211:0),"steel",x,.359,0);
      for(const z of [-.334,.334])for(const dx of [-.22,.22])
        sleeve("oxide",x+dx,.331-(i===0?.211*dx:0),.021,0,.028,"y",z,6);
      part("protection","Underbody plate "+(i+1),-.09*(2-i),-.317,0);
    }
  }
  if(b.roof){
    for(const x of [-.131,.811,1.831]){
      for(const k of sides){
        box("resin",x,h-.011,k*.721,.134,.149,.065);
        box("steel",x,h+.053,k*.721,.122,.04,.099);
        sleeve("steel",x,h-.019,.016,0,.076,"z",.721*k,6);
      }
      part("roof","Gutter mounts",0,.124,0);
      box("oxide",x,h+.074,0,.075,.053,1.599);
      part("roof","Crossbar",0,.251,0);
    }
    if(b.roof>=2){
      for(const s of sides)box("resin",.852,h+.128,s*.736,2.452,.075,.054);
      for(let j=0;j<13;j++)box("oxide",-.316+.194*j,h+.113,0,.123,.044,1.466);
      part("roof","Slatted platform",0,.378,0);
      if(b.roof===3){
        for(const k of sides){
          tube("resin",.021,[[-.336,h+.268,0],[-.323,h+.268,k*.679],[-.232,h+.268,k*.734],[.879,h+.268,k*.735],[1.954,h+.268,k*.734],[2.021,h+.268,k*.686],[2.033,h+.268,0]]);
          for(let j=0;j<6;j++)box("oxide",-.273+j*.447,h+.202,.735*k,.033,.135,.033);
        }
        part("roof","Basket rim",0,.539,0);
      }
    }
  }
  if(b.tent){
    box("resin",.865,h+.206,0,2.222,.116,1.327,.047);
    box("sand",.865,h+.277,0,2.193,.057,1.278,.021);
    part("tent","Tent base",0,.504,0);
    box("oxide",.865,h+.342,0,2.23,.123,1.313,.051);
    for(const k of sides)for(const x of [.123,1.607])box("steel",x,h+.281,k*.662,.049,.117,.021);
    part("tent","Hard shell",0,.723,0);
  }
  if(b.awning){
    sleeve("sand",.838,h+.141,.079,0,2.472,"x",.851);
    for(const x of [-.374,.123,.921,1.654,2.056])sleeve("seal",x,h+.141,.083,.074,.052,"x",.851);
    part("awning","Side awning",0,.365,.367);
  }
  if(b.snorkel){
    tube("resin",.057,[[-1.302,.966,w-.14],[-1.272,1.069,w-.034],[-.886,1.153,w-.046],[-.675,1.369,w-.099],[-.446,h-.091,w-.187],[-.423,h+.025,w-.184]]);
    for(const y of [1.254,1.544])box("oxide",y-2.011,y,w-.17,.052,.044,.145);
    part("snorkel","Raised intake duct",0,.125,.326);
    box("resin",-.484,h+.06,w-.186,.227,.13,.156,.035);
    for(let i=-2;i<3;i++)box("steel",-.598,h+.062+i*.019,w-.186,.011,.004,.098);
    part("snorkel","Intake grille",-.069,.31,.326);
  }
  if(b.lights){
    const x=b.front?f-.135:n-.097;
    if(b.lights===1)for(const k of sides){
      sleeve("oxide",x,.817,.112,0,.085,"x",.242*k,36);
      sleeve("chrome",x-.044,.817,.103,.092,.012,"x",.242*k);
      sleeve("glass",x-.051,.817,.091,0,.014,"x",.242*k);
      box("steel",x+.01,.719,.242*k,.049,.084,.04);
    }
    else{
      box("resin",x,.762,0,.085,.082,.733);
      for(let i=-10;i<=10;i++)box("ice",x-.044,.762,.032*i,.013,.042,.025);
    }
    part("lights","Auxiliary lamps",-.664,.211,0);
  }
  return result;
}

// One reusable local wheel with outboard face at positive Z. Keep the tyre,
// rim and fasteners separate for offset, articulation and exploded inspection.
export function wheelKit(b:Build,body:BodyReference){
  const {width,radius:r,rim:a}=dimensions(b,body);
  const {tracks,group,turn,radial,put,sleeve,plate,hole}=machining("wheels");
  const v=width/2, z=v*.84;
  const finish:Finish=(["steel","oxide","copper","paint"] as const)[b.finish];
  if(b.tyre || b.width || b.tread || b.rim){
    const tread=b.tread, depth=[.006,.012,.018][tread], outer=r-depth;
    turn("seal",0,0,[[a-.008,-z],[a+.031,-v],[r-.062,-v],[outer,-v*.8],[outer,v*.8],[r-.062,v],[a+.031,v],[a-.008,z]],"z",0,64);
    for(const edge of [a+.026,r-.054])sleeve("resin",0,0,edge,edge-.006,.004,"z",v,60);
    const count=[52,40,32][tread];
    for(let i=-2;i<=2;i++)radial(count,(c,s,angle)=>{
      const geo=new T.BoxGeometry(depth+.005,(tread===2?4.5:5.4)*r/count,v*.343)
        .rotateX((i%2===0?1:-1)*(.12+tread*.129)).rotateZ(angle);
      put(geo,"resin",c*(r-depth*.53),s*(r-depth*.53),i*v*.351);
    },i%2===0?0:Math.PI/count);
    group("Tyre",0,0,.633);
  }
  if(b.wheels){
    sleeve(finish,0,0,a+.006,a-.021,z*2,"z",0,64);
    sleeve("chrome",0,0,a+.009,a-.004,.014,"z",z,64);
    sleeve(finish,0,0,.098,.042,.051,"z",z-.047);
    if(b.wheels===2){
      const blank=new T.Shape();
      blank.absarc(0,0,a-.012,0,Math.PI*2,false);
      hole(blank,0,0,.051);
      radial(12,(c,s)=>hole(blank,c*a*.702,s*a*.702,a*.122));
      plate(blank,finish,0,0,z-.049,.018,"z",.002);
    }else{
      radial(b.wheels===3?6:8,(c,s,angle)=>{
        for(const sign of b.wheels===3?sides:[0]){
          const ang=angle+sign*.14;
          put(new T.BoxGeometry(a-.076,sign?.023:.043,.034).rotateY(-.191).rotateZ(ang),
            finish,Math.cos(ang)*(.04+a/2),Math.sin(ang)*(.04+a/2),z-.027);
        }
      });
    }
    sleeve("oxide",0,0,.055,0,.042,"z",z-.006);
    sleeve("polished",0,0,.039,0,.012,"z",z+.019);
    group("Rim and centre cap",0,0,.228);
    radial(6,(c,s)=>sleeve("polished",.071*c,.071*s,.013,0,.048,"z",z,6));
    group("Wheel nuts",0,0,.427);
  }
  return tracks;
}
