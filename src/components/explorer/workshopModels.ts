import * as T from "three";
import { machining, tau } from "./machining";
import type { Track } from "./model";
import type { Part } from "./parts";

const signs = [-1, 1];
type V = [number, number, number];

// PR-2. Two perpendicular sets of ears share a trunnion cross. Bearings
// and clips depart radially, independently of the longitudinal separation.
function shaft(front: boolean) {
  const { tracks, sleeve, group, box, radial, put, turn, disc } =
    machining(front ? "frontProp" : "rearProp");
  const L = front ? 1.35 : 1.12;
  const r = front ? .136 : .161;
  const fork = (x: number, sign: number, vertical: boolean) => {
    for (const k of signs) {
      const y = vertical ? k*.186 : 0, z = vertical ? 0 : k*.186;
      sleeve("casting",x,y,.107,.067,.087,vertical?"y":"z",z);
      box("steel",x+sign*.128,y,z,.164,vertical?.088:.163,vertical?.163:.088,.022);
    }
    sleeve("steel",x+sign*.207,0,.216,.055,.067,"x");
  };
  for (const k of signs) {
    const x = k*L, key = k<0 ? "slip" : "fixed";
    fork(x,k,true);
    const flange=x+k*.257;
    sleeve("oxide",flange,0,.273,.091,.057,"x",0,44);
    sleeve("polished",flange+k*.031,0,.155,.099,.011,"x");
    group(key+"Flange",0,k*.87);
    radial(4,(c,s)=>{
      const y=.221*c,z=.221*s;
      sleeve("polished",flange,y,.024,0,.198,"x",z,12);
      sleeve("steel",flange+k*.101,y,.047,0,.04,"x",z,6);
      sleeve("brass",flange-k*.066,y,.04,.024,.039,"x",z,6);
    },Math.PI/4);
    group(key+"Bolts",0,k*1.22);
    for(const axis of ["y","z"]) sleeve("polished",x,0,.047,0,.397,axis);
    box("oxide",x,0,0,.142,.177,.177,.046);
    disc("steel",x,.077,.059,.047);
    group(key+"Spider",0,k*.48);
    sleeve("brass",x,.115,.029,0,.041,"y",0,6);
    disc("polished",x,.144,.016,.026);
    group(key+"Grease",.35,k*.26);
    for(const d of signs) for(const vertical of [true,false]){
      const axis = vertical?"y":"z";
      const y = vertical?d*.193:0, z = vertical?0:d*.193;
      sleeve("steel",x,y,.065,.049,.088,axis,z);
      sleeve("polished",x,y*1.216,.065,0,.012,axis,z);
      sleeve("seal",x,y*.796,.068,.046,.013,axis,z);
      radial(14,(c,s)=>{
        sleeve("polished",x+.051*c,y+(vertical?0:.051*s),.008,0,.056,axis,z+(vertical?.051*s:0),6);
      });
      group(key+"Cups",vertical?d*.25:0,k*.48,vertical?0:d*.25);
      turn("brass",x,y*1.295,[[.053,-.006],[.075,-.006],[.075,.006],[.053,.006]],axis,z*1.295,32,.26,tau-.52);
      group(key+"Rings",vertical?d*.42:0,k*.48,vertical?0:d*.42);
    }
  }
  fork(-L,1,false);
  sleeve("steel",-L+.388,0,.122,.084,.325,"x");
  for(const n of [.285,.51]) sleeve("polished",-L+n,0,.132,.088,.026,"x");
  group("sleeve",0,-.13);
  disc("brass",-L+.36,.14,.027,.048,0,6);
  disc("polished",-L+.36,.17,.016,.025);
  group("nipple",.31,-.13);
  sleeve("oxide",-L+.59,0,.15,.125,.214,"x");
  sleeve("seal",-L+.705,0,.139,.084,.035,"x");
  group("cover",-.42,-.08);
  sleeve("polished",-L+.726,0,.076,0,.75,"x");
  radial(18,(c,s,a)=>put(new T.BoxGeometry(.64,.011,.014).rotateX(a),
    "steel",-L+.7,.079*c,.079*s));
  group("spline",0,.325);
  const start = -L+1.077, end = L-.23;
  sleeve("oxide",(start+end)/2,0,r,r-.018,end-start,"x",0,44);
  for (const x of [start,end]) {
    sleeve("steel",x,0,r+.006,.063,.052,"x");
    sleeve("casting",x+(x===start?.035:-.035),0,r+.005,r-.018,.012,"x");
  }
  fork(L,-1,false);
  group("tube",0,.15);
  return tracks;
}

