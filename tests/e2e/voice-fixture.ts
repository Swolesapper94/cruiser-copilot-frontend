import type { Page } from "@playwright/test";
export async function voice(page: Page) {
  // No permission prompts or audio in CI. Only exercise the browser event contract.
  await page.addInitScript(() => {
    const browser = window as unknown as {
      SpeechRecognition: unknown;
      phrase?: (text: string) => void;
      denied?: boolean;
      active?: boolean;
    };
    browser.SpeechRecognition = class {
      onresult!: (e: unknown) => void;
      onerror!: (e: unknown) => void;
      start() {
        if (browser.denied) {
          this.onerror({ error: "not-allowed" });
          return;
        }
        browser.active = true;
        browser.phrase = (text: string) =>
          this.onresult({
            resultIndex: 0,
            results: [{ isFinal: true, 0: { transcript: text } }],
          });
      }
      abort() {
        browser.active = false;
      }
    };
  });
  return (text: string) =>
    page.evaluate(
      (t) =>
        (window as unknown as { phrase: (text: string) => void }).phrase(t),
      text,
    );
}
