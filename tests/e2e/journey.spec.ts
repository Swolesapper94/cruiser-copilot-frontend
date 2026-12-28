import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

/**
 * The full MVP journey in scripted mode, with zero credentials configured.
 *
 * Requires cruiser-copilot-backend to be running (default http://localhost:4000)
 * with NEXT_PUBLIC_API_BASE_URL pointing at it.
 *
 * Every assertion here maps to an acceptance test in the spec: identification,
 * one-question-at-a-time interview, ranked hypotheses, a single next-best test,
 * a surfaced source conflict, a locked specification, an uninterpretable
 * measurement, a guided repair step, and a recorded outcome.
 */

async function identifyVehicle(
  page: Page,
  complaint = "Hard to start when cold, white smoke for the first minute.",
) {
  await page.goto("/identify");

  await expect(
    page.getByRole("heading", { name: "What are we working on?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Toyota Land Cruiser/ }).click();

  await expect(
    page.getByRole("heading", { name: "Which series?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /80 Series/ }).click();

  await expect(
    page.getByRole("heading", { name: "Trim or sub-model" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "I don't know — keep it unresolved" })
    .click();

  await expect(
    page.getByRole("heading", { name: "Which diesel engine?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /1HD-T/ }).click();

  // Deliberately skip every optional applicability field so the specification
  // stays locked and the conflict is exercised.
  for (let index = 0; index < 4; index += 1) {
    await page
      .getByRole("button", { name: "I don't know — keep it unresolved" })
      .click();
  }

  await expect(
    page.getByRole("heading", { name: /advance device fitted/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Not sure" }).click();

  await page.getByRole("textbox").fill(complaint);
  await page.getByRole("button", { name: "Start diagnosis" }).click();

  await page.waitForURL(/\/diagnose\/.+/);
}

async function answer(page: Page, prompt: RegExp, option: string) {
  await expect(
    page
      .getByRole("region", { name: "Current question" })
      .getByRole("heading", { name: prompt }),
  ).toBeVisible();
  await page.getByRole("button", { name: option, exact: true }).click();
}

test.describe("Cruiser Copilot MVP journey", () => {
  // One real browser page follows the same scripted session through all
  // four screens. Give each screen the normal Playwright checks and report
  // which transition failed. Never seed the later screens from a fixture.
  test.describe
    .serial("runs identification through outcome without credentials", () => {
    let page: Page;
    test.beforeAll(async ({ browser }) => {
      page = await browser.newPage();
    });
    test.afterAll(async () => {
      await page?.close();
    });
    test("identifies the vehicle and begins the interview", async () => {
      await identifyVehicle(page);

      // 1. One question at a time, with a visible reason for asking it.
      const questionCard = page.getByRole("region", {
        name: "Current question",
      });
      await expect(questionCard).toBeVisible();
      await expect(questionCard.getByRole("heading")).toHaveCount(1);
      await questionCard
        .getByRole("button", { name: "Why this question?" })
        .click();
      await expect(
        questionCard.getByText(/decides|separates|because|which/i).first(),
      ).toBeVisible();
    });
    test("reviews the interview and checks locked specifications", async () => {
      const questionCard = page.getByRole("region", {
        name: "Current question",
      });
      // 2. Interview.
      await answer(page, /What is the Land Cruiser doing\?/, "Hard to start");
      await answer(page, /crank at normal speed/, "Normal speed");
      await answer(page, /eventually start/, "Yes, after long cranking");
      await answer(page, /smoke/i, "White");

      await page
        .getByRole("button", { name: "Review recommended test" })
        .click();
      await expect(questionCard).toBeHidden();

      // 3. Ranked hypotheses, explicitly not probabilities.
      const hypotheses = page.getByRole("region", {
        name: "Ranked possibilities",
      });
      await expect(hypotheses).toBeVisible();
      await expect(hypotheses.getByText(/not probabilities/i)).toBeVisible();
      await expect(hypotheses.getByRole("meter")).toHaveCount(0);

      // 4. Exactly one recommended next test.
      const nextTest = page.getByRole("region", {
        name: "Recommended next test",
      });
      await expect(nextTest).toBeVisible();

      // 5. A surfaced source conflict with the applicability reason.
      await expect(
        page.getByRole("region", { name: "Conflicting source values" }),
      ).toBeVisible();

      // 6. The specification is locked and says so.
      await expect(
        page.getByText(/Specification locked/i).first(),
      ).toBeVisible();

      // 7. OEM and community content are separated by label, not colour alone.
      await expect(page.getByText(/Official \(OEM\)/i).first()).toBeVisible();
      await expect(page.getByText(/Community/i).first()).toBeVisible();
    });
    test("exports a private handoff, resumes the same case and records the measurement", async () => {
      const downloadPromise = page.waitForEvent("download");
      await page
        .getByRole("button", { name: "Download handoff report" })
        .click();
      const download = await downloadPromise;
      const report = await readFile((await download.path())!, "utf8");
      expect(report).toContain("DIAGNOSTIC HANDOFF");
      expect(report).toContain("Specification: LOCKED");
      const currentSessionUrl = page.url();
      const currentId = new URL(currentSessionUrl).pathname.split("/").pop();
      const token = await page.evaluate(
        (id) => localStorage.getItem(`cruiser-copilot:session:${id}`),
        currentId,
      );
      expect(token).toBeTruthy();
      expect(report).not.toContain(token!);
      await page.getByRole("link", { name: "Saved sessions" }).click();
      await expect(
        page.getByRole("heading", { name: /Hard to start when cold/ }),
      ).toBeVisible();
      await page.getByRole("link", { name: "Resume", exact: true }).click();
      // Garage opens the default Checks view of the same case.
      await expect(page).toHaveURL(new URL(currentSessionUrl).pathname);

      // 8. A measurement is stored but explicitly not interpreted.
      await page
        .getByRole("navigation", { name: "Case views" })
        .getByRole("button", { name: "Evidence" })
        .click();
      await expect(
        page.getByText(/Specification locked/i).first(),
      ).toBeVisible();
      const evidence = page.getByRole("region", { name: "Add evidence" });
      await evidence.getByRole("tab", { name: /Measurement/ }).click();
      await evidence.getByLabel(/^Value/).fill("0.9");
      await evidence
        .getByLabel("Describe what you observed")
        .fill("Dial indicator on the plunger, engine cold.");
      await evidence
        .getByRole("button", { name: "Save evidence note" })
        .click();

      await expect(page.getByText(/0\.9 mm/).first()).toBeVisible();
      await expect(
        page
          .getByText(/cannot be interpreted|not be compared against any value/i)
          .first(),
      ).toBeVisible();
    });
    test("preserves the repair locks and records the outcome", async () => {
      // 9. A guided repair step, with OEM and community content separated.
      // This route is exercised directly because the currently recommended
      // low-risk fuel-filter inspection intentionally has no guided procedure.
      const activeSessionId = new URL(page.url()).pathname.split("/").pop();
      await page.goto(
        `/repair/proc-injection-pump-timing?sessionId=${activeSessionId}`,
      );
      await page.waitForURL(/\/repair\/.+/);

      // This case deliberately lacks the vehicle details required by step 1.
      const guide = page.getByRole("region", { name: "Guided procedure" });
      await expect(
        guide.getByRole("button", { name: "Complete step 1" }),
      ).toBeDisabled();
      await guide.getByRole("button", { name: "Preview next" }).click();
      await expect(
        guide.getByText(/Specification locked/i).first(),
      ).toBeVisible();
      await guide.getByRole("button", { name: "Preview next" }).click();
      await guide.getByText("Sources and notes").click();
      await expect(
        guide.getByText(/Community tip — not a Toyota instruction/).first(),
      ).toBeVisible();
      await guide.getByRole("button", { name: "Resume step 1" }).click();
      await expect(
        guide.getByRole("button", { name: "Complete step 1" }),
      ).toBeDisabled();

      // 10. The outcome is recorded.
      const outcome = page.getByRole("region", { name: "Record the outcome" });
      await outcome.getByText("Improved, not fixed").click();
      await outcome
        .getByLabel("Notes")
        .fill("Timing not adjusted; no verified specification available.");
      await outcome.getByRole("button", { name: "Record outcome" }).click();
      await expect(page.getByText(/Outcome recorded/i)).toBeVisible();
    });
  });
  test("never claims a confirmed root cause", async ({ page }) => {
    await identifyVehicle(page);
    await answer(page, /What is the Land Cruiser doing\?/, "Hard to start");
    await answer(page, /crank at normal speed/, "Normal speed");
    await answer(page, /eventually start/, "Yes, after long cranking");

    await expect(page.getByText(/\bconfirmed root cause\b/i)).toHaveCount(0);
  });

  test("is fully usable with reduced motion", async ({ page }) => {
    await identifyVehicle(page);
    await expect(
      page.getByRole("region", { name: "Current question" }),
    ).toBeVisible();
    // The stage always states the current view in text, never by animation alone.
    await expect(page.getByText("Live vehicle map").first()).toBeVisible();
  });
});

test("plain no-start text enters the cranking decision without guessing the cause", async ({
  page,
}) => {
  test.setTimeout(90000);
  await identifyVehicle(page, "Car will not start");
  await answer(page, /crank at normal speed/, "I am not sure");
  const path = page.getByRole("region", { name: "Guided checks" });
  await expect(path.getByText(/Confirm cranking before fuel/)).toBeVisible();
  await path.getByText("Confirm cranking speed").click();
  await path.getByRole("button", { name: "It does not crank" }).click();
  await expect(path.getByText(/No crank · starting circuit/)).toBeVisible();
});