// SA-78 and SA-84. LH and RH are distinct identities, even in isolation.
// Mirroring by rotation preserves the winding of the turned bearing races.
function wheelEnds(full: boolean) {
  const m=machining(full?"rearFull":"rearSemi");
  const {tracks,group,radial,sleeve,turn,rollers,fasteners}=m;
  for (const k of signs) {
    const start=tracks.length, side=k<0?"left":"right";
    const end=(key:string,x:number,y=0,z=0)=>group(side+key,y,k*x,z);
    const flange=full?1.58:1.22;
    sleeve("oxide",.462,0,.158,.094,.748,"x");
    sleeve("steel",.808,0,.285,.092,.076,"x");
    fasteners("x",.856,0,0,.245,6,.027);
    if(full) sleeve("polished",1.161,0,.131,.079,.677,"x");
    end("Housing",.02);
    sleeve("polished",flange/2+.022,0,.062,0,flange-.029,"x");
    radial(20,(c,s,a)=>m.put(new T.BoxGeometry(.206,.013,.011).rotateX(a),
      "steel",.128,.066*c,.066*s));
    sleeve("steel",flange,0,full?.221:.33,.019,.067,"x");
    sleeve("oxide",flange+.046,0,.124,0,.058,"x");
    sleeve("polished",flange+.078,0,.083,0,.009,"x");
    end("Shaft",full?1.27:.71,.66);
    sleeve("seal",full?.798:1.09,0,full?.092:.137,.061,.05,"x");
    sleeve("brass",full?.829:1.112,0,full?.08:.11,.072,.006,"x");
    end("Seal",.12,-.26);
    sleeve("copper",flange-.039,0,full?.214:.285,full?.153:.103,.009,"x");
    end("Gasket",full?1.24:.63);
    const face=full?1.306:flange;
    radial(6,(c,s)=>{
      const y=.283*c,z=.283*s;
      sleeve("steel",face+.065,y,.026,0,.195,"x",z,12);
      sleeve("oxide",face-.039,y,.043,0,.028,"x",z,6);
      for(let t=0;t<4;t++) sleeve("polished",face+.142-.009*t,y,.027,0,.004,"x",z,12);
    });
    end("Studs",full?.71:.79,.1,.37);
    if(full){
      turn("oxide",.874,0,[[.147,-.018],[.419,-.018],[.462,.014],[.462,.055],[.445,.055],[.445,.019],[.41,.004],[.147,.004]],"x",0,52);
      end("Back",.13);
      sleeve("seal",.95,0,.24,.129,.046,"x");
      sleeve("steel",.943,0,.223,.211,.048,"x");
      end("Grease",.27);
      rollers(1.028,0,0,.2,"x",1);
      end("Inner",.399);
      sleeve("polished",1.049,0,.232,.199,.106,"x");
      end("InnerCup",.536);
      turn("casting",1.204,0,[[.234,-.22],[.282,-.22],[.282,-.169],[.25,-.12],[.25,.062],[.357,.071],[.357,.13],[.238,.13],[.221,.329],[.171,.329],[.171,.223],[.228,.204],[.228,.124],[.175,.119],[.175,-.092],[.234,-.092]],"x",0,52);
      sleeve("polished",1.344,0,.342,.234,.017,"x");
      radial(6,(c,s)=>sleeve("steel",1.584,.181*c,.017,0,.168,"x",.181*s,10));
      end("Hub",.659);
      sleeve("polished",1.37,0,.226,.198,.094,"x");
      end("OuterCup",.805);
      rollers(1.381,0,0,.2,"x",-1);
      end("Outer",.934);
      sleeve("steel",1.466,0,.179,.13,.063,"x",0,8);
      end("Nut",1.04);
      sleeve("brass",1.51,0,.186,.128,.019,"x");
      fasteners("x",1.529,0,0,.153,2,.013);
      end("Plate",1.14);
      radial(6,(c,s)=>turn("steel",1.625,.181*c,[[.018,-.025],[.024,-.025],[.035,.019],[.018,.019]],"x",.181*s,16));
      end("Cones",1.56,.66);
      radial(6,(c,s)=>{
        sleeve("polished",1.65,.181*c,.039,.018,.01,"x",.181*s,16);
        sleeve("brass",1.679,.181*c,.036,.017,.046,"x",.181*s,6);
      });
      end("Nuts",1.68,.66);
    }else{
      sleeve("casting",.913,0,.153,.132,.177,"x");
      rollers(.922,0,0,.13,"x");
      end("Bearing",.308);
      turn("steel",.066,0,[[.053,-.014],[.105,-.014],[.105,.014],[.053,.014]],"x",0,32,.72,tau-1.44);
      end("Lock",.48,.36);
      turn("oxide",1.156,0,[[.103,0],[.27,0],[.285,-.05],[.301,-.05],[.287,.014],[.103,.014]],"x");
      end("Deflector",.47);
      turn("casting",1.21,0,[[.124,.052],[.364,.052],[.392,.017],[.476,.017],[.476,-.255],[.513,-.255],[.513,.022],[.383,.091],[.124,.091]],"x",0,58);
      for(let i=0;i<4;i++) sleeve("steel",1.152-i*.047,0,.531,.508,.013,"x");
      end("Drum",1.215);
    }
    if(k<0) for(const t of tracks.slice(start)) t.mesh.geometry.rotateY(Math.PI);
  }
  return tracks;
}
function supports(){
  const {tracks,box,sleeve,group,put,disc}=machining("supports");
  for(const s of signs) {
    const id=s<0?"left":"right";
    box("casting",-.64,.31,s*.409,.41,.339,.065);
    box("steel",-.64,.204,s*.579,.361,.047,.413);
    for(const k of signs){
      put(new T.BoxGeometry(.039,.083,.366).rotateX(s*.58),"steel",-.64+k*.116,.312,s*.583);
      for(const y of [.206,.426])
        sleeve("polished",-.64+k*.15,y,.036,0,.129,"z",s*.405,6);
    }
    group(id,.39,0,.09*s);
    for(const y of [-.119,.158])box("steel",-.64,y,s*.615,.335,.04,.286);
    for(let i=0;i<3;i++)box("seal",-.64,-.06+.08*i,s*.615,.323-.022*i,.089,.263,.026);
    sleeve("brass",-.64,.035,.049,.026,.295,"y",.615*s);
    group(id+"Pad",.01,0,.142*s);
  }
  for(const s of signs){
    box("oxide",-.64,-.163,s*.702,.38,.047,.49);
    box("steel",-.64,-.276,s*.916,.394,.264,.067);
  }
  group("feet",-.31);
  box("steel",.79,.024,0,.313,.046,.586);
  for(const s of signs)box("seal",.79,-.074,s*.147,.258,.157,.224,.026);
  box("casting",.79,-.162,0,.315,.033,.671);
  group("rear",.35,.19);
  box("oxide",.79,-.274,0,.291,.167,1.87);
  for(const s of signs)box("steel",.79,-.182,.856*s,.406,.047,.262);
  group("beam",-.24,.19);
  for(const s of signs) for(const x of [-.64,.79]){
    const z=s*(x<0?.615:.212);
    sleeve("polished",x,.023,.023,0,.515,"y",z);
    disc("brass",x,.274,.054,.046,z,6);
    disc("steel",x,-.228,.047,.047,z,6);
  }
  group("bolts",.8);
  return tracks;
}

