// Private source and generated document must stay out of version control.
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";

const path = process.argv[2];
const truck = process.argv.includes("--truck");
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
delete source.privatePhotos;
const photoIndex = process.argv.indexOf("--photos");
const recordIndex = process.argv.indexOf("--record");
if (recordIndex !== -1) {
  if (!truck || !process.argv[recordIndex + 1])
    throw Error("Use --truck --record <private profile>");
  source.privateRecord = JSON.parse(
    await readFile(process.argv[recordIndex + 1], "utf8"),
  );
} else delete source.privateRecord;
if (photoIndex !== -1) {
  if (!source.privateRecord || !process.argv[photoIndex + 1])
    throw Error(
      "Provide --truck --record <private profile> before attaching photos",
    );
  const photos = JSON.parse(
    await readFile(process.argv[photoIndex + 1], "utf8"),
  );
  if (
    photos.vehicle !== source.privateRecord.id ||
    photos.version !== "cruiser.photos.1"
  )
    throw Error("Mismatched vehicle photographs");
  source.privatePhotos = photos;
}
const { outputFiles } = await build({
  entryPoints: [
    truck ? "scripts/offline-truck.tsx" : "scripts/offline-pump.tsx",
  ],
  bundle: true,
  write: false,
  outfile: "book.js",
  jsx: "automatic",
  define: {
    "process.env.NEXT_PUBLIC_API_BASE_URL": '""',
    "process.env.NODE_ENV": '"production"',
  },
  minify: true,
  loader: { ".module.css": "local-css" },
});
const asset = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>1HD-T | Cruiser Copilot</title>
<style>
#truck{font:14px/1.5 system-ui,sans-serif;padding:16px;min-height:100dvh;background:#121c1c;color:white;--font-mono:ui-monospace,monospace;--font-sans:system-ui}
#truck *,#truck,dialog *{box-sizing:border-box}
:where(#truck *){margin:0}
:where(#truck button,#truck input,#truck select){color:inherit;background:none;border:none;cursor:pointer;font:inherit;padding:0}
#truck svg{vertical-align:middle}
#truck #caption{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:0 3px 14px}
#caption b{font-size:19px}
#caption span{color:#bfd0c8;font-size:13px}
#truck>section{height:calc(100dvh - 77px)}
@media(max-width:850px){#truck{padding:9px}#truck>section{height:auto}}
${asset(".css")}
body{margin:0}#app{height:100dvh}
#model{border:0;border-radius:14px;background:#edf2ef;width:min(90vw,1060px);color:#193e36;font:14px system-ui;padding:18px}
#model::backdrop{background:#0a2628aa}
#drawing{height:52dvh;position:relative;overflow:hidden}
#model p{text-align:center;color:#506460}
#model .bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
#model button,#model select{padding:10px 15px;border-radius:6px;border:1px solid #93aba5;cursor:pointer;font-weight:600}
#model button{background:#184d44;color:white}#model input{accent-color:#184d44;vertical-align:middle}
</style></head>
<body><div id="app">Open this file in a browser with JavaScript enabled to browse this reference.</div>
<script id="reference" type="application/json">${JSON.stringify(source).replaceAll("<", "\\u003c")}</script>
<script>${asset(".js").replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await mkdir("out", { recursive: true });
const output =
  recordIndex !== -1
    ? "out/vehicle.cruiser.html"
    : truck
      ? "out/LC80-explorer.html"
      : "out/1HD-T-pump.html";
await writeFile(output, html, { mode: 0o600 });
console.log("Created private offline reference in " + output);
