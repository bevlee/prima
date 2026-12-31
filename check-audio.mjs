import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.sounds = [];
    window.midiInput = { state: "connected" };
    navigator.requestMIDIAccess = async () => ({
      inputs: new Map([[1, midiInput]]),
    });
    for (const Type of [AudioBufferSourceNode, OscillatorNode]) {
      const start = Type.prototype.start;
      Type.prototype.start = function (t, ...args) {
        sounds.push({
          sample: !!this.buffer,
          t,
          rate: this.playbackRate?.value,
        });
        return start.call(this, t, ...args);
      };
    }
  });
  await page.goto(process.env.BASE_URL || "http://localhost:5178");
  await page.waitForSelector("#note[transform]");
  await page.click("#midi");
  await page.click('[data-mode="Bass"]');
  await page.waitForTimeout(500);
  await page.evaluate(() =>
    midiInput.onmidimessage({
      data: [144, 60, 90],
      timeStamp: performance.now(),
    }),
  );
  await page.click('[data-mode="Treble"]');
  await page.evaluate(() =>
    midiInput.onmidimessage({
      data: [144, 60, 90],
      timeStamp: performance.now(),
    }),
  );
  assert.deepEqual(
    await page.evaluate(() => sounds.map((s) => s.sample && s.rate)),
    [1, 1],
  );
  await page.click("#switch");
  await page.selectOption("#steps", "5");
  await page.selectOption("#tempo", "108");
  await page.evaluate(() => (sounds.length = 0));
  await page.click("#begin");
  const list = await page.evaluate(() => sounds.filter((_, i) => i % 3 === 0));
  assert.equal(list.length, 8);
  list.forEach(({ t }, i) =>
    assert.ok(Math.abs(t - list[0].t - (i * 60) / 108) < 1e-6),
  );
  await page.waitForFunction(() =>
    document.getElementById("prompt").textContent.includes("Bar 1"),
  );
  await page.locator("#tap").dispatchEvent("pointerdown", { button: 0 });
  assert.match(await page.innerText("#timingNow"), /Note 1/);
  await page.waitForSelector(".summary");
  assert.match(await page.innerText(".timing"), /Missed/);
  assert.deepEqual(errors, []);
  console.log(
    "Sampled MIDI, audio clock, pointer timing and missed notes passed",
  );
} finally {
  await browser.close();
}
