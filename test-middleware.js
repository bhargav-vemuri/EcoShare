/**
 * Test the full middleware stack to find what breaks PATCH /cancel
 * Run: node test-middleware.js
 */
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const http = require('http');

function makeRequest(port, method, path, token) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost', port, method,
      path: '/api/rides' + path,
      headers: { 'Content-Type': 'application/json', 'Content-Length': 2, ...(token ? { Authorization: 'Bearer ' + token } : {}) }
    }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d }));
    });
    req.write('{}');
    req.end();
  });
}

async function testStack(port, useHelmet, useCors, useMongo, useXss, useRateLimit) {
  const app = express();

  if (useHelmet) app.use(helmet());
  if (useCors) app.use(cors());
  app.use(express.json());
  if (useMongo) app.use(mongoSanitize());
  if (useXss) app.use(xss());
  if (useRateLimit) {
    const limiter = rateLimit({ windowMs: 60000, max: 100 });
    app.use('/api/rides', limiter);
  }

  const router = express.Router();
  router.use((req, res, next) => { console.log(`  [ROUTER] ${req.method} ${req.url}`); next(); });
  router.patch('/:id/cancel', (req, res) => res.json({ ok: 1, action: 'cancel', id: req.params.id }));
  router.patch('/:id/complete', (req, res) => res.json({ ok: 1, action: 'complete', id: req.params.id }));
  app.use('/api/rides', router);
  app.use((req, res) => res.status(404).json({ message: `Route ${req.originalUrl} not found` }));

  const server = http.createServer(app);
  await new Promise(res => server.listen(port, res));

  const cancel = await makeRequest(port, 'PATCH', '/TESTID/cancel');
  const complete = await makeRequest(port, 'PATCH', '/TESTID/complete');

  server.close();
  return { cancel, complete };
}

(async () => {
  console.log('=== Testing which middleware breaks PATCH /:id/cancel ===\n');

  const configs = [
    { label: 'No middleware', H: false, C: false, M: false, X: false, R: false },
    { label: '+helmet',       H: true,  C: false, M: false, X: false, R: false },
    { label: '+cors',         H: false, C: true,  M: false, X: false, R: false },
    { label: '+mongoSanitize',H: false, C: false, M: true,  X: false, R: false },
    { label: '+xss-clean',    H: false, C: false, M: false, X: true,  R: false },
    { label: '+rateLimit',    H: false, C: false, M: false, X: false, R: true  },
    { label: 'ALL middleware', H: true,  C: true,  M: true,  X: true,  R: true  },
  ];

  let port = 6100;
  for (const c of configs) {
    const { cancel, complete } = await testStack(port++, c.H, c.C, c.M, c.X, c.R);
    const cancelOk = cancel.status === 200;
    const completeOk = complete.status === 200;
    console.log(`${c.label}:`);
    console.log(`  cancel  → ${cancel.status} ${cancelOk ? '✅' : '❌ ' + cancel.body}`);
    console.log(`  complete→ ${complete.status} ${completeOk ? '✅' : '❌ ' + complete.body}`);
  }

  console.log('\nDone.');
})().catch(err => console.error('FATAL:', err.message));
