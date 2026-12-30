'use strict';
const test = require('node:test');
const assert = require('node:assert');
const createApp = require('../app');

test('the home page and share links serve, unknown paths 404, robots keeps private paths shut', async () => {
  const server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const p of ['/', '/?vs=red_fox&m=87', '/animal_data.js', '/animal_readings.js', '/quiz_logic.js', '/favicon.svg', '/og-image.png', '/images/inner-animal-logo.webp', '/sitemap.xml', '/llms.txt']) assert.strictEqual((await fetch(base + p)).status, 200, p);
    for (const p of ['/nope', '/nope.txt', '/.well-known/ai-catalog.json', '/api/nope', '/server/app.js', '/package.json', '/HANDOFF.md', '/images/../package.json', '/images/%2e%2e/package.json', '/images/..%2fpackage.json']) {
      assert.strictEqual((await fetch(base + p)).status, 404, p);
    }
    const robots = await (await fetch(base + '/robots.txt')).text();
    for (const group of robots.split('User-agent:').slice(1)) assert.match(group, /Disallow: \/api\//);
  } finally {
    server.close();
  }
});
