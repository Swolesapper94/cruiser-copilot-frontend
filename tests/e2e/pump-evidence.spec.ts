import { test, expect } from "@playwright/test";

test("pump evidence keeps training, the build, the installed tag and a shop report separate", async ({
  page,
}) => {
  test.setTimeout(130000);
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/garage/pump-reference") ||
      (r.url().includes("/api/") && !["GET", "OPTIONS"].includes(r.method()))
    )
      issues.push("Unexpected private read or write");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const key = "cruiser-copilot:garage:v1";
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({
          active: "demo",
          cases: {},
          trucks: [
            {
              version: "cruiser.record.1",
              id: "demo",
              family: "HDJ81",
              name: "Demo truck",
              engine: "1HD-T",
              entries: [],
            },
          ],
        }),
      );
  });
  await page.goto("/?assembly=pump&component=timer&view=running&workspace=1");
  const modal = page.getByRole("dialog", { name: "Component map" });
  const study = modal.getByRole("region", { name: "Running injection pump" });
  await expect(study.locator("canvas")).toBeVisible({ timeout: 70000 });
  await study.getByRole("button", { name: "Advanced simulation · Pump reference" }).click();
  await study.getByText("Use a local reference file").click();
  await study.locator("input[type=file]").setInputFiles({
    name: "unreviewed.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"matched":true}'),
  });
  await expect(study).toContainText("could not be verified");
  await expect(
    study.getByRole("button", { name: /Run at .*engine rpm/ }),
  ).toHaveCount(0);
  await study.getByRole("button", { name: "View pump evidence" }).click();
  for (const label of ["Factory build", "Installed pump", "Bench readings"]) {
    await expect(
      modal.getByRole("button", { name: new RegExp("^" + label) }).first(),
    ).toBeInViewport({ ratio: 0.95 });
  }
  const visit = async (label: string) =>
    modal
      .getByRole("button", { name: new RegExp("^" + label) })
      .first()
      .click();
  await visit("Factory build");
  await expect(modal).toContainText("Build unconfirmed");
  await visit("Installed pump");
  await expect(modal).toContainText("Pump tag pending");
  await visit("Bench readings");
  await modal.getByRole("button", { name: "Record bench reading" }).click();
  const form = modal.locator("form");
  for (const [field, value] of Object.entries({
    part: "example-01",
    source: "Workshop example",
    date: "2020-01-01",
    plan: "sample",
    conditions: "test",
    value: "3",
    rpm: "1200",
  }))
    await form.locator("[name=" + field + "]").fill(value);
  await form.getByRole("button", { name: "Save evidence" }).click();
  await expect(modal.getByText("3 mm")).toBeVisible();
  await visit("Installed pump");
  await expect(modal).toContainText("Pump tag pending");
  const entries = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("cruiser-copilot:garage:v1")!).trucks[0]
        .entries,
  );
  expect(entries).toMatchObject([
    {
      kind: "bench",
      targets: ["pump.timer"],
      reading: { rpm: 1200, unit: "mm", value: 3 },
    },
  ]);
  expect(issues).toEqual([]);
});
