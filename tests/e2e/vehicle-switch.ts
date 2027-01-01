import { expect, type Locator, type Page } from "@playwright/test";

// A draft belongs to the active truck. Playwright dismisses unhandled
// browser dialogs, which would silently cancel the switch.
export async function switchWithDraft(
  page: Page,
  records: Locator,
  vehicle: string,
  accept: boolean,
) {
  const select = records.getByLabel("Active vehicle");
  const previous = await select.inputValue();
  const [prompt] = await Promise.all([
    page.waitForEvent("dialog", { timeout: 8000 }).then(async (dialog) => {
      const message = dialog.message();
      if (accept && dialog.type() === "confirm" && message.startsWith("Switch vehicles?"))
        await dialog.accept();
      else await dialog.dismiss();
      return message;
    }),
    select.selectOption(vehicle),
  ]);
  expect(prompt).toContain("Switch vehicles? The current draft will close.");
  await expect(select).toHaveValue(accept ? vehicle : previous);
}
