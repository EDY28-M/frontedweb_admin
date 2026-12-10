import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesOrder } from '../src/utils/orderSearch.ts';

test('search matches order codes and customer names regardless of accents and case', () => {
  assert.equal(matchesOrder('jose fg-12', 'José Pérez', 'FG-123'), true);
  assert.equal(matchesOrder('pizza jose', 'José Pérez', 'Hamburguesas'), false);
  assert.equal(matchesOrder('  ', null, undefined), true);
});
