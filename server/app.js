'use strict';
const path = require('path');
const express = require('express');
const config = require('./config');

// Static-first app server. Phase 7 will mount /auth and /api routes here for
// accounts + saved results; for now it just serves the quiz as a static site.
function createApp() {
  const app = express();
  app.disable('x-powered-by');

  // Basic browser protections: no sniffing, no framing, HTTPS-only in prod.
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
    }
    next();
  });

  // Health check for Railway.
  app.get('/healthz', (_req, res) => res.type('text').send('ok'));

  // staticDir is the repo root, so only the site's own files may leave it (2026-12-30: source and notes were
  // public). images/ gets its own root, which `images/../` can't climb out of.
  const files = ['animal_data.js', 'animal_readings.js', 'quiz_logic.js', 'favicon.svg', 'apple-touch-icon.png',
    'og-image.png', 'robots.txt', 'sitemap.xml', 'llms.txt', 'googleda7f3020ca4b77e1.html'];
  const cached = /\.(webp|png|svg|jpg|jpeg)$/i; // long-cache the immutable-ish assets; keep HTML fresh
  const setHeaders = (res, filePath) => {
    if (cached.test(filePath)) res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
  };
  app.use('/images', express.static(path.join(config.staticDir, 'images'), { setHeaders }));
  app.get(['/', '/index.html'], (_req, res) => {
    res.sendFile(path.join(config.staticDir, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } });
  });
  for (const f of files) {
    app.get(`/${f}`, (_req, res) => {
      const file = path.join(config.staticDir, f);
      setHeaders(res, file);
      res.sendFile(file);
    });
  }

  // No catch-all: routing is by hash, so "/" is the only page and anything unknown is a 404.
  return app;
}

module.exports = createApp;
