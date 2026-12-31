import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await b.newPage({ reducedMotion: "reduce" });
  const errors = [];
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const input = (name) => p.getByLabel(name, { exact: true });
  const codes = () => p.locator(".sf-symbol b").allTextContents();
  const screen = (path) => p.waitForSelector('[data-screen="' + path + '"]');
  const base = "http://localhost:5173/";
  const snap = async (name) => {
    await p.mouse.move(0, 0);
    await p.screenshot({
      path: "design-system/screener-" + name + ".png",
      fullPage: true,
    });
  };
  await p.goto(base + "#screener");
  await screen("screener");
  await p.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 500, 680, 768, 960, 1024, 1151, 1280, 1440]) {
    await p.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
    for (const view of [
      "Fundamentals",
      "Technicals",
      "Settlements",
      "Overview",
    ]) {
      await btn(view).click();
      const info = await p.evaluate(() => {
        const table = document.querySelector(".sf-output .scroll-table");
        return {
          width: document.body.scrollWidth,
          extra: table.scrollWidth - table.clientWidth,
          visible: [...table.querySelectorAll("tbody tr")].filter(
            (r) => r.getBoundingClientRect().bottom <= innerHeight,
          ).length,
        };
      });
      assert.equal(info.width, width);
      if (width >= 1280)
        assert.ok(info.extra <= 1, view + " too wide at " + width);
      if (width === 1280) assert.ok(info.visible >= 8);
    }
    await btn("All stocks").click();
    if (width === 375 || width === 1440) await snap(width);
  }
  await btn("Toggle light and dark").click();
  await p.waitForSelector('html[data-theme="dark"]');
  await snap("dark");
  await btn("Toggle light and dark").click();
  await btn("High settlement").click();
  assert.deepEqual(await codes(), ["SYS", "HUBC", "OGDC", "FFC"]);
  await snap("settlements");
  await input("Max. P/E").fill("8");
  await input("Min. RSI").fill("60");
  assert.deepEqual(await codes(), ["HUBC"]);
  await btn("Watch HUBC").click();
  await btn("Save filters").click();
  await input("Screen name").fill("Settlement leaders");
  await btn("Save screen").click();
  await btn("Saved").waitFor();
  await btn("Reset").click();
  assert.equal((await codes()).length, 12);
  await btn("Dividend income").click();
  assert.deepEqual(await codes(), ["FFC", "HBL", "HUBC", "MEBL", "OGDC"]);
  await btn("Save filters").click();
  await input("Screen name").fill("Settlement leaders");
  await btn("Save screen").click();
  await p.getByRole("alert").waitFor();
  await input("Screen name").fill("Income");
  await btn("Save screen").click();
  await p.locator(".sf-status a").click();
  await screen("dashboard");
  await p.getByText("Settlement leaders", { exact: true }).click();
  await p.waitForSelector(".sf-output");
  assert.deepEqual(await codes(), ["HUBC"]);
  assert.equal(await btn("Watch HUBC").getAttribute("aria-pressed"), "true");
  await p.locator(".sf-symbol a").click();
  await screen("stock/HUBC");
  await p.goBack();
  await btn("Saved").waitFor();
  assert.deepEqual(await codes(), ["HUBC"]);
  await input("Saved screens").selectOption({ label: "Income" });
  await btn("Yield").click();
  assert.deepEqual(await codes(), ["OGDC", "MEBL", "HUBC", "HBL", "FFC"]);
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.getByRole("link", { name: "Export CSV" }).click(),
  ]);
  const csv = (await readFile(await file.path(), "utf8"))
    .split(/\r?\n/)
    .map((line) => line.split(","));
  assert.equal(csv.length, 6);
  assert.deepEqual(
    csv.slice(1).map((row) => row[2]),
    await codes(),
  );
  assert.ok(csv.every((row) => row.length === csv[0].length));
  await btn("Delete saved screen").click();
  await p.keyboard.press("Escape");
  await btn("Delete saved screen").click();
  await btn("Delete screen").click();
  assert.equal(await p.locator(".sf-actions option").count(), 2);
  await btn("All stocks").click();
  await input("Min. price").fill("123");
  await input("Max. price").fill("50");
  await p
    .getByText("Minimum price exceeds maximum price.", { exact: true })
    .first()
    .waitFor({ state: "attached" });
  assert.ok(await btn("Save filters").isDisabled());
  await btn("Clear filters").click();
  await input("Min. RSI").fill("110");
  await btn("Clear filters").click();
  await input("Watchlist").check();
  assert.equal((await codes()).length, 7);
  await btn("Low P/E").click();
  assert.deepEqual(await codes(), ["BOP", "HBL", "PSO", "HUBC", "OGDC"]);
  await btn("Momentum").click();
  await input("MACD signal").selectOption({ label: "MACD above signal" });
  assert.ok((await codes()).length > 0);
  await btn("Heatmap").click();
  assert.ok((await p.locator(".sf-map a").count()) > 0);
  await btn("All stocks").click();
  await p.setViewportSize({ width: 375, height: 812 });
  await p.locator(".sf-toggle").click();
  await input("Sector").selectOption("Banks");
  await input("Min. yield %").fill("9");
  await input("Shariah only").check();
  await p.getByText("No matching stocks").waitFor();
  await input("Shariah only").uncheck();
  await p.locator(".sf-apply button").click();
  assert.deepEqual(await codes(), ["HBL"]);
  await p.locator(".sf-ratio").click();
  await screen("settlements/HBL");
  await p.evaluate(() => {
    localStorage.removeItem("farsan.demo.screens");
    localStorage.setItem(
      "farsan.demo.filter",
      JSON.stringify({
        sector: "Power",
        min: 70,
        pe: 0,
        volume: 0,
        shariah: false,
        yieldPct: 0,
      }),
    );
  });
  await p.goto(base + "#screener");
  await screen("screener");
  assert.deepEqual(await codes(), ["HUBC"]);
  assert.deepEqual(errors, []);
  console.log(
    "Screener layouts, presets, combined filters, CSV, saving, links and migration passed",
  );
} finally {
  await b.close();
}