function airBox(){
  const {tracks,box,sleeve,group,put,radial,turn,tube}=machining("airBox");
  tube("oxide",.144,[[-.41,-.044,0],[-.794,-.044,0],[-1.067,.058,.184],[-1.25,.075,.29]]);
  for(let i=0;i<4;i++)sleeve("seal",-.579-.04*i,-.044,.157,.14,.017,"x");
  group("inlet",0,-.442);
  turn("paint",0,0,[[.118,-.346],[.47,-.346],[.502,-.31],[.502,.313],[.52,.313],[.52,.345],[.483,.345],[.483,-.304],[.118,-.304]],"y",0,60);
  for(const y of [-.206,.218])sleeve("oxide",0,y,.516,.497,.023,"y");
  group("body",-.17);
  sleeve("ivory",0,0,.336,.295,.495,"y",0,48);
  radial(64,(c,s,a)=>put(new T.BoxGeometry(.083,.495,.022).rotateY(-a),"sand",.365*c,0,.365*s));
  group("filter",.499);
  for(let i=0;i<=10;i++)sleeve("steel",0,.225-.045*i,.293,.279,.013,"y");
  radial(20,(c,s)=>box("steel",.281*c,0,.281*s,.014,.469,.014));
  group("core",.41,.809,.2);
  for(const k of signs){
    sleeve("seal",0,k*.268,.424,.274,.043,"y");
    sleeve("orange",0,k*.292,.399,.33,.011,"y");
    group("seals",.488+k*.096);
  }
  turn("paint",0,.362,[[.141,.093],[.293,.093],[.485,.019],[.522,.019],[.522,-.019],[.48,-.019],[.284,.066],[.141,.066]],"y",0,64);
  sleeve("steel",0,.49,.151,.137,.102,"y");
  group("cover",.964);
  radial(4,(c,s)=>{
    box("steel",.515*c,.299,.515*s,.063,.157,.066);
    box("brass",.532*c,.381,.532*s,.054,.025,.048);
    group("clips",.53,.212*c,.212*s);
  },.72);
  tube("seal",.139,[[0,.516,0],[.079,.727,0],[.363,.785,0],[.835,.785,0],[1.076,.661,-.06],[1.182,.38,-.107]]);
  for(let i=0;i<11;i++)sleeve("oxide",.344+.043*i,.785,.152,.139,.024,"x");
  group("hose",.939,.477);
  for(const [x,y,z] of [[0,.545,0],[1.162,.431,-.101]]){
    sleeve("steel",x,y,.158,.143,.046,"y",z);
    box("polished",x,y,z+.16,.076,.049,.035);
  }
  group("bands",.982,.477,.372);
  return tracks;
}

