import assert from "node:assert/strict";
import { chromium } from "playwright";
import { drills, pattern } from "./rhythm.js";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 740 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.goto(
    (process.env.BASE_URL || "http://localhost:5178") + "/#rhythm",
  );
  await page.tap("#listen");
  await page.waitForSelector(".beatRow .hit");
  await page.tap("#listen");
  await page.tap("#sound");
  await page.selectOption("#steps", "8");
  for (const [width, height] of [
    [320, 568],
    [700, 340],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll(".pad,.drumScore")].every(
            (el) => el.getBoundingClientRect().bottom <= innerHeight,
          ),
      ),
    );
  }
  await page.tap(".pad");
  await page.waitForSelector("#drumStatus:text('Count in')");
  await page.tap("#listen");
  // Send both fingers in one native touch event on the first scored beat.
  const cdp = await page.context().newCDPSession(page);
  const touchPoints = await page.locator(".pad").evaluateAll((pads) =>
    pads.map((p, id) => {
      const b = p.getBoundingClientRect();
      return { id, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }),
  );
  await page.selectOption("#tempo", "96");
  await page.tap(".pad");
  await page.waitForFunction(
    () => document.getElementById("drumStatus").textContent === "Play",
  );
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints,
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.equal(await page.locator(".beatRow .hit").count(), 2);
  await page.tap("#listen");
  await page.selectOption("#tempo", "60");
  await page.selectOption("#steps", "0");
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  const click = (sel) =>
    page.evaluate((s) => document.querySelector(s).click(), sel);
  for (const [i, [, , ...codes]] of drills.entries()) {
    assert.equal(await page.inputValue("#steps"), String(i));
    assert.equal(await page.locator(".drumScore").count(), codes.length);
    assert.equal(
      await page.locator(".triplet").count(),
      codes.join("").split("3").length - 1,
    );
    await click(".pad");
    const taps = codes
      .flatMap((code, hand) =>
        pattern(code).map((b) => ({ hand, ms: Math.round(1000 * b) })),
      )
      .sort((a, b) => a.ms - b.ms);
    let time = 0;
    for (const { hand, ms } of taps) {
      if (time !== 4000 + ms) await page.clock.fastForward(4000 + ms - time);
      time = 4000 + ms;
      await page.evaluate(
        ({ hand, dual }) => {
          const e = new KeyboardEvent("keydown", {
            bubbles: true,
            code: dual ? ["KeyF", "KeyJ"][hand] : "Space",
          });
          Object.defineProperty(e, "timeStamp", { value: performance.now() });
          document.body.dispatchEvent(e);
        },
        { hand, dual: codes.length === 2 },
      );
    }
    await page.clock.fastForward(8050 - time);
    assert.equal(await page.locator(".hit").count(), taps.length);
    assert.equal(await page.locator(".strike.played").count(), taps.length);
    assert.equal(
      (await page.innerText(".summary")).match(/100%/g)?.length,
      codes.length,
    );
    await click("#continue");
  }
  await page.reload();
  await page.click("#history");
  assert.equal(
    (await page.innerText("dialog")).match(/100%/g)?.length,
    drills.length,
  );
  assert.deepEqual(errors, []);
  console.log(
    "All rhythm drills, preview, mobile layouts, scoring and saved progress passed",
  );
} finally {
  await browser.close();
}
