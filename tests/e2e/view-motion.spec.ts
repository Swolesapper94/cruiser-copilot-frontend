import * as T from "three";
import { moveBetween, takePose } from "../../src/components/explorer/viewMotion";
import { test, expect, type Page } from "@playwright/test";
import { catalogueReference } from "../../src/components/explorer/catalogue";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("seller links are component examples and never inferred from a diagram", () => {
  const ref = catalogueReference;
  expect(ref("filter", null).supplier).toBeUndefined();
  expect(ref("filter", "can").supplier).toEqual({
    number: "23303-64010",
    contents: "Filter element",
    url: "https://yoshiparts.com/parts/toyota-2330364010",
  });
  for (const part of ["ring", "drainRing", "drain", "gasket", "media", "head", "unknown"])
    expect(ref("filter", part).supplier).toBeUndefined();
  expect(ref("injectors", "holder").supplier?.number).toBe("23600-17010");
  expect(ref("injectors", "nozzle").supplier?.number).toBe("23620-17010");
  expect(ref("injectors", "needle").supplier).toBeUndefined();
});

test("truck and component motion is reversible, scrubbable and respects reduced motion", async ({ page }) => {
  test.setTimeout(300000);
  const unexpected: string[] = [];
  page.on("pageerror", (e) => unexpected.push(e.message));
  page.on("request", (r) => {
    if (/yoshiparts\.com/.test(r.url()) || !["GET", "HEAD", "OPTIONS"].includes(r.method()))
      unexpected.push(r.url());
  });
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const stage = map.locator("canvas").first();
  const slider = map.getByLabel("Assembly separation");
  const reduced = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const at = async (n: number) => {
    await expect(stage).toHaveAttribute("data-separation", String(n), { timeout: 120000 });
    await expect(stage).not.toHaveAttribute("data-moving", "true", { timeout: 120000 });
  };
  const press = async (name: string) => button(page, name).click();
  await at(0);
  await stage.evaluate((el) => {
    const data = (window as Window & { log?: number[] }).log = [] as number[];
    new MutationObserver(() => {
      if (el.dataset.moving) data.push(Number(el.dataset.separation));
    }).observe(el, { attributes: true, attributeFilter: ["data-separation"] });
  });
  await press("Explode truck");
  await at(100);
  await press("Assemble truck");
  await at(0);
  await press("Find Fuel filter");
  await press("Inspect assembly");
  await expect(page).toHaveURL(/assembly=filter/);
  await at(0);
  await press("Explode components");
  await at(100);
  await press("Assemble components");
  await at(0);
  await slider.focus();
  await slider.press("ArrowRight");
  await at(1);
  await slider.press("Home");
  await at(0);
  const progress = await page.evaluate(() => (window as Window & { log?: number[] }).log ?? []);
  expect(progress.some((value) => value > 1 && value < 100)).toBe(!reduced);
  const link = page.getByRole("link", {name: /YoshiParts/});
  await expect(link).toHaveCount(0);
  await map.getByRole("button", { name: /^08 Filter canister/ }).click();
  await at(100);
  await expect(link).toHaveAttribute("href", "https://yoshiparts.com/parts/toyota-2330364010");
  await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
  await map.getByRole("button", { name: /^15 Switch O-ring/ }).click();
  await expect(link).toHaveCount(0);
  await map.getByRole("button", { name: /^17 Drain plug O-ring/ }).click();
  await expect(link).toHaveCount(0);
  await press("Assemble components");
  await at(0);
  await press("Back to engine bay");
  await at(0);
  expect(unexpected).toEqual([]);
});


