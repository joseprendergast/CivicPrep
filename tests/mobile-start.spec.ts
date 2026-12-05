import { test, expect } from "@playwright/test";
test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
for (const version of ["2008", "2025"])
  test(`fresh touch setup starts ${version} without optional location, then answers and Stats`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("./");
    const start = page.getByRole("button", { name: "New test", exact: true });
    await expect(start).toBeEnabled();
    expect(
      await start.evaluate((e) => {
        const r = e.getBoundingClientRect();
        return e.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }),
    ).toBe(true);
    await start.tap();
    await expect(page.getByRole("status")).toContainText(
      "Choose your state and county first",
    );
    await expect(page.locator("#first-location-choice")).toBeFocused();
    await page.getByRole("button", { name: "Continue without location" }).tap();
    await page
      .getByRole("button", {
        name:
          version === "2008" ? /Before October 20/ : /On or after October 20/,
      })
      .tap();
    await page
      .getByRole("button", { name: new RegExp(`^Start test · ${version}`) })
      .tap();
    await expect(page.locator(".question-progress")).toContainText(
      version === "2008" ? "Question 1 of 10" : "Question 1 of 20",
    );
    await page.getByRole("button", { name: "Reveal official answers" }).tap();
    await page
      .getByRole("button", { name: "I recalled it", exact: true })
      .tap();
    await expect(page.locator(".question-progress")).toContainText(
      "Question 2 of",
    );
    await page.getByRole("button", { name: "Stats", exact: true }).tap();
    await expect(page.locator("#study-stats")).toBeInViewport();
    await expect(page.locator("#study-stats")).toContainText(
      "Questions practiced",
    );
    expect(errors).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
test("returning browser tap starts saved version immediately", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Continue without location" }).tap();
  await page.getByRole("button", { name: /Before October 20/ }).tap();
  await page.reload();
  await page.getByRole("button", { name: "New test", exact: true }).tap();
  await expect(page.locator(".question-progress")).toContainText(
    "Question 1 of 10",
  );
});
test("blocked storage still allows setup, answering and Stats for this visit", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    Storage.prototype.setItem = () => {
      throw new DOMException("Blocked", "QuotaExceededError");
    };
  });
  await page.goto("./");
  await page.getByRole("button", { name: "New test", exact: true }).tap();
  await page.getByRole("button", { name: "Continue without location" }).tap();
  await page.getByRole("button", { name: /On or after October 20/ }).tap();
  await page.getByRole("button", { name: /^Start test · 2025/ }).tap();
  await page.getByRole("button", { name: "Reveal official answers" }).tap();
  await page
    .getByRole("button", { name: "Need more practice", exact: true })
    .tap();
  await expect(page.locator(".question-progress")).toContainText(
    "Question 2 of",
  );
  await page.getByRole("button", { name: "Stats", exact: true }).tap();
  await expect(page.locator("#study-stats")).toBeInViewport();
});
test("Stats and Review guide fresh visitors instead of doing nothing", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Stats", exact: true }).tap();
  await expect(page.getByRole("status")).toContainText("view progress");
  await expect(page.locator("#first-filing-choice")).toBeFocused();
  await page.getByRole("button", { name: "Review", exact: true }).tap();
  await expect(page.getByRole("status")).toContainText("review questions");
});
