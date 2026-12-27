import { expect, test } from "@playwright/test";
test("linked cases retain the vehicle log and separate new evidence", async ({
  page,
  request,
}) => {
  const endpoint = process.env.TEST_LOCAL_API ?? "http://127.0.0.1:4000";
  if (new URL(endpoint).hostname !== "127.0.0.1") throw Error("Local fixtures only");
  const response = await request.post(endpoint + "/api/sessions", {
    data: { complaint: "Cold start" },
  });
  const { session, sessionAccessToken } = await response.json();
  await page.goto("/");
  await page.evaluate(
    ({ id, token }) =>
      localStorage.setItem("cruiser-copilot:session:" + id, token),
    { id: session.id, token: sessionAccessToken },
  );
  await page.goto("/diagnose/" + session.id);
  const history = page.getByRole("button", { name: "Vehicle history" });
  await history.click();
  await page.getByLabel("Activity").selectOption("Repair");
  await page.getByLabel("What happened?").fill("Changed filter");
  await page.getByLabel(/Odometer/).fill("240000");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("Entry saved.")).toBeVisible();
  await page.reload();
  await history.click();
  await expect(page.getByText(/km · Changed filter/)).toBeVisible();
  await page.getByText("New case for this vehicle").click();
  await page.getByLabel("New complaint").fill("Starting issue returned");
  await page.getByRole("button", { name: "Start new case" }).click();
  await expect(
    page.getByRole("heading", { name: "Starting issue returned" }),
  ).toBeVisible();
  await history.click();
  await expect(page.getByText(/km · Changed filter/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Open case/ })).toHaveCount(2);
});