test("a half-open stack reverses from the displayed geometry and lands without drift", () => {
  const origin = new T.Vector3();
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.01, 60);
  camera.position.z = 14;
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  const neighbor = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  const scene = [mesh, neighbor];
  const closed = takePose(scene, camera, origin, 0);
  for (let i = 0; i < 12; i++) {
    mesh.position.set(4, -2, 1);
    mesh.material.emissive.setHex(0xb74806);
    neighbor.visible = false;
    const out = moveBetween(closed, takePose(scene, camera, origin, 1), origin, 730);
    out.advance(0, 1);
    for (let j = 1; j <= 10; j++) out.advance(j * 36.5, 1);
    expect(mesh.position.toArray()).toEqual([2, -1, 0.5]);
    const halfway = out.sample();
    const opacity = neighbor.material.opacity;
    out.finish();
    mesh.position.copy(origin);
    mesh.material.emissive.setHex(0);
    neighbor.visible = true;
    const back = moveBetween(halfway, closed, origin, 400);
    back.advance(365, 1);
    expect(mesh.position.toArray()).toEqual([2, -1, 0.5]);
    expect(neighbor.material.opacity).toBeCloseTo(opacity);
    expect(back.amount).toBeCloseTo(0.5);
    for (let j = 1; j <= 10; j++) back.advance(365 + j * 20, 1);
    expect(mesh.position.toArray()).toEqual([1, -0.5, 0.25]);
    for (let j = 1; j < 10; j++) back.advance(565 + j * 20, 1);
    expect(back.advance(765, 1)).toBe(false);
    back.finish();
    expect(mesh.position.equals(origin)).toBe(true);
    expect(mesh.material.emissive.getHex()).toBe(0);
    expect(neighbor.visible).toBe(true);
    expect(neighbor.material.opacity).toBe(1);
    expect(neighbor.material.transparent).toBe(false);
  }
});

test("hood pivots about its pin while camera changes projection", () => {
  const bonnet = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  bonnet.userData.assembly = "bonnet";
  const pivot = new T.Vector3(-0.912, 1.271, 0);
  const target = new T.Vector3();
  const truck = new T.PerspectiveCamera(17, 1.5, 0.01, 100);
  const exploded = new T.OrthographicCamera(-6, 6, 4, -4, 0.01, 100);
  truck.position.z = 12;
  exploded.position.z = 14;
  const begin = takePose([bonnet], truck, target, 0);
  bonnet.rotation.z = -1.08;
  bonnet.position.copy(pivot).sub(pivot.clone().applyQuaternion(bonnet.quaternion));
  const end = takePose([bonnet], exploded, target, 0);
  const motion = moveBetween(begin, end, pivot, 450);
  for (let ms = 0; ms < 450; ms += 10) {
    motion.advance(ms, 1.5);
    const pin = pivot.clone().applyQuaternion(bonnet.quaternion).add(bonnet.position);
    expect(pin.distanceTo(pivot)).toBeLessThan(1e-10);
    expect(motion.camera!.projectionMatrix.elements.every(Number.isFinite)).toBeTruthy();
  }
  motion.finish();
  expect(bonnet.rotation.z).toBeCloseTo(-1.08);
});


test("a long frame cannot skip the middle of a separation", () => {
  const camera = new T.OrthographicCamera();
  const origin = new T.Vector3();
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  const start = takePose([mesh], camera, origin, 0);
  mesh.position.y = 1;
  const open = moveBetween(start, takePose([mesh], camera, origin, 1), origin, 890);
  let previous = 0;
  for (let ms = 0; ms < 20000; ms += 1000) {
    if (!open.advance(ms, 1)) { open.finish(); break; }
    expect(mesh.position.y).toBeGreaterThanOrEqual(previous);
    expect(mesh.position.y - previous).toBeLessThanOrEqual(0.15);
    previous = mesh.position.y;
  }
  expect(mesh.position.y).toBe(1);
});

test("every door and both tailgate leaves keep their own hinge pins on reversal",()=>{
  const camera=new T.PerspectiveCamera(17,1.3,.04,110),target=new T.Vector3();
  camera.position.z=12;
  const leaves=[[-.88,1,.92],[.25,1,-.92],[2.16,1.92,0],[2.35,.625,0]].map(xyz=>{
    const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
    mesh.userData.hingePivot=new T.Vector3(...xyz);
    return mesh;
  });
  const closed=takePose(leaves,camera,target,0);
  leaves.forEach((mesh,i)=>{
    const pin=mesh.userData.hingePivot;
    if(i<2)mesh.rotation.y=i?-1.17:1.17;
    else mesh.rotation.z=i===2?1.75:-1.55;
    mesh.position.copy(pin).sub(pin.clone().applyQuaternion(mesh.quaternion));
  });
  const open=moveBetween(closed,takePose(leaves,camera,target,0),target,450);
  function check(){
    for(const leaf of leaves){
      const pin=leaf.userData.hingePivot;
      expect(pin.clone().applyQuaternion(leaf.quaternion).add(leaf.position).distanceTo(pin)).toBeLessThan(1e-9);
    }
  }
  for(let ms=0;ms<260;ms+=16){open.advance(ms,1.3);check()}
  const reverse=moveBetween(open.sample(),closed,target,450);
  for(let ms=0;ms<480;ms+=16){reverse.advance(ms,1.3);check()}
  reverse.finish();
  for(const leaf of leaves)expect(leaf.position.length()).toBeLessThan(1e-9);
});

