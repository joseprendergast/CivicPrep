import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("mobile home, continuous practice, missed review, saved progress and source guidance", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) requests.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Continue without location" }).click();
  await expect(
    page.getByRole("button", { name: "Start practice" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /Before October 20/ }).click();
  await expect(page.getByText("100 study questions")).toBeVisible();
  await page.screenshot({ path: ".review/mobile-home.png", fullPage: true });
  await page
    .getByRole("button", { name: "Start practice", exact: true })
    .click();
  const first = await page.locator("h1").innerText();
  await expect(
    page.getByRole("button", { name: "I recalled it", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Reveal official answers" }).click();
  await page.screenshot({
    path: ".review/mobile-practice.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Need more practice", exact: true })
    .click();
  await expect(page.getByText("Question 2 of 100")).toBeVisible();
  await expect(page.locator("h1")).not.toHaveText(first);
  await page.getByRole("button", { name: "End session" }).click();
  await page.getByLabel("Practice focus").selectOption("missed");
  await page
    .getByRole("button", { name: "Start practice", exact: true })
    .click();
  await expect(page.locator("h1")).toHaveText(first);
  await page.getByRole("button", { name: "Reveal official answers" }).click();
  await page
    .getByRole("button", { name: "I recalled it", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "One step closer." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to study home" }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Before October 20/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Sources & guidance" }).click();
  await expect(
    page.getByRole("link", { name: "the House", exact: true }),
  ).toHaveAttribute(
    "href",
    "https://www.house.gov/representatives/find-your-representative",
  );
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
for (const version of ["2008", "2025"])
  for (const special of [false, true])
    for (const pass of [false, true]) {
      test(`${version} ${special ? "65/20" : "standard"} simulation ${pass ? "passes" : "fails"} at official threshold`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/");
        await page.getByRole("button", { name: "Continue without location" }).click();
        await page
          .getByRole("button", {
            name:
              version === "2008"
                ? /Before October 20/
                : /On or after October 20/,
          })
          .click();
        if (special) {
          await page
            .getByText("Not sure, or eligible for special consideration?")
            .click();
          await page.getByRole("checkbox").check();
        }
        await page.getByRole("button", { name: "Start simulation" }).click();
        const target =
          version === "2025" && !special ? (pass ? 12 : 9) : pass ? 6 : 5;
        for (let i = 0; i < target; i++) {
          await expect(page.getByText(`Question ${i + 1} of`)).toBeVisible();
          await page
            .getByRole("button", { name: "Reveal official answers" })
            .click();
          await page
            .getByRole("button", {
              name: pass ? "I recalled it" : "Need more practice",
              exact: true,
            })
            .click();
        }
        await expect(page.locator("h1")).toHaveText(
          pass ? "A strong rehearsal." : "Keep building your recall.",
        );
        await expect(
          page.getByText(
            `${pass ? target : 0} correct out of ${target} answered.`,
          ),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Reveal official answers" }),
        ).toHaveCount(0);
      });
    }
test("2025 challenge covers all 128 without repeats, resumes and isolates tracks", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continue without location" }).click();
  await page.getByRole("button", { name: /On or after October 20/ }).click();
  const seen = new Set<string>();
  for (let round = 0; round < 13; round++) {
    await page
      .getByRole("button", {
        name: round ? "Continue challenge" : "Start challenge",
        exact: true,
      })
      .click();
    const length = round === 12 ? 8 : 10;
    for (let i = 0; i < length; i++) {
      const text = await page.locator("h1").innerText();
      expect(seen.has(text)).toBe(false);
      seen.add(text);
      await page
        .getByRole("button", { name: "Reveal official answers" })
        .click();
      await page
        .getByRole("button", { name: "I recalled it", exact: true })
        .click();
    }
    await page.getByRole("button", { name: "Back to study home" }).click();
    if (round === 0) await page.reload();
  }
  expect(seen.size).toBe(128);
  await expect(page.getByText("128 of 128 covered")).toBeVisible();
  await page.getByRole("button", { name: /Before October 20/ }).click();
  await expect(page.getByText("0 of 100 covered")).toBeVisible();
});
test("desktop, narrow mobile, dark mode, zoom-friendly document, direct links and retired API", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByRole("button", { name: "Continue without location" }).click();
  await page.getByRole("button", { name: /On or after October 20/ }).click();
  await page.screenshot({ path: ".review/desktop-home.png", fullPage: true });
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.locator("html")).toHaveClass("dark");
  await page.screenshot({ path: ".review/desktop-dark.png", fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: ".review/narrow-dark.png", fullPage: true });
  await expect(page.locator("meta[name=viewport]")).not.toHaveAttribute(
    "content",
    /maximum-scale/,
  );
  await page.goto("/test");
  await page.getByRole("button", { name: "Begin session" }).click();
  await expect(page.getByText("Question 1 of 20 maximum")).toBeVisible();
  expect((await request.get("/api/questions")).status()).toBe(410);
});

test("mobile source/local guidance, keyboard access and automated accessibility", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Continue without location" }).click();
  await page.getByRole("button", { name: /On or after October 20/ }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("civicprep.v2")!);
    saved.history = { "2025:29": { attempts: 1, correct: 0, missed: true } };
    localStorage.setItem("civicprep.v2", JSON.stringify(saved));
  });
  await page.reload();
  await page.getByLabel("Practice focus").selectOption("missed");
  await page
    .getByRole("button", { name: "Start practice", exact: true })
    .click();
  await expect(page.locator("h1")).toHaveText("Name your U.S. representative.");
  await page.getByRole("button", { name: "Reveal official answers" }).click();
  await expect(
    page.getByRole("heading", { name: "USCIS location guidance" }),
  ).toBeVisible();
  await expect(page.getByText(/Answers will vary/)).toBeVisible();
  await expect(page.getByText(/Weehawken/)).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Study home" }).click();
  await page.getByRole("button", { name: "Use dark theme" }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Sources & guidance" }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
