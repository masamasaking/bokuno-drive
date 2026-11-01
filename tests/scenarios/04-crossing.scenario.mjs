// Flow: level crossing, reached from boot via town -left-> mountain -left-> ridge -left-> crossing.
// SPEC.md 運転: 分岐前20相当の補助はアクセルで解除できるが、赤信号・踏切・接触防止は解除しない。
// Existing play.test.mjs bound: opens after warning and four cars within 10.6 s of trigger.
import test from 'node:test';
import assert from 'node:assert/strict';
import {session} from '../harness/session.mjs';

const RAILS_AT = 170, STOP_AT = 156;

function toCrossing(level = 3) {
  const d = session().boardAndStart();
  for (let i = 0; i < level; i++) d.gas();
  for (const expected of ['mountain', 'ridge', 'crossing']) { d.chooseAtNextFork('left').passFork(); assert.equal(d.road, expected); }
  return d;
}

test('crossing: at 60 the barrier closes ahead, the car stops before the rails, gas is refused until it opens', () => {
  const d = toCrossing(3);
  let triggeredAt = null, triggerS = null;
  d.cruiseUntil(s => { if (triggeredAt === null && s.state.crossingClosed) { triggeredAt = s.time; triggerS = s.at; } return s.state.crossingClosed && !s.state.moving; }, 'stopped at closed barrier', 40);
  assert.ok(triggerS < STOP_AT - 40, `warning starts well before the stop (s=${triggerS.toFixed(1)})`);
  assert.ok(d.at <= STOP_AT && d.at > STOP_AT - 1, `stops at the barrier line, before the rails (s=${d.at.toFixed(2)})`);
  assert.equal(d.guide, 'crossing');

  for (let i = 0; i < 6; i++) {                     // repeated gas cannot pass a closed barrier
    d.gas();
    assert.deepEqual([d.state.moving, d.guide], [false, 'crossing'], 'the tap itself is refused, not just clamped later');
    d.wait(.2);
  }
  assert.ok(d.at <= STOP_AT, 'never past the barrier while closed');
  assert.equal(d.state.crossingClosed, true);

  d.until(s => s.state.crossing.open, 'barrier opens', 15);
  assert.ok(d.time - triggeredAt <= 10.6, `opens within 10.6 s of the warning (${(d.time - triggeredAt).toFixed(2)} s)`);
  assert.equal(d.state.moving, false, 'opening does not launch the car');
  assert.equal(d.guide, 'go');
  d.wait(1);
  assert.equal(d.state.moving, false);
  d.gas().cruiseUntil(s => s.at > RAILS_AT + 5, 'drive over the rails', 20);
  for (const id of ['vehicle:train', 'experience:crossing', 'place:crossing']) assert.ok(d.story.stickers.has(id), id);
});

test('crossing: pausing while the barrier is down freezes the crossing clock; resume does not launch', () => {
  const d = toCrossing(1);
  d.cruiseUntil(s => s.state.crossingClosed && s.state.crossing.clock > 2, 'train warning running', 60);
  d.pause('button');
  const clock = d.state.crossing.clock, at = d.at;
  d.wait(5);
  assert.equal(d.state.crossing.clock, clock, 'clock frozen');
  assert.equal(d.at, at);
  d.resume().wait(.5);
  assert.equal(d.state.moving, false);
  assert.ok(d.state.crossing.clock > clock, 'clock runs again after resume');
});

test('crossing: approaching slowly at 29 still stops; the train sticker comes while waiting', () => {
  const d = toCrossing(1);
  d.cruiseUntil(s => s.state.crossingClosed && !s.state.moving, 'stopped', 60);
  assert.ok(d.at <= STOP_AT);
  d.until(s => s.story.stickers.has('vehicle:train'), 'train passes', 10);
  assert.equal(d.state.crossingClosed, true, 'train seen before the barrier rises');
});
