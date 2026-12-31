import { chromium } from "playwright";
import assert from "node:assert/strict";
import { levels } from "./levels.js";

const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.goto(process.env.BASE_URL || "http://localhost:5178");
  await page.waitForSelector("#note[transform]");
  await page.click("#sound");
  await page.click("#settings");
  await page.click("#ranges summary");
  const toggle = '[data-clef="Treble"][data-region=';
  await page.check(toggle + "above]");
  await page.uncheck(toggle + "staff]");
  assert.ok(await page.isDisabled(toggle + "above]"));
  await page.selectOption("#depth", "4");
  await page.click('[aria-label="Close"]');
  await page.reload();
  await page.waitForSelector("#note[transform]");
  assert.equal(await page.getAttribute("#staff", "viewBox"), "0 -45 600 320");
  await page.clock.install();
  await page.selectOption("#noteLevel", "1");
  for (const [i, level] of levels.entries()) {
    assert.equal(await page.inputValue("#noteLevel"), String(i + 1));
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector("#piano").getBoundingClientRect().bottom <=
            innerHeight,
      ),
    );
    for (let j = 0; j < level.length; j++) {
      const { y, clef, lines } = await page.evaluate(() => ({
        y: document.querySelector("#note").transform.baseVal[0].matrix.f,
        clef:
          document.querySelector("#clef").textContent === "\uE050"
            ? "Treble"
            : "Bass",
        lines:
          document.querySelector("#ledgers").getAttribute("d").split("M")
            .length - 1,
      }));
      const note = level.candidates.find((n) => n.y === y && n.clef === clef);
      assert.ok(note);
      assert.equal(lines, note.lines);
      await page.keyboard.press(note.name);
      await page.clock.fastForward(500);
    }
    assert.match(await page.innerText("dialog"), /100%/);
    await page.evaluate(() =>
      document.querySelector("#advance, #free").click(),
    );
  }
  await page.reload();
  await page.waitForSelector("#note[transform]");
  await page.click("#history");
  assert.match(await page.innerText("dialog"), /24\/24 levels passed/);
  assert.equal(await page.locator("table tr").count(), 9);
  assert.deepEqual(errors, []);
  console.log(
    "24 Notes levels, ledger lines, range isolation and saved scores passed",
  );
} finally {
  await browser.close();
}
