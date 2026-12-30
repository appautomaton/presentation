/** Shared by the two independently installable PDF producers. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function launchBrowser() {
  const failures = [];
  for (const options of [{ channel: 'chrome' }, {}]) {
    try {
      return await chromium.launch({ headless: true, ...options });
    } catch (error) {
      failures.push(`${options.channel || 'chromium'}: ${error.message.split('\n')[0]}`);
    }
  }
  throw new Error(
    `Cannot launch a browser. Install Chrome or run "npx playwright install chromium" in ${path.dirname(__dirname)}.\n` +
    failures.join('\n')
  );
}

async function renderPDF(html, outputPath, { width = 1280, height = 720 } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-pdf-'));
  const input = path.join(tmp, 'deck.html');
  let browser;
  try {
    fs.writeFileSync(input, html);
    browser = await launchBrowser();
    const page = await browser.newPage({ viewport: { width, height }, colorScheme: 'light' });
    await page.emulateMedia({ media: 'screen' });
    await page.goto(pathToFileURL(input).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ width: `${width}px`, height: `${height}px`, printBackground: true });
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, pdf);
    return outputPath;
  } finally {
    try {
      await browser?.close();
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}

module.exports = { launchBrowser, renderPDF };
