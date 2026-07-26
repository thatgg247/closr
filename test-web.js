const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, 'dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ico': 'image/x-icon', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  let p = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html');
  res.setHeader('Content-Type', MIME[path.extname(p)] || 'application/octet-stream');
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(8899, r));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8899/');
  await page.waitForTimeout(2500);
  const body = await page.textContent('body');
  console.log('has CLOSR logo:', /CLO\s*SR/.test(body));
  console.log('has sign-in UI:', body.includes('Sign in'));
  await page.screenshot({ path: 'web_auth.png' });
  // toggle to create account, check role picker renders
  await page.click('text=Create account');
  await page.waitForTimeout(400);
  const body2 = await page.textContent('body');
  console.log('role picker:', body2.includes('Business hiring a closer') && body2.includes('Sales closer'));
  await page.screenshot({ path: 'web_signup.png' });
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
  server.close();
})();
