"use strict";
/* Headless browser autotest + screenshots. Uses playwright-core from the
   training workspace + the cached Chromium build. */
const path = require("path");
const { chromium } = require(path.join(process.env.HOME, "workspace/training/2027-01-01-night/apps-web/node_modules/playwright-core"));
const ROOT = path.join(__dirname, "..");
const URL = "file://" + path.join(ROOT, "index.html");
let n = 0; const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); n++; console.log("  ok -", m); };

(async () => {
  const browser = await chromium.launch({
    executablePath: path.join(process.env.HOME, ".cache/ms-playwright/chromium-1260/chrome-linux64/chrome"),
    args: ["--no-sandbox"]
  });
  const errors = [];
  async function newPage(w, h) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", e => errors.push(String(e)));
    page.on("request", r => { if (!r.url().startsWith("file://") && !r.url().startsWith("blob:") && !r.url().startsWith("data:"))
      errors.push("external request: " + r.url()); });
    await page.goto(URL);
    await page.waitForTimeout(350);
    return page;
  }

  /* desktop */
  const page = await newPage(1280, 900);
  ok(await page.locator(".card").count() === 8, "8 test cards rendered");
  ok(await page.locator(".check").count() === 6, "6 checklist items rendered");
  ok((await page.locator("#statDone").innerText()) === "0/8", "starts at 0/8");
  await page.screenshot({ path: path.join(ROOT, "screenshots/01-hero-desktop.png") });

  // colour overlay cycle
  await page.locator("#card-display .btn").click();
  ok(await page.locator("#colourOverlay").isVisible(), "colour overlay opens");
  const c1 = await page.locator("#colourName").innerText();
  await page.locator("#colourStage").click();
  const c2 = await page.locator("#colourName").innerText();
  ok(c1 !== c2, `colour cycles (${c1} -> ${c2})`);
  await page.screenshot({ path: path.join(ROOT, "screenshots/02-colour-test.png") });
  await page.locator("#colourClose").click();
  ok(!(await page.locator("#colourOverlay").isVisible()), "colour overlay closes");

  // touch grid: paint with mouse drag across the canvas
  await page.locator("#card-touch .btn").click();
  const box = await page.locator("#touchCanvas").boundingBox();
  for (let row = 0; row < 14; row++) {
    const y = box.y + (row + 0.5) * box.height / 14;
    await page.mouse.move(box.x + 4, y); await page.mouse.down();
    await page.mouse.move(box.x + box.width - 4, y, { steps: 24 });
    await page.mouse.up();
  }
  const label = await page.locator("#touchLabel").innerText();
  ok(/Coverage (9\d|100)%/.test(label), "touch grid coverage high: " + label);
  await page.screenshot({ path: path.join(ROOT, "screenshots/03-touch-grid.png") });
  await page.locator("#touchClose").click();
  ok((await page.locator("#card-touch [data-pill]").innerText()) === "Passed", "touch auto-passes at >=95%");

  // battery readout (headless may expose it; either way must say something honest)
  await page.locator("#card-battery .btn").click();
  await page.waitForTimeout(400);
  const batt = await page.locator("#card-battery [data-result]").innerText();
  ok(batt.length > 10, "battery readout honest: " + batt.slice(0, 90));

  // guided checks
  await page.locator("#card-buttons .btn").click();
  ok((await page.locator("#card-buttons [data-result]").innerText()).length > 40, "buttons guide shown");
  await page.locator("#card-camera .btn").click();
  ok((await page.locator("#card-camera [data-result]").innerText()).length > 40, "camera guide shown");

  // mark everything: pass all except speakers -> 88 -> Negotiate
  for (const id of ["display","speakers","vibration","sensors","battery","buttons","camera"]) {
    await page.locator(`#card-${id} .${id === "speakers" ? "fail" : "pass"}`).click();
  }
  ok((await page.locator("#statDone").innerText()) === "8/8", "8/8 done");
  ok((await page.locator("#bigScore").innerText()) === "88", "score 88 with speakers failed");
  ok((await page.locator("#verdictWord").innerText()) === "Negotiate hard", "verdict Negotiate hard");
  ok((await page.locator("#stamp").innerText()) === "NEGOTIATE", "stamp NEGOTIATE");
  const report = await page.locator("#reportText").innerText();
  ok(report.includes("[FAIL] Speakers L / R") && report.includes("88/100"), "report text correct");
  await page.locator("#report").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(ROOT, "screenshots/04-verdict-desktop.png") });

  // persistence across reload
  await page.reload(); await page.waitForTimeout(350);
  ok((await page.locator("#bigScore").innerText()) === "88", "state persists after reload");

  // reset
  await page.locator("#resetBtn").click(); await page.waitForTimeout(200);
  ok((await page.locator("#statDone").innerText()) === "0/8", "reset clears inspection");

  /* mobile 390px */
  const mob = await newPage(390, 844);
  const overflow = await mob.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(overflow <= 0, "no horizontal overflow at 390px (" + overflow + ")");
  const smallTargets = await mob.evaluate(() =>
    [...document.querySelectorAll("button, .dock a")].filter(el => el.offsetParent && el.getBoundingClientRect().height < 40).length);
  ok(smallTargets === 0, "all visible tap targets >=40px (" + smallTargets + " small)");
  await mob.screenshot({ path: path.join(ROOT, "screenshots/05-hero-mobile.png") });
  await mob.locator("#tests").scrollIntoViewIfNeeded(); await mob.waitForTimeout(300);
  await mob.screenshot({ path: path.join(ROOT, "screenshots/06-tests-mobile.png") });

  ok(errors.length === 0, "zero console/page/external-request errors" + (errors.length ? ": " + errors.join(" | ") : ""));
  await browser.close();
  console.log(`browser-check: ${n}/${n} checks passed`);
})().catch(e => { console.error(e.message); process.exit(1); });