function cooler(){
  const {tracks,box,sleeve,group,tube}=machining("atCooler");
  for(const s of signs)box("oxide",-1.168,s*.29,0,.142,.11,1.202);
  for(let i=0;i<27;i++)box("steel",-1.168,0,-.548+.042*i,.079,.526,.012);
  for(let i=0;i<6;i++)box("casting",-1.12,-.213+i*.085,0,.028,.028,1.143);
  group("unit",0,-.363);
  for(const k of signs){
    const z=k*.078;
    tube(k<0?"steel":"brass",.031,[[-.53,.117,z],[-.307,.108,z],[-.095,-.104,z],[.388,-.143,z],[.84,-.143,z],[1.019,-.067,k*.164],[1.068,.206,k*.18]]);
    for(const x of [-.514,-.459])sleeve("polished",x,.116,.043,.024,.018,"x",z);
    group(k<0?"lineA":"lineB",.106*k,0,k*.221);
  }
  for(const k of signs){
    tube("seal",.048,[[-1.095,.278*k,.438*k],[-.936,.272*k,.433*k],[-.81,.142,k*.139],[-.53,.117,.078*k]]);
    sleeve("polished",-.579,.118,.058,.047,.047,"x",k*.08);
    sleeve("brass",-1.064,.279*k,.064,.042,.059,"x",.434*k,6);
    group("hoses",.106*k,-.113,k*.221);
  }
  for(const k of signs){
    sleeve("brass",1.068,.219,.072,.034,.071,"y",.18*k,6);
    sleeve("steel",1.068,.284,.046,.026,.069,"y",.18*k,16);
  }
  group("ends",.355,.161);
  for(const y of [-.178,-.107])box("oxide",.493,y,0,.109,.028,.345);
  sleeve("polished",.493,-.133,.027,0,.158,"y",0,6);
  group("clamp",-.456);
  return tracks;
}

