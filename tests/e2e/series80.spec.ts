import { expect, test, type Locator } from "@playwright/test";

test("walk from a working differential to the Birfield and reassemble", async ({ page }, info) => {
  const phone = info.project.name === "mobile";
  const touch = (locator: Locator) => phone ? locator.tap() : locator.click();
  const writes: string[] = [];
  page.on("request", request => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) writes.push(request.method());
  });
  async function capture(state: string) {
    if (phone) await expect(page.locator("canvas[data-study]")).toBeInViewport({ratio:0.95});
    if (!process.env.SYNTHETIC_AXLE) return;
    await page.locator("canvas[data-separation]:not([data-moving])").first().waitFor();
    await page.screenshot({path: process.env.SYNTHETIC_AXLE + "/" + info.project.name + "-" + state + ".png",scale:"css"});
  }
  test.setTimeout(240_000);
  await page.goto("/?assembly=frontAxle&trace=front-left");
  const mode = page.getByLabel("Operating mode", { exact: true });
  // The select is present in the initial page before React attaches its
  // handler. Wait for the live animation layer, including on a cold dev build.
  const trace = page.locator("canvas[data-route]");
  const ready = (id: string) =>
    expect(trace).toHaveAttribute("data-route", id, { timeout: 80_000 });
  await ready("front-left");
  await expect(mode).toHaveValue("front-left");
  await mode.selectOption("front-locked");
  await ready("front-locked");
  await expect(mode).toHaveValue("front-locked");
  await expect(page).toHaveURL(/trace=front-locked/);
  await touch(page.getByRole("button", { name: "Close trace", exact: true }));
  await expect(trace).toHaveCount(0);
  const study = page.getByRole("region", { name: "Service study" });
  const press = (name: string) => touch(study.getByRole("button", { name, exact: true }));
  await touch(study.getByRole("button", { name: /Service study/ }));
  await press("Reassemble");
  await press("Separate next group");
  await expect(page.locator('canvas[data-study="1"]')).toHaveCount(1);
  await study.getByLabel("Study component").selectOption("ring");
  await expect(page).toHaveURL(/component=ring/);
  await expect(study).toContainText("SA-42");
  await capture("ring");
  await press("Refit previous group");
  await press("Reassemble");
  await expect(page.locator('canvas[data-study="0"]')).toHaveCount(1);
  await touch(study.getByText("Follow the front axle"));
  await press("Birfield");
  await expect(page).toHaveURL(/assembly=knuckle&component=race/);
  const group = study.getByLabel("Study component");
  await expect(group).toHaveValue("race");
  await expect(study).toContainText("SA-27");
  await expect(page.locator('canvas[data-study="8"]')).toHaveCount(1);
  const refit = study.getByRole("button", {name:"Refit previous group"});
  if (phone) {
    await expect(refit).toBeInViewport();
    expect((await refit.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await capture("birfield");
  await press("Refit previous group");
  await expect(group).toHaveValue("balls");
  await expect(page.locator('canvas[data-study="7"]')).toHaveCount(1);
  await press("Reassemble");
  await expect(page.locator('canvas[data-study="0"]')).toHaveCount(1);
  await expect(refit).toBeDisabled();
  await expect(page.getByLabel("Assembly separation")).toHaveValue("0");
  await capture("reassembled");
  await touch(page.getByRole("button", { name: "Animate operation", exact: true }));
  await ready("steer-drive");
  await expect(mode).toHaveValue("steer-drive");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(writes).toEqual([]);
});
