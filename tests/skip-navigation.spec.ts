import { test, expect, type Page } from "@playwright/test";

async function snapshot(page: Page) {
  return page.evaluate(() => ({
    url: location.href,
    historyLength: history.length,
    historyState: JSON.stringify(history.state),
    heading: document.querySelector("h1")?.textContent,
    progress: document.querySelector(".question-progress")?.textContent,
    progressValue: document
      .querySelector('progress[aria-label="Session progress"]')
      ?.getAttribute("value"),
    saved: localStorage.getItem("civicprep.v2"),
    revealed: !!document.querySelector(".answer-panel"),
  }));
}
async function activateSkipByKeyboard(page: Page) {
  // Headings receive focus on route/question changes in the actual study flow.
  await page.locator("h1").focus();
  const skip = page.getByRole("link", { name: "Skip to content", exact: true });
  for (let i = 0; i < 24; i++) {
    if (await skip.evaluate((e) => e === document.activeElement)) break;
    await page.keyboard.press("Shift+Tab");
  }
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
}
async function checkPreservation(page: Page) {
  const before = await snapshot(page);
  await activateSkipByKeyboard(page);
  await expect(page.locator("main")).toBeFocused();
  // Cross two rendering frames so a hashchange/router effect cannot hide a reset.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  expect(await snapshot(page)).toEqual(before);
  await expect(page.locator("main")).toBeFocused();
  // Short pages clamp scrolling at the document bottom before main reaches y=0.
  const scroll = await page.locator("main").evaluate((element) => ({
    target: element.getBoundingClientRect().top + window.scrollY,
    limit: Math.max(0, document.documentElement.scrollHeight - innerHeight),
    actual: window.scrollY,
  }));
  expect(
    Math.abs(scroll.actual - Math.min(scroll.target, scroll.limit)),
  ).toBeLessThan(2);
}

test("Skip preserves home route/history and focuses main", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await checkPreservation(page);
});
test("Skip preserves sources route/history and focuses main", async ({
  page,
}) => {
  await page.goto("./");
  await page
    .getByRole("button", { name: "Sources & guidance", exact: true })
    .click();
  await expect(page.locator("h1")).toHaveText("Know what to study.");
  await checkPreservation(page);
});
for (const mode of ["practice", "test", "challenge"] as const)
  test(`Skip preserves an advanced ${mode} session and main focus`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("./");
    await page.getByRole("button", { name: "Continue without location" }).click();
    await page.getByRole("button", { name: /On or after October 20/ }).click();
    await page
      .getByRole("button", {
        name:
          mode === "practice"
            ? "Start practice"
            : mode === "test"
              ? "Start simulation"
              : "Start challenge",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Reveal official answers", exact: true })
      .click();
    await page
      .getByRole("button", { name: "I recalled it", exact: true })
      .click();
    await expect(page.locator(".question-progress")).toContainText(
      "Question 2 of",
    );
    await checkPreservation(page);
    // The preserved session must still accept the second answer.
    await page
      .getByRole("button", { name: "Reveal official answers", exact: true })
      .click();
    await checkPreservation(page);
    await page
      .getByRole("button", { name: "I recalled it", exact: true })
      .click();
    await expect(page.locator(".question-progress")).toContainText(
      "Question 3 of",
    );
  });
