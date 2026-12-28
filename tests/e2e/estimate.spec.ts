import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { copyFile } from "node:fs/promises";

const marker = "PRIVATE-MARK-3D<svg onload=alert(1)>";
async function visit(page: Page) {
  const issues: string[] = [];
  page.on("pageerror", () => issues.push("Page error"));
  page.on("request", (r) => {
    if (
      !["GET", "HEAD", "OPTIONS"].includes(r.method()) &&
      r.url().includes("/api/")
    )
      issues.push("Unexpected write");
    if (
      r.url().includes("PRIVATE-MARK") ||
      r.postData()?.includes("PRIVATE-MARK")
    )
      issues.push("Leaked draft");
  });
  await page.goto("/?assembly=injectors&component=holder");
  await page.getByRole("button", { name: "Review service work" }).click();
  const desk = page.getByRole("dialog", { name: "Service plan" });
  const btn = (name: string) => desk.getByRole("button", { name, exact: true });
  const panel = desk.getByRole("region", { name: "Visit estimate" });
  const table = panel.getByRole("table", { name: "Visit totals" });
  const click = async (name: string) => btn(name).click();
  const row = async (name: string, ...values: string[]) =>
    expect(
      table
        .getByRole("row")
        .filter({ has: page.getByRole("rowheader", { name, exact: true }) })
        .getByRole("cell"),
    ).toHaveText(values);
  const check = async () => {
    expect(issues).toEqual([]);
    expect(
      await desk.evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
    ).toBeTruthy();
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
    ).not.toContain("PRIVATE-MARK");
  };
  return { desk, btn, panel, row, check, click };
}

