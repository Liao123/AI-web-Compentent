import { chromium } from 'playwright';
import { preview } from 'vite';

const [casePath] = process.argv.slice(2);
if (!/^cases\/[a-z0-9-]+\/[a-z0-9-]+$/.test(casePath ?? '')) {
  throw new Error('Expected a case directory under cases/<type>/<id>.');
}
const id = casePath.split('/').at(-1);
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true } });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
try {
  const browser = await chromium.launch({
    executablePath: process.env.CHART_CAPTURE_CHROME,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(`${origin}/?capture=${id}`, { timeout: 15000 });
    const content = page.locator('.capture .preview > *').first();
    const status = page.locator('.embedded-status');
    await content.or(status.first()).first().waitFor({ timeout: 10000 });
    await content.waitFor({ timeout: 10000 });
    await status.first().waitFor({ state: 'hidden', timeout: 15000 });
    await page.waitForTimeout(1200);
    if (errors.length) throw new Error(errors.join('\n'));
    if (await status.count()) throw new Error(await status.first().textContent());
    await page.screenshot({ path: `${casePath}/thumbnail.png`, timeout: 10000 });
  } finally {
    await browser.close();
  }
} catch (error) {
  throw new Error(`Thumbnail generation failed for ${id}. Check that the preview renders with local assets.`, { cause: error });
} finally {
  server.httpServer.closeAllConnections();
  await new Promise(resolve => server.httpServer.close(resolve));
}
