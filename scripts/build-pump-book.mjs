// Private source and generated document must stay out of version control.
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";

const path = process.argv[2];
if (!path)
  throw new Error(
    "Pass a path to a private reference JSON with its assembly snapshot.",
  );
const source = JSON.parse(await readFile(path, "utf8"));
if (
  source?.assembly?.diagnostics?.version !== source.version ||
  !source?.facts?.length ||
  source.status !== "reference-only" ||
  source.vehicleMatched !== false
)
  throw new Error("Expected an unmatched private pump reference.");
const { outputFiles } = await build({
  entryPoints: ["scripts/offline-pump.tsx"],
  bundle: true,
  write: false,
  outfile: "book.js",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  minify: true,
  loader: { ".module.css": "local-css" },
});
const asset = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>1HD-T · Injection pump | Cruiser Copilot</title>
<style>${asset(".css")}
body{margin:0}#app{height:100dvh}
#model{border:0;border-radius:14px;background:#edf2ef;width:min(90vw,1060px);color:#193e36;font:14px system-ui;padding:18px}
#model::backdrop{background:#0a2628aa}
#drawing{height:52dvh;position:relative;overflow:hidden}
#model p{text-align:center;color:#506460}
#model .bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
#model button,#model select{padding:10px 15px;border-radius:6px;border:1px solid #93aba5;cursor:pointer;font-weight:600}
#model button{background:#184d44;color:white}#model input{accent-color:#184d44;vertical-align:middle}
</style></head>
<body><div id="app">Open this file in a browser with JavaScript enabled to browse the pump.</div>
<script id="reference" type="application/json">${JSON.stringify(source).replaceAll("<", "\\u003c")}</script>
<script>${asset(".js").replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await mkdir("out", { recursive: true });
await writeFile("out/1HD-T-pump.html", html, { mode: 0o600 });
console.log("Created a private offline reference in out/1HD-T-pump.html");
