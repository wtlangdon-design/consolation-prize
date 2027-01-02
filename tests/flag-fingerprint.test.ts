import assert from 'node:assert/strict';
import test from 'node:test';

import { pureResolution } from '../engine/core/Assertions.ts';
import { FlagStore } from '../engine/core/FlagStore.ts';

/**
 * THE FLAG STORE KEEPS ITS FINGERPRINT UNTIL A WRITE, AND NO WRITE KEEPS IT (the check review, 2027-01-01; Tyler,
 * "Prune do both").
 *
 * The dialogue runner's purity guard (assertion 7, doc 34 section 4.6) compares the whole state before and after a
 * resolution. It rebuilt the flags' string twice on every choice, about half of tests/dialogue-reveal.test.ts's walk,
 * the suite's slowest test. The store now keeps the string until its next write. A cache that survived a write would
 * blind the guard to exactly the mutation it exists for, so every way of writing is proved to clear it, and the guard is
 * proved still to fire on a resolver that writes.
 */
const store = () => new FlagStore({ schema: 1, flags: [
  { id: 'A', type: 'boolean', initial: false },
  { id: 'N', type: 'integer', initial: 0 },
] });

test('the fingerprint is the snapshot, and is kept while nothing is written', () => {
  const flags = store();
  assert.equal(flags.fingerprint(), JSON.stringify(flags.snapshot()));
  assert.equal(flags.fingerprint(), flags.fingerprint());
});

test('every way of writing changes the fingerprint', () => {
  const ways: [string, (flags: FlagStore) => void][] = [
    ['set', (flags) => flags.set('A', true)],
    ['applyWrites', (flags) => flags.applyWrites({ A: true })],
    ['applyAdds', (flags) => flags.applyAdds({ N: 2 })],
    ['restore', (flags) => flags.restore({ N: 5 })],
  ];
  for (const [name, write] of ways) {
    const flags = store();
    const before = flags.fingerprint();
    write(flags);
    assert.notEqual(flags.fingerprint(), before, `${name} left the old fingerprint`);
    assert.equal(flags.fingerprint(), JSON.stringify(flags.snapshot()), `${name}: the fingerprint is not the snapshot`);
  }
  // And reset, back from a written state.
  const flags = store();
  flags.set('N', 3);
  const written = flags.fingerprint();
  flags.reset();
  assert.notEqual(flags.fingerprint(), written, 'reset left the old fingerprint');
  assert.equal(flags.fingerprint(), JSON.stringify(flags.snapshot()));
});

test('the purity guard still catches a resolver that writes a flag', () => {
  const flags = store();
  flags.fingerprint();
  assert.throws(() => pureResolution(() => flags.fingerprint(), () => flags.set('A', true)), /RESOLVER_MUTATED/);
  assert.doesNotThrow(() => pureResolution(() => flags.fingerprint(), () => flags.get('A')));
});
