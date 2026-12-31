import { chromium } from "playwright";
import assert from "node:assert/strict";
import { bars, score } from "./ode.js";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 740 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on(
    "pageerror",
    (e) => console.error(e.message) || errors.push(e.message),
  );
  await page.goto((process.env.BASE_URL || "http://localhost:5178") + "/#ode");
  await page.waitForSelector("#steps");
  await page.screenshot({ path: "/tmp/ode.png" });
  await page.keyboard.type("CDEFG");
  await page.click("#continue");
  for (let i = 0; i < 10; i++) {
    const y = await page.locator("#sheet g").getAttribute("transform");
    await page.keyboard.press("CDEFG"[(128 - parseInt(y.split(" ")[1])) / 9]);
  }
  for (const lines of [bars.slice(0, 4), bars.slice(4), bars]) {
    await page.click("#continue");
    await page.keyboard.type(lines.join(""));
  }
  await page.click("#continue");
  await page.selectOption("#tempo", "60");
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1500));
  for (const lines of [
    bars.slice(0, 1),
    bars.slice(3, 4),
    bars.slice(2, 4),
    bars.slice(0, 4),
    bars,
  ]) {
    const i = lines === bars ? 6 : 5;
    if (i === 6) await page.screenshot({ path: "/tmp/perform.png" });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.evaluate(() => document.querySelector("#begin").click());
    await page.clock.runFor(4000);
    for (const event of score(lines)) {
      await page.keyboard.press(i === 5 ? "Space" : event.name);
      await page.clock.runFor(event.length * 1000);
    }
    await page.clock.runFor(40);
    assert.match(await page.innerText(".summary"), /100%/);
    await page.evaluate(() => document.querySelector("#continue").click());
  }
  await page.keyboard.type(
    await page.evaluate(() => JSON.parse(localStorage.prima1).ode.last),
  );
  assert.match(await page.innerText(".summary"), /Journey complete/);
  await page.reload();
  await page.waitForSelector("#steps");
  assert.equal(await page.locator("#steps").inputValue(), "7");
  assert.deepEqual(errors, []);
  console.log("Journey passed");
} finally {
  await browser.close();
}
