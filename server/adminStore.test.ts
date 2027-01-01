import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isSafeMediaUrl,
  issueAdminToken,
  revokeAdminToken,
  sanitizeCustomCss,
  sanitizeSiteConfig,
  verifyAdminToken,
} from './adminStore';

test('sanitizeCustomCss strips dangerous directives and HTML breakouts', () => {
  const dirty = `@import url("https://evil.example/x.css"); </style><script>alert(1)</script> body { background: url(javascript:alert(1)); color: #fff; }`;
  const clean = sanitizeCustomCss(dirty);
  assert.ok(!clean.toLowerCase().includes('@import'));
  assert.ok(!clean.includes('<'));
  assert.ok(!clean.toLowerCase().includes('javascript:'));
  assert.ok(clean.includes('color: #fff;'));
});

test('isSafeMediaUrl allows https and /src/assets/ and rejects javascript:/data:', () => {
  assert.equal(isSafeMediaUrl('https://example.com/cover.jpg'), true);
  assert.equal(isSafeMediaUrl('/src/assets/images/test.jpg'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>'), false);
});

test('sanitizeSiteConfig prevents disabling settings or unknown app ids', () => {
  const next = sanitizeSiteConfig({
    defaultTheme: 'glass',
    disabledApps: ['admin', 'settings', 'hextris'],
    siteName: 'پورتال تست',
  });
  assert.equal(next.defaultTheme, 'glass');
  assert.equal(next.siteName, 'پورتال تست');
  assert.deepEqual(next.disabledApps, ['hextris']);
});

test('issueAdminToken / verifyAdminToken / revokeAdminToken lifecycle works', () => {
  const { token } = issueAdminToken();
  assert.equal(verifyAdminToken(token), true);
  assert.equal(verifyAdminToken(token + 'x'), false);
  revokeAdminToken(token);
  assert.equal(verifyAdminToken(token), false);
});
