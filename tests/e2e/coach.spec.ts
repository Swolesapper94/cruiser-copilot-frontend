import { test, expect, type Page } from "@playwright/test";
test.use({ actionTimeout: 20_000 });

async function explore(page: Page, path: string) {
  test.setTimeout(150_000);
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/?assembly=" + path);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.locator("canvas").first()).toBeVisible({ timeout: 45000 });
  const btn = (name: RegExp) => map.getByRole("button", { name });
  const dialog = page.getByRole("dialog");
  return {
    btn,
    dialog,
    focus: map.getByRole("combobox", { name: "Inspect together" }),
  };
}

test("traces the front door latch from either release through to the pillar", async ({
  page,
}) => {
  const { btn } = await explore(page, "frontDoor&component=handle");
  const trace = page.getByRole("combobox", { name: "Trace a body path" });
  await trace.selectOption({ label: "Front outside release" });
  const compare = page.getByRole("combobox", { name: "Compare shared parts" });
  await compare.selectOption({ label: "Front inside release" });
  await expect(page.getByText(/Both paths use these parts/)).toBeVisible();
  await btn(/^Shared part · Lock and release links/).click();
  await expect(page).toHaveURL(/assembly=frontDoor&component=rods/);
  await btn(/^Follow Front inside release/).click();
  await btn(/^Next connection · Front lock assembly/).click();
  await btn(/^Step 5 · B pillar/).click();
  await expect(page).toHaveURL(/assembly=panels&component=postB/);
  await expect(trace).toHaveValue("Front inside release");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
});

test("compares rear leaves and removes conflicting closure routes", async ({
  page,
}) => {
  const { btn } = await explore(page, "liftGate&component=striker");
  await btn(/^Swing$/).click();
  await expect(page).toHaveURL(/assembly=swingGate/);
  const trace = page.getByRole("combobox", { name: "Trace a body path" });
  await expect(
    trace.locator("option", { hasText: "Lower gate release" }),
  ).toHaveCount(0);
  await trace.selectOption({ label: "Swing doors · upper" });
  await btn(/^Step 4 · Right upper lock/).click();
  await expect(page).toHaveURL(/assembly=swingGate&component=top/);
  await btn(/^Split$/).click();
  await expect(page).toHaveURL(/assembly=liftGate/);
  await expect(trace.locator("option", { hasText: "Swing doors" })).toHaveCount(
    0,
  );
});

test("switches cargo glazing without dropping the rear passenger door pane", async ({
  page,
}) => {
  const { btn, focus } = await explore(
    page,
    "seals&focus=slide&component=slider",
  );
  await expect(focus).toHaveValue("slide");
  await btn(/^Fixed$/).click();
  await expect(focus).toHaveValue("");
  await expect(btn(/\d+ Sliding quarter panes/)).toHaveCount(0);
  const trace = page.getByRole("combobox", { name: "Trace a body path" });
  await trace.selectOption({ label: "Rear fixed door pane" });
  await btn(/^Next connection · Door quarter pane/).click();
  await expect(page).toHaveURL(/assembly=rearDoor&component=fixed/);
  await btn(/^Manual$/).click();
  await expect(btn(/\d+ Rear regulator motor/)).toHaveCount(0);
});

test("distinguishes third-row bench, individual seat and deleted positions", async ({
  page,
}) => {
  const { btn, focus } = await explore(
    page,
    "rearSeats&focus=single&component=leg",
  );
  await btn(/^Bench$/).click();
  await expect(focus).toHaveValue("");
  await expect(btn(/\d+ Folding support leg/)).toHaveCount(0);
  await btn(/\d+ Third-row bench/).click();
  await btn(/^None$/).click();
  await expect(btn(/\d+ Third-row bench/)).toHaveCount(0);
  await btn(/^Explore Front seat and runners/).click();
  await btn(/^Power$/).click();
  await btn(/\d+ Power slide drive/).click();
  await expect(btn(/\d+ Slide release handle/)).toHaveCount(0);
});

test("opens a protected roof check with its printed and PDF locators", async ({
  page,
}) => {
  const { btn, dialog } = await explore(
    page,
    "roofSlide&focus=travel&component=motor",
  );
  await btn(/^Sliding$/).click();
  await btn(/Sliding roof movement and timing.*BO-70/).click();
  await expect(dialog.getByText(/RM184E · BO-70 · PDF 785/)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^Solid$/).click();
  await expect(
    page.getByText(/Comparison only. This assembly differs/),
  ).toBeVisible();
});

test("qualifies No. 2 candidates by production month and modification", async ({
  page,
}) => {
  const { btn, dialog } = await explore(page, "mounts&component=twoRight");
  await btn(/^Variants/).click();
  await dialog.getByLabel("Production month").fill("1992-08");
  await dialog.getByRole("button", { name: "Return to the model" }).click();
  await expect(page.getByText(/52204-60061/)).toBeVisible();
  await btn(/^Modified$/).click();
  await expect(page.getByText(/52204-60061/)).toHaveCount(0);
});
