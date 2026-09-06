import { expect, test } from "@playwright/test";

test("reviewer inspects claims, explicitly approves and signs out without persisting the key", async ({
  page,
}) => {
  const key = "synthetic-browser-review-key";
  const document = {
    documentId: "doc-synthetic",
    documentTitle: "Synthetic review example",
    canonicalUrl: "https://example.test/manual",
    revision: "revision-1",
    state: "pending",
    sourceKind: "oem_technical",
    authorityTier: 3,
    claims: 1,
    chunks: 1,
    importedAt: "2026-09-05T00:00:00Z",
    duplicateDocumentIds: [],
    published: false,
    extraction: {
      source: { name: "Synthetic source", base_url: "https://example.test" },
      snapshot: {
        retrieved_at: "2026-09-05T00:00:00Z",
        content_hash: "synthetic",
      },
      document: { title: "Synthetic review example" },
    },
    normalized: {
      applicability: [
        {
          id: "a",
          series: ["80"],
          engineCodes: ["1HD-T"],
          modelCodes: [],
          markets: [],
          pumpModels: [],
          acsdStates: [],
          completeness: "partial",
        },
      ],
      claims: [
        {
          id: "c",
          subject: "Example observation",
          objectText: "Fictional content for UI testing",
          claimBasis: "oem_published",
          sourceQuote: "Synthetic source text.",
          sourceBlockIds: ["b"],
        },
      ],
      blocks: [
        {
          id: "b",
          text: "Synthetic source text.",
          ocrDerived: false,
          rawLocator: {},
        },
      ],
      procedureFragments: [],
    },
    flags: [],
    warnings: [],
    quality: [],
    history: [] as unknown[],
  };
  let submitted: Record<string, unknown> | undefined;
  await page.route("**/api/ingestion/**", async (route) => {
    expect(route.request().headers().authorization).toBe(`Bearer ${key}`);
    const url = route.request().url();
    if (url.endsWith("/status"))
      return route.fulfill({
        json: { persistent: true, documents: [document] },
      });
    if (url.endsWith("/review")) {
      submitted = route.request().postDataJSON();
      document.state = "approved";
      document.published = true;
      document.history = [
        { ...submitted, id: "event", at: "2026-09-05T00:00:00Z" },
      ];
    }
    return route.fulfill({ json: document });
  });
  await page.goto("/review");
  await page.getByLabel("Reviewer access key").fill(key);
  await page.getByRole("button", { name: "Open review queue" }).click();
  await page.getByRole("button", { name: /Synthetic review example/ }).click();
  const review = page.getByRole("region", { name: "Document review" });
  await review
    .getByText("Example observation: Fictional content for UI testing", {
      exact: true,
    })
    .click();
  await expect(
    review.getByText("Synthetic source text.", { exact: true }).first(),
  ).toBeVisible();
  await review.getByLabel("Reviewer name").fill("Synthetic reviewer");
  await review
    .getByLabel("Rights reference")
    .fill("Synthetic permission record for UI test.");
  await review
    .getByLabel("Review note")
    .fill("Checked the source and preserved unresolved applicability.");
  await expect(
    review.getByRole("button", { name: "Save decision" }),
  ).toBeDisabled();
  for (const checkbox of await review.getByRole("checkbox").all())
    await checkbox.check();
  await review.getByRole("button", { name: "Save decision" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Decision recorded: approved.",
  );
  expect(submitted).toMatchObject({
    revision: "revision-1",
    decision: "approved",
    checks: {
      quotations: true,
      applicability: true,
      provenance: true,
      flags: true,
    },
  });
  const storage = await page.evaluate(() =>
    JSON.stringify({ ...localStorage, ...sessionStorage }),
  );
  expect(storage).not.toContain(key);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Reviewer access key")).toHaveValue("");
});
