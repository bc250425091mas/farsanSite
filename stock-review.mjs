import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  const issues = [];
  p.on("pageerror", (err) => issues.push(err.message));
  p.on("response", (res) => {
    if (res.status() >= 400) issues.push(res.url());
  });
  p.on("console", (msg) => {
    if (msg.type() === "error") issues.push(msg.text());
  });
  p.setDefaultTimeout(4500);
  const base = "http://localhost:5173/";
  const screen = (path) => p.waitForSelector('[data-screen="' + path + '"]');
  const visit = async (path) => {
    await p.goto(base + "#" + path);
    await screen(path);
  };
  const nav = p.getByRole("navigation", { name: "Stock sections" });
  const section = async (name) => {
    await nav.getByRole("link", { name, exact: true }).click();
    await nav
      .locator("a[aria-current=page]")
      .filter({ hasText: name })
      .waitFor();
  };
  const button = (name) => p.getByRole("button", { name, exact: true });
  const shot = async (name) => {
    await p.mouse.move(0, 0);
    await p.screenshot({
      path: "design-system/stock-" + name + ".png",
      fullPage: true,
      animations: "disabled",
    });
  };
  await visit("home");
  await p.locator('.board-table a[href="#stock/HUBC"]').click();
  await screen("stock/HUBC");
  await p.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 500, 681, 768, 951, 1024, 1280, 1440]) {
    await p.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
    for (const tab of [
      "",
      "financials",
      "technicals",
      "settlements",
      "announcements",
      "predictions",
      "comparison",
    ]) {
      const route = "stock/HUBC" + (tab ? "/" + tab : "");
      await visit(route);
      const ok = await p.evaluate(() => {
        const el = document.querySelector(".eq-sticky nav");
        const a = el.querySelector("a[aria-current]");
        const r = a.getBoundingClientRect(),
          panel = el.getBoundingClientRect();
        return (
          document.body.scrollWidth <= innerWidth &&
          el.clientHeight <= 45 &&
          r.left >= panel.left - 1 &&
          r.right <= panel.right + 1 &&
          [...el.children].every((link) => link.scrollHeight <= 43)
        );
      });
      if (!ok) issues.push([width, route]);
      if (!tab && (width === 375 || width === 1440)) await shot(width);
      if (width === 1440 && tab === "financials") await shot(tab);
    }
  }
  await section("Overview");
  await button("Toggle light and dark").click();
  await p.waitForSelector("html[data-theme=dark]");
  await shot("dark");
  await button("Toggle light and dark").click();
  await button("Add to watchlist").click();
  await p.reload();
  await button("Remove from watchlist").waitFor();
  const plot = p.getByRole("slider", { name: "Inspect price history" });
  for (const [period, bars] of [
    ["1Y", 252],
    ["6M", 126],
    ["3M", 63],
    ["1M", 21],
    ["1W", 5],
    ["1D", 60],
  ]) {
    await button(period).click();
    assert.equal(await p.locator(".eq-plot svg g").count(), bars);
    assert.match(await plot.getAttribute("aria-valuetext"), /close 145.24/);
  }
  await plot.focus();
  await plot.press("ArrowLeft");
  assert.match(await plot.getAttribute("aria-valuetext"), /14:25/);
  await button("3M").click();
  await button("Show line chart").click();
  assert.equal(await p.locator(".eq-plot polyline").count(), 3);
  await button("20-day moving average").click();
  assert.equal(await p.locator(".eq-plot polyline").count(), 2);
  await button("Expand chart").click();
  await button("Collapse chart").click();
  await section("Financials");
  await button("Annual").click();
  await p.getByRole("table", { name: "Annual financial results" }).waitFor();
  await section("Technicals");
  await p.getByText("RSI (14)").waitFor();
  await section("Predictions");
  await button("Follow").click();
  await visit("dashboard");
  await p.getByText("Target 158.00").waitFor();
  await visit("stock/HUBC");
  await section("Settlements");
  await button("5D").click();
  assert.equal(await p.locator(".eq-settled tbody tr").count(), 5);
  assert.match(
    await p.locator(".eq-settled tbody tr").first().innerText(),
    /38.50\s+27.72\s+72%/,
  );
  await p.getByText("Full report").click();
  await screen("settlements/HUBC/UIN/2025-06-17/5");
  assert.equal(await p.locator(".report-ledger tbody tr").count(), 5);
  await p.setViewportSize({ width: 375, height: 812 });
  await visit("stock/HUBC");
  await section("Announcements");
  await p.locator(".eq-notices summary").first().click();
  await p.locator(".eq-notices details[open] p").waitFor();
  await section("Comparison");
  await p.getByLabel("Compare another stock").selectOption("OGDC");
  await p.locator('a[href="#stock/OGDC"]').click();
  await screen("stock/OGDC");
  await visit("stock/WTL/predictions");
  await p.getByText("No predictions", { exact: false }).waitFor();
  await section("Comparison");
  await p.getByText("No other companies", { exact: false }).waitFor();
  await visit("stock/UNKNOWN");
  await p.getByText("Stock unavailable").waitFor();
  await visit("markets");
  const codes = await p
    .locator('table a[href^="#stock/"]')
    .evaluateAll((links) => links.map((a) => a.hash.slice(1)));
  assert.equal(codes.length, 12);
  for (const code of codes) {
    await visit(code);
    assert.equal(await p.locator("h1").innerText(), code.split("/")[1]);
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 375);
    assert.doesNotMatch(
      await p.locator(".equity").innerText(),
      /NaN|Infinity|undefined/,
    );
  }
  assert.deepEqual(issues, []);
  console.log(
    "All symbols, price charts, stock tabs, linked reports and dashboard checks passed",
  );
} finally {
  await browser.close();
}
