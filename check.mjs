import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
page.on("pageerror", console.error);
await page.addInitScript(() => {
  window.input = { state: "connected" };
  navigator.requestMIDIAccess = async () => ({ inputs: new Map([[1, input]]) });
});
await page.goto(process.env.BASE_URL || "http://localhost:5178");
await page.waitForSelector("#note[transform]");
await page.screenshot({ path: "/tmp/prima.png" });
await page.click("#midi", { timeout: 3000 });
await page.evaluate(() => input.onmidimessage({ data: [144, 61, 90] }));
assert.match(await page.innerText("#prompt"), /You played/);
await page.click("[data-mode=Bass]");
await page.setViewportSize({ width: 390, height: 780 });
await page.screenshot({ path: "/tmp/mobile.png" });
const expected = await page.locator("#note").getAttribute("transform");
const midi = [31, 33, 35, 36, 38, 40, 41, 43, 45][
  (159 - Number(expected.split(" ")[1].slice(0, -1))) / 11
];
await page.evaluate(
  (key) => input.onmidimessage({ data: [144, key + 24, 90] }),
  midi,
);
assert.equal(await page.innerText("#accuracy"), "100%");
await page.click("#reset");
await page.click("#confirm");
assert.equal(await page.innerText("#streak"), "0");
await page.reload();
await page.click("#history");
assert.match(await page.innerText("table"), /100%/);
await browser.close();
