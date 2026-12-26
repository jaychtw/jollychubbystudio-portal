const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function verifyFooter(page, chinese) {
  const icons = page.locator("footer .footer-links");
  const links = icons.locator("a");
  assert.deepEqual(await links.evaluateAll(nodes => nodes.map(a => a.getAttribute("href"))), [
    "mailto:support@jollychubbystudio.com", "https://www.facebook.com/share/1CBTKDCTVZ/",
    "https://x.com/jollychubbystu", "https://www.threads.com/@jollychubby"
  ]);
  for (const name of [chinese ? /寄信/ : /Email/, /Facebook/, /\bX\b/, /Threads/]) {
    assert.equal(await icons.getByRole("link", {name}).count(), 1);
  }
  assert.ok(await links.evaluateAll(nodes => nodes.every(a => {
    const box = a.getBoundingClientRect();
    const svg = a.querySelector("svg");
    return box.width >= 44 && box.height >= 44 && box.left >= 0 && box.right <= innerWidth &&
      svg.getBoundingClientRect().width > 0 && getComputedStyle(svg).color === getComputedStyle(a.closest("footer")).color;
  })));
  await page.locator('footer a[href="/terms"]').focus();
  for (const link of await links.all()) {
    await page.keyboard.press("Tab");
    assert.ok(await link.evaluate(a => a.matches(":focus-visible") && getComputedStyle(a).outlineStyle !== "none"));
  }
}

async function verify() {
  const origin = process.env.STUDIO_ORIGIN || "http://127.0.0.1:5000";
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ locale: "en-US", viewport: { width: 390, height: 844 } });
    await page.goto(origin);
    await verifyFooter(page, false);
    await page.locator('nav a[href="/blog/"]').click();
    await page.locator(".language-toggle").click();
    await page.locator(".theme-toggle").click();
    await page.setViewportSize({width: 320, height: 844});
    await verifyFooter(page, true);
    await page.setViewportSize({width: 390, height: 844});
    assert.equal(await page.locator("h1").textContent(), "部落格");
    const links = page.locator('[data-list="zh"]:visible h2 a');
    const routes = await links.evaluateAll(nodes => nodes.map(a => a.getAttribute("href")));
    for (const route of routes) {
      const response = await page.goto(origin + route);
      assert.equal(response.status(), 200);
      const lang = route.startsWith("/blog/zh/") ? "zh-Hant" : "en";
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      assert.equal(await page.locator('meta[property="og:type"]').getAttribute("content"), "article");
      const canonical = "https://jollychubbystudio.com" + route;
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), canonical);
      assert.equal(await page.locator('meta[property="og:url"]').getAttribute("content"), canonical);
      const image = new URL(await page.locator('meta[property="og:image"]').getAttribute("content"));
      assert.equal((await page.request.get(origin + image.pathname)).status(), 200);
      const counterpart = page.locator("a.blog-switch");
      if (await counterpart.count()) {
        const href = await counterpart.getAttribute("href");
        await counterpart.click();
        assert.equal(new URL(page.url()).pathname, href);
        assert.equal(await page.evaluate(() => localStorage.getItem("jolly-chubby:language")), href.includes("/en/") ? "en" : "zh-TW");
        await page.locator("a.blog-switch").click();
        assert.equal(new URL(page.url()).pathname, route);
      } else {
        assert.ok(await page.locator("button.blog-switch").isDisabled());
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    console.log("Verified mobile blog navigation, saved language, post metadata and translations for", routes.length, "posts.");
    for (const path of ["/privacy", "/terms"]) {
      await page.goto(origin + path);
      await verifyFooter(page, false);
    }
  } finally { await browser.close(); }
}
verify().catch(e => { console.error(e); process.exitCode = 1; });
