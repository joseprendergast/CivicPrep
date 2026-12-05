import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const locations = JSON.parse(
  readFileSync("client/src/data/locations.json", "utf8"),
) as {
  kind: string;
  code: string;
  senators: unknown[];
  governor: string | null;
  capital: string | null;
  counties: string[];
}[];
test("nationwide coverage and explicit gaps", () => {
  expect(locations.filter((s) => s.kind === "state")).toHaveLength(50);
  expect(locations).toHaveLength(56);
  expect(locations.flatMap((s) => s.senators)).toHaveLength(100);
  for (const s of locations.filter((s) => s.kind === "state")) {
    expect(s.governor).toBeTruthy();
    expect(s.capital).toBeTruthy();
    expect(s.counties.length).toBeGreaterThan(0);
    expect(s.senators).toHaveLength(2);
  }
  for (const s of locations.filter((s) => s.kind !== "state"))
    expect(s.senators).toEqual([]);
  expect(locations.find((s) => s.code === "MP")?.governor).toBe(
    "David M. Apatang",
  );
  expect(locations.find((s) => s.code === "VI")?.governor).toBe(
    "Albert Bryan Jr.",
  );
});
test("state and county preferences customize answers without a district guess or transmission", async ({
  page,
}) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:3000") &&
      !r.url().startsWith("http://localhost:3000")
    )
      external.push(r.url());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByText("Look up by ZIP or check sources", { exact: true }).click();
  await page
    .getByLabel("State or territory", { exact: true })
    .selectOption("CA");
  await page
    .getByLabel("County or equivalent", { exact: true })
    .selectOption("Los Angeles County");
  await page.getByLabel("ZIP code (optional)").fill("90012");
  await page
    .getByLabel("County or equivalent", { exact: true })
    .selectOption("Los Angeles County");
  await expect(page.getByText(/Governor: Gavin Newsom/)).toBeVisible();
  await expect(page.getByText(/Capital: Sacramento/)).toBeVisible();
  await page.getByRole("button", { name: /On or after October 20/ }).click();
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("civicprep.v2")!);
    s.history = { "2025:23": { attempts: 1, correct: 0, missed: true } };
    localStorage.setItem("civicprep.v2", JSON.stringify(s));
  });
  await page.reload();
  await expect(
    page.getByLabel("State or territory", { exact: true }),
  ).toHaveValue("CA");
  await page.getByLabel("Practice focus").selectOption("missed");
  await page
    .getByRole("button", { name: "Start practice", exact: true })
    .click();
  await page.getByRole("button", { name: "Reveal official answers" }).click();
  await expect(page.getByText(/Alex Padilla/)).toBeVisible();
  await expect(page.getByText(/Adam B. Schiff/)).toBeVisible();
  expect(external).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: ".review/location-answer.png",
    fullPage: true,
  });
});

for (const [zip, state] of [
  ["77002", "TX"],
  ["07086", "NJ"],
])
  test(`ZIP ${zip} suggests ${state}`, async ({ page }) => {
    await page.goto("/");
    await page.getByText("Look up by ZIP or check sources", { exact: true }).click();
    await page.getByLabel("ZIP code (optional)").fill(zip);
    await expect(
      page.getByLabel("State or territory", { exact: true }),
    ).toHaveValue(state);
    await expect(page.getByText(/State suggested from a 2020/)).toBeVisible();
  });
test("ambiguous and unknown ZIP require explicit state", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Look up by ZIP or check sources", { exact: true }).click();
  await page.getByLabel("ZIP code (optional)").fill("02861");
  await expect(
    page.getByLabel("State or territory", { exact: true }),
  ).toHaveValue("");
  await expect(page.getByText(/crosses state lines/)).toBeVisible();
  await page
    .getByLabel("State or territory", { exact: true })
    .selectOption("RI");
  await expect(page.getByText(/Capital: Providence/)).toBeVisible();
  await page.getByLabel("ZIP code (optional)").fill("00000");
  await expect(page.getByText(/ZIP not covered/)).toBeVisible();
});

for (const [code, name, source] of [
  ["MP", "David M. Apatang", "https://www.cnmilicensing.gov.mp/"],
  ["VI", "Albert Bryan Jr.", "https://www.vi.gov/governor-bryan/"],
])
  test(`${code} governor is shown with its official source in both question banks`, async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByText("Look up by ZIP or check sources", { exact: true }).click();
    await page
      .getByLabel("State or territory", { exact: true })
      .selectOption(code);
    const county = page.getByLabel("County or equivalent", { exact: true });
    if (await county.isEnabled()) {
      await page.getByRole("button", { name: "Continue with state only" }).click();
    }
    await expect(
      page.getByText(`Governor: ${name}.`, { exact: false }),
    ).toBeVisible();
    for (const [version, number] of [
      ["2008", 43],
      ["2025", 61],
    ]) {
      await page
        .getByRole("button", {
          name:
            version === "2008" ? /Before October 20/ : /On or after October 20/,
        })
        .click();
      await page.evaluate(
        ({ version, number }) => {
          const s = JSON.parse(localStorage.getItem("civicprep.v2")!);
          s.history = {
            [`${version}:${number}`]: { attempts: 1, correct: 0, missed: true },
          };
          localStorage.setItem("civicprep.v2", JSON.stringify(s));
        },
        { version, number },
      );
      await page.reload();
      await page.getByLabel("Practice focus").selectOption("missed");
      await page
        .getByRole("button", { name: "Start practice", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Reveal official answers" })
        .click();
      await expect(page.getByText(name, { exact: true })).toBeVisible();
      await expect(
        page.getByRole("link", {
          name: "Official location source",
          exact: true,
        }),
      ).toHaveAttribute("href", source);
      await page
        .getByRole("button", { name: "Need more practice", exact: true })
        .click();
      await page.getByRole("button", { name: "Back to study home" }).click();
    }
  });
