const BASE_URL = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:4173';

async function check(path, expectedStatus = 200, checkFn = null) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url);
  if (res.status !== expectedStatus) {
    throw new Error(`${path}: expected HTTP ${expectedStatus}, got ${res.status}`);
  }
  if (checkFn) {
    await checkFn(res);
  }
  console.log(`PASS ${path} -> ${res.status}`);
}

async function main() {
  // 1. HTML routes (including deep-link refresh)
  for (const route of ['/', '/learn', '/buildings', '/problems', '/savings']) {
    await check(route, 200, async (res) => {
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('text/html')) {
        throw new Error(`${route}: expected text/html, got ${ct}`);
      }
      const text = await res.text();
      if (!text.includes('AquaBaseline')) {
        throw new Error(`${route}: response HTML missing AquaBaseline`);
      }
    });
  }

  // 2. Meter guide PDF (never shadowed by SPA rewrite)
  await check('/docs/AquaBaseline_Meter_Brief.pdf', 200, async (res) => {
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/pdf')) {
      throw new Error(`PDF: expected application/pdf, got ${ct}`);
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 1000) {
      throw new Error(`PDF too small (${buf.byteLength} bytes)`);
    }
  });

  // 3. API endpoints
  await check('/api/health', 200, async (res) => {
    const data = await res.json();
    if (!['ok', 'healthy'].includes(data.status)) {
      throw new Error(`/api/health returned ${JSON.stringify(data)}`);
    }
  });

  await check('/api/real/buildings', 200, async (res) => {
    const data = await res.json();
    if (!Array.isArray(data.buildings) || data.buildings.length === 0) {
      throw new Error('/api/real/buildings returned empty list');
    }
  });

  await check('/api/real/series?building=bldg_1&limit=48', 200, async (res) => {
    const data = await res.json();
    if (!Array.isArray(data.points) || data.points.length === 0) {
      throw new Error('/api/real/series returned empty points');
    }
  });

  console.log('All production smoke checks passed.');
}

main().catch((err) => {
  console.error('Smoke test failed:', err.message);
  process.exit(1);
});
