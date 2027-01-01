import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.goto(process.env.BASE_URL || "http://localhost:5178");
  await p.waitForSelector("#note[transform]");
  async function mode(name) {
    await p.tap("#settings");
    await p.selectOption("#naming", name);
    await p.tap('button[aria-label="Close"]');
  }
  const whites = p.locator("#piano button:not(.black)");
  const target = await p.getAttribute("#note", "transform");
  await mode("solfege");
  assert.equal(await p.getAttribute("#note", "transform"), target);
  assert.deepEqual(await whites.allTextContents(), [
    "Do",
    "Re",
    "Mi",
    "Fa",
    "Sol",
    "La",
    "Ti",
  ]);
  await p.keyboard.press("c");
  assert.match(await p.innerText("#prompt"), /Do/);
  await p.reload();
  await p.waitForSelector('#piano [aria-label="Do"]');
  await p.tap("#history");
  assert.match(await p.innerText("table"), /Mi4/);
  await p.tap('button[aria-label="Close"]');
  await p.tap("#switch");
  await p.waitForSelector("#sheet [data-pitch]");
  assert.equal(await p.innerText("#prompt"), "Play Do");
  await mode("both");
  assert.equal(await p.innerText("#prompt"), "Play C (Do)");
  assert.equal(
    await p.locator("#sheet [data-pitch]").first().textContent(),
    "C (Do)",
  );
  assert.equal(await whites.first().textContent(), "C\nDo");
  await p.screenshot({ path: "/tmp/prima-both.png" });
  await p.keyboard.press("c");
  assert.equal(await p.innerText("#prompt"), "Play D (Re)");
  await p.tap("#other");
  await p.waitForSelector(".chordModes");
  await p.tap('#piano [aria-label="C (Do)"]');
  assert.match(await p.innerText("#chordInfo"), /C \(Do\)/);
  await p.selectOption("#steps", "7");
  assert.match(await p.innerText("#bassPads"), /C3 \(Do3\)/);
  await mode("letters");
  assert.equal(await whites.first().textContent(), "C");
  assert.deepEqual(errors, []);
  console.log(
    "Note names, persistence, prompts, keyboard shortcuts, chords and bass pads passed",
  );
} finally {
  await browser.close();
}
