import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      (process.env.BASE_URL || "http://localhost:5178") + "/#chords",
    );
    const steps = page.locator("#steps");
    await steps.selectOption("1");
    for (const button of ["#help", "#settings", "#history"]) {
      await page.tap(button);
      await page.waitForSelector("dialog[open]");
      const before = await page.innerText("#prompt");
      await page.keyboard.press("c");
      await page.waitForTimeout(210);
      assert.equal(await page.innerText("#prompt"), before);
      await page.tap('[aria-label="Close"]');
    }
    const white = page.locator("#piano button:not(.black):visible");
    const key = white.first();
    const regular = await key.boundingBox();
    assert.ok(regular.width > 52 && regular.height <= 210);
    await page.tap("#range");
    assert.equal(await white.count(), 5);
    assert.ok((await key.boundingBox()).width > 73);
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [430, 745],
      [568, 320],
      [667, 375],
      [844, 390],
      [932, 430],
    ]) {
      await page.setViewportSize({ width, height });
      for (const step of [1, 3, 6, 7]) {
        await steps.selectOption(String(step));
        await page.evaluate(() => scrollTo(0, 0));
        const count = step === 3 ? 7 : 5;
        assert.equal(await white.count(), count);
        const piano = await page.locator("#piano").boundingBox();
        const score = await page.locator("#sheet svg").boundingBox();
        const desc =
          engine.name() +
          " " +
          width +
          "x" +
          height +
          " step " +
          step +
          " " +
          JSON.stringify(piano);
        assert.ok(
          piano.y + piano.height <= height - 10 && piano.height <= 211,
          desc,
        );
        assert.ok(score.y >= 0 && score.y + score.height <= piano.y, desc);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          desc,
        );
        const black = await page.locator("#piano .black").first().boundingBox();
        assert.ok(
          Math.abs(black.x + black.width / 2 - piano.x - piano.width / count) <
            1,
          desc,
        );
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await steps.selectOption("1");
    await page.reload();
    await steps.waitFor();
    assert.equal(await white.count(), 5);
    await page.tap(".chordModes button:first-child");
    assert.equal(await white.count(), 7);
    await page.tap("#practice");
    await page.waitForSelector("#staff");
    assert.equal(await white.count(), 7);
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "portrait, landscape, fixed range and navigation passed",
    );
  } finally {
    await browser.close();
  }
}
