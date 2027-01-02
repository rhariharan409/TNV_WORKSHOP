import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  APPLE_TOUCH_ICON,
  BRAND_LOG_PREFIX,
  CERT_ISSUER_NAME,
  CERT_ORGANIZATION_NAME,
  FAVICON,
  LOGO_FULL,
  LOGO_MARK,
  LOGO_MARK_ON_DARK,
  OG_IMAGE,
  ORG_NAME,
  ORG_NAME_TA,
  SITE_NAME,
  SITE_TAGLINE,
} from '../src/config/brand.ts';

test('brand config exports complete swap-ready constants and /public/brand paths', () => {
  assert.ok(SITE_NAME.trim().length > 0);
  assert.ok(SITE_TAGLINE.trim().length > 0);
  assert.ok(ORG_NAME.trim().length > 0);
  assert.ok(ORG_NAME_TA.trim().length > 0);
  assert.ok(CERT_ISSUER_NAME.includes(SITE_NAME.toUpperCase()));
  assert.ok(CERT_ORGANIZATION_NAME.includes(SITE_NAME));
  assert.equal(BRAND_LOG_PREFIX, SITE_NAME);

  const expectedAssets = [
    LOGO_MARK,
    LOGO_FULL,
    LOGO_MARK_ON_DARK,
    FAVICON,
    APPLE_TOUCH_ICON,
    OG_IMAGE,
  ];
  for (const assetPath of expectedAssets) {
    assert.ok(assetPath.startsWith('/brand/'), `Expected /brand/ path, got ${assetPath}`);
  }
});

test('public/brand contains every required brand asset file', () => {
  const requiredFiles = [
    'logo-mark.png',
    'logo-mark.svg',
    'logo-full.png',
    'logo-full.svg',
    'logo-mark-on-dark.png',
    'logo-mark-on-dark.svg',
    'favicon.svg',
    'apple-touch-icon.png',
    'og-image.png',
    'README.md',
  ];

  for (const file of requiredFiles) {
    const fullPath = path.resolve(process.cwd(), 'public', 'brand', file);
    assert.ok(fs.existsSync(fullPath), `Missing public/brand/${file}`);
    assert.ok(fs.statSync(fullPath).size > 0, `Empty public/brand/${file}`);
  }
});

test('index.html references /brand favicon, apple-touch-icon, og:image, and Indic fonts', () => {
  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  assert.match(html, /href="\/brand\/favicon\.svg"/);
  assert.match(html, /href="\/brand\/apple-touch-icon\.png"/);
  assert.match(html, /content="\/brand\/og-image\.png"/);
  assert.match(html, /Noto\+Sans\+Tamil/);
  assert.match(html, /Noto\+Sans\+Devanagari/);
  assert.match(html, /Noto\+Sans\+Telugu/);
  assert.match(html, /Noto\+Sans\+Malayalam/);
  assert.match(html, /display=swap/);
});
