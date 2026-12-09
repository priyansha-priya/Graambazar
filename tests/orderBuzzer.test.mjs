// Run: npm test (Node's own test runner; Node 24 loads the .ts module directly).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_RING, muteRing, nextRingState } from '../src/features/seller/orderBuzzer.ts';

const ringing = (state) => [...state.ringing].sort();

test('the first list only records the orders already waiting', () => {
  const state = nextRingState(EMPTY_RING, ['TZ-1', 'TZ-2']);
  assert.deepEqual(ringing(state), []);
});

test('a new order rings until it is no longer new', () => {
  let state = nextRingState(EMPTY_RING, ['TZ-1']);
  state = nextRingState(state, ['TZ-1', 'TZ-2']);
  assert.deepEqual(ringing(state), ['TZ-2']);
  state = nextRingState(state, ['TZ-1', 'TZ-2']);
  assert.deepEqual(ringing(state), ['TZ-2'], 'still waiting: keeps ringing');
  state = nextRingState(state, ['TZ-1']);
  assert.deepEqual(ringing(state), [], 'accepted or rejected: stops');
});

test('two arrivals ring together and stop one by one', () => {
  let state = nextRingState(EMPTY_RING, []);
  state = nextRingState(state, ['TZ-3', 'TZ-4']);
  assert.deepEqual(ringing(state), ['TZ-3', 'TZ-4']);
  state = nextRingState(state, ['TZ-4']);
  assert.deepEqual(ringing(state), ['TZ-4']);
});

test('mute stops the current ring, and a later order rings again', () => {
  let state = nextRingState(nextRingState(EMPTY_RING, []), ['TZ-5']);
  state = muteRing(state);
  assert.deepEqual(ringing(state), []);
  state = nextRingState(state, ['TZ-5']);
  assert.deepEqual(ringing(state), [], 'a muted order stays quiet');
  state = nextRingState(state, ['TZ-5', 'TZ-6']);
  assert.deepEqual(ringing(state), ['TZ-6']);
});

test('an order that comes back to new after leaving does not ring again', () => {
  let state = nextRingState(EMPTY_RING, ['TZ-7']);
  state = nextRingState(state, []);
  state = nextRingState(state, ['TZ-7']);
  assert.deepEqual(ringing(state), []);
});
