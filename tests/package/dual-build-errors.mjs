// The ESM build (import) and the CommonJS build (require) loaded in one process, as
// when an ESM app imports @oxog/types and a CommonJS dependency requires it.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from '@oxog/types';

const cjs = createRequire(import.meta.url)('@oxog/types');
assert.notEqual(esm.OxogError, cjs.OxogError, 'expected two copies of the error classes');

for (const [from, guards] of [
  [cjs, esm],
  [esm, cjs],
]) {
  const validation = new from.ValidationError('bad', { field: 'x' });
  const plugin = new from.PluginError('failed', 'p');
  const base = new from.OxogError('boom', 'CUSTOM');
  assert.equal(guards.isOxogError(validation), true);
  assert.equal(guards.isOxogError(plugin), true);
  assert.equal(guards.isOxogError(base), true);
  assert.equal(guards.isValidationError(validation), true);
  assert.equal(guards.isPluginError(plugin), true);
  assert.equal(guards.isValidationError(plugin), false);
  assert.equal(guards.isPluginError(validation), false);
  assert.equal(guards.isValidationError(base), false);
  assert.equal(guards.isOxogError(new Error('x')), false);
  // instanceof still compares class identity
  assert.equal(validation instanceof guards.ValidationError, false);
}
console.log('Error guards work across the ESM and CommonJS builds');
