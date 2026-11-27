// Opens the overlay with the keyboard, presses Tab on its last element (and Shift+Tab on its first), and reports where
// focus went, on the page and in a shadow root, in Chromium and WebKit.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from 'playwright';

const dir = path.join(path.dirname(new URL(import.meta.url).pathname), 'public');
const server = http.createServer((req, res) => {
  const file = path.join(dir, new URL(req.url, 'http://x').pathname === '/' ? 'index.html' : new URL(req.url, 'http://x').pathname);
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': file.endsWith('.js') ? 'text/javascript' : 'text/html' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, resolve));
const base = `http://localhost:${server.address().port}/`;

const deepActive = () => {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active?.id || active?.tagName;
};
const isOpen = () => {
  const root = document.getElementById('root');
  return !!(root.shadowRoot ?? document).querySelector('[aria-label="panel"]');
};

for (const [engine, browserType] of [['chromium', chromium], ['webkit', webkit]]) {
  const browser = await browserType.launch();
    for (const shadow of [false, true]) {
      // A fresh page per run, so a run that leaves the overlay open doesn't affect the next
      const run = async (focusId, key) => {
        const page = await browser.newPage();
        await page.goto(`${base}?shadow=${shadow ? 1 : 0}`);
        await page.waitForFunction(() => !!(document.getElementById('root').shadowRoot ?? document).getElementById('trigger'));
        await page.evaluate(() => {
          const root = document.getElementById('root');
          (root.shadowRoot ?? document).getElementById('trigger').focus();
        });
        await page.keyboard.press('Enter');
        await page.waitForTimeout(200);
        if (!(await page.evaluate(isOpen))) {
          await page.close();
          return `did not open (focus=${await page.evaluate(deepActive)})`;
        }
        await page.evaluate(id => {
          const root = document.getElementById('root');
          (root.shadowRoot ?? document).getElementById(id).focus();
        }, focusId);
        await page.keyboard.press(key);
        await page.waitForTimeout(200);
        const result = `focus=${await page.evaluate(deepActive)} open=${await page.evaluate(isOpen)}`;
        await page.close();
        return result;
      };
      const tab = await run('last', 'Tab');
      const shiftTab = await run('first', 'Shift+Tab');
      console.log(`${engine.padEnd(8)} ${shadow ? 'shadow' : 'page  '}  Tab: ${tab.padEnd(28)} Shift+Tab: ${shiftTab}`);
  }
  await browser.close();
}
server.close();