function column(){
  const {tracks,sleeve,box,group,radial,put,disc}=machining("column");
  sleeve("polished",-.528,0,.053,0,1.613,"x");
  for(const x of [-1.26,-1.14,-.526,-.432,.256])sleeve("steel",x,0,.074,.052,.048,"x");
  radial(16,(c,s)=>box("steel",-1.28,.054*c,.054*s,.171,.013,.014));
  group("shaft",0,-.38);
  sleeve("casting",-.931,0,.158,.113,.409,"x");
  sleeve("steel",-1.11,0,.198,.131,.082,"x");
  for(const k of signs)box("steel",-.741,0,k*.126,.262,.169,.05);
  group("upper",.41,-.175);
  sleeve("brass",-1.139,0,.126,.077,.098,"x");
  sleeve("polished",-1.2,0,.113,.06,.024,"x");
  group("bearing",.416,-.391);
  sleeve("steel",-.659,0,.041,0,.453,"z");
  for(const k of signs)sleeve("brass",-.659,0,.086,.042,.061,"z",k*.192,8);
  put(new T.BoxGeometry(.054,.38,.047).rotateZ(-.48),"oxide",-.737,-.152,.216);
  box("seal",-.819,-.312,.219,.109,.137,.08,.025);
  group("lever",-.383,0,.126);
  sleeve("oxide",-.213,0,.125,.081,.827,"x");
  for(const x of [-.571,.161])sleeve("steel",x,0,.157,.117,.064,"x");
  group("jacket",.404);
  box("casting",-.264,.152,0,.299,.064,.612);
  sleeve("steel",-.264,0,.169,.127,.182,"x");
  for(const k of signs)disc("polished",-.264,.192,.048,.045,.267*k,6);
  group("bracket",.774);
  sleeve("steel",-.378,0,.087,0,.202,"z",.207);
  sleeve("chrome",-.378,0,.094,.057,.027,"z",.321);
  box("seal",-.378,0,.323,.016,.082,.015);
  group("lock",.408,0,.508);
  for(const k of signs){
    sleeve("casting",.419+k*.125,0,.093,.047,.091,"x");
    for(const j of signs)box("steel",.419+k*.069,k<0?j*.074:0,k<0?0:j*.074,.169,.048,.048);
  }
  for(const a of ["y","z"])sleeve("brass",.419,0,.036,0,.229,a);
  group("joint",0,.136);
  box("oxide",.736,0,0,.041,.462,.43,.041);
  sleeve("steel",.76,0,.157,.079,.067,"x");
  group("cover",.447,.262);
  sleeve("seal",.827,0,.12,.051,.074,"x");
  group("seal",.419,.413);
  sleeve("polished",1.025,0,.049,0,.959,"x");
  sleeve("oxide",1.032,0,.071,.048,.477,"x");
  for(let i=0;i<11;i++)sleeve("seal",.881+.029*i,0,.089,.069,.014,"x");
  group("intermediate",0,.416);
  return tracks;
}

