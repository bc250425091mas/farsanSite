import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const base = "http://localhost:5173/";
  await p.goto(base + "#dashboard");
  await p.waitForSelector(".personal");
  await p.evaluate(() => document.fonts.ready);
  const go = async (name) => {
    await p.goto(base + "#" + name);
    await p.waitForSelector('[data-screen="' + name + '"]');
  };
  const screens = [
    "markets",
    "stock/PPL",
    "watchlist",
    "settlements",
    "screener",
    "predictions",
    "research",
    "research/energy",
    "academy",
    "academy/flows/0",
    "community",
    "membership",
    "studio",
    "studio/course",
    "studio/research",
    "studio/prediction",
    "studio/members",
    "studio/reports",
    "studio/analytics",
  ];
  for (const width of [375, 320, 768, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    for (const screen of screens) {
      await go(screen);
      const body = await p.evaluate(() => document.body.scrollWidth);
      if (body > width) errors.push([screen, width, body]);
      if (
        (width === 1280 &&
          [
            "settlements",
            "academy",
            "studio",
            "predictions",
            "markets",
            "studio/prediction",
          ].includes(screen)) ||
        (width === 375 && screen === "academy")
      )
        await p.screenshot({
          path:
            "design-system/" + screen.replace("/", "-") + "-" + width + ".png",
        });
    }
  }
  console.log("Layouts checked", errors);
  const button = (name) => p.getByRole("button", { name, exact: true }).first();
  await go("settlements");
  await button("FIPI").click();
  await p.getByText("Foreign investor activity").waitFor();
  assert.match(await p.innerText("main"), /Foreign investor activity/);
  await button("LIPI").click();
  await p.getByText("Local investor activity").waitFor();
  assert.match(await p.innerText("main"), /Local investor activity/);
  await go("screener");
  await p.getByLabel("Min. settlement %").fill("70");
  assert.equal(await p.locator("tbody tr").count(), 2);
  await button("Save filters").click();
  await p.getByLabel("Screen name").fill("High settlement");
  await button("Save screen").click();
  await button("Saved").waitFor();
  await p.reload();
  await p.waitForSelector("tbody tr");
  assert.equal(await p.locator("tbody tr").count(), 2);
  await go("studio/prediction");
  await p.locator("[name=entry]").fill("101");
  await p.locator("[name=target]").fill("120");
  await p.locator("[name=stop]").fill("95");
  await p.locator("[name=body]").fill("Local demo thesis");
  await p.reload();
  await p.waitForSelector("[name=body]");
  assert.equal(
    await p.locator("[name=body]").inputValue(),
    "Local demo thesis",
  );
  await button("Publish to preview").click();
  await p.getByText("Local demo thesis").waitFor();
  await go("home");
  assert.match(await p.innerText(".predictions"), /101/);
  await go("studio/course");
  for (const [key, val] of Object.entries({
    title: "Example course",
    lesson: "Sample lesson",
    body: "Subject overview",
    url: "https://example.org",
  }))
    await p.locator("[name=" + key + "]").fill(val);
  await button("Publish to preview").click();
  await p.getByRole("alert").waitFor();
  await p.locator("[name=url]").fill("https://youtu.be/Example0000");
  await button("Publish to preview").click();
  await p.getByText("Example course").waitFor();
  await go("academy/risk/0");
  await p.getByText("Preview Pro membership").click();
  await button("Preview Pro").click();
  await go("academy/risk/0");
  await button("Preview lesson slide").click();
  await button("Mark complete").click();
  await p.reload();
  await button("Completed").waitFor();
  await go("community");
  await p.getByLabel("Your question").fill("Sample student question");
  await button("Post question").click();
  await p.getByText("Sample student question").waitFor();
  await go("studio/research");
  await p.locator("[name=title]").fill("Sample note");
  await p.locator("[name=body]").fill("Sample research body");
  await button("Publish to preview").click();
  await p.getByText("Sample research body").waitFor();
  assert.deepEqual(errors, []);
  console.log("Member and owner checks passed");
} finally {
  await browser.close();
}
