// Render representative, assembled HDJ81 views from our own accessory meshes.
// Run from the frontend with node scripts/build-shop-views.mjs.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
  const result=await build({
    stdin:{resolveDir:process.cwd(),contents:`
      import {scene} from "./src/components/explorer/scene";
      import {stock} from "./src/components/explorer/buildChoices";
      const host=document.createElement("div");
      host.style.cssText="position:relative;width:680px;height:400px";
      document.body.appendChild(host);
      const stage=scene(host,()=>{},()=>{});
      stage.update(null,0,false,null,false,{},false);
      const source=host.querySelector("canvas");
      window.sheet=async (rear,start)=>{
        const target=document.createElement("canvas");
        target.width=1360;target.height=1600;
        const ctx=target.getContext("2d");
        stage.orient(rear?[1,.44,1]:[-1,.44,1]);
        for(let i=0;i<8;i++){
          const n=start+i;
          const build={...stock,front:n&1?2:0,snorkel:n&2?1:0,rear:n&4?1:0,side:n&8?1:0,roof:n&16?2:0};
          stage.build({build,compare:false,separation:0,travel:[0,0,0,0]});
          await new Promise(requestAnimationFrame);
          ctx.drawImage(source,680*(i%2),400*Math.floor(i/2));
        }
        return target.toDataURL("image/webp",.85).split(",")[1];
      };
    `},
    plugins:[{name:"retain-frame",setup(builder){
      builder.onLoad({filter:/scene\.ts$/},async f=>({
        loader:"ts",contents:(await readFile(f.path,"utf8")).replace("alpha: true, antialias: true","alpha:true,antialias:true,preserveDrawingBuffer:true")
      }));
    }}],loader:{".module.css":"local-css"},outdir:"out",bundle:true,write:false
  });
  const page=await browser.newPage({reducedMotion:"reduce"});
  await page.addScriptTag({content:result.outputFiles[0].text});
  await mkdir("public/build",{recursive:true});
  for(const end of ["front","rear"])for(let k=0;k<4;k++){
    const data=await page.evaluate(([rear,i])=>window.sheet(rear,i),[end==="rear",k*8]);
    if(data.length<48000)throw Error("Missing truck views");
    await writeFile("public/build/"+end+k+".webp",Buffer.from(data,"base64"));
  }
} finally {await browser.close()}
