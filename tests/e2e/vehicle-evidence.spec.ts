import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const day = "2025-02-12";
const position = (n: number, scope = "installed") => ({
  id: scope + n,
  field: "holder",
  site: "injectors.holder@" + n,
  scope,
  decision: "verified",
  original: scope.toUpperCase() + n,
  normalized: scope.toUpperCase() + n,
  source: "Sample card",
  locator: "Example",
  reviewer: "Test",
  date: "2025-01-02",
  supersedes: [],
});
const sample = {
  version: "cruiser.record.2",
  id: "test-one",
  name: "Training truck",
  family: "HDJ81",
  engine: "1HD-T",
  model: "HDJ81V-RNPEX",
  month: "1992-01",
  market: "Japan",
  positions: [
    position(2, "factory"),
    position(2),
    position(5, "factory"),
    position(5),
  ],
  entries: [
    {
      id: "family",
      kind: "fitted",
      date: day,
      title: "Assembly context",
      source: "Sample",
      part: "GROUP-ONLY",
      targets: ["injectors.holder"],
    },
    {
      id: "pipe",
      kind: "fitted",
      date: day,
      title: "Intake",
      source: "Sample",
      part: "PIPE-ONE",
      targets: ["turbo.intake"],
    },
  ],
};
const key = "cruiser-copilot:garage:v1";
async function setup(page: Page, webGL = false) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  page.on("request", (r) => {
    if (
      (r.url().includes("/api/") &&
        !["GET", "HEAD", "OPTIONS"].includes(r.method())) ||
      /FICTIONAL-|PRIVATE-CHECK|INSTALL[ED]+2/i.test(r.url())
    )
      errors.push("unexpected request");
  });
  await page.addInitScript(
    ({ key, sample, webGL }) => {
      if (localStorage.getItem(key) === null)
        localStorage.setItem(
          key,
          JSON.stringify({
            trucks: [
              sample,
              {
                ...sample,
                id: "test-two",
                name: "Second test truck",
                entries: [],
                positions: [],
              },
            ],
            cases: {},
            active: sample.id,
          }),
        );
      if (webGL) return;
      const original = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value: function (type: string, ...args: unknown[]) {
          return type === "webgl2"
            ? null
            : Reflect.apply(original, this, [type, ...args]);
        },
      });
    },
    { key, sample, webGL },
  );
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click();
  const dialog = page.getByRole("dialog", { name: "Vehicle records" });
  const record = async () =>
    JSON.parse(await page.evaluate((key) => localStorage.getItem(key)!, key));
  const facts = page.getByRole("region", { name: "Location evidence" });
  const expand = async () => {
    const summary = page
      .locator("details")
      .filter({ has: page.locator('[aria-label="Location evidence"]') })
      .last()
      .locator("summary")
      .first();
    if (!(await facts.isVisible())) await summary.press("Enter");
    await expect(facts).toBeVisible();
  };
  const holder = async (n: number) => {
    await page
      .getByRole("group", { name: "Holder position" })
      .getByRole("button", { name: "C" + n, exact: true })
      .click();
    await expand();
  };
  const close = () => click("Close vehicle records");
  const check = async () => {
    expect(errors).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  };
  await page.goto("/");
  // The map can render while useGarage still blocks the guest profile.
  // Wait for the enabled record action before checking which truck loaded.
  await page
    .getByRole("button", { name: "Open vehicle records", exact: true, disabled: false })
    .waitFor();
  await expect(button("Open vehicle records")).toContainText("Training truck");
  return { button, click, dialog, record, expand, holder, facts, close, check };
}
test("position history separates service, verified fitment, conflicts, removal and vehicle scope", async ({
  page,
}) => {
  test.setTimeout(90000);
  const { click, dialog, record, holder, facts, close, check } =
    await setup(page);
  const before = await record();
  await click("Open hood");
  await click("Find Injectors");
  await holder(2);
  await expect(facts).toContainText("FACTORY2");
  await expect(facts).toContainText("INSTALLED2");
  await expect(facts).not.toContainText(/GROUP-ONLY|INSTALLED5/);
  await click("Work");
  await holder(2);
  await click("Preview replacement · Injector holder C2");
  await click("Add to plan");
  await expect(facts).toContainText("Injector holder C2");
  await holder(5);
  await expect(facts).toContainText("No selected work here");
  await expect(facts).toContainText("FACTORY5");
  await expect(facts).toContainText("INSTALLED5");
  await click("Open location history");
  await expect(dialog).toContainText("Holder · C5 history");
  expect(await record()).toEqual(before);
  await click("Add evidence");
  await dialog.getByLabel("Event date").fill(day);
  await dialog.getByLabel("Description").fill("Work alone");
  await dialog.getByLabel("Evidence source").fill("Sample order");
  await click("Save evidence");
  await expect(dialog).toContainText("Work alone");
  await close();
  await expect(facts).toContainText("Work alone");
  await expect(facts).toContainText("INSTALLED5");
  const verify = async (id: string, remove = false) => {
    await click("Open location history");
    await click("Add position evidence");
    await dialog
      .getByLabel("Record as")
      .selectOption(remove ? "installed/removed" : "installed/verified");
    await dialog.getByLabel("Observation date").fill(day);
    await dialog.getByLabel("Identifier as observed").fill(id);
    await dialog.locator('input[name="source"]').fill("Sample inspection");
    await dialog.getByLabel("Page, image or report line").fill("Example");
    await dialog.getByLabel("Reviewed by").fill("Test");
    if (remove)
      for (const check of await dialog.getByRole("checkbox").all())
        await check.check();
    await click("Preview entry");
    await click("Save position entry");
    await close();
  };
  await verify("REV-5");
  await expect(facts).toContainText("REV-5");
  await verify("CONFLICT-5");
  await expect(facts).toContainText("Conflicting");
  await verify("REV-5", true);
  await expect(facts).toContainText("Removed");
  await holder(2);
  await expect(facts).not.toContainText(/Work alone|REV-5/);
  await expect(facts).toContainText("Injector holder C2");
  await page.reload();
  await click("Find Injectors");
  await holder(5);
  await expect(facts).toContainText("Removed");
  await expect(facts).toContainText("FACTORY5");
  await click("Open vehicle records");
  await dialog.getByLabel("Active vehicle").selectOption("test-two");
  await close();
  await holder(5);
  await expect(facts).toContainText("Build unverified");
  await expect(facts).not.toContainText(/Work alone|REV-5|FACTORY5/);
  await check();
});

