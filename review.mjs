import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.setDefaultTimeout(4000);
  await p.goto("http://localhost:5173/#dashboard");
  await p.waitForSelector("h1");
  await p.evaluate(() => document.fonts.ready);
  const shot = async (name) => {
    await p.mouse.move(0, 0);
    await p.screenshot({
      path: "design-system/" + name + ".png",
      animations: "disabled",
    });
  };
  await shot("light");
  await p.click(".theme");
  await p.waitForSelector('html[data-theme="dark"]');
  await shot("dark");
  const pair = await browser.newPage({
    viewport: { width: 1440, height: 480 },
  });
  await pair.setContent(
    '<body style="margin:0;display:flex"><img width="720" height="480" src="http://localhost:5173/design-system/light.png"><img width="720" height="480" src="http://localhost:5173/design-system/dark.png"></body>',
  );
  await pair.screenshot({ path: "design-system/comparison.png" });
  await pair.close();
  await p.click(".theme");
  await p.click(".page-title .outline");
  await p.getByText("Violet", { exact: true }).click();
  await p.getByText("Done", { exact: true }).click();
  await p.reload();
  await p.waitForSelector("html[data-color=Violet]");
  await p.evaluate(() => document.fonts.ready);
  await shot("violet");
  await p.click(".page-title .outline");
  await p.getByText("Teal", { exact: true }).click();
  await p.getByText("Done", { exact: true }).click();
  await shot("teal");
  await p.locator(".page-title .outline").click();
  await shot("accents");
  await p.getByText("Blue", { exact: true }).click();
  await p.keyboard.press("Escape");
  await p.keyboard.press("Control+k");
  await p.keyboard.type("HBL");
  await p.locator(".result").click();
  await p.getByText("Remove from watchlist").click();
  assert.equal(await p.locator(".watchrows .stockrow").count(), 5);
  await p.keyboard.press("Escape");
  await p.reload();
  for (const width of [320, 360, 375, 390, 768, 900, 1024, 1131, 1280, 1440]) {
    await p.setViewportSize({ width, height: 812 });
    await p.waitForSelector(".personal");
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
    if (width === 375) {
      await p.evaluate(() => document.fonts.ready);
      await shot("mobile");
      await p.getByLabel("Open menu").click();
      await p.locator(".drawer").getByText("Academy").click();
      await p.getByRole("heading", { name: "Recorded courses" }).waitFor();
      await p.getByLabel("Open menu").click();
      await p.locator(".drawer").getByText("My Dashboard").click();
      await p.keyboard.press("Escape");
      await p.locator(".page-title .outline").click();
      await p.getByText("Teal", { exact: true }).click();
      await p.keyboard.press("Escape");
    }
  }
  assert.deepEqual(errors, []);
  console.log("Dashboard checks passed");
} finally {
  await browser.close();
}
