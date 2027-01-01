import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStartParam } from './eitaa';

test('parseStartParam extracts app and room code from Eitaa deep links', () => {
  assert.deepEqual(parseStartParam('spy_ab42'), { app: 'spy', roomCode: 'AB42' });
  assert.deepEqual(parseStartParam('xo_99xk'), { app: 'xo', roomCode: '99XK' });
  assert.deepEqual(parseStartParam('weather'), { app: 'weather' });
  assert.deepEqual(parseStartParam('unknown_value'), {});
  assert.deepEqual(parseStartParam(null), {});
});