test("manual recall findings are scoped, deduplicated, linked to remedy and round-trip safely", async ({
  page,
}) => {
  test.setTimeout(90000);
  const { click, dialog, record, holder, close, check } = await setup(page);
  await click("Find Injectors");
  await holder(2);
  await click("Review recalls");
  const reviews = dialog.getByRole("region", { name: "Recall review" });
  await expect(reviews).toContainText("Not checked");
  const enter = async (finding: string, campaign: string, market = "Japan") => {
    await click("Record recall review");
    await dialog
      .getByRole("combobox", { name: "Finding", exact: true })
      .selectOption(finding);
    if (finding === "remedy") {
      await dialog.getByLabel("Open finding").selectOption({ index: 1 });
      await dialog.getByLabel("Completion evidence").fill("Sample certificate");
    } else {
      await dialog.getByLabel("Issuer or manufacturer").fill("Test authority");
      await dialog.getByLabel("Market checked").fill(market);
      await dialog.getByLabel("Campaign ID").fill(campaign);
    }
    await dialog
      .getByLabel(finding === "remedy" ? "Completion date" : "Result date")
      .fill(day);
    await dialog.getByLabel("Reviewer").fill("Test");
    await dialog.getByLabel("Source reference").fill("PRIVATE-CHECK");
    await dialog.getByLabel("Vehicle match basis").fill("Sample evidence");
    if (finding !== "potential")
      for (const box of await reviews.getByRole("checkbox").all())
        await box.check();
    await click("Save recall review");
  };
  await enter("potential", "FICTIONAL-OTHER", "US");
  await expect(reviews).toContainText("Unresolved · check market");
  await enter("potential", "FICTIONAL-1");
  await expect(reviews).toContainText("Potential match");
  await enter("open", "FICTIONAL-2");
  await expect(reviews).toContainText("Confirmed open");
  await enter("open", "FICTIONAL-2");
  await expect(reviews).toContainText("Already recorded");
  await click("Cancel");
  await click("Back to history");
  await click("Add evidence");
  await dialog.getByLabel("Event date").fill(day);
  await dialog.getByLabel("Description").fill("Unrelated service");
  await dialog.getByLabel("Evidence source").fill("Practice");
  await click("Save evidence");
  await dialog.getByRole("button", { name: "Review recalls" }).click();
  await expect(reviews).toContainText("Confirmed open");
  await enter("remedy", "");
  await expect(reviews).toContainText("Remedy documented");
  await expect(reviews).toContainText("Linked prior finding");
  await enter("open", "FICTIONAL-3");
  await enter("negative", "FICTIONAL-3");
  await expect(reviews).toContainText("Conflicting reports");
  await click("Back to history");
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Export", exact: true }).click();
  const file = await readFile(await (await download).path());
  const saved = JSON.parse(file.toString());
  expect(
    saved.entries.filter((e: { kind: string }) => e.kind === "recall"),
  ).toHaveLength(6);
  expect(saved.positions).toEqual(sample.positions);
  await dialog.getByLabel("Active vehicle").selectOption("test-two");
  await dialog.getByRole("button", { name: "Review recalls" }).click();
  await expect(reviews).toContainText("Not checked");
  await expect(reviews).not.toContainText("PRIVATE-CHECK");
  await close();
  await page.reload();
  await click("Open vehicle records");
  await dialog.getByLabel("Active vehicle").selectOption("test-one");
  await dialog.getByRole("button", { name: "Review recalls" }).click();
  await expect(reviews).toContainText("Conflicting reports");
  await close();
  // Independent guest storage, ordinary import.
  await page.evaluate((key) => {
    const fleet = JSON.parse(localStorage.getItem(key)!);
    fleet.trucks = fleet.trucks.filter(
      (t: { id: string }) => t.id === "test-two",
    );
    fleet.active = "test-two";
    localStorage.setItem(key, JSON.stringify(fleet));
  }, key);
  await page.reload();
  await click("Open vehicle records");
  await dialog
    .getByLabel("Vehicle JSON")
    .setInputFiles({
      name: "test.json",
      mimeType: "application/json",
      buffer: file,
    });
  await expect(dialog).toContainText("FICTIONAL-3");
  expect((await record()).trucks[0]).toEqual(saved);
  await check();
});

