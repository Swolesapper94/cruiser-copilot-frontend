import { voice } from "./voice-fixture";
import { openTroubleshooting } from "./workspace-controls";
import { expect, test, type Page, type Locator } from "@playwright/test";

const guide = "/repair/proc-injection-pump-timing";
const button = (el: Page | Locator, name: string) =>
  el.getByRole("button", { name, exact: true });
function observe(page: Page) {
  test.setTimeout(195000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      /\/api\/(sessions|garage\/files|garage\/reference|garage\/atlas)/.test(
        r.url(),
      ) ||
      (r.url().includes("/api/") && !["GET", "OPTIONS"].includes(r.method()))
    )
      errors.push("unexpected case or file access");
  });
  return errors;
}
test("changing truck paint keeps the diagnosis and the same live canvas", async ({
  page,
}) => {
  const errors = observe(page);
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const canvas = map.locator("canvas[data-separation]:not([data-moving])");
  const original = await canvas.elementHandle();
  const mapTop = () =>
    map.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const initialTop = await mapTop();
  await openTroubleshooting(page);
  const symptom = page.getByLabel("Observed symptom");
  await symptom.selectOption("Will not start");
  expect(Math.abs((await mapTop()) - initialTop)).toBeLessThan(1);
  const options = button(page, "View options");
  await options.click();
  await button(page, "Forest").click();
  await expect(symptom).toHaveValue("Will not start");
  await expect(options).toHaveAttribute("aria-expanded", "true");
  await expect(button(page, "Forest")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Assembly separation")).toHaveValue("0");
  expect(await canvas.evaluate((el, first) => el === first, original)).toBe(true);
  expect(errors).toEqual([]);
});

test("pump timing tool, exploded head and gloved ontology retain the viewing position", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(guide + "?demo=timing");
  const map = page.getByRole("region", { name: "Repair · Step 3" });
  const scrub = map.getByRole("slider", { name: "Animation position" });
  await expect(button(map, "Play")).toBeEnabled({ timeout: 65000 });
  await expect(scrub).toHaveValue("0");
  await button(map, "Glove mode").click();
  expect(
    (await button(map, "Play").boundingBox())!.height,
  ).toBeGreaterThanOrEqual(55);
  await button(map, "Play").click();
  await expect(scrub).not.toHaveValue("0");
  await button(map, "Pause").click();
  await button(map, "Lift").click();
  await expect(scrub).toHaveValue("2");
  await expect(map.locator('[data-target="pump.plunger"]')).toHaveCount(1);
  // Hit the dial in the default orthographic Lift view, using the saved
  // camera composition. This catches projection or ray-picking regressions.
  const canvas = map.locator("canvas").first();
  await expect(canvas).toBeVisible();
  const rect = await canvas.boundingBox();
  await canvas.click({
    position: { x: rect!.width * 0.75, y: rect!.height * 0.61 },
  });
  const graph = page.getByRole("dialog", { name: "Component map" });
  await expect(graph).toContainText("Installed pump timing");
  await expect(
    graph.getByRole("group", { name: "Connection list" }),
  ).toBeVisible();
  await button(graph, "Previous node").click();
  await graph
    .getByRole("group", { name: "Connection list" })
    .getByRole("button", { name: /Distributive head/ })
    .click();
  await button(graph, "Back to Plunger & spill ring").click();
  await button(graph, "Graph").click();
  await expect(graph.locator("canvas")).toBeVisible();
  await button(graph, "Close component map").click();
  await expect(scrub).toHaveValue("2");
  await button(map, "View component map").click();
  await graph.getByRole("button", { name: /Animate relationship/ }).click();
  await button(graph, "With rollers").click();
  await button(graph, "Back to connections").click();
  await button(graph, "Show in timing animation").click();
  await expect(scrub).toHaveValue("2");
  await button(map, "Refit").click();
  await button(map, "Exploded").click();
  await expect(map.locator('[data-target="pump.head"]')).toHaveCount(1);
  await button(map, "Exit full screen").click();
  await expect(page.getByText(/Preview · 3 of 8/)).toBeVisible();
  await page.reload();
  await expect(button(map, "Glove mode")).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
test("voice navigates previews and the live 3D context, rejects writes and ends on request", async ({
  page,
}) => {
  const errors = observe(page);
  const say = await voice(page);
  await page.goto(guide);
  await button(page, "Voice navigation").click();
  await expect(
    page.getByRole("dialog", { name: "Voice commands" }),
  ).toContainText(/speech provider/);
  await button(page, "Start listening").click();
  await say("Next step.");
  await expect(page.getByText(/Preview · 2 of 8/)).toBeVisible();
  await say("Complete step two");
  await expect(page.getByText("Specification locked")).toBeVisible();
  await say("Step five");
  await expect(page.getByText(/Preview · 5 of 8/)).toBeVisible();
  await say("Show me the plunger");
  const model = page.getByRole("region", { name: "Repair · Step 5" });
  await expect(model.locator("canvas")).toBeVisible({ timeout: 65000 });
  // The canvas is inserted before the plunger scene is drawn. Let the first
  // WebGL frame paint before issuing the command against the live model.
  await expect(model.getByText("Preparing model…")).toHaveCount(0);
  await expect(
    model.locator('[data-target="pump.plunger"] canvas'),
  ).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await say("Assemble");
  await expect(model.getByLabel("Explode part")).toHaveValue("0");
  await say("Show the head");
  await expect(model.locator('[data-target="pump.head"]')).toHaveCount(1);
  await say("Open component map");
  const graph = page.getByRole("dialog", { name: "Component map" });
  await expect(graph).toBeVisible();
  await say("Show list");
  await expect(
    graph.getByRole("group", { name: "Connection list" }),
  ).toBeVisible();
  await say("Open one");
  await expect(button(graph, "Previous node")).toBeEnabled();
  await say("Close component map");
  await expect(graph).toHaveCount(0);
  await say("Play animation");
  await expect(button(model, "Pause")).toBeVisible();
  await say("Pause");
  await expect(button(model, "Play")).toBeVisible();
  await say("Next scene");
  await expect(
    model.getByRole("slider", { name: "Animation position" }),
  ).toHaveValue("2");
  await say("Back to guide");
  await expect(model).toHaveCount(0);
  await say("Stop listening");
  await expect(button(page, "Voice navigation")).toBeVisible();
  await say("Next step");
  await expect(page.getByText(/Preview · 5 of 8/)).toBeVisible();
  expect(errors).toEqual([]);
});
test("denied and missing speech support leave touch controls usable", async ({
  page,
}) => {
  const errors = observe(page);
  await voice(page);
  await page.goto(guide);
  await page.evaluate(() => Object.assign(window, { denied: true }));
  await button(page, "Voice navigation").click();
  await button(page, "Start listening").click();
  await expect(page.getByText(/Microphone blocked/)).toBeVisible();
  await button(page, "Preview next").click();
  await expect(page.getByText(/Preview · 2 of 8/)).toBeVisible();
  await page.evaluate(() =>
    Object.assign(window, {
      SpeechRecognition: undefined,
      webkitSpeechRecognition: undefined,
    }),
  );
  await button(page, "Voice navigation").click();
  await expect(
    page.getByText(/Speech recognition is unavailable/),
  ).toBeVisible();
  await expect(button(page, "Start listening")).toHaveCount(0);
  await button(page, "Close voice help").click();
  await button(page, "Previous").click();
  await expect(page.getByText(/Preview · 1 of 8/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("pump explorer routes voice to the selected part and opens the training animation", async ({
  page,
}) => {
  const errors = observe(page);
  const say = await voice(page);
  await page.goto("/?workspace=1&assembly=pump");
  const dock = page.getByRole("navigation", { name: "3D workspace" });
  await button(dock, "Controls").click();
  const inspector = page.getByRole("complementary", { name: "Part inspector" });
  await button(inspector, "Voice navigation").click();
  await button(page, "Start listening").click();
  await say("Show me the plunger");
  await expect(page).toHaveURL(/component=plunger/);
  await say("Open ontology");
  const graph = page.getByRole("dialog", { name: "Component map" });
  await expect(graph).toContainText("Plunger & spill ring");
  await say("Show fuel delivery");
  const metering = graph.getByRole("region", { name: "Fuel delivery study" });
  await expect(metering).toBeVisible();
  await say("Compare");
  await expect(metering).toHaveAttribute("data-phase", "deliver");
  await say("Stuck low");
  await expect(metering).toHaveAttribute("data-phase", "spill");
  await say("Spill port");
  await expect(metering).toHaveAttribute("data-metering", "port");
  await say("Show governor");
  await expect(metering).toHaveAttribute("data-metering", "governor");
  await say("Show flyweights");
  await expect(metering).toHaveAttribute("data-metering", "weights");
  await say("Add throttle");
  await expect(metering).toHaveAttribute("data-phase", "deliver");
  await say("Speed rises");
  await expect(metering).toHaveAttribute("data-phase", "spill");
  await say("Go back");
  await say("Animate relationship");
  const drive = graph.getByRole("region", {
    name: "Camplate and plunger drive",
  });
  await expect(drive).toBeVisible();
  await say("Pause");
  await say("With rollers");
  await expect(drive).toHaveAttribute("data-mode", "rollers");
  await say("Separate");
  await expect(drive).toHaveAttribute("data-spread", "true");
  await say("Show the cam plate");
  await expect(button(drive, "Camplate")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await say("Go back");
  await expect(drive).toHaveCount(0);
  await say("Show tests");
  await expect(graph.getByRole("button", { name: /^Tests/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await say("Close ontology");
  await say("Stop listening");
  await button(dock, "Controls").click();
  await inspector.getByRole("link", { name: "Timing animation" }).click();
  await expect(
    page.getByRole("region", { name: "Repair · Step 3" }),
  ).toBeVisible({ timeout: 50000 });
  expect(errors).toEqual([]);
});
