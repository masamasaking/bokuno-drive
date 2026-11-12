// Flow: accelerator / brake tiers, from boot on the first (clear) town road.
// SPEC.md 運転: アクセル29→43→60、ブレーキ60→43→29→0、減速約1.30/1.25/1.35秒。
// 長押し1段、同時押しブレーキ優先、減速中アクセルは自然に上段復帰。
import test from 'node:test';
import assert from 'node:assert/strict';
import {session} from '../harness/session.mjs';

const near = (actual, expected, tolerance, label) => assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual.toFixed(3)} vs ${expected}`);
const timeOf = (d, step, predicate, label) => { const t = d.time; step(d); d.until(predicate, label, 5); return d.time - t; };

test('pedals: each fresh gas tap climbs 29 -> 43 -> 60 km/h and extra taps keep 60', () => {
  const d = session().boardAndStart();
  d.gas().until(s => s.kmh === 29 && s.state.speed === 8, 'reach 29', 4).wait(.5);
  assert.equal(d.kmh, 29, 'holds the first tier');
  d.gas().until(s => s.kmh === 43, 'reach 43', 3).wait(.5);
  assert.equal(d.kmh, 43);
  d.gas().until(s => s.kmh === 60, 'reach 60', 3);
  for (let i = 0; i < 5; i++) d.gas().wait(.1);
  assert.equal(d.kmh, 60, 'repeat taps keep the cap');
  assert.equal(d.state.route.id, 'town', 'still on the clear first road');
  assert.ok(d.state.route.remaining > 105, 'outside the junction-assist zone');
});

test('pedals: brake presses step 60 -> 43 (1.30 s) -> 29 (1.25 s) -> 0 (1.35 s), holding each tier', () => {
  const d = session().boardAndStart().gas().gas().gas().until(s => s.kmh === 60, 'reach 60', 6);
  const frame = d.dt + 1e-9;
  near(timeOf(d, s => s.brake(), s => s.state.brakeStage === null, '60->43'), 1.30, frame, '60->43 seconds');
  d.wait(.5); assert.equal(d.kmh, 43, 'holds 43');
  near(timeOf(d, s => s.brake(), s => s.state.brakeStage === null, '43->29'), 1.25, frame, '43->29 seconds');
  d.wait(.5); assert.equal(d.kmh, 29, 'holds 29');
  near(timeOf(d, s => s.brake(), s => !s.state.moving, '29->0'), 1.35, frame, '29->0 seconds');
  const stoppedAt = d.state.distance;
  d.wait(2);
  assert.equal(d.state.distance, stoppedAt, 'stays stopped');
  assert.equal(d.guide, '', 'a manual stop stays quiet (no cue)');
  d.until(s => s.guide === 'go', 'idle reminder (app.mjs, 14 s without input) invites gas', 15);
  assert.equal(d.state.distance, stoppedAt, 'the reminder never restarts the car');
});

test('pedals: a long brake hold is one stage and blocks gas; release never restarts', () => {
  const d = session().boardAndStart().gas().gas().gas().until(s => s.kmh === 60, 'reach 60', 6);
  d.holdBrake().wait(3);
  assert.equal(d.kmh, 43, 'long hold = one stage');
  d.gas().wait(1);
  assert.equal(d.kmh, 43, 'held brake wins over gas');
  d.releaseBrake().wait(1);
  assert.equal(d.kmh, 43, 'release keeps the tier, nothing re-accelerates');
});

test('pedals: gas during a slowdown returns to a tier at or above current speed without a jump', () => {
  const d = session().boardAndStart().gas().gas().gas().until(s => s.kmh === 60, 'reach 60', 6);
  d.brake().wait(.6);
  const v = d.state.speed;
  assert.ok(v < 60 / 3.6 && v > 12, 'mid slowdown');
  d.gas();
  assert.equal(d.state.speed, v, 'no velocity snap on the tap itself');
  assert.equal(d.state.braking, false);
  assert.ok(d.state.speedLevel >= 3, 'tier at or above present speed');
  d.until(s => s.kmh === 60, 'back to 60', 3);
});

test('pedals: pause stops at once and neither manual resume nor time restarts the car', () => {
  const d = session().boardAndStart().gas().gas().until(s => s.kmh === 43, 'reach 43', 4);
  d.pause('button');
  assert.deepEqual([d.state.speed, d.state.moving, d.state.blocked], [0, false, true]);
  const at = d.state.distance;
  d.wait(2).resume().wait(2);
  assert.equal(d.state.distance, at);
  assert.equal(d.guide, 'go');
  d.gas().until(s => s.kmh === 29, 'fresh gas restarts at the first tier', 4);
});

test('pedals: portrait-only pause resumes the prior tier on landscape; blur does not', () => {
  const d = session().boardAndStart().gas().gas().until(s => s.kmh === 43, 'reach 43', 4);
  d.pause('portrait').wait(1).landscape();
  assert.equal(d.state.blocked, false);
  d.until(s => s.kmh === 43, 'auto-resume to 43', 4);

  d.pause('portrait').pause('blur').landscape().wait(1);
  assert.equal(d.state.blocked, true, 'blur keeps it paused');
  d.resume().wait(1);
  assert.equal(d.state.moving, false, 'manual resume after blur does not restore motion');
});