test("preview, apply and undo touch only B, never actual intake, history or recalls", async ({
  page,
}) => {
  const { click, record, expand, facts, check } = await setup(page);
  const before = await record();
  await click("Work");
  await click("Open hood");
  await click("Intake & upgrade");
  await expand();
  await expect(facts).toContainText("PIPE-ONE");
  await expect(facts).toContainText("Kit fitment unverified");
  await click("Compare replacement parts");
  await click("Top mount");
  await click("HPD IK-801HZ-T");
  await expect(facts).toContainText("Temporary preview");
  await click("Add proposal to plan");
  await expect(facts).toContainText("IK-801HZ-T");
  await expect(facts).toContainText("PIPE-ONE");
  await expect(facts).toContainText("Not checked");
  await click("Undo");
  await expect(facts).toContainText("No selected work here");
  await expect(facts).not.toContainText("IK-801HZ-T");
  expect(await record()).toEqual(before);
  await check();
});

for (const code of [409, 503]) {
  test(
    "owner save " +
      code +
      " stays visibly unsaved and cannot cross an access change",
    async ({ page }) => {
      test.setTimeout(60000);
      const until = Date.now() + 600000;
      let writes = 0;
      const review = {
        id: "result",
        kind: "recall",
        title: "Sample finding",
        source: "PRIVATE-CHECK",
        targets: [],
        date: day,
        recall: {
          truck: sample.id,
          issuer: "Test authority",
          market: "JP",
          campaign: "FICTIONAL-TEST",
          reviewer: "Test",
          basis: "Sample",
          issued: day,
          authoritative: true,
          covered: true,
          exact: true,
          finding: "open",
        },
      };
      const fleet = {
        active: sample.id,
        trucks: [{ ...sample, entries: [review, ...sample.entries] }],
        cases: {},
      };
      await page.route("**/api/garage", (route) =>
        route.fulfill({
          json: { signedIn: true, version: "test", until, history: [], fleet },
        }),
      );
      await page.route("**/api/garage/library", (route) =>
        route.fulfill({ status: 404 }),
      );
      await page.route("**/api/garage/fleet", (route) => {
        writes++;
        return route.fulfill({ status: code });
      });
      const guest = await setup(page);
      const { click, holder, dialog, close } = guest;
      await click("Find Injectors");
      await holder(2);
      await click("Review recalls");
      await expect(dialog).toContainText("FICTIONAL-TEST");
      await click("Back to history");
      await click("Add evidence");
      await dialog.getByLabel("Description").fill("Private sample");
      await dialog.getByLabel("Event date").fill(day);
      await dialog.getByLabel("Evidence source").fill("PRIVATE-CHECK");
      await click("Save evidence");
      await expect(dialog).toContainText(
        code === 409 ? "Another device saved changes" : "Unsaved changes",
      );
      await expect(dialog).toContainText("UNSAVED");
      await close();
      expect(writes).toBe(1);
      const warning = page.getByRole("alert").filter({
        hasText: code === 409 ? "This garage changed" : "Changes haven’t saved",
      });
      await expect(warning).toBeVisible();
      await expect(warning.getByRole("button", { name: code === 409 ? "Reload" : "Retry save" })).toBeVisible();
      await click("Work");
      await page.getByText("Practice examples", { exact: true }).click();
      await click("Try parts comparison");
      await click("Pin as A");
      await click("Preview B");
      const frame = page
        .frameLocator('iframe[title="Customer draft"]')
        .locator("body");
      await expect(frame).toContainText("246.00");
      expect(await frame.innerHTML()).not.toMatch(
        /PRIVATE-CHECK|FICTIONAL-TEST|Training truck|Sample card/,
      );
      await click("Close preview");
      await click("Close service plan");
      await expect(page.getByLabel("Current draft total")).toHaveText(
        "$246.00",
      );
      // Navigation commits before the new page knows whose Garage to show.
      // Hold the new access check so the private-to-guest boundary is observable.
      let releaseGuest!: () => void;
      const pending = new Promise<void>((resolve) => {
        releaseGuest = resolve;
      });
      await page.route("**/api/garage", async (route) => {
        await pending;
        await route.fulfill({ json: { signedIn: false } });
      });
      try {
        await Promise.all([
          page.waitForEvent("framenavigated", {
            predicate: (f) => f === page.mainFrame(),
          }),
          page.waitForRequest("**/api/garage"),
          page.evaluate(() => {
            const c = new BroadcastChannel("cruiser-access");
            c.postMessage("changed");
            c.close();
          }),
        ]);
        await expect(guest.button("Checking…")).toBeDisabled();
        await expect(guest.button("Open vehicle records")).toHaveCount(0);
        await expect(page.locator("body")).not.toContainText(
          /PRIVATE-CHECK|FICTIONAL-TEST|Private sample/,
        );
      } finally {
        releaseGuest();
      }
      await guest.button("Sign in").waitFor();
      await expect(guest.button("Open vehicle records")).toContainText(
        "Training truck",
      );
      await click("Work");
      await expect(page.getByLabel("Current draft total")).toHaveText("Empty");
      await click("Open vehicle records");
      await dialog.getByRole("button", { name: "Review recalls" }).click();
      await expect(dialog).toContainText("Not checked");
      expect(
        await page.evaluate(() =>
          JSON.stringify([localStorage, sessionStorage]),
        ),
      ).not.toMatch(/PRIVATE-CHECK|FICTIONAL-TEST|Private sample/);
      expect(writes).toBe(1);
    },
  );
}

