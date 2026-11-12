// Flow: red signal stop, and harness determinism.
// SPEC.md 運転: 赤信号…は(アクセルで)解除しない。
import test from 'node:test';
import assert from 'node:assert/strict';
import {session} from '../harness/session.mjs';

test('signal: the first red light on the straight loop stops the car before the line; gas is refused until green', () => {
  const d = session().boardAndStart().gas().gas().gas();
  d.cruiseUntil(s => s.guide === 'red' && s.state.speed === 0, 'first red stop', 900);
  const gap = d.state.stopLine - d.state.distance;
  assert.ok(gap >= 6 - 1e-6 && gap < 7, `stops at the stop position before the line (gap ${gap.toFixed(2)} m)`);
  // Recorded behaviour (see PR notes): with the play-mode placement rules the first red on the
  // hands-off loop is several minutes in.
  assert.ok(d.time > 120, `first red after ${d.time.toFixed(0)} s`);
  d.gas().wait(.5);
  assert.equal(d.state.moving, false, 'gas cannot override red');
  d.until(s => s.state.light === 'green', 'green', 5);
  assert.equal(d.state.moving, false, 'green does not launch the car');
  assert.equal(d.guide, 'go');
  d.gas().wait(1);
  assert.equal(d.state.moving, true);
});

const script = () => {
  const d = session().boardAndStart().gas().gas();
  d.chooseAtNextFork('right').passFork();
  d.chooseAtNextFork('left').passFork();
  d.brake().wait(2).gas().wait(10);
  return d;
};

test('determinism: the same script yields an identical event trace and end state', () => {
  const a = script(), b = script();
  assert.deepEqual(a.events, b.events);
  assert.deepEqual(a.snapshot(), b.snapshot());
  assert.equal(a.state.distance, b.state.distance);
  assert.equal(a.road, 'shoreline');
});

test('harness: a failing expectation reports the road, speed and the trace tail', () => {
  const d = session().boardAndStart().gas();
  assert.throws(() => d.until(() => false, 'never', .5), err => /timed out after 0\.5s waiting for: never/.test(err.message) && /trace tail/.test(err.message) && /input +gas/.test(err.message));
  const nested = () => d.frame();           // a hook must not advance the clock itself
  d.hooks.add(nested);
  try { assert.throws(() => d.frame(), /re-entered/); } finally { d.hooks.delete(nested); }
});
