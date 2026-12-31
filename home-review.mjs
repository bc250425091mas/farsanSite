import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(4000);
  const base = "http://localhost:5173/";
  const home = async () => {
    await p.goto(base + "#home");
    await p.waitForSelector(".market-board");
  };
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(base);
  await p.waitForSelector(".market-board");
  await p.evaluate(() => document.fonts.ready);
  const shot = (name) =>
    p.screenshot({ path: "design-system/" + name + ".png", fullPage: true });
  for (const width of [
    320, 375, 425, 510, 680, 768, 851, 901, 991, 1024, 1171, 1280, 1440,
  ]) {
    await p.setViewportSize({
      width,
      height: width === 1280 ? 720 : width === 375 ? 812 : 920,
    });
    if (width === 1440 || width === 375) await shot("home-" + width);
    const info = await p.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      return {
        width: document.body.scrollWidth,
        overlap:
          box(".ranges").right > box(".chart-nav .flex").left ||
          box(".ranges").left < box(".chart h2").right,
        table: box(".board-table table").width - box(".board-table").width,
        visibleRows: [
          ...document.querySelectorAll(".board-table tbody tr"),
        ].filter(
          (row) => row.getBoundingClientRect().bottom <= window.innerHeight,
        ).length,
      };
    });
    if (info.width > width || info.overlap || info.table > 1)
      errors.push({ width, info });
    if (width === 375) {
      console.log("Fully visible stock rows at 375 × 812", info.visibleRows);
      assert.ok(info.visibleRows >= 2);
    }
    if (width === 1280) {
      console.log("Fully visible stock rows at 1280 × 720", info.visibleRows);
      assert.ok(info.visibleRows >= 4);
    }
  }
  await btn("Toggle light and dark").click();
  await p.waitForSelector('html[data-theme="dark"]');
  await shot("home-dark");
  await btn("Toggle light and dark").click();
  await btn("KMI-30").click();
  await p.getByRole("heading", { name: "KMI-30 Index" }).waitFor();
  await btn("1W").click();
  await btn("Show candlesticks").click();
  assert.equal(await p.locator(".plot g").count(), 60);
  await btn("All Stocks").click();
  assert.equal(await p.locator(".board-table tbody tr").count(), 12);
  await btn("Losers").click();
  assert.equal(await p.locator(".board-table tbody .positive").count(), 0);
  await btn("Watch WTL").click();
  await p.locator(".mosaic a").first().click();
  await p.waitForSelector('[data-screen="markets/Banks"]');
  assert.equal(
    await p.getByLabel("Sector", { exact: true }).inputValue(),
    "Banks",
  );
  await home();
  await p.getByText("LIPI net").click();
  await p.getByText("Local investor activity").waitFor();
  await home();
  await p.locator(".predictions .call").first().click();
  await p.getByText("Follow", { exact: true }).first().click();
  await p.goto(base + "#academy/flows/0");
  await btn("Mark complete").click();
  await home();
  await btn("Log in").click();
  await btn("Open My Dashboard").click();
  await p.waitForSelector(".personal");
  assert.equal(await p.locator(".personal .stockrow").count(), 7);
  await p.getByText("Target 158.00").waitFor();
  await p.getByText("1 / 3 lessons").waitFor();
  await p.getByLabel("Alert price").fill("232");
  await btn("Add alert").click();
  await p.reload();
  await p.getByText("OGDC · Above Rs. 232").waitFor();
  await p.locator("aside .wordmark").click();
  await p.setViewportSize({ width: 375, height: 810 });
  await btn("Open menu").click();
  await p.keyboard.press("Escape");
  await p.keyboard.press("Control+k");
  await p.keyboard.type("HBL");
  await p.locator(".result").click();
  await p.getByText("Open stock details").click();
  await p.waitForSelector('[data-screen="stock/HBL"]');
  assert.deepEqual(errors, []);
  console.log("Market overview and personal tools passed");
} finally {
  await browser.close();
}
