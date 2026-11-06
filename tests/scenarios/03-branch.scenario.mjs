// Flow: branch selection with the wheel.
// SPEC.md 運転: 操舵で分岐を選び街・山・海を周回。早めから保持した左右入力・中央戻し・切返しを反映。
// 分岐前20相当の補助はアクセルで解除できる。カーブ一律20制限なし。
import test from 'node:test';
import assert from 'node:assert/strict';
import {session, ROADS, FULL_PLAY} from '../harness/session.mjs';

const route = d => d.state.route;

test('branch: hands off, every fork goes straight: town > roundabout > mountain > tunnel > coast > bridge > town', () => {
  const d = session().boardAndStart().gas().gas().gas();
  const seen = ['town'];
  d.cruiseUntil(s => { if (seen.at(-1) !== s.road) seen.push(s.road); return route(s).transitions >= 6; }, 'six forks', 400);
  assert.deepEqual(seen, ['town', 'roundabout', 'mountain', 'tunnel', 'coast', 'bridge', 'town']);
  assert.ok(route(d).history.every(h => h.choice === 'straight' && !h.explicit), 'no implicit turns');
  assert.ok(Object.values(route(d).visits).every(n => n > 0), 'town, mountain and coast regions all visited');
});

for (const [side, to] of [['left', 'mountain'], ['right', 'coast']]) {
  test(`branch: ${side} turn inside the selection window, then letting go, takes ${to}`, () => {
    const d = session().boardAndStart().gas();
    d.chooseAtNextFork(side);
    assert.equal(route(d).choice, side);
    assert.equal(route(d).explicit, true);
    d.wait(1.5);
    assert.equal(route(d).choice, side, 'wheel spring-back does not erase the choice');
    d.passFork();
    assert.equal(d.road, to);
    assert.deepEqual(route(d).history.at(-1), {from: 'town', to, choice: side, explicit: true, at: ROADS.town.length});
  });
}

test('branch: a wheel held from before the signs appear is honoured on entering the window', () => {
  const d = session().boardAndStart().gas();
  d.cruiseUntil(s => s.at > 90, 'before the window', 30);
  assert.equal(route(d).choosing, false);
  d.turnTo(-.5);
  d.until(s => route(s).choosing, 'window opens while held', 10).wait(.5);
  assert.equal(route(d).choice, 'left');
  d.releaseWheel().passFork();
  assert.equal(d.road, 'mountain');
});

test('branch: turning then returning the wheel to centre (held) chooses straight', () => {
  const d = session().boardAndStart().gas();
  d.cruiseUntil(s => route(s).choosing, 'window', 60);
  d.turnTo(.5).wait(.3);
  assert.equal(route(d).choice, 'right');
  d.turnTo(0).wait(.2).releaseWheel();
  assert.equal(route(d).choice, 'straight');
  d.passFork();
  assert.equal(d.road, 'roundabout');
});

test('branch: a late reversal (left then right) takes the current side', () => {
  const d = session().boardAndStart().gas();
  d.cruiseUntil(s => route(s).choosing, 'window', 60);
  d.turnTo(-.5).wait(.4);
  assert.equal(route(d).choice, 'left');
  d.turnTo(.5, .4).wait(.4).releaseWheel();
  assert.equal(route(d).choice, 'right');
  d.passFork();
  assert.equal(d.road, 'coast');
});

test('branch: roundabout left loops the roundabout', () => {
  const d = session().boardAndStart().gas().gas().gas();
  d.passFork();
  assert.equal(d.road, 'roundabout');
  d.chooseAtNextFork('left').passFork();
  assert.equal(d.road, 'roundabout');
  assert.equal(route(d).transitions, 2);
});

test('default play: no fork slowdown - 60 is kept right up to the fork', () => {
  const d = session().boardAndStart().gas().gas().gas().until(s => s.kmh === 60, '60', 6);
  let slowest = 99;
  d.cruiseUntil(s => { slowest = Math.min(slowest, s.kmh); return route(s).transitions > 0; }, 'through the fork', 60);
  assert.equal(slowest, 60);
  assert.equal(d.state.junctionAssist, false);
});

test('full play: fork assist eases 60 down to about 20 km/h; a fresh gas releases it for that fork only', () => {
  const d = session({playMode: FULL_PLAY}).boardAndStart().gas().gas().gas().until(s => s.kmh === 60, '60', 6);
  let slowest = 99;
  d.cruiseUntil(s => { if (route(s).remaining < 25) slowest = Math.min(slowest, s.kmh); return route(s).remaining < 22; }, 'assist zone', 30);
  assert.equal(d.state.speedLevel, 3, 'selected tier is kept while assisted');
  assert.ok(slowest >= 19 && slowest <= 21, `assist floor ≈20 km/h (got ${slowest})`);
  assert.ok(d.state.slowReasons.includes('junction'));
  // Next fork: releasing early with gas.
  d.passFork();
  d.cruiseUntil(s => route(s).remaining < 90, 'next assist zone', 60);
  assert.ok(d.kmh < 60);
  d.gas().wait(1.2);
  assert.equal(d.state.slowReasons.includes('junction'), false);
  assert.ok(d.kmh >= 55, `gas override (got ${d.kmh} km/h)`);
  d.brake();
  assert.equal(d.state.junctionOverrideFor, -1, 'brake re-arms the assist');
});

test('branch: no blanket curve cap - the roundabout is driven at 60', () => {
  const d = session().boardAndStart().gas().gas().gas().passFork();
  assert.equal(d.road, 'roundabout');
  d.cruiseUntil(s => s.at > 120, 'into the loop', 30);
  d.gas();                                 // fork-assist exit already behind us
  d.until(s => s.kmh === 60, '60 on the roundabout', 6);
  assert.ok(route(d).remaining > 105);
});
