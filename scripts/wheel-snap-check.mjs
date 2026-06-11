/* Temporary check: one wheel notch should snap to the next section. */
import { chromium } from "playwright-core";

const URL = process.env.URL ?? "http://localhost:4321/";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(1000);

const state = () =>
  page.evaluate(() => ({
    y: Math.round(window.scrollY),
    vh: window.innerHeight,
    landed:
      document.querySelector("#stalas").offsetTop +
      (document.querySelector("#stalas").offsetHeight - window.innerHeight) * 0.45,
    cta: document.querySelector("#pirkti").offsetTop,
    dot: document.querySelector('[data-dot][aria-current="true"]')?.dataset.dot,
  }));

console.log("start:", await state());

// one wheel notch down -> should land exactly on the desk snap point
await page.mouse.move(720, 450);
await page.mouse.wheel(0, 120);
await page.waitForTimeout(2000);
console.log("after 1 wheel down:", await state());

// second notch -> CTA
await page.mouse.wheel(0, 120);
await page.waitForTimeout(2000);
console.log("after 2nd wheel down:", await state());

// third notch -> should stay at CTA (clamped)
await page.mouse.wheel(0, 120);
await page.waitForTimeout(1800);
console.log("after 3rd wheel down (clamp):", await state());

// one notch up -> back to desk
await page.mouse.wheel(0, -120);
await page.waitForTimeout(2000);
console.log("after wheel up:", await state());

// rapid double-wheel during animation -> should only advance one section
await page.mouse.wheel(0, -120);
await page.waitForTimeout(80);
await page.mouse.wheel(0, -120);
await page.waitForTimeout(2200);
console.log("after rapid double wheel up:", await state());

console.log("console errors:", errors.length ? errors : "none");
await browser.close();