test("WebGL differentiates C2 and C5 corrections and completion on the same campaign", async ({ page }) => {
  test.setTimeout(165000);
  const { click, dialog, record, close, facts, expand, check } = await setup(page, true);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await click("Open hood");
  await click("Locate Injectors in 3D");
  // Projection pins are hidden during camera motion. Check all six at rest.
  await map.locator("canvas[data-separation]:not([data-moving])").waitFor();
  await expect(map.locator("[data-cylinder] button:visible")).toHaveCount(6);
  expect(await map.locator("canvas").first().evaluate(
    (c: HTMLCanvasElement) => !!c.getContext("webgl2") && !c.getContext("webgl2")!.isContextLost(),
  )).toBe(true);
  const before = (await record()).trucks[0];
  const reviews = dialog.getByRole("region", { name: "Recall review" });
  const startReview = async (kind: string) => {
    await click("Record recall review");
    await reviews.getByRole("combobox", { name: "Finding", exact: true }).selectOption(kind);
  };
  const submit = async (source: string, completing = false) => {
    await reviews.getByLabel(completing ? "Completion date" : "Result date").fill(day);
    await reviews.getByLabel("Review date").fill(day);
    await reviews.getByLabel("Reviewer").fill("Synthetic reviewer");
    await reviews.getByLabel("Source reference").fill(source);
    await reviews.getByLabel("Vehicle match basis").fill("Test fixture only");
    for (const box of await reviews.getByRole("checkbox").all()) await box.check();
    await click("Save recall review");
    await expect(reviews.getByRole("button", { name: "Record recall review" })).toBeVisible();
  };
  for (const n of [2, 5]) {
    await click("Select holder C" + n);
    await expect(map).toHaveAttribute("data-holder", String(n));
    await expand();
    await expect(facts).toContainText("INSTALLED" + n);
    await click("Review recalls");
    await startReview("open");
    await reviews.getByRole("combobox", { name: "Coverage", exact: true }).selectOption("selected");
    await reviews.getByLabel("Issuer or manufacturer").fill("Test issuer");
    await reviews.getByLabel("Market checked").fill("Japan");
    await reviews.getByLabel("Campaign ID").fill("FICTIONAL-52");
    await submit("Sample A");
    if (n === 2) await close();
  }
  const selectPrior = async (n: number, completing = false) => {
    const picker = reviews.getByLabel(completing ? "Open finding" : "Correct an earlier finding");
    const options = await picker.locator("option").allTextContents();
    const position = options.findIndex((s) => s.includes("C" + n));
    expect(position).toBeGreaterThan(0);
    for (const c of [2, 5]) expect(options.filter((s) => s.includes("C" + c))).toHaveLength(1);
    await picker.selectOption({ index: position });
    await expect(reviews.getByRole("status")).toContainText("Injector holder · C" + n);
  };
  await startReview("open");
  await selectPrior(5);
  await submit("Rechecked B");
  await startReview("remedy");
  await selectPrior(2, true);
  await reviews.getByLabel("Completion evidence").fill("Synthetic C2 job");
  await submit("C2 completion", true);
  const assertResults = async () => {
    await expect(reviews.locator("strong").first()).toHaveText("Confirmed open");
    await expect(reviews).not.toContainText("Conflicting reports");
    const articles = reviews.getByRole("article");
    await expect(articles.filter({ hasText: "C2" }).filter({ hasText: "Remedy documented" })).toHaveCount(1);
    await expect(articles.filter({ hasText: "C5" }).filter({ hasText: "Rechecked B" }).locator("strong").first()).toHaveText("Confirmed open");
    await expect(articles.filter({ hasText: "Linked prior finding" })).toHaveCount(2);
  };
  await assertResults();
  const after = (await record()).trucks[0];
  expect(after.positions).toEqual(before.positions);
  expect(after.entries.slice(4)).toEqual(before.entries);
  await close();
  await page.reload();
  await click("Open vehicle records");
  await dialog.getByRole("button", { name: "Review recalls" }).click();
  await assertResults();
  await click("Back to history");
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Export", exact: true }).click();
  const file = await readFile(await (await download).path());
  expect(JSON.parse(file.toString())).toEqual(after);
  await close();
  // Restore into a guest profile containing only the other vehicle.
  await page.evaluate((key) => {
    const fleet = JSON.parse(localStorage.getItem(key)!);
    fleet.trucks = fleet.trucks.filter((t: { id: string }) => t.id === "test-two");
    fleet.active = "test-two";
    localStorage.setItem(key, JSON.stringify(fleet));
  }, key);
  await page.reload();
  await click("Open vehicle records");
  await dialog.getByLabel("Vehicle JSON").setInputFiles({
    name: "holder-review.json",
    mimeType: "application/json",
    buffer: file,
  });
  await expect(dialog).toContainText("FICTIONAL-52");
  expect((await record()).trucks[0]).toEqual(after);
  await dialog.getByRole("button", { name: "Review recalls" }).click();
  await assertResults();
  await check();
});
