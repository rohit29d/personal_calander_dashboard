// Redraws every picture in docs/images from the page's built-in sample data.
// Never connects to a calendar, so no real events can end up in a picture.
//
//   npm install --no-save playwright && npx playwright install chromium
//   node scripts/screenshots.js
'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'images');
const LANDSCAPE = { width: 1280, height: 800 };
const PORTRAIT = { width: 800, height: 1280 };
const MORNING = '2027-01-15T10:45:00Z';

function serve() {
  const server = http.createServer((req, res) => {
    const file = { '/': 'index.html', '/index.html': 'index.html', '/sw.js': 'sw.js' }[req.url.split('?')[0]];
    if (!file) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': file.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(path.join(ROOT, file)));
  });
  return new Promise((resolve) => server.listen(0, 'localhost', () => resolve(server)));
}

async function main() {
  const server = await serve();
  const browser = await chromium.launch();
  const errors = [];

  async function shot(name, { settings = { demo: true }, time = MORNING, viewport = LANDSCAPE, act } = {}) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2, timezoneId: 'UTC', serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    await page.clock.install({ time: new Date(time) });
    await page.addInitScript((s) => localStorage.setItem('wall.settings', JSON.stringify(s)), settings);
    await page.goto('http://localhost:' + server.address().port + '/');
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    if (act) await act(page);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    await context.close();
    console.log(name);
  }

  try {
    fs.mkdirSync(OUT, { recursive: true });
    await shot('dashboard-dark');
    await shot('dashboard-light', { settings: { demo: true, look: 'light' } });
    await shot('portrait', { viewport: PORTRAIT });
    await shot('day-panel', {
      act: async (page) => {
        await page.hover('[data-day="2027-01-18"]');
        await page.mouse.down();
        await page.clock.runFor(600);
        await page.mouse.up();
      }
    });
    await shot('setup', { settings: {} });
    await shot('night', { time: '2027-01-15T23:30:00Z', act: (page) => page.clock.runFor(70000) });

    // The picture at the top of the README: the real page, drawn inside a tablet on a wall.
    const screen = fs.readFileSync(path.join(OUT, 'dashboard-dark.png')).toString('base64');
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    await page.setContent(`<!DOCTYPE html><style>
      body { margin: 0; height: 720px; position: relative; overflow: hidden;
        background: radial-gradient(900px 620px at 24% 8%, #efe7da, #d3c8b7 62%, #b5a994); }
      .tablet { position: absolute; left: 200px; top: 62px; width: 880px; padding: 25px 46px; box-sizing: border-box;
        border-radius: 30px; background: linear-gradient(150deg, #2b2d31, #131416 45%, #0b0c0d);
        box-shadow: inset 0 0 0 2px #44474d, inset 0 0 0 4px #08090a, 0 3px 5px rgba(50, 38, 20, .45), 16px 34px 60px rgba(50, 38, 20, .5); }
      .tablet img { display: block; width: 100%; border-radius: 3px; }
      .camera { position: absolute; left: 20px; top: 50%; width: 8px; height: 8px; margin-top: -4px; border-radius: 50%;
        background: #1b2433; box-shadow: 0 0 0 2px #26282c; }
      .cable { position: absolute; left: 637px; top: 600px; width: 6px; height: 130px; background: linear-gradient(90deg, #f7f4ee, #cfc7ba); box-shadow: 5px 3px 7px rgba(50, 38, 20, .3); }
    </style><div class="cable"></div><div class="tablet"><div class="camera"></div><img src="data:image/png;base64,${screen}"></div>`);
    await page.screenshot({ path: path.join(OUT, 'wall-render.jpg'), type: 'jpeg', quality: 88 });
    console.log('wall-render');
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) throw new Error('The page reported errors:\n' + errors.join('\n'));
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
