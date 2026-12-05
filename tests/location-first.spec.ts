import { expect, test } from "@playwright/test";

const cases = [
  { state: "NJ", county: "Hudson County", governor: "Mikie Sherrill", district: "08", districtList: ["", "08", "09", "10"], representative: "Robert Menendez", version: "2008", question: 23, questions: 100 },
  { state: "FL", county: "Miami-Dade County", governor: "Ron DeSantis", district: "27", districtList: ["", "24", "26", "27", "28"], representative: "Maria Elvira Salazar", version: "2025", question: 29, questions: 128 },
] as const;

for (const c of cases) {
  test(c.county + " starts with state and county, and only uses a confirmed district", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-05T18:00:00Z"));
    const errors: string[] = [];
    const external: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (req) => {
      if (!req.url().startsWith("http://127.0.0.1:")) external.push(req.url());
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("./");
    const state = page.getByLabel("State or territory", { exact: true });
    const county = page.getByLabel("County or equivalent", { exact: true });
    const district = page.getByLabel("U.S. House district (if known)", { exact: true });
    await expect(state).toBeVisible();
    await expect(county).toBeDisabled();
    await page.getByRole("button", { name: "New test", exact: true }).click();
    await expect(state).toBeFocused();
    await state.selectOption(c.state);
    await county.selectOption(c.county);
    await expect(page.getByText("Governor: " + c.governor, { exact: false })).toBeVisible();
    await expect(district).toHaveValue("");
    await expect(page.getByText("U.S. representative:", { exact: false })).toHaveCount(0);
    await expect(page.getByText(c.county + " spans multiple House districts.", { exact: false })).toBeVisible();
    expect(await district.locator("option").evaluateAll((options) => options.map((x) => (x as HTMLOptionElement).value))).toEqual(c.districtList);
    await district.selectOption(c.district);
    await expect(page.getByText("U.S. representative: " + c.representative, { exact: false })).toBeVisible();
    await page.getByRole("button", { name: c.version === "2008" ? /Before October 20/ : /On or after October 20/ }).click();
    await expect(page.getByText(c.questions + " study questions")).toBeVisible();
    await page.evaluate(({ version, question }) => {
      const saved = JSON.parse(localStorage.getItem("civicprep.v2")!);
      saved.history = { [version + ":" + question]: { attempts: 1, correct: 0, missed: true } };
      localStorage.setItem("civicprep.v2", JSON.stringify(saved));
    }, c);
    await page.reload();
    await expect(state).toHaveValue(c.state);
    await expect(county).toHaveValue(c.county);
    await expect(district).toHaveValue(c.district);
    await page.getByLabel("Practice focus").selectOption("missed");
    await page.getByRole("button", { name: "Start practice", exact: true }).click();
    await page.getByRole("button", { name: "Reveal official answers" }).click();
    await expect(page.locator("aside.dynamic-notice")).toContainText(c.representative);
    await expect(page.locator("aside.dynamic-notice")).toContainText(c.county);
    const oldCounty = c.county;
    await page.getByRole("button", { name: "Study home", exact: true }).click();
    await state.selectOption(c.state === "NJ" ? "FL" : "NJ");
    await expect(county).toHaveValue("");
    await expect(page.getByText(oldCounty, { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(external).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("previous-Congress House names stop displaying at turnover", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-01-03T17:00:00Z"));
  await page.addInitScript(() => {
    localStorage.setItem("civicprep.location", JSON.stringify({ state: "NJ", county: "Hudson County", district: "08" }));
  });
  await page.goto("./");
  await expect(page.getByText(/previous Congress/)).toBeVisible();
  await expect(page.getByText("U.S. representative:", { exact: false })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Find your representative/ })).toHaveAttribute("href", "https://www.house.gov/representatives/find-your-representative");
});
