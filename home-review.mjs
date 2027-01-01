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
  const plot = p.locator(".plot");
  const tip = plot.locator(".tooltip");
  const inspect = async (fraction) => {
    const box = await plot.boundingBox();
    await p.mouse.move(box.x + fraction * box.width, box.y + 50);
    await tip.waitFor();
    const valid = await tip.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const bounds = el.parentElement.getBoundingClientRect();
      const dot = el.parentElement
        .querySelector(".cross i")
        .getBoundingClientRect();
      const clear =
        rect.right <= dot.left ||
        rect.left >= dot.right ||
        rect.bottom <= dot.top ||
        rect.top >= dot.bottom;
      return (
        clear &&
        rect.width >= 200 &&
        rect.top >= bounds.top &&
        rect.bottom <= bounds.bottom &&
        rect.left >= bounds.left &&
        rect.right <= bounds.right &&
        el.scrollWidth <= el.clientWidth &&
        [...el.querySelectorAll("b")].every((b) => b.offsetHeight <= 21)
      );
    });
    assert.ok(
      valid,
      "Tooltip near " + fraction + " of " + box.width + "px plot",
    );
  };
  for (const width of [
    320, 375, 425, 510, 680, 768, 851, 901, 991, 1024, 1171, 1280, 1440,
  ]) {
    await p.setViewportSize({
      width,
      height: width === 1280 ? 720 : width === 375 ? 812 : 920,
    });
    if (width === 1440 || width === 375) await shot("home-" + width);
    if ([320, 375, 680, 901, 1280, 1440].includes(width)) {
      for (const x of [0.005, 0.5, 0.995]) await inspect(x);
      await p.mouse.move(0, 0);
      await tip.waitFor({ state: "hidden" });
    }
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
  await inspect(172 / 240);
  assert.match(
    await tip.innerText(),
    /13:05 PKT.*122,925.67.*\+727.83.*0.60%/s,
  );
  await plot.focus();
  await p.keyboard.press("Home");
  assert.match(await tip.innerText(), /09:30 PKT.*0.00M/s);
  await p.keyboard.press("End");
  assert.match(await tip.innerText(), /14:30 PKT.*123,482.16.*648.52M/s);
  await p.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });
  await btn("Expand chart").click();
  await inspect(0.72);
  await btn("Collapse chart").click();
  await btn("Toggle light and dark").click();
  await p.waitForSelector('html[data-theme="dark"]');
  await shot("home-dark");
  await btn("Toggle light and dark").click();
  await btn("KMI-30").click();
  await p.getByRole("heading", { name: "KMI-30 Index" }).waitFor();
  await inspect(0.999);
  assert.match(await tip.innerText(), /-712.53/);
  await btn("1W").click();
  await btn("Show candlesticks").click();
  assert.equal(await p.locator(".plot g").count(), 60);
  await inspect(0.999);
  assert.match(
    await tip.innerText(),
    /18 Jun 2025.*Open.*High.*Close.*186,127.43.*Low/s,
  );
  await p.setViewportSize({ width: 375, height: 812 });
  await inspect(0.5);
  await p.setViewportSize({ width: 1440, height: 920 });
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