function hangers(){
  const {tracks,sleeve,box,group,tube,radial,turn,disc}=machining("exhaustMounts");
  for(const k of signs){
    sleeve("casting",-.859+k*.041,0,.257,.142,.059,"x",0,28);
    sleeve("steel",-.859+k*.131,0,.153,.139,.156,"x");
    group("flanges",0,k*.25);
  }
  sleeve("copper",-.859,0,.233,.141,.019,"x");
  group("gasket",0);
  radial(3,(c,s)=>{
    sleeve("polished",-.859,.204*c,.024,0,.236,"x",.204*s);
    for(const k of signs)sleeve("steel",-.859+k*.092,.204*c,.042,.021,.042,"x",.204*s,6);
  });
  group("bolts",0,-.611);
  turn("steel",.394,0,[[.318,-.057],[.347,-.057],[.347,.057],[.318,.057]],"x",0,40,.693,4.897);
  for(const k of signs)box("casting",.394,.227,.264*k,.14,.046,.176);
  group("strap",-.391);
  for(const k of signs){
    tube("steel",.026,[[.394,.227,.284*k],[.552,.25,.312*k],[.534,.407,.316*k],[.314,.431,.32*k]]);
    sleeve("brass",.314,.431,.042,0,.019,"x",k*.32);
  }
  group("rods",-.144);
  for(const k of signs){
    for(const y of [.431,.606])sleeve("seal",.394,y,.084,.032,.102,"x",k*.32);
    box("seal",.394,.518,.32*k,.097,.102,.139);
  }
  group("rubber",.157);
  for(const k of signs){
    box("oxide",.527,.681,.32*k,.069,.208,.142);
    box("steel",.423,.778,.32*k,.272,.042,.18);
    sleeve("polished",.394,.606,.029,0,.227,"x",.32*k);
    disc("brass",.348,.812,.037,.036,.32*k,6);
  }
  group("brackets",.407);
  return tracks;
}
function throttle(){
  const {tracks,box,group,tube,sleeve,path}=machining("throttle");
  box("seal",-1.05,-.377,.116,.208,.449,.057,.027);
  for(let i=-3;i<4;i++)box("oxide",-1.05,-.377+.051*i,.151,.185,.018,.017);
  group("pad",-.27,-.18,.175);
  tube("steel",.027,[[-1.05,-.377,.083],[-1.05,-.187,0],[-.903,.081,0],[-1.03,.306,0]]);
  sleeve("casting",-.903,.081,.057,.031,.239,"z");
  group("pivot",0,-.17);
  const route: V[]=[[-1.03,.306,0],[-.68,.306,0],[-.27,.27,-.14],[.23,.124,-.134],[.631,.249,0],[.96,.249,0]];
  tube("polished",.012,route);
  for(const [x,y] of [[-1.03,.306],[.96,.249]])sleeve("brass",x,y,.033,0,.071,"z");
  group("cable",.162);
  tube("seal",.033,route.slice(1,-1));
  sleeve("steel",-.69,.306,.049,.021,.105,"x");
  group("sheath",0,0,-.204);
  box("casting",.641,.154,0,.044,.328,.129);
  for(const x of [.58,.696])sleeve("steel",x,.248,.057,.021,.057,"x",0,6);
  group("nuts",-.227,0,.211);
  box("steel",.96,.051,0,.082,.435,.043);
  sleeve("oxide",.96,-.124,.083,.043,.128,"z");
  group("arm",0,.32);
  path("brass",.01,Array.from({length:101},(_,i)=>new T.Vector3(.641+.0032*i,.029+.047*Math.cos(i*tau/10),.047*Math.sin(i*tau/10))),112);
  group("spring",-.27,.16);
  return tracks;
}

function pipes(){
  const {tracks,group,box,sleeve,tube}=machining("brakePipes");
  for(const k of signs){
    sleeve("brass",-.782,.427,.046,.018,.096,"y",.354+.086*k,6);
    group("master",.163,0,.049*k);
    tube("steel",.016,[[-.782,.391,.354+.086*k],[-.806,.156,.354+.086*k],[-1.079,.109,.358+.086*k],[-1.184,.108,.521*k]]);
    sleeve("brass",-1.184,.108,.044,.017,.082,"z",.521*k,6);
    group("front",.093,-.238,.136*k);
    tube("seal",.026,[[-1.184,.108,.521*k],[-1.304,.027,.71*k],[-1.173,-.205,.759*k],[-1.013,-.17,.793*k]]);
    sleeve("steel",-1.013,-.17,.05,.028,.029,"z",.793*k);
    group("frontFlex",-.227,-.283,k*.236);
  }
  for(const k of signs){
    const z=.35+k*.043;
    tube("steel",.015,[[-.782,.312,z],[-.59,.128,z],[-.344,.096,z],[.56,.096,z],[.81,.172,z]]);
    sleeve("brass",.81,.172,.038,.017,.069,"x",z,6);
    group("trunk",.113,0,.103*k);
  }
  for(const x of [-.302,.114,.526]) {
    box("oxide",x,.112,.35,.061,.038,.192);
    sleeve("polished",x,.155,.024,0,.046,"y",.35,6);
  }
  group("clips",.396);
  tube("seal",.03,[[.81,.172,.351],[1.02,.244,.271],[1.076,.128,.054],[1.061,-.16,0]]);
  for(const [x,y,z] of [[.81,.172,.351],[1.061,-.16,0]])sleeve("brass",x,y,.046,.028,.075,"y",z,6);
  group("rearFlex",.18,.224);
  box("casting",1.061,-.214,0,.123,.096,.17);
  group("tee",-.121,.224);
  for(const k of signs){
    tube("steel",.02,[[1.061,-.214,k*.077],[1.061,-.214,k*.48],[1.118,-.149,k*.68],[1.168,-.113,k*.747]]);
    for(const [x,y,z] of [[1.061,-.214,.114],[1.168,-.113,.747]])sleeve("brass",x,y,.041,.019,.072,"z",k*z,6);
    group(k<0?"left":"right",-.153,.224,.305*k);
  }
  return tracks;
}

