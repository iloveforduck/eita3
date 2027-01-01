import test from 'node:test';
import assert from 'node:assert/strict';
import { detectMessengerFromSignals } from './profileStore.ts';

test('ignores empty desktop Eitaa stub (version 0.0 / platform unknown)', () => {
  const res = detectMessengerFromSignals({
    eitaaSdk: { initData: '', version: '0.0', platform: 'unknown' },
    userAgent: 'Mozilla/5.0 Chrome/120.0.0.0',
  });
  assert.equal(res.autoDetected, false);
  assert.equal(res.inMessenger, false);
  assert.equal(res.source, 'default');
  assert.equal(res.platform, 'eitaa');
});

test('detects Bale via live SDK initData and extracts user', () => {
  const res = detectMessengerFromSignals({
    baleSdk: {
      initData: 'auth_date=123',
      initDataUnsafe: { user: { first_name: 'علی', last_name: 'رضایی', username: 'alirezaei' } },
    },
    eitaaSdk: { initData: '', version: '0.0', platform: 'unknown' },
  });
  assert.equal(res.platform, 'bale');
  assert.equal(res.autoDetected, true);
  assert.equal(res.inMessenger, true);
  assert.equal(res.source, 'sdk');
  assert.equal(res.displayName, 'علی رضایی');
  assert.equal(res.handle, '@alirezaei');
});

test('detects Telegram via TelegramWebviewProxy even when initData empty', () => {
  const res = detectMessengerFromSignals({
    hasTelegramProxy: true,
    eitaaSdk: { initData: '', version: '0.0', platform: 'unknown' },
  });
  assert.equal(res.platform, 'telegram');
  assert.equal(res.autoDetected, true);
  assert.equal(res.inMessenger, true);
  assert.equal(res.source, 'sdk');
});

test('detects Eitaa via live SDK version + platform', () => {
  const res = detectMessengerFromSignals({
    eitaaSdk: { initData: '', version: '7.1', platform: 'android' },
  });
  assert.equal(res.platform, 'eitaa');
  assert.equal(res.autoDetected, true);
  assert.equal(res.source, 'sdk');
});

test('detects Telegram via hash tgWebAppData and query tgWebAppPlatform', () => {
  const resHash = detectMessengerFromSignals({
    hash: '#tgWebAppData=user%3D123&tgWebAppVersion=7.0',
  });
  assert.equal(resHash.platform, 'telegram');
  assert.equal(resHash.source, 'query');
  assert.equal(resHash.autoDetected, true);

  const resQuery = detectMessengerFromSignals({
    search: '?tgWebAppPlatform=android',
  });
  assert.equal(resQuery.platform, 'telegram');
  assert.equal(resQuery.autoDetected, true);
});

test('detects Bale via query param and referrer', () => {
  assert.equal(
    detectMessengerFromSignals({ search: '?platform=bale' }).platform,
    'bale'
  );
  assert.equal(
    detectMessengerFromSignals({ referrer: 'https://web.bale.ai/chat' }).platform,
    'bale'
  );
});

test('detects Eitaa via user agent when no SDK data exists', () => {
  const res = detectMessengerFromSignals({
    userAgent: 'Mozilla/5.0 Eitaa/10.5 Android',
  });
  assert.equal(res.platform, 'eitaa');
  assert.equal(res.autoDetected, true);
  assert.equal(res.source, 'userAgent');
});