test("pin, compare, restore and export only the isolated customer draft", async ({
  page,
}, info) => {
  test.setTimeout(150000);
  const { desk, btn, panel, row, check, click } = await visit(page);
  await click("Estimate");
  await click("Try estimate example");
  await row("Customer total", "$246.00");
  await panel.getByText("Pricing and charges · private policy").click();
  await panel.getByLabel("Policy and tax basis").fill(marker);
  await click("Pin as A");
  await click("Scope");
  await click("C5");
  await click("Estimate");
  await row("Units", "18", "21", "+3");
  await row("Customer parts", "$36.00", "$42.00", "+$6.00");
  await row("Shop only", "$24.00", "$27.00", "+$3.00");
  await row("Labor", "$210.00", "$240.00", "+$30.00");
  await row("Tech min", "105", "120", "+15");
  await row("Customer total", "$246.00", "$282.00", "+$36.00");
  await expect(panel).toContainText(
    "Injector holder C5 · $150.00 alone · 15 min and $30.00 incremental",
  );
  await expect(panel).toContainText("Separate visits · 180 min · $360.00");
  await expect(panel).toContainText("Shared labor saved · 60 min · $120.00");
  await check();
  await click("Preview B");
  const frame = desk.frameLocator('iframe[title="Customer draft"]');
  await expect(frame.locator("body")).toContainText("USD 282.00");
  const denied =
    /PRIVATE-MARK|TRAINING-|injectors\.holder|Example supplier|hourlyMinor|landed|USD 27\.00|\$120\/h|Fictional|\/workspace|127\.0\.0\.1/;
  expect(await frame.locator("html").innerHTML()).not.toMatch(denied);
  expect(await frame.locator("body").ariaSnapshot()).not.toMatch(denied);
  await expect(btn("Print draft")).toBeEnabled();
  // Listen from the parent, keeping scripts disabled inside the document.
  const preview = desk.locator('iframe[title="Customer draft"]');
  await preview.evaluate((element: HTMLIFrameElement) => {
    element.contentWindow!.addEventListener(
      "beforeprint",
      () => {
        element.dataset.customerPrint = "yes";
      },
      { once: true },
    );
    window.addEventListener(
      "beforeprint",
      () => {
        element.dataset.plannerPrint = "yes";
      },
      { once: true },
    );
  });
  await click("Print draft");
  await expect(preview).toHaveAttribute("data-customer-print", "yes");
  await expect(preview).not.toHaveAttribute("data-planner-print", "yes");
  const pending = page.waitForEvent("download");
  await click("Save PDF");
  const download = await pending;
  expect(download.suggestedFilename()).toBe("draft-estimate.pdf");
  const file = await download.path();
  const embedded = execFileSync("pdffonts", [file], { encoding: "utf8" });
  expect(embedded).toContain("NotoSans-Regular");
  expect(embedded).toContain("NotoSans-Bold");
  const text = execFileSync("pdftotext", ["-layout", file, "-"], {
    encoding: "utf8",
  });
  expect(text).toContain("USD 282.00");
  expect(text).not.toMatch(denied);
  for (const pdfPage of text.split("\f").filter((s) => s.trim())) {
    expect(pdfPage).toContain("SYNTHETIC EXAMPLE");
    expect(pdfPage).toContain("Work not authorized");
  }
  expect(execFileSync("pdfinfo", [file], { encoding: "utf8" })).not.toMatch(
    denied,
  );
  if (process.env.SYNTHETIC_PDF && info.project.name === "chromium")
    await copyFile(file, process.env.SYNTHETIC_PDF);
  await click("Close preview");
  await click("Preview A");
  await expect(frame.locator("body")).toContainText("USD 246.00");
  await click("Parts");
  const parts = desk.getByRole("region", { name: "Parts sourcing" });
  await parts.getByText(/Mechanic decisions/).click();
  await parts.getByLabel("Review position").selectOption("injectors.bolt@C2");
  const choice = parts.getByRole("combobox", {
    name: "Hardware decision",
    exact: true,
  });
  await choice.selectOption("replace");
  await click("Estimate");
  await expect(desk.locator("iframe")).toHaveCount(0);
  await row("Customer total", "$246.00", "$284.00", "+$38.00");
  await click("Parts");
  await choice.selectOption("reuse");
  await click("Labor");
  await click("Try C5 at $150/h");
  await click("Estimate");
  await row("Labor", "$210.00", "$247.50", "—");
  await row("Customer total", "$246.00", "$289.50", "—");
  await click("Labor");
  await click("Restore C5 rate");
  await click("Scope");
  await click("C5");
  await click("Estimate");
  await row("Customer total", "$246.00", "$246.00", "$0.00");
  await click("Scope");
  await click("C5");
  await click("Estimate");
  await click("Restore A");
  await row("Customer total", "$246.00", "$246.00", "$0.00");
  const first = panel
    .locator("details")
    .filter({ hasText: "TRAINING-" })
    .first();
  await first.locator("summary").click();
  const price = first.getByLabel("Price per selling unit");
  await click("Preview B");
  await price.fill("");
  await expect(desk.locator("iframe")).toHaveCount(0);
  await row("Customer total", "$246.00", "On hold", "—");
  await price.fill("3");
  await row("Customer total", "$246.00", "$247.00", "—");
  await price.fill("2");
  await click("Parts");
  await parts.getByLabel("Pricing date").fill("2026-02-01");
  await click("Estimate");
  await expect(panel).toContainText("Pricing dates differ");
  await click("Preview B");
  await expect(panel).toContainText("Expired · Printing and prices withheld.");
  await expect(btn("Save PDF")).toHaveCount(0);
  await click("End estimate example");
  await expect(btn("Restore A")).toHaveCount(0);
  await expect(desk.locator("iframe")).toHaveCount(0);
  await check();
});

test("an incomplete private visit survives viewing a part, with no billing or record side effects", async ({
  page,
}) => {
  test.setTimeout(150000);
  const { desk, btn, panel, click, row, check } = await visit(page);
  await click("C2");
  await click("Estimate");
  await row("Customer total", "On hold");
  await panel.getByText("Pricing and charges · private policy").click();
  await panel.getByLabel("Policy and tax basis").fill(marker);
  await click("Pin as A");
  const before = await panel.innerText();
  await click("Evidence");
  await click("Steps");
  await click("Parts");
  const detail = desk
    .locator("details")
    .filter({
      has: page.locator("summary").filter({ hasText: /1 × Holder set/ }),
    })
    .first();
  await detail.locator("summary").click();
  await detail.getByRole("button").first().click();
  await expect(desk).toBeHidden();
  await page.getByRole("button", { name: "Resume service plan" }).click();
  await click("Estimate");
  await panel.getByText("Pricing and charges · private policy").click();
  expect(await panel.innerText()).toBe(before);
  await expect(panel.getByLabel("Policy and tax basis")).toHaveValue(marker);
  await click("Preview A");
  await expect(btn("Save PDF")).toHaveCount(0);
  await expect(btn("Print draft")).toHaveCount(0);
  await click("Scope");
  await click("Clear plan");
  await click("Estimate");
  await expect(btn("Restore A")).toHaveCount(0);
  await expect(btn("Pin as A")).toBeDisabled();
  await check();
});