export const workshopBuilders = {
  frontProp: () => shaft(true), rearProp: () => shaft(false),
  rearFull: () => wheelEnds(true), rearSemi: () => wheelEnds(false),
  ventilation, damper, airBox, supports, column, throttle, atCooler:cooler, exhaustMounts:hangers, brakePipes:pipes,
};

// Compact installed landmarks. Close-ups above are built only on selection.
export function addWorkshop(a:Map<Part,{tracks:Track[];offset:T.Vector3}>){
  function mark(id:keyof typeof workshopBuilders, offset:V, draw:(m:ReturnType<typeof machining>)=>void){
    const m=machining(id);
    draw(m);
    for(const t of m.tracks)t.view="truck";
    a.set(id,{tracks:m.tracks,offset:new T.Vector3(...offset)});
  }
  for(const s of signs){
    mark(s<0?"frontProp":"rearProp",[.2*s,-.63,.27],({group,sleeve})=>{
      for(const x of [s<0?.252:.58,s*1.204]){
        sleeve("steel",x,Math.abs(x)>1?.426:.514,.075,.039,.053,"x",.08);
        group(s*x>1?(s<0?"slipFlange":"fixedFlange"):(s<0?"fixedFlange":"slipFlange"),0,.11*s);
      }
    });
  }
  for(const full of [true,false])mark(full?"rearFull":"rearSemi",[.5,-.54,0],({group,sleeve})=>{
    for(const s of signs){
      sleeve("steel",1.425,.409,.102,.049,.069,"z",.829*s);
      group((s<0?"left":"right")+(full?"Hub":"Shaft"),0,0,.26*s);
    }
  });
  mark("ventilation",[-.23,.85,.29],({group,tube})=>{
    tube("seal",.015,[[-1.244,1.095,.041],[-1.298,1.123,-.144],[-1.38,1.086,-.348]]);
    group("hose",.15);
  });
  mark("damper",[-.485,-.34,.721],({group,sleeve})=>{
    sleeve("steel",-1.253,.55,.046,.039,.056,"y",.652);
    group("reservoir",.21);
  });
  mark("airBox",[-.62,.59,-.74],({group,sleeve,tube})=>{
    sleeve("paint",-1.858,1.011,.134,0,.214,"y",-.64);
    group("body");
    sleeve("oxide",-1.858,1.133,.14,0,.044,"y",-.64);
    group("cover",.089);
    // The air cleaner feeds the axial compressor inlet, upstream of 17113.
    tube("seal",.054,[[-1.858,1.137,-.64],[-1.858,1.193,-.621],[-1.861,1.197,-.525],
      [-1.876,1.125,-.469],[-1.872,.998,-.466],[-1.813,.94,-.482],
      [-1.747,.935,-.523],[-1.686,.935,-.527]]);
    sleeve("seal",-1.702,.935,.082,.051,.054,"x",-.527);
    sleeve("steel",-1.705,.935,.085,.081,.014,"x",-.527);
    group("hose",.126);
  });
  mark("supports",[-.6,-.48,0],({group,box})=>{
    for(const s of signs){
      box("seal",-1.024,.661,s*.372,.192,.096,.134);
      group(s<0?"leftPad":"rightPad",0,0,s*.132);
    }
    box("steel",.14,.414,0,.112,.087,.928);
    group("beam",-.094);
  });
  mark("atCooler",[-.27,-.22,.717],({group,tube})=>{
    for(const s of signs){
      const z=.334+.023*s;
      tube("steel",.011,[[.02,.466,.18],[-.45,.471,z],[-1.808,.501,z],[-1.96,.747,z]]);
      group(s<0?"lineA":"lineB",.04*s);
    }
  });
  // Column and throttle use the same body stations as the pedals and
  // dashboard in model.ts. Their isolated builds stay here.
  mark("exhaustMounts",[.47,-.389,-.511],({group,sleeve})=>{
    for(const x of [.708,1.062])sleeve("steel",x,.41,.127,.12,.046,"x",-.358);
    group("strap",.097);
  });
  mark("brakePipes",[.399,-.505,.754],({group,tube})=>{
    tube("steel",.009,[[-.798,.961,.579],[-.44,.56,.42],[.007,.49,.42],[1.296,.491,.42]]);
    group("trunk",0,0,.156);
  });
}

