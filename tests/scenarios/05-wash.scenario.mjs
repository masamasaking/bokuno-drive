// Flow: car wash, reached from boot via town -straight-> roundabout -right-> wash.
// SPEC.md 運転: 洗車 (自走・駐車操作なし). The wash bay spans s=95..155 of the wash road:
// foam 95, brush 110, water 125, dry 140, exit 155 (routes.mjs feature).
import test from 'node:test';
import assert from 'node:assert/strict';
import {session} from '../harness/session.mjs';

function toWash(level = 3) {
  const d = session().boardAndStart();
  for (let i = 0; i < level; i++) d.gas();
  d.passFork();
  assert.equal(d.road, 'roundabout');
  d.chooseAtNextFork('right').passFork();
  assert.equal(d.road, 'wash');
  return d;
}

test('wash: self-driven through foam > brush > water > dry > exit at a gentle bay speed, then the wash sticker', () => {
  const d = toWash(3);
  const stages = [], at = {};
  let fastestInBay = 0;
  d.cruiseUntil(s => {
    if (stages.at(-1) !== s.state.feature) { stages.push(s.state.feature); at[s.state.feature] = s.at; }
    if (s.at >= 95 && s.at < 155) fastestInBay = Math.max(fastestInBay, s.kmh);
    return s.at >= 160;
  }, 'leave the bay', 90);
  assert.deepEqual(stages, ['washApproach', 'foam', 'brush', 'water', 'dry', 'washExit']);
  for (const [feature, s] of Object.entries({foam: 95, brush: 110, water: 125, dry: 140, washExit: 155})) assert.ok(Math.abs(at[feature] - s) < .2, `${feature} starts at s=${s}`);
  assert.ok(fastestInBay <= 11, `bay is driven slowly (max ${fastestInBay} km/h)`);
  assert.equal(d.state.speedLevel, 3, 'the child\'s tier is kept; the bay only caps speed');
  assert.ok(d.story.stickers.has('experience:wash'));
  assert.equal(d.state.route.choosing, false, 'fork signs wait until the car is out of the bay');
  d.cruiseUntil(s => s.state.route.choosing, 'exit fork', 30);
  assert.ok(d.at >= 165);
});

test('wash: foam visuals stay through brushing and rinse away with distance', () => {
  const d = toWash(1);
  const samples = {};
  d.cruiseUntil(s => { const f = s.state.feature; if (['foam', 'brush', 'water', 'dry'].includes(f) && !samples[f]) samples[f] = {...s.state.washVisual}; return s.at >= 156; }, 'through the bay', 120);
  assert.ok(samples.brush.foam === 1 && samples.brush.brush === 1);
  assert.ok(samples.water.water === 1 && samples.water.foam < 1);
  assert.equal(d.state.washVisual.foam, 0, 'no foam after the bay');
});

test('wash: braking inside the bay stops in place, pause keeps the position, fresh gas resumes', () => {
  const d = toWash(1);
  d.cruiseUntil(s => s.state.feature === 'brush', 'brushes', 120);
  d.brake().until(s => !s.state.moving, 'stopped in the bay', 3);
  const stop = d.at;
  assert.equal(d.state.feature, 'brush');
  d.pause('button').wait(3).resume().wait(2);
  assert.equal(d.at, stop, 'no creep after pause/resume');
  d.gas().cruiseUntil(s => s.state.feature === 'washExit', 'drive out', 60);
  assert.ok(d.story.stickers.has('experience:wash'));
});

test('wash: wipers are optional - the bay is passable with wipers on, and leaving the car resets them', () => {
  const d = toWash(1);
  d.check(d.state.toggleWipers(), 'wipers switch on with the engine running');
  d.cruiseUntil(s => s.state.feature === 'water', 'rinse', 120).wait(1);
  assert.equal(d.state.wipersOn, true);
  d.cruiseUntil(s => s.state.feature === 'washExit', 'drive out', 60);
  d.brake().until(s => !s.state.moving, 'stop', 3).shift('P').exit();
  assert.equal(d.state.wipersWanted, false);
});