for (const action of ["logout", "expiry"]) {
  test("private estimate is discarded on " + action, async ({ page }) => {
    test.setTimeout(150000);
    let signed = true;
    const issued = new Date();
    await page.clock.install({ time: issued });
    await page.route("**/api/garage", (r) =>
      r.fulfill({
        json: signed
          ? {
              signedIn: true,
              history: [],
              until: issued.getTime() + 600000,
              version: "synthetic",
              fleet: { active: "", trucks: [], cases: {} },
            }
          : { signedIn: false },
      }),
    );
    await page.route("**/api/garage/library", (r) =>
      r.fulfill({ json: { photos: { vehicle: "synthetic" } } }),
    );
    await page.route("**/api/garage/logout", (r) => {
      signed = false;
      return r.fulfill({ json: { signedIn: false } });
    });
    const { btn, desk, click, panel } = await visit(page);
    await click("C2");
    await click("Estimate");
    await panel.getByText("Pricing and charges · private policy").click();
    await panel.getByLabel("Policy and tax basis").fill(marker);
    await click("Pin as A");
    await click("Preview B");
    await expect(desk.locator("iframe")).toBeVisible();
    if (action === "expiry") {
      signed = false;
      await page.clock.fastForward(601000);
    } else {
      await click("Close service plan");
      await page.getByRole("button", { name: /^Private garage/ }).click();
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
    }

    // Refreshes during expiry may be aborted by the redirect. Check the
    // hydrated guest page, without trying to read the old response body.
    const guest = page.getByRole("button", { name: "Sign in", exact: true });
    await guest.waitFor();
    await expect(guest).toBeVisible();
    await expect(page).toHaveURL(new URL("/", page.url()).href);
    expect(signed).toBe(false);
    await page.goto("/?assembly=injectors&component=holder");
    await page.getByRole("button", { name: "Review service work" }).click();
    await expect(btn("C2")).toHaveAttribute("aria-pressed", "false");
    await click("C2");
    await click("Estimate");
    await expect(btn("Restore A")).toHaveCount(0);
    await expect(desk.locator("iframe")).toHaveCount(0);
    await panel.getByText("Pricing and charges · private policy").click();
    await expect(panel.getByLabel("Policy and tax basis")).toHaveValue("");
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
    ).not.toContain("PRIVATE-MARK");
  });
}

test("removing C5 cannot revive its stale pinned selling price", async ({
  page,
}) => {
  const { desk, btn, panel, row, check, click } = await visit(page);
  await click("Estimate");
  await click("Try estimate example");
  await click("Scope");
  await click("C5");
  await click("Estimate");
  await click("Pin as A");
  await row("Customer total", "$282.00", "$282.00", "$0.00");

  const holder = panel.locator("details").filter({
    has: page.locator("summary", { hasText: "Holder set · C5" }),
  });
  await holder.locator("summary").click();
  await holder.getByLabel("Price per selling unit").fill("3");
  await row("Customer total", "$282.00", "$283.00", "—");
  await click("Scope");
  await click("C5");
  await click("Estimate");
  await row("Customer total", "$282.00", "$246.00", "—");
  await expect(btn("Restore A")).toBeDisabled();
  await click("Preview A");
  await expect(panel).toContainText("Stale · Printing and prices withheld.");
  await expect(btn("Print draft")).toHaveCount(0);
  await expect(btn("Save PDF")).toHaveCount(0);
  const body = desk.frameLocator('iframe[title="Customer draft"]').locator("body");
  await expect(body).not.toContainText("USD 282.00");

  await click("Preview B");
  await expect(body).toContainText("USD 246.00");
  await click("Scope");
  await click("C5");
  await click("Estimate");
  await row("Customer total", "$282.00", "$283.00", "—");
  await click("Recalculate and replace A");
  await row("Customer total", "$283.00", "$283.00", "$0.00");
  await expect(btn("Restore A")).toBeEnabled();
  await check();
});