function ventilation(){
  const {tracks,tube,sleeve,group,box}=machining("ventilation");
  tube("seal",.089,[[-1.269,-.31,.055],[-1.251,.005,.055],[-1.103,.216,.001],[-.648,.22,0]]);
  group("hose",0,-.336);
  sleeve("steel",-1.265,-.243,.098,.085,.049,"y",.055);
  sleeve("steel",-.779,.22,.098,.085,.049,"x");
  box("brass",-.779,.319,0,.047,.031,.075);
  group("clip",.296,-.336);
  tube("steel",.069,[[-.754,.22,0],[-.314,.217,0],[.223,-.063,-.048],[.67,-.083,-.107]]);
  for(const [x,y,z] of [[-.623,.22,0],[.498,-.081,-.09]])sleeve("brass",x,y,.079,.066,.021,"x",z);
  group("pipe");
  sleeve("oxide",-.283,.219,.09,.068,.063,"x");
  box("steel",-.283,.097,.062,.064,.157,.029);
  sleeve("polished",-.283,.036,.063,.026,.033,"z",.068);
  sleeve("steel",-.283,.036,.041,0,.097,"z",.137,6);
  group("stay",-.317,0,.161);
  tube("seal",.09,[[.556,-.087,-.098],[.917,-.085,-.105],[1.12,-.024,.072],[1.119,.334,.262]]);
  group("return",0,.364);
  sleeve("steel",.665,-.086,.099,.086,.046,"x",-.101);
  sleeve("steel",1.121,.28,.104,.084,.044,"y",.235);
  box("brass",.665,.012,-.095,.052,.038,.081);
  group("bands",.282,.364);
  return tracks;
}

// A generic educational section. Neither the valve tune nor the construction
// is assigned to either axle in the installed equipment profile.
function damper(){
  const {tracks,turn,sleeve,group,radial,hole,plate}=machining("damper");
  turn("paint",0,0,[[.235,-.811],[.269,-.811],[.269,.681],[.231,.681]],"y",0,50,1.13,4.45);
  sleeve("oxide",0,-.805,.267,0,.069);
  sleeve("steel",0,.672,.281,.218,.045);
  group("reservoir",0,-.77);
  turn("steel",0,0,[[.181,-.707],[.208,-.707],[.208,.601],[.181,.601]],"y",0,48,.995,4.222);
  group("barrel",0,-.344);
  sleeve("polished",0,.706,.062,0,1.501);
  sleeve("steel",0,1.499,.043,0,.214);
  for(let i=0;i<10;i++)sleeve("polished",0,1.515+i*.009,.048,.043,.004);
  group("shaft",.149,.321);
  sleeve("brass",0,.601,.214,.065,.127);
  sleeve("steel",0,.557,.225,.187,.02);
  group("guide",.443,.321);
  sleeve("seal",0,.699,.197,.058,.045);
  sleeve("polished",0,.719,.129,.119,.009);
  group("seal",.584,.321);
  function ported(y:number,r:number){
    const blank=new T.Shape();
    blank.absarc(0,0,r,0,tau,false);
    hole(blank,0,0,.051);
    radial(8,(c,s)=>hole(blank,r*.698*c,r*.698*s,r*.142));
    plate(blank,"casting",0,y,0,.073,"y");
    sleeve("oxide",0,y,r+.009,r,.051);
  }
  ported(0,.166);
  group("piston",-.085,.321);
  for(const s of signs){
    for(let i=0;i<4;i++)sleeve(i%2?"brass":"steel",0,s*(.049+i*.013),.152-i*.018,.044,.01);
    group("valves",-.082+s*.117,.321);
  }
  sleeve("steel",0,-.117,.082,.037,.042,"y",0,6);
  group("nut",-.326,.321);
  ported(-.692,.197);
  sleeve("brass",0,-.63,.148,.041,.031);
  group("base",-.286,-.312);
  sleeve("paint",0,-.986,.168,.109,.267,"z");
  group("foot",-.336,-.769);
  sleeve("seal",0,-.986,.111,.055,.287,"z");
  sleeve("polished",0,-.986,.058,.042,.317,"z");
  group("bush",-.336,-.769,.484);
  return tracks;
}
