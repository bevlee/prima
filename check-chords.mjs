import { chromium } from "playwright";
import assert from "node:assert/strict";
import { lessons, midiFor } from "./chords.js";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 800 },
    hasTouch: true,
  });
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.input = { state: "connected" };
    navigator.requestMIDIAccess = async () => ({
      inputs: new Map([[1, input]]),
    });
  });
  await page.goto(process.env.BASE_URL || "http://localhost:5178");
  await page.click("#other");
  await page.waitForSelector("#steps");
  await page.click("#midi");
  await page.click("#sound");
  await page.tap('[aria-label="C"]');
  await page.tap('[aria-label="E"]');
  await page.click("#checkChord");
  assert.match(await page.innerText("#prompt"), /Correct/);
  await page.click("#again");
  await page.selectOption("#steps", "1");
  const cdp = await page.context().newCDPSession(page);
  const touchPoints = await page.evaluate(() =>
    ["C", "E"].map((name, id) => {
      const box = document
        .querySelector('#piano [aria-label="' + name + '"]')
        .getBoundingClientRect();
      return { id, x: box.left + box.width / 2, y: box.bottom - 21 };
    }),
  );
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints,
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForTimeout(240);
  assert.match(await page.innerText("#prompt"), /apart/);
  await page.click("#again");
  await page.keyboard.type("ce");
  await page.waitForTimeout(220);
  assert.match(await page.innerText("#prompt"), /Keep the first/);
  await page.keyboard.down("e");
  await page.keyboard.down("c");
  await page.keyboard.up("c");
  await page.keyboard.up("e");
  await page.waitForTimeout(230);
  assert.match(await page.innerText("#prompt"), /apart/);
  await page.selectOption("#steps", "0");
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1200));
  const click = (sel) =>
    page.evaluate((sel) => document.querySelector(sel).click(), sel);
  for (let i = 0; i < lessons.length; i++) {
    assert.equal(await page.inputValue("#steps"), String(i));
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (i === 6) {
      await click("#begin");
      await page.clock.runFor(4000);
    }
    for (const shape of lessons[i][1]) {
      if (!i) {
        await page.keyboard.type(shape);
        await click("#checkChord");
        await click("#checkChord");
      } else {
        await page.evaluate(
          (notes) => {
            for (const status of [144, 128])
              notes.forEach((n, i) =>
                input.onmidimessage({
                  data: [status, n, 90],
                  timeStamp:
                    performance.now() + i * 15 + (status === 128 ? 60 : 0),
                }),
              );
          },
          [...shape].map(midiFor),
        );
        await page.clock.runFor(i === 6 ? 1000 : 750);
      }
    }
    await page.clock.runFor(50);
    assert.match(await page.innerText(".summary"), /100%/);
    if (i === 6)
      assert.match(await page.innerText(".timing"), /Mean beat error\s*0 ms/);
    if (i < 7) await click("#continue");
  }
  await page.reload();
  await page.waitForSelector("#steps");
  assert.equal(await page.inputValue("#steps"), "7");
  assert.equal(
    await page.evaluate(
      () => Object.keys(JSON.parse(localStorage.prima1).chords.best).length,
    ),
    8,
  );
  await click("#other");
  await page.clock.runFor(50);
  assert.equal(await page.inputValue("#steps"), "0");
  assert.deepEqual(errors, []);
  console.log(
    "All eight lessons, touch, keyboard, simulated MIDI, timing and saved progress passed",
  );
} finally {
  await browser.close();
}
