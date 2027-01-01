import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const p = await b.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const base = "http://localhost:5173/";
  const visit = async (route) => {
    await p.goto(base + "#" + route);
    await p.locator('[data-screen="' + route + '"]').waitFor();
  };
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const field = (name) => p.locator('[name="' + name + '"]');
  const stats = () => p.locator(".pd-stats strong").allTextContents();
  const rows = p.locator(".pd-list tbody tr");
  const shot = async (name) => {
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.mouse.move(0, 0);
    await p.screenshot({
      path: "design-system/" + name + ".png",
      fullPage: true,
    });
  };
  await visit("predictions");
  await p.evaluate(() => document.fonts.ready);
  for (const [path, name] of [
    ["predictions", "predictions"],
    ["predictions/performance", "performance"],
    ["studio/manage/HUBC", "prediction-update"],
  ]) {
    await visit(path);
    for (const width of [
      320, 375, 425, 640, 768, 940, 1024, 1152, 1280, 1321, 1440,
    ]) {
      await p.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
      await p.evaluate(() => window.scrollTo(0, 0));
      const info = await p.evaluate(() => {
        const t = document.querySelector(".pd-list .scroll-table");
        return [
          document.body.scrollWidth - innerWidth,
          t ? t.scrollWidth - t.clientWidth : 0,
          [...document.querySelectorAll(".pd-list tbody tr")].filter(
            (r) => r.getBoundingClientRect().bottom <= innerHeight,
          ).length,
        ];
      });
      assert.equal(info[0], 0, path + width);
      if (width >= 1024) assert.equal(info[1], 0, path + width);
      if (width === 1280 && path === "predictions") assert.ok(info[2] >= 8);
      if (width === 1440 || (width === 375 && name === "predictions"))
        await shot(name + "-" + width);
      if (width === 375 && name === "predictions") {
        await rows.nth(3).getByRole("link").click();
        await p.locator('[aria-label="LUCK prediction"]').waitFor();
        assert.ok(
          await p
            .locator(".pd-detail")
            .evaluate(
              (el) =>
                el.getBoundingClientRect().top >= 52 &&
                el.getBoundingClientRect().bottom <= window.innerHeight,
            ),
        );
        await btn("Back to predictions").click();
        await visit("predictions");
      }
    }
  }
  await visit("predictions/performance");
  assert.deepEqual(await stats(), ["7", "7", "57.1%", "71.4%", "+4.26%"]);
  await btn("30 days").click();
  assert.equal(await rows.count(), 4);
  await field("horizon").selectOption("3 months");
  assert.deepEqual(await stats(), ["0", "0", "—", "—", "—"]);
  await btn("90 days").click();
  assert.deepEqual(await stats(), ["1", "1", "100.0%", "100.0%", "+14.78%"]);
  await rows.first().getByRole("link").click();
  await p.locator('[aria-label="BOP prediction"]').waitFor();
  await visit("predictions");
  await btn("Active").click();
  assert.equal(await rows.count(), 4);
  await btn("Closed").click();
  assert.equal(await rows.count(), 7);
  await btn("Following").click();
  await btn("See all predictions").click();
  await rows.nth(6).getByRole("link").click();
  await p.locator('[aria-label="FFC prediction"]').waitFor();
  await btn("Toggle light and dark").click();
  await p.waitForSelector('html[data-theme="dark"]');
  await shot("predictions-dark");
  await btn("Toggle light and dark").click();
  await visit("studio/prediction");
  await field("mode").selectOption("waiting");
  for (const [name, text] of Object.entries({
    entry: "140",
    stop: "145",
    target: "149",
    target3: "170",
    body: "Tracked update test",
  }))
    await field(name).fill(text);
  await btn("Publish to preview").click();
  assert.match(await p.getByRole("alert").innerText(), /target 2/);
  await field("target2").fill("148");
  await btn("Publish to preview").click();
  assert.match(await p.getByRole("alert").innerText(), /stop loss/);
  await field("stop").fill("133");
  await btn("Publish to preview").click();
  assert.match(await p.getByRole("alert").innerText(), /higher targets/);
  await field("target2").fill("160");
  await p.reload();
  assert.equal(await field("target3").inputValue(), "170");
  await btn("Publish to preview").click();
  await p.getByText("Tracked update test").waitFor();
  assert.equal(await rows.count(), 2);
  const id = new URL(p.url()).hash.split("/").at(-1);
  assert.match(id, /^\d+$/);
  await btn("Follow").click();
  await visit("dashboard");
  await p
    .locator('a[href="#predictions/HUBC/' + id + '"]')
    .first()
    .click();
  await p.getByText("Tracked update test").waitFor();
  const update = async (action, note, closing = false, level = "") => {
    await p.locator(".pd-detail-nav").getByText("Owner Studio").click();
    await field("action").selectOption(action);
    if (level) await field("price").selectOption(level);
    await field("note").fill(note);
    await btn("Review update").click();
    await p.getByRole("dialog").waitFor();
    if (closing) {
      await p.keyboard.press("Escape");
      await btn("Review update").click();
    }
    await btn(closing ? "Confirm close" : "Save update").click();
    await p.locator(".pd-timeline").getByText(note).waitFor();
  };
  await update("Entry confirmed", "The entry was observed.");
  await update("Target hit", "First target confirmed.", false, "149");
  assert.match(await p.locator(".pd-detail").innerText(), /T1 hit/);
  await update("Stopped", "Exit after reversal.", true);
  await p.reload();
  await p.locator(".pd-detail").waitFor();
  assert.deepEqual((await stats()).slice(0, 4), ["4", "8", "62.5%", "62.5%"]);
  assert.match(await p.locator(".pd-detail").innerText(), /-5.00%/);
  assert.equal(await p.locator(".pd-timeline li").count(), 4);
  await visit("studio/manage/" + id);
  assert.equal(await field("action").count(), 0);
  await visit("predictions/LUCK");
  await update("Target exit", "Second target exit.", true, "368");
  assert.match(await p.locator(".pd-detail").innerText(), /9.52%/);
  await visit("predictions/OGDC");
  await update("Ambiguous", "Touch order unknown.", true);
  await visit("predictions/performance");
  assert.deepEqual((await stats()).slice(0, 3), ["10", "9", "66.7%"]);
  await visit("studio/manage/SYS");
  await field("action").selectOption("Manual exit");
  await field("price").fill("500");
  await field("note").fill("Exit test");
  await btn("Review update").click();
  await p.getByRole("alert").waitFor();
  await field("price").fill("540");
  await btn("Review update").click();
  await btn("Confirm close").click();
  await p.locator(".pd-timeline").getByText("Exit test").waitFor();
  assert.match(await p.locator(".pd-detail").innerText(), /1.69%/);
  await p.evaluate(() => {
    localStorage.setItem(
      "farsan.demo.ideas",
      JSON.stringify([
        {
          id: "789",
          symbol: "HUBC",
          entry: "120",
          target: "150",
          stop: "110",
          period: "1 week",
          reason: "Old record",
          time: "Just posted",
          status: "Active",
        },
      ]),
    );
    localStorage.setItem("farsan.demo.following", '["789"]');
  });
  await p.reload();
  await visit("predictions");
  await btn("Following").click();
  await p.getByText("Old record").waitFor();
  assert.equal(await rows.count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    "Predictions, draft, entry, multi-target updates, close, performance, migration and 11 widths passed",
  );
} finally {
  await b.close();
}
