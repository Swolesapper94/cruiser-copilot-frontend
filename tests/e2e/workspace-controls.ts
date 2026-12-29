import type { Page } from "@playwright/test";

export async function openTroubleshooting(page: Page) {
  await page.getByRole("button", { name: "Work", exact: true }).click();
  await page.getByRole("button", { name: "Troubleshoot a symptom" }).click();
}
