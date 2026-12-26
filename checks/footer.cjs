const assert = require("node:assert/strict");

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

module.exports = async function checkFooter(browser, origin) {
  const page = await browser.newPage({ locale: "en-US", viewport: { width: 1024, height: 768 } });
  try {
    await page.goto(origin + "/apps/");
    await verifyFooter(page, false);
    await page.goto(origin + "/blog/");
    await page.locator(".language-toggle").click();
    await page.locator(".theme-toggle").click();
    await page.setViewportSize({width: 320, height: 844});
    await verifyFooter(page, true);
    for (const path of ["/privacy", "/terms"]) {
      await page.goto(origin + path);
      await verifyFooter(page, false);
    }
    console.log("Verified studio footer links, labels, sizes, theme inheritance and keyboard focus.");
  } finally { await page.close(); }
};
