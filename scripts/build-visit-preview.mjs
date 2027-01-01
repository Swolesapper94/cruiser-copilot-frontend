import { build } from "esbuild";
import { copyFile, readFile, rm } from "node:fs/promises";
// The walkthrough is an isolated, ephemeral test fixture. Never publish it in production.
if (process.env.VERCEL_ENV === "production") {
  await Promise.all(
    ["html", "js"].map((ext) =>
      rm("public/goodes-visit." + ext, { force: true }),
    ),
  );
} else {
  await build({
    entryPoints: ["scripts/visit-preview/visit.js"],
    format: "iife",
    bundle: true,
    minify: true,
    target: "es2020",
    outfile: "public/goodes-visit.js",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "visit-preview",
        setup(b) {
          b.onLoad({ filter: /\.module\.css$/ }, () => ({
            loader: "js",
            contents: "export default {}",
          }));
          b.onLoad({ filter: /\/explorer\/scene\.ts$/ }, async ({ path }) => {
            const original = await readFile(path, "utf8");
            const start = "canvas.onpointerdown = (e) => {";
            if (!original.includes(start))
              throw Error("Check visit right-click integration");
            const contents = original.replace(
              start,
              `
  controls.mouseButtons.RIGHT = null;
  canvas.addEventListener("contextmenu",(e)=>{
    e.preventDefault();
    const p=hit(e); if(!p)return;
    const slot=previewing()&&equipment?.slot(p);
    const assembly=solo?selected:assemblyOf(p);
    host.dispatchEvent(new CustomEvent("partmenu",{detail:{assembly,id:p.name,x:e.clientX,y:e.clientY,slot}}));
  });
 ` + start,
            );
            return { loader: "ts", contents };
          });
        },
      },
    ],
  });
  await copyFile(
    "scripts/visit-preview/shell.html",
    "public/goodes-visit.html",
  );
}
