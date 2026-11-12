// Flow: optional delivery jobs A/B/C, following only the pictorial fork guidance at the
// lowest (29 km/h) tier and braking once on the arrival cue.
// SPEC.md おつかい: 停車…で対象の手前36〜後方24m、0.7秒で自動交換。
// 通常29段のモデル走行A約243/B192/C271秒、制限時間なし。
//
// The SPEC seconds match FULL_PLAY (with the fork slowdown). The shipped DEFAULT_PLAY
// has no fork slowdown and is measurably faster (A 233.9 / B 181.7 / C 259.5 s, 4-6 %
// under SPEC). Those are pinned here as recorded behaviour, not as the spec; see the
// PR's spec-vs-behaviour notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {session, memoryStorage, STORAGE_KEY, FULL_PLAY} from '../harness/session.mjs';

const SPEC_SECONDS = {bread: 243, passenger: 192, helmet: 271};
const DEFAULT_PLAY_SECONDS = {bread: 233.9, passenger: 181.7, helmet: 259.5};
const follow = d => d.story.direction;
const cases = [
  ...Object.entries(SPEC_SECONDS).map(([kind, seconds]) => ({mode: 'full play', playMode: FULL_PLAY, kind, seconds, tolerance: .05, ref: 'SPEC'})),
  ...Object.entries(DEFAULT_PLAY_SECONDS).map(([kind, seconds]) => ({mode: 'default play', playMode: undefined, kind, seconds, tolerance: .02, ref: 'recorded'})),
];

for (const {mode, playMode, kind, seconds: expected, tolerance, ref} of cases) {
  test(`${mode}: job ${kind} completes by following the pictures at 29 km/h in about ${expected} s (${ref})`, () => {
    const storage = memoryStorage();
    const d = session({storage, playMode});
    assert.equal(d.story.canOffer, true, 'offer is shown outside the car');
    d.check(d.story.accept(kind), `accept ${kind}`);
    d.boardAndStart().gas();
    const start = d.time, exchanges = [];
    let stopAt = null;
    d.cruiseUntil(s => {
      if (s.state.moving === false && s.state.speed === 0 && stopAt === null && s.story.dwell > 0) stopAt = s.time;
      if (exchanges.length === 0 && s.story.mission.stage === 'loaded' || exchanges.length === 1 && s.story.mission.stage === 'complete') { exchanges.push({road: s.road, wait: s.time - stopAt}); stopAt = null; }
      return s.story.mission.stage === 'complete';
    }, `${kind} complete`, 600, {forks: follow, stopForStory: true});
    const seconds = d.time - start;
    assert.equal(d.state.speedLevel, 1, 'lowest tier only');
    assert.ok(Math.abs(seconds - expected) / expected < tolerance, `${mode} ${kind}: ${seconds.toFixed(1)} s vs ${ref} ≈${expected} s`);
    for (const e of exchanges) assert.ok(Math.abs(e.wait - .7) <= 2 * d.dt + 1e-9, `automatic exchange after ~0.7 s stopped (${e.wait.toFixed(3)} s)`);
    assert.ok(d.story.stickers.has(`delivery:${kind}`));
    const saved = JSON.parse(storage.getItem(STORAGE_KEY));
    assert.equal(saved.version, 1);
    assert.equal(saved.mission.stage, 'complete');
  });
}

test('delivery: no offer while driving; an accepted job survives a reload (synthetic storage)', () => {
  const storage = memoryStorage();
  const d = session({storage});
  d.story.accept('bread');
  d.boardAndStart().gas().wait(2);
  assert.equal(d.story.canOffer, false, 'no menu while moving');
  const reloaded = session({storage});
  assert.deepEqual([reloaded.story.mission.kind, reloaded.story.mission.stage], ['bread', 'pickup']);
});
