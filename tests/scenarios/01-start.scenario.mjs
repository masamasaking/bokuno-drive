// Flow: outside -> board -> engine (1.3 s) -> P to D -> accelerator.
// SPEC.md 運転: 電装OFF→約1.3秒の始動→PからD→アクセル。発進前のみOFF可、始動途中再押しは取消。
// 実際に発進した後のOFF不可。Rは非表示・拒否、降車は停止P。
// SPEC.md シンプル操作: 始動完了で内部D、停止時に降車要求があれば内部P。ギア入力は非表示。
// The manual-gear tests pin FULL_PLAY (kept in code for a future play mode);
// the app ships DEFAULT_PLAY, covered by the 'default play' tests below.
import test from 'node:test';
import assert from 'node:assert/strict';
import {session, ENGINE_START_SECONDS, FULL_PLAY} from '../harness/session.mjs';

test('default play: engine start puts the car in D by itself; one gas tap departs; gear input does nothing', () => {
  const d = session();
  assert.equal(d.state.playMode.manualGears, false, 'the app default hides manual gears');
  d.enter();
  assert.equal(d.guide, 'engine');
  d.gas().wait(.5);
  assert.equal(d.state.distance, 0, 'no engine, no motion');
  d.engine();
  const t0 = d.time;
  d.until(s => s.state.engineOn, 'engine on', 3);
  assert.ok(Math.abs(d.time - t0 - ENGINE_START_SECONDS) <= d.dt + 1e-9, 'still a 1.3 s crank');
  d.wait(.1);
  assert.equal(d.guide, 'go', 'no D step for the child');
  assert.equal(d.state.moving, false, 'engine on alone never creeps');
  d.shift('R').shift('P');
  assert.notEqual(d.state.gear, 'R');
  d.gas().until(s => s.kmh === 29, 'first tier 29 km/h', 4);
  assert.equal(d.state.gear, 'D');
});

test('default play: the door handle leaves the car once stopped (internal P), never while moving', () => {
  const d = session().boardAndStart().gas().wait(2);
  d.exit();
  assert.equal(d.state.outside, false);
  assert.equal(d.state.notice, 'stopFirst');
  d.brake().until(s => !s.state.moving, 'stopped', 3).exit();
  assert.deepEqual([d.state.outside, d.state.engineOn, d.state.gear, d.guide], [true, false, 'P', 'enter']);
});

test('full play: guide walks enter -> engine -> starting -> D -> go, and only that order moves the car', () => {
  const d = session({playMode: FULL_PLAY});
  assert.equal(d.state.outside, true);
  assert.equal(d.guide, 'enter');

  d.gas().shift('D').wait(.5);               // nothing works from outside
  assert.equal(d.state.distance, 0);
  d.enter();
  assert.equal(d.guide, 'engine');
  d.gas().shift('D').wait(.5);               // out of order: engine first
  assert.deepEqual([d.state.gear, d.state.moving, d.guide], ['P', false, 'engine']);

  d.engine();
  assert.equal(d.guide, 'engineStarting');
  const t0 = d.time;
  d.until(s => s.state.engineOn, 'engine on', 3);
  assert.ok(Math.abs(d.time - t0 - ENGINE_START_SECONDS) <= d.dt + 1e-9, `engine start ${d.time - t0}s ≈ 1.3s`);
  assert.equal(ENGINE_START_SECONDS, 1.3);
  assert.equal(d.guide, 'driveGear');

  d.gas().wait(.3);                          // still P
  assert.equal(d.state.distance, 0);
  d.shift('R');                              // R is rejected
  assert.equal(d.state.gear, 'P');
  d.shift('D');
  assert.deepEqual([d.state.gear, d.guide, d.state.moving], ['D', 'go', false]);
  d.wait(1);                                 // D alone never creeps
  assert.equal(d.state.distance, 0);

  d.gas().until(s => s.kmh === 29, 'first tier 29 km/h', 4);
  assert.equal(d.state.hasDeparted, true);
  assert.equal(d.guide, '');
});

for (const [mode, playMode] of [['default play', undefined], ['full play', FULL_PLAY]]) test(`${mode}: second engine press during the 1.3 s crank cancels; OFF allowed before departure only`, () => {
  const d = session({playMode}).enter().engine().wait(.6).engine();
  assert.deepEqual([d.state.engineStarting, d.state.engineOn, d.guide], [false, false, 'engine']);
  d.wait(2);
  assert.equal(d.state.engineOn, false, 'cancelled crank never lights up late');

  d.engine().until(s => s.state.engineOn, 'engine on', 3).shift('D');
  d.engine();                                // stationary in D: OFF allowed, falls back to P
  assert.deepEqual([d.state.engineOn, d.state.gear], [false, 'P']);

  d.boardAndStart().gas().wait(2);
  assert.ok(d.state.distance > 0);
  d.brake().until(s => !s.state.moving, 'stopped', 3).engine();
  assert.equal(d.state.engineOn, true, 'engine cannot be switched off after real departure');
});

test('full play: leaving the car needs a stop and P; re-entry asks for the engine again', () => {
  const d = session({playMode: FULL_PLAY}).boardAndStart().gas().wait(2);
  d.exit();
  assert.equal(d.state.outside, false, 'cannot exit while moving');
  assert.equal(d.state.notice, 'stopFirst');
  d.brake().until(s => !s.state.moving, 'stopped', 3).exit();
  assert.equal(d.state.outside, false, 'cannot exit in D');
  assert.equal(d.guide, 'parkGear');
  const at = d.state.distance;
  d.shift('P').exit();
  assert.deepEqual([d.state.outside, d.state.engineOn, d.guide], [true, false, 'enter']);
  d.wait(1).enter();
  assert.equal(d.state.distance, at, 'journey position is kept across exit/re-entry');
  assert.equal(d.guide, 'engine');
});
