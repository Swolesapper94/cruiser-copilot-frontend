// Offline only. Render the same isolated meshes as the inspector once, rather
// than creating a WebGL context for every button or requiring it at runtime.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const bundle = await build({
  stdin: {
    resolveDir: resolve("src/components/explorer"),
    contents: `
import * as T from "three";
import { makeTruck, detailBuilders } from "./model";
import { ids } from "./parts";
import { installed } from "./fitBody";
import { bodies, defaultBody } from "./dimensions";
import { studioEnvironment } from "./studio";
import { available } from "./fuelBook";

const truck = makeTruck(false);
const world = new T.Scene();
world.environment = studioEnvironment();
world.environmentIntensity = 0.75;
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(360, 208);
renderer.toneMapping = T.NeutralToneMapping;
const key = new T.DirectionalLight(0xfff6ed, 2.55);
key.position.set(-4, 7, 4);
const rim = new T.DirectionalLight(0xc8e2ff, 1.65);
rim.position.set(3, 2, -4);
world.add(key, rim, new T.HemisphereLight(0xffffff, 0x889ba6, 0.62));
const view = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
const frame = new T.Group();
world.add(frame);
// Four original close-ups and the truck have hand-framed art already.
export const remaining = ids.filter(
  (id) => !["injectors", "filter", "pump", "radiator"].includes(id),
);
export function render(id) {
  const tracks = detailBuilders[id]?.() ?? truck.get(id).tracks;
  const profile = { transfercase: "0" };
  for (const t of tracks) {
    const m = t.mesh;
    if (
      t.view === "truck" ||
      m.userData.drive === "belt" ||
      (m.userData.transfercase &&
        m.userData.transfercase !== profile.transfercase) ||
      !installed(t, bodies[defaultBody], false) ||
      !available(profile, id + "." + m.name)
    )
      continue;
    m.visible = true;
    frame.add(m);
  }
  frame.position.set(0, 0, 0);
  frame.rotation.set(0.39, -0.61, 0, "ZXY");
  const bounds = new T.Box3().setFromObject(frame, true);
  if (bounds.isEmpty()) throw Error("No illustration for " + id);
  const size = bounds.getSize(new T.Vector3());
  const half = Math.max(size.y, (size.x * 208) / 360) * 0.535;
  frame.position.copy(bounds.getCenter(new T.Vector3())).negate();
  view.position.z = size.z + 3;
  view.top = half;
  view.bottom = -half;
  view.left = (-half * 360) / 208;
  view.right = -view.left;
  view.updateProjectionMatrix();
  renderer.render(world, view);
  const image = renderer.domElement.toDataURL("image/webp", 0.92);
  if (!image.startsWith("data:image/webp")) throw Error("WebP unavailable");
  for (const m of frame.children) {
    m.geometry.dispose();
    m.material.dispose();
  }
  frame.clear();
  return image.split(",")[1];
}
`,
  },
  bundle: true,
  write: false,
  format: "iife",
  globalName: "locations",
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error.message));
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const ids = await page.evaluate(() => window.locations.remaining);
  for (const id of ids) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id))
      continue;
    const image = await page.evaluate(
      (key) => window.locations.render(key),
      id,
    );
    await writeFile(
      "public/workspace/" + id + ".webp",
      Buffer.from(image, "base64"),
    );
  }
} finally {
  await browser.close();
}
