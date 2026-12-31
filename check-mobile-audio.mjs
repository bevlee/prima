import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 760 },
    });
    page.setDefaultTimeout(5000);
    await page.addInitScript(() => {
      const Context = window.AudioContext;
      let released = false;
      document.addEventListener(
        "touchend",
        () => {
          released = true;
        },
        true,
      );
      window.started = 0;
      window.AudioContext = class extends Context {
        constructor() {
          super();
          window.context = this;
          this.suspend();
        }
        get state() {
          return released ? super.state : "suspended";
        }
        resume() {
          return released
            ? super.resume()
            : Promise.reject(new Error("Waiting for touchend"));
        }
        createBufferSource() {
          const source = super.createBufferSource();
          const start = source.start.bind(source);
          source.start = (...args) => {
            window.started++;
            start(...args);
          };
          return source;
        }
      };
    });
    await page.goto(process.env.BASE_URL || "http://localhost:5178");
    await page.waitForSelector("#note[transform]");
    await page.tap('#piano [aria-label="C"]');
    await page.waitForFunction(
      () =>
        window.context?.state === "running" && window.context.currentTime > 0.1,
    );
    await page.tap("#sound");
    await page.reload();
    await page.waitForSelector("#note[transform]");
    assert.equal(
      await page.getAttribute("#sound", "aria-label"),
      "Enable piano sound",
    );
    await page.tap('#piano [aria-label="C"]');
    assert.equal(await page.evaluate(() => !!window.context), false);
    await page.waitForTimeout(500);
    await page.tap("#sound");
    await page.waitForFunction(
      () =>
        window.context?.state === "running" && window.context.currentTime > 0.1,
    );
    assert.equal(await page.evaluate(() => window.started), 1);
    console.log(engine.name(), "touch release and saved mute/unmute passed");
  } finally {
    await browser.close();
  }
}
