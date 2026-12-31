import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") issues.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.status() >= 400) issues.push(res.url());
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const report = page.getByLabel("Report date");
  const ticker = page.getByLabel("History symbol");
  const history = page.locator(".report-ledger tbody tr");
  const snapshot = async (name) =>
    page.screenshot({ path: "design-system/" + name + ".png", fullPage: true });
  async function csv(name) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name, exact: true }).click(),
    ]);
    const lines = (await readFile(await download.path(), "utf8"))
      .split(/\r?\n/)
      .map((row) => row.split(","));
    assert.ok(lines.every((row) => row.length === lines[0].length));
    return lines;
  }
  await page.goto("http://localhost:5173/#home");
  await page.locator('.reports a[href="#settlements/HUBC"]').click();
  await page.waitForSelector(".report-chart");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 501, 768, 990, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of ["UIN settlement", "FIPI", "LIPI"]) {
      await button(name).click();
      await page.waitForSelector(
        '.report-tools button[aria-pressed=true]:text-is("' + name + '")',
      );
      const fits = await page.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          [...document.querySelectorAll(".scale-rule span")].every(
            (x) => x.clientHeight < 20,
          ) &&
          document.querySelector(".report-chart .report-head").offsetHeight <
            60,
      );
      assert.ok(fits, name + " at " + width);
      if (width === 375 && name === "UIN settlement")
        await snapshot("settlements-375");
      if (width === 1440 && name === "FIPI") await snapshot("fipi-1440");
    }
  }
  await button("UIN settlement").click();
  await ticker.waitFor();
  assert.equal(await ticker.inputValue(), "HUBC");
  assert.equal(await history.count(), 20);
  assert.equal(await history.first().innerText(), "17 Jun\t38.50\t27.72\t72%");
  await snapshot("settlements-1440");
  await button("Toggle light and dark").click();
  await page.waitForSelector("html[data-theme=dark]");
  await snapshot("settlements-dark");
  await button("Toggle light and dark").click();
  const chart = page.getByRole("slider", { name: "Inspect session" });
  await chart.focus();
  await chart.press("ArrowLeft");
  assert.equal(await chart.getAttribute("aria-valuetext"), "16 Jun · 54%");
  await button("Previous report").click();
  await page.waitForURL("**/2025-06-16/20");
  await page.waitForSelector('[data-screen$="/2025-06-16/20"]');
  assert.equal(await history.first().innerText(), "16 Jun\t36.36\t19.63\t54%");
  const prior = await csv("History CSV");
  const avg = prior.slice(1).reduce((sum, row) => sum + Number(row[3]), 0) / 20;
  await button("Next report").click();
  await page.waitForURL("**/2025-06-17/20");
  await page.waitForSelector('[data-screen$="/2025-06-17/20"]');
  assert.equal(
    await page.locator(".report-stats strong").nth(1).innerText(),
    avg + "%",
  );
  await button("Traded").click();
  assert.match(
    await page.locator(".report-list tbody tr").first().innerText(),
    /KEL/,
  );
  const query = page.getByLabel("Filter settlement symbols");
  await query.fill("abc");
  await button("Clear search").click();
  await query.fill("pakistan petroleum");
  await button("Show PPL history").click();
  await page.waitForURL("**/PPL/UIN/**");
  const filtered = await csv("Export CSV");
  assert.equal(filtered.length, 2);
  assert.equal(filtered[1][1], "PPL");
  await button("5 sessions").click();
  await page.waitForURL("**/5");
  await page.reload();
  await ticker.waitFor();
  assert.equal(await ticker.inputValue(), "PPL");
  assert.equal(await history.count(), 5);
  assert.equal((await csv("History CSV")).length, 6);
  await report.selectOption("19");
  await page.waitForSelector('[aria-label="Previous report"]:disabled');
  await button("20 sessions").click();
  await page.waitForURL("**/20");
  await button("FIPI").click();
  await page.getByText("Foreign investor activity").waitFor();
  const foreign = await csv("History CSV");
  await button("LIPI").click();
  await page.getByText("Local investor activity").waitFor();
  const local = await csv("History CSV");
  assert.equal(local.length, 21);
  for (const [i, row] of local.entries()) {
    if (i === 0) continue;
    assert.equal(row[0], foreign[i][0]);
    assert.equal(Number(row[1]) - Number(row[2]), Number(row[3]));
    assert.equal(Number(row[3]) + Number(foreign[i][3]), 0);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await button("UIN settlement").click();
  await button("Show HBL history").click();
  await page.waitForURL("**/HBL/UIN/**");
  await page.getByRole("link", { name: "Open HBL stock details" }).click();
  await page.waitForSelector('[data-screen="stock/HBL"]');
  assert.deepEqual(issues, []);
  console.log(
    "Settlement reports, history, keyboard, investor totals and CSV checks passed",
  );
} finally {
  await browser.close();
}