test("front hub keeps one coupling and both bearings across the whole stroke", async ({ page }) => {
  test.setTimeout(130000);
  await page.goto("/?assembly=hub");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const canvas = map.locator("canvas").first();
  const slider = map.getByLabel("Assembly separation");
  const marker = (name: string) => map.getByRole("button", { name: "Locate " + name, exact: true });
  await expect(canvas).toHaveAttribute("data-separation", "100", { timeout: 35000 });
  await button(page, "View options").click();
  await button(page, "Toggle part markers").click();

  // Markers come from visible scene meshes. The parts list intentionally
  // retains both alternatives until the mechanic specifies a hub type.
  async function check(percent: number, manual: boolean) {
    await slider.fill(String(percent));
    await expect(canvas).toHaveAttribute("data-separation", String(percent));
    await expect(canvas).not.toHaveAttribute("data-moving", "true", { timeout: 15000 });
    for (const bearing of ["Inner bearing cone", "Inner bearing cup", "Outer bearing cone", "Outer bearing cup"])
      await expect(marker(bearing)).toHaveCount(1);
    for (const name of ["Fixed drive flange", "Flange dust cap"])
      await expect(marker(name)).toHaveCount(manual ? 0 : 1);
    for (const name of ["Free-wheel clutch & body", "Free-wheel selector"])
      await expect(marker(name)).toHaveCount(manual ? 1 : 0);
  }
  for (const pct of [54, 55, 59, 100, 0]) await check(pct, false);
  await map.getByRole("button", { name: /^\d+ Free-wheel selector/ }).click();
  await check(100, true);
  await map.getByRole("button", { name: /^\d+ Outer bearing cone/ }).click();
  for (const pct of [59, 55, 54, 0]) await check(pct, true);
  await map.getByRole("button", { name: /^\d+ Fixed drive flange/ }).click();
  await check(100, false);
});

test("the stock spare clears the gate first and returns last, even after a reversal", () => {
  const camera = new T.PerspectiveCamera(40, 1.3, .1, 80);
  camera.position.z = 6;
  const target = new T.Vector3();
  const carrier = new T.Object3D(), leaf = new T.Object3D();
  const moving = [carrier, leaf];
  carrier.userData = {gateRole: "carrier", hingePivot: new T.Vector3(2.345,1.132,-.825)};
  leaf.userData = {gateRole: "leaf", hingePivot: new T.Vector3(2.16,1.927,0)};
  const closed = takePose(moving, camera, target, 0);
  carrier.rotation.y = 1.94;
  leaf.rotation.z = 1.75;
  for (const piece of moving) {
    const pin = piece.userData.hingePivot;
    piece.position.copy(pin).sub(pin.clone().applyQuaternion(piece.quaternion));
  }
  const open = takePose(moving, camera, target, 0);
  const first = moveBetween(closed,open,target,680);
  const check = () => {
    if (leaf.rotation.z > .00001)
      expect(carrier.quaternion.angleTo(open.poses.get(carrier)!.q)).toBeLessThan(.00001);
    for (const piece of moving) {
      const pin = piece.userData.hingePivot;
      expect(pin.clone().applyQuaternion(piece.quaternion).add(piece.position).distanceTo(pin)).toBeLessThan(1e-8);
    }
  };
  for(let time=0;time<1000;time+=20){first.advance(time,1.3);check()}
  expect(leaf.rotation.z).toBeGreaterThan(0);
  const at = leaf.quaternion.clone();
  const reverse = moveBetween(first.sample(),closed,target,680);
  reverse.advance(0,1.3);
  expect(leaf.quaternion.angleTo(at)).toBeLessThan(.00001);
  for(let time=20;time<1350;time+=20){reverse.advance(time,1.3);check()}
  reverse.finish();
  for(const piece of moving) expect(piece.position.length()).toBeLessThan(1e-8);
});
