import { test, expect, type Page } from "@playwright/test";

const sample = {
  version: "cruiser.record.1",
  id: "local-sample",
  name: "Workshop example",
  family: "HDJ81",
  entries: [
    {
      id: "shipment",
      kind: "shipped",
      title: "Example seat shipment",
      source: "Private packing slip",
      part: "EXAMPLE-123",
      targets: ["injectors.seat"],
      date: "2020-06-15",
    },
  ],
};

async function loadProfile(page: Page) {
  await page.goto("/?assembly=injectors&component=seat");
  await page.getByRole("button", { name: "My vehicles" }).click();
  const dialog = page.getByRole("dialog", { name: "Vehicle records" });
  await dialog.getByLabel("Vehicle JSON").setInputFiles({
    name: "example.cruiser.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(sample)),
  });
  await expect(dialog.getByText("Example seat shipment")).toBeVisible();
  await dialog
    .getByRole("button", { name: "Nozzle seat", exact: true })
    .click();
  await expect(page.getByText("Unverified", { exact: true })).toHaveCount(2);
  return dialog;
}

test("separates factory, shipped and fitted identifiers across vehicles and reloads", async ({
  page,
}) => {
  test.setTimeout(70000);
  const dialog = await loadProfile(page);
  await page.getByRole("button", { name: /Part history/ }).click();
  for (const kind of ["factory", "fitted"]) {
    await dialog.getByRole("button", { name: "Add evidence" }).click();
    await dialog.getByLabel("Relationship").selectOption(kind);
    await dialog.getByLabel("Part number or code").fill(kind + "-part");
    await dialog
      .getByLabel("Configuration or calibration")
      .fill(kind + " setup");
    await dialog.getByLabel("Event date").fill("2021-09-01");
    await dialog.getByLabel("Description").fill("Checked " + kind);
    await dialog.getByLabel("Evidence source").fill("Test fixture");
    await dialog.getByRole("button", { name: "Save evidence" }).click();
    await expect(dialog.getByText("Checked " + kind)).toBeVisible();
  }
  await expect(dialog.getByText(/Different identifiers/)).toBeVisible();
  const exportFile = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Export" }).click();
  const { readFile } = await import("node:fs/promises");
  const backup = JSON.parse(
    await readFile(await (await exportFile).path(), "utf8"),
  );
  expect(backup.entries).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        kind: "factory",
        setup: "factory setup",
        part: "factory-part",
      }),
      expect.objectContaining({
        kind: "fitted",
        setup: "fitted setup",
        part: "fitted-part",
      }),
      sample.entries[0],
    ]),
  );
  await dialog.getByRole("button", { name: "New", exact: true }).click();
  await dialog.getByLabel("Vehicle name").fill("Separate vehicle");
  await dialog.getByLabel("Frame family").selectOption("HDJ80");
  await dialog.getByLabel("Installed engine code").fill("1HD-FT");
  await dialog.getByRole("button", { name: "Save vehicle" }).click();
  await expect(dialog.getByText(/Vehicle history · 0/)).toBeVisible();
  await dialog.getByRole("button", { name: "Close vehicle records" }).click();
  await page.reload();
  await expect(page.getByText(/Fuel diagnosis requires a 1HD-T/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Diagnose HDJ/ })).toHaveCount(
    0,
  );
  await expect(page.getByText(/Different identifiers/)).toHaveCount(0);
  await page.getByRole("button", { name: "Open vehicle records" }).click();
  await dialog.getByLabel("Active vehicle").selectOption(sample.id);
  await dialog.getByRole("button", { name: "Close vehicle records" }).click();
  await expect(page.getByText(/Different identifiers/)).toBeVisible();
});

test("links local history and a workshop action to the map without uploading the profile", async ({
  page,
}) => {
  test.setTimeout(80000);
  const bodies: string[] = [];
  page.on("request", (req) => {
    if (req.postData()) bodies.push(req.postData()!);
  });
  await loadProfile(page);
  const start = page.getByRole("button", { name: /Diagnose HDJ81/ });
  await expect(start).toBeDisabled();
  await page.getByLabel(/Confirm 1HD-T/).check();
  await page.getByLabel("Observed symptom").selectOption("Hard to start");
  await start.click();
  const history = page.getByRole("button", {
    name: "Vehicle history",
    exact: true,
  });
  await history.click();
  const list = page.getByRole("region", { name: "Workshop timeline" });
  await expect(list.getByText("Example seat shipment")).toBeVisible();
  expect(bodies.join(" ")).not.toMatch(
    /Workshop example|local-sample|EXAMPLE-123|Private packing slip|modelCode/,
  );
  expect(bodies.join(" ")).toContain('"frameFamily":"HDJ81"');
  await page.getByLabel("Link to a part").selectOption("filter.can");
  await page
    .getByLabel("What happened?")
    .fill("Inspected the filter on the vehicle");
  await page.getByRole("button", { name: "Save entry" }).click();
  await list
    .getByRole("button", { name: "View Filter canister on map" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Filter canister", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Inspected the filter on the vehicle/ }),
  ).toBeVisible();
  await history.click();
  await list.getByRole("button", { name: "Nozzle seat", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Nozzle seat", exact: true }),
  ).toBeVisible();
});

test("links private photo pins to components without persisting images or asserting fitment", async ({
  page,
}) => {
  test.setTimeout(90000);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const json = (value: unknown) => ({
    name: "test.cruiser.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(value)),
  });
  await page.goto("/");
  await expect(button("Classic")).toHaveAttribute("aria-pressed", "true");
  await button("Touring").click();
  await expect(button("Touring")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Assembly separation")).toHaveValue("0");
  await button("My vehicles").click();
  const dialog = page.getByRole("dialog", { name: "Vehicle records" });
  const image = await page.evaluate(() =>
    document.createElement("canvas").toDataURL("image/jpeg"),
  );
  await dialog
    .getByLabel("Vehicle JSON")
    .setInputFiles(
      json({
        ...sample,
        entries: [
          {
            id: "example",
            kind: "photo",
            targets: ["wheels.rim"],
            source: "Test photo",
            title: "Wheel photo",
          },
        ],
      }),
    );
  await expect(dialog.getByText("Wheel photo", { exact: true })).toBeVisible();
  await button("Close vehicle records").click();
  await button("Link photos").click();
  const pack = {
    version: "cruiser.photos.1",
    vehicle: sample.id,
    views: [
      {
        entry: "example",
        aspect: 2,
        label: "Sample",
        bounds: [0, 0, 1, 1],
        image,
        points: [{ target: "wheels.rim", x: 0.5, y: 0.5 }],
      },
    ],
  };
  const photos = page.getByRole("dialog", { name: "Vehicle photographs" });
  await photos
    .getByLabel("Photo pack", { exact: true })
    .setInputFiles(json({ ...pack, vehicle: "other" }));
  await expect(photos.getByRole("alert")).toBeVisible();
  await photos
    .getByLabel("Photo pack", { exact: true })
    .setInputFiles(json(pack));
  await expect(photos.locator("img")).toBeVisible();
  await button("Locate Wheel rim in 3D").click();
  await expect(
    page.getByRole("heading", { name: "Wheel rim", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Unverified", { exact: true })).toHaveCount(2);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "data:image/jpeg",
  );
  await page.reload();
  await expect(button("Link photos")).toBeVisible();
});
