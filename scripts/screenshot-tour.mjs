/* Temporary visual-verification driver: tours the landing page and
   screenshots each state into .shots/ */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const URL = process.env.URL ?? "http://localhost:4322/";
mkdirSync(".shots", { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(URL, { waitUntil: "networkidle" });
await page.waitForTimeout(1000);

const shot = (name) => page.screenshot({ path: `.shots/${name}.png` });

// 1. hero
await shot("1-hero");

// helper: scroll in viewport-height units and let the scrub settle
const vhScroll = async (vh, settle = 1400) => {
  await page.evaluate((v) => window.scrollTo(0, (window.innerHeight * v) / 100), vh);
  await page.waitForTimeout(settle);
};

// 2. mid camera pan (short settle to catch the motion frame)
await vhScroll(150, 500);
await shot("2-desk-midpan");

// 3. landed tabletop (450 of desk's 220vh scroll dist => 100 + 99 = 199vh)
await vhScroll(199);
await page.mouse.move(500, 400);
await page.waitForTimeout(600);
await shot("3-desk-landed");

// the look-around parallax keeps elements "unstable" — force actions
// 4. hover the recorder prop
const recorder = page.locator('[data-item="recorder"]');
await recorder.hover({ force: true });
await page.waitForTimeout(600);
await shot("4-hover-recorder");

// 5. zoom into the recorder
await recorder.click({ force: true });
await page.waitForTimeout(1200);
await shot("5-detail-recorder");

// 6. zoom into characters file (close first)
await page.locator(".detail-back").click({ force: true });
await page.waitForTimeout(900);
await page.locator('[data-item="characters"]').click({ force: true });
await page.waitForTimeout(1200);
await shot("6-detail-characters");
await page.keyboard.press("Escape");
await page.waitForTimeout(900);

// 7. CTA section
await vhScroll(420);
await shot("7-cta");

console.log("console errors:", errors.length ? errors : "none");
await browser.close();
