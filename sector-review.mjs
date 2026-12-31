import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const base = "http://localhost:5173/";
  const visit = async (path) => {
    await p.goto(base + "#" + path);
    await p.locator('[data-screen="' + path + '"]').waitFor();
  };
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const rank = (name) =>
    p.locator(".sa-ranks").getByRole("link", { name, exact: true });
  const active = () => p.locator(".sa-active td").allTextContents();
  const period = (name) =>
    p.locator(".sa-period").getByRole("link", { name, exact: true });
  const shot = async (name) => {
    await p.mouse.move(0, 0);
    await p.screenshot({
      path: "design-system/sectors-" + name + ".png",
      fullPage: true,
    });
  };
  await visit("home");
  await p.getByLabel("Heatmap period").selectOption("1M");
  const banks = await p.locator(".mosaic a b").first().innerText();
  await p.locator(".sector-entry").click();
  await p.locator('[data-screen="sectors/Banks/1M"]').waitFor();
  assert.equal((await active())[1], banks);
  await visit("sectors");
  await p.evaluate(() => document.fonts.ready);
  for (const width of [
    320, 375, 425, 620, 768, 900, 1021, 1024, 1171, 1180, 1280, 1321, 1440,
  ]) {
    await p.setViewportSize({
      width,
      height: width === 1280 ? 720 : width === 375 ? 812 : 900,
    });
    for (const tab of ["History", "Settlements", "Performance"]) {
      await btn(tab).click();
      const info = await p.evaluate(() => {
        const table = document.querySelector(".sa .scroll-table");
        const chart = document.querySelector(".sa-grid span");
        return {
          width: document.body.scrollWidth,
          overflow: table.scrollWidth - table.clientWidth,
          axis: chart.getBoundingClientRect().height,
          visible: [...document.querySelectorAll(".sa-ranks tbody tr")].filter(
            (r) => r.getBoundingClientRect().bottom <= innerHeight,
          ).length,
        };
      });
      assert.equal(info.width, width, tab + " at " + width);
      assert.ok(info.axis < 19);
      if (width === 1280) assert.equal(info.visible, 8);
      if (width >= 1180) assert.equal(info.overflow, 0, tab + " at " + width);
    }
    if ([375, 1440].includes(width)) await shot(width);
    if (width === 375) {
      await rank("Power").click();
      await p.locator('[data-screen="sectors/Power/1D"]').waitFor();
      assert.ok(
        await p
          .locator(".sa-chart")
          .evaluate((el) => el.getBoundingClientRect().top < 150),
      );
      await btn("Back to sectors").click();
      await rank("Banks").click();
      await btn("Back to sectors").click();
      await btn("Open menu").click();
      await p.keyboard.press("Escape");
      await p.waitForSelector("dialog[open]", { state: "hidden" });
    }
  }
  const rows = () =>
    p
      .locator(".sa-ranks tbody tr")
      .evaluateAll((list) =>
        list.map((tr) => [...tr.cells].map((td) => td.innerText)),
      );
  const num = (s) => Number(s.replace(/[%,]/g, ""));
  const returns = [];
  for (const range of ["1D", "1W", "1M", "3M", "6M", "1Y"]) {
    await period(range).click();
    await p.locator('[data-screen="sectors/Banks/' + range + '"]').waitFor();
    const data = await rows();
    assert.equal(data.length, 8);
    const sum = (i) => data.reduce((t, r) => t + num(r[i]), 0);
    assert.ok(Math.abs(sum(3) - 100) < 0.05);
    const sample = num(
      await p.locator(".sa-summary strong").first().innerText(),
    );
    assert.ok(Math.abs(sum(2) - sample) < 0.05);
    for (const row of data)
      assert.ok(
        Math.abs((num(row[1]) * num(row[3])) / 100 - num(row[2])) < 0.02,
      );
    returns.push((await active())[1]);
  }
  await btn("History").click();
  assert.deepEqual((await active()).slice(1), returns);
  await btn("1M").click();
  const sorted = (await rows()).map((r) => num(r[3]));
  assert.deepEqual(
    sorted,
    [...sorted].sort((a, b) => b - a),
  );
  await btn("1M").click();
  assert.deepEqual(
    (await rows()).map((r) => num(r[3])),
    sorted.reverse(),
  );
  await btn("Settlements").click();
  const bank = await active();
  assert.equal(
    bank[1],
    ((11.4 * 48 + 10.5 * 53 + 28.9 * 44) / 50.8).toFixed(2) + "%",
  );
  assert.equal(bank[4], "50.80");
  await period("1M").click();
  await p.locator('[data-screen="sectors/Banks/1M"]').waitFor();
  assert.deepEqual(await active(), bank);
  await shot("settlements");
  const plot = p.getByRole("slider");
  await plot.focus();
  await p.keyboard.press("Home");
  assert.equal(await plot.getAttribute("aria-valuenow"), "0");
  await p.keyboard.press("ArrowRight");
  assert.equal(await plot.getAttribute("aria-valuenow"), "1");
  await p.keyboard.press("End");
  assert.equal(await plot.getAttribute("aria-valuenow"), "21");
  await btn("Toggle light and dark").click();
  await p.waitForSelector('html[data-theme="dark"]');
  await btn("History").click();
  await shot("dark");
  await btn("Toggle light and dark").click();
  await rank("Oil & gas").click();
  await p.locator('[data-screen="sectors/Oil%20%26%20gas/1M"]').waitFor();
  await p.reload();
  await p.locator(".sa-chart").waitFor();
  assert.equal((await active())[0], "Oil & gas");
  await p.locator(".sa-chart a").click();
  await p.waitForSelector('[data-screen="markets/Oil%20%26%20gas"]');
  assert.equal(
    await p.getByLabel("Sector", { exact: true }).inputValue(),
    "Oil & gas",
  );
  await p.getByRole("link", { name: "Sector analysis" }).click();
  await p.locator('.sa-stocks a[href="#stock/OGDC"]').click();
  await p.waitForSelector(".eq-plot");
  await visit("stock/OGDC/comparison");
  await p.getByRole("link", { name: "View sector" }).click();
  await p.locator('.sa-stocks a[href="#settlements/OGDC"]').click();
  await p.waitForSelector('[data-screen="settlements/OGDC"]');
  assert.deepEqual(errors, []);
  console.log(
    "Sector rankings, weighted returns, settlements, history, chart, layouts and linked pages passed",
  );
} finally {
  await browser.close();
}
