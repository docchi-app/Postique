// "Still our example words" (src/ui/ExampleWords.tsx) stands between the preview's Save or Share and the Save sheet when the
// post still shows our example words. Call right after that tap: it goes on with "Save anyway" / "Share anyway", and does
// nothing when the reminder is not there.
export async function anyway(page) {
  // Either the reminder or the Save sheet follows the tap; with neither in 2 s there is nothing to go on from.
  await page
    .locator('.exw [role=dialog], .sheet-wrap:not(.exw) .sheet')
    .first()
    .waitFor({ timeout: 2000 })
    .catch(() => {});
  const on = page.locator('.exw button.secondary');
  if (!(await on.count())) return;
  // The reminder ignores taps for its first 400 ms (a double tap on Save must not press it).
  await page.waitForTimeout(450);
  await on.click();
}
