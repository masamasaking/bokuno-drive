// Headless regression harness for the public4 state logic.
//
// - Loads the *same* module graph the browser loads (src/*.mjs?rev=<build>),
//   resolved from index.html, so the harness exercises exactly the instances
//   app.mjs wires together (plain '../src/x.mjs' imports would create a second,
//   separate copy of every module).
// - Composes JoyDrive({playMode}) + StoryBook + PauseCoordinator in the order
//   app.mjs uses inside its animation frame (state.tick -> story.tick). The play
//   mode defaults to the app's DEFAULT_PLAY; pass FULL_PLAY for the original controls.
// - Drives the game only through the public inputs the UI handlers call:
//   real bindPedal() on fake elements, wheel begin/steer/end, enter/engine/
//   shift, pause reasons. It never assigns internal fields such as route.id
//   or distance.
// - Records a compact event trace; failures print the tail of that trace.
//
// It does not render, play audio, or touch the DOM-heavy accessories module.
import {readFileSync} from 'node:fs';

const root = new URL('../../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
export const BUILD = html.match(/src\/app\.mjs\?rev=([^"']+)/)[1];
const load = name => import(new URL(`src/${name}.mjs?rev=${BUILD}`, root).href);

const [{JoyDrive}, {StoryBook, STICKERS, STORAGE_KEY}, {PauseCoordinator}, {bindPedal}, {SPEEDS, ENGINE_START_SECONDS}, {ROADS}, {FULL_PLAY, SIMPLE_PLAY, DEFAULT_PLAY, visibleGuide}] = await Promise.all(
  ['joy-drive', 'story', 'pause-coordinator', 'pedals', 'long-drive', 'routes', 'play-mode'].map(load));
export {JoyDrive, StoryBook, STICKERS, STORAGE_KEY, PauseCoordinator, SPEEDS, ENGINE_START_SECONDS, ROADS, FULL_PLAY, SIMPLE_PLAY, DEFAULT_PLAY};

export const KMH = v => Math.round(v * 3.6);

/** Synthetic in-memory localStorage stand-in. Holds no real data. */
export function memoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k)};
}

/** Minimal element with listeners, enough for bindPedal(). */
function fakeButton(id) {
  const listeners = {};
  return {
    id, listeners,
    addEventListener(type, fn) { (listeners[type] ??= []).push(fn); },
    setPointerCapture() {},
    fire(type, event = {}) { for (const fn of listeners[type] || []) fn({preventDefault() {}, ...event}); },
  };
}

class ScenarioError extends Error {}

/**
 * A scripted driving session. All waiting methods advance a fixed-step clock.
 * Every method returns `this` so scenarios read as a script.
 */
export class Session {
  constructor({dt = 1 / 60, storage = memoryStorage(), traceLimit = 400, playMode = DEFAULT_PLAY} = {}) {
    this.dt = dt;
    this.time = 0;
    this.state = new JoyDrive({playMode});
    this.storage = storage;
    this.story = new StoryBook(this.state, {storage});
    this.pauses = new PauseCoordinator(this.state);
    this.trace = [];
    this.traceLimit = traceLimit;
    this.lastAction = 0;
    this.hooks = new Set();
    this.nextPointer = 1;
    this.wheelPointer = null;
    // Real pedal bindings, exactly as app.mjs's pedal() wires them.
    const act = brake => () => { this.activity(); if (brake) this.state.brake(); else this.state.accelerate(); };
    this.gasEl = fakeButton('gas');
    this.brakeEl = fakeButton('brake');
    this.gasBinding = bindPedal(this.gasEl, {state: this.state, brake: false, act: act(false)});
    this.brakeBinding = bindPedal(this.brakeEl, {state: this.state, brake: true, act: act(true)});
    this.prev = this.snapshot();
    this.log('boot', `build=${BUILD} manualGears=${this.state.playMode.manualGears} junctionSlowdown=${this.state.playMode.junctionSlowdown}`);
  }

  // ---------------------------------------------------------------- observation
  /** The guide app.mjs's sync() would display (state guide filtered by story and play mode). */
  get guide() {
    const {state: s, story} = this;
    return visibleGuide(s, s.notice || story.arrivalGuide || ((story.celebrate > 0 || story.canOffer) && s.guide === 'go' ? '' : s.guide) || '');
  }
  get kmh() { return KMH(this.state.speed); }
  get road() { return this.state.route.id; }
  get at() { return this.state.route.s; }

  snapshot() {
    const s = this.state, r = s.route;
    return {
      outside: s.outside, blocked: s.blocked, engine: s.engineStarting ? 'starting' : s.engineOn ? 'on' : 'off', gear: s.gear,
      moving: s.moving, level: s.speedLevel, brake: s.brakeStage || '', guide: this.guide,
      road: `${r.transitions}:${r.id}`, choice: r.choosing ? r.choice : '', feature: s.feature,
      crossing: r.id === 'crossing' ? (s.crossingClosed ? 'closed' : s.crossing.open ? 'open' : 'idle') : '',
      mission: `${this.story.mission.kind}/${this.story.mission.stage}`, stickers: this.story.stickers.size,
    };
  }

  log(kind, detail) {
    this.trace.push(`${this.time.toFixed(2).padStart(7)}s ${kind.padEnd(9)} ${detail}`);
    if (this.trace.length > this.traceLimit) this.trace.shift();
  }

  /** Stable, comparable list of state changes (used for determinism checks). */
  get events() { return this.trace.slice(); }

  // ---------------------------------------------------------------- clock
  /** One animation frame: input hooks, state.tick, story.tick, app idle reminder. */
  frame() {
    if (this.inFrame) throw new ScenarioError('frame() re-entered from a hook; use non-blocking inputs inside hooks');
    this.inFrame = true;
    try { this.stepFrame(); } finally { this.inFrame = false; }
    return this;
  }

  stepFrame() {
    for (const hook of [...this.hooks]) hook();
    this.stepWheel();
    this.state.tick(this.dt);
    this.story.tick(this.dt);
    this.time += this.dt;
    // app.mjs frame(): 14 s without input and no guide -> remind() + activity().
    const s = this.state;
    if (!s.guide && !s.blocked && !this.story.canOffer && this.time - this.lastAction > 14) { s.remind(); this.activity(); }
    const now = this.snapshot();
    for (const [k, v] of Object.entries(now)) if (v !== this.prev[k]) this.log(k, `${this.prev[k]} -> ${v}` + (k === 'level' || k === 'brake' || k === 'moving' ? ` @${this.kmh}km/h` : '') + (k === 'feature' || k === 'crossing' ? ` s=${this.at.toFixed(1)}` : ''));
    this.prev = now;
    this.assertInvariants();
  }

  wait(seconds) { const n = Math.round(seconds / this.dt); for (let i = 0; i < n; i++) this.frame(); return this; }

  /** Advance until predicate(session) is true; fail with trace after `timeout` seconds. */
  until(predicate, label, timeout = 60) {
    const limit = Math.ceil(timeout / this.dt);
    for (let i = 0; i <= limit; i++) {
      if (predicate(this)) return this;
      this.frame();
    }
    this.fail(`timed out after ${timeout}s waiting for: ${label}`);
  }

  /** Run `body` every frame (e.g. keep tapping gas) while waiting for predicate. */
  untilWhile(predicate, body, label, timeout = 60) {
    this.hooks.add(body);
    try { return this.until(predicate, label, timeout); } finally { this.hooks.delete(body); }
  }

  check(condition, label) { if (!condition) this.fail(`check failed: ${label}`); return this; }

  fail(message) {
    const s = this.state;
    throw new ScenarioError(`${message}\n  now: road=${s.route.id} s=${s.route.s.toFixed(2)} speed=${this.kmh}km/h level=${s.speedLevel} guide=${JSON.stringify(this.guide)}\n  trace tail:\n    ${this.trace.slice(-25).join('\n    ')}`);
  }

  /** Bounds that must hold on every frame of every scenario. */
  assertInvariants() {
    const s = this.state;
    for (const [k, v] of Object.entries({speed: s.speed, distance: s.distance, lane: s.lane, angle: s.angle, s: s.route.s}))
      if (!Number.isFinite(v)) this.fail(`invariant: ${k} is not finite (${v})`);
    if (s.speed < 0 || s.speed > SPEEDS[3] + 1e-9) this.fail(`invariant: speed ${s.speed} outside 0..60km/h`);
    if (Math.abs(s.lane) > 3.5 + 1e-9) this.fail(`invariant: lane ${s.lane} outside road`);
    if (s.gear === 'R') this.fail('invariant: R must never be engaged');
    if (s.speed > 0 && !s.engineOn) this.fail('invariant: moving with engine off');
    if (s.speed > 0 && (s.outside || s.blocked)) this.fail('invariant: speed while outside/paused');
  }

  // ---------------------------------------------------------------- inputs
  activity() { this.lastAction = this.time; this.state.notice = ''; }
  input(label, fn) { const result = fn(); this.log('input', `${label}${result === false ? ' (rejected)' : ''}`); return result; }

  /** Door handle outside the car (journeyUI #outsideHandle). */
  enter() { this.activity(); this.input('enter', () => this.state.enter()); return this; }
  /** Door handle inside (journeyUI #exitHandle). */
  exit() { this.activity(); this.input('exit', () => this.state.exit()); return this; }
  /** Power button (journeyUI #engineStart). */
  engine() { this.activity(); this.input('engine', () => this.state.toggleEngine()); return this; }
  /** Gear buttons (journeyUI): ignored entirely when the play mode hides manual gears. */
  shift(gear) {
    if (!this.state.playMode.manualGears) { this.log('input', `shift ${gear} (no gear buttons in this play mode)`); return this; }
    this.activity(); this.input(`shift ${gear}`, () => this.state.shift(gear)); return this;
  }

  /** One physical tap: pointerdown + pointerup on the real pedal binding. */
  tap(el, label) { const id = this.nextPointer++; this.log('input', label); el.fire('pointerdown', {pointerId: id}); el.fire('pointerup', {pointerId: id}); return this; }
  gas() { return this.tap(this.gasEl, 'gas'); }
  brake() { return this.tap(this.brakeEl, 'brake'); }
  holdBrake() { this.brakeHold = this.nextPointer++; this.log('input', 'brake down (held)'); this.brakeEl.fire('pointerdown', {pointerId: this.brakeHold}); return this; }
  releaseBrake() { this.log('input', 'brake up'); this.brakeEl.fire('pointerup', {pointerId: this.brakeHold}); this.brakeHold = null; return this; }

  /** Put a finger on the wheel (app.mjs wheel pointerdown). */
  grabWheel() {
    this.activity();
    const id = this.nextPointer++;
    if (this.state.begin('wheel', id, 0, 0)) { this.wheelPointer = id; this.log('input', 'wheel grab'); } else this.log('input', 'wheel grab (rejected)');
    return this;
  }
  /**
   * Start moving the held wheel to `target` (-1..1) over `seconds`: one
   * pointermove per frame, like a finger. Non-blocking, so it is safe inside
   * hooks; `release` lets go once the target is reached.
   */
  steerToward(target, seconds = .3, {release = false} = {}) {
    if (this.wheelPointer === null) this.grabWheel();
    this.log('input', `wheel -> ${target}`);
    this.wheelMotion = {target, frames: Math.max(1, Math.round(seconds / this.dt)), release};
    return this;
  }
  stepWheel() {
    const m = this.wheelMotion;
    if (!m || this.wheelPointer === null) { this.wheelMotion = null; return; }
    this.activity();
    this.state.steer(this.wheelPointer, (m.target - this.state.angle) / m.frames);
    if (--m.frames <= 0) { this.wheelMotion = null; if (m.release) this.releaseWheel(); }
  }
  /** Blocking form of steerToward() for top-level script steps. */
  turnTo(target, seconds = .3) {
    this.steerToward(target, seconds);
    return this.until(s => !s.wheelMotion, `wheel reaches ${target}`, seconds + 1);
  }
  releaseWheel() { this.wheelMotion = null; if (this.wheelPointer !== null) { this.state.end(this.wheelPointer); this.log('input', 'wheel release'); this.wheelPointer = null; } return this; }

  /** app.mjs pause(): a reason already present changes nothing; otherwise held pedals are cancelled. */
  pause(reason = 'button') { if (this.input(`pause ${reason}`, () => this.pauses.add(reason))) for (const b of [this.gasBinding, this.brakeBinding]) b.cancel(); return this; }
  /** Pause screen "つづける" button. */
  resume() { this.activity(); this.input('resume', () => this.pauses.manualResume()); return this; }
  /** Rotating back from portrait (app.mjs resize()). */
  landscape() { if (this.input('landscape', () => this.pauses.clearPortrait())) this.activity(); return this; }

  // ---------------------------------------------------------------- composite steps
  /** Outside -> in -> engine (1.3 s) -> D (a no-op where gears are automatic). Leaves the car stopped. */
  boardAndStart() {
    return this.enter().engine().until(s => s.state.engineOn, 'engine on', 3).shift('D');
  }
  /**
   * Pilot until predicate: taps gas whenever the car is stopped with a 'go'
   * cue (red lights, crossings and exchanges therefore hold it). With
   * `forks`, steers at each fork: a function (session) -> 'left'|'straight'|'right'.
   * With `stopForStory`, brakes once on each delivery arrival cue (story.arrivalGuide).
   * It never steers on its own and never brakes for anything else.
   */
  cruiseUntil(predicate, label, timeout = 120, {forks = null, stopForStory = false} = {}) {
    let cooldown = 0, forkKey = -1, braked = '', holdLeft = 0;
    return this.untilWhile(predicate, () => {
      const s = this.state, r = s.route;
      if (forks && r.choosing && forkKey !== r.transitions && this.wheelPointer === null) {
        forkKey = r.transitions;
        const side = forks(this) || 'straight';
        this.log('pilot', `fork on ${r.id}: ${side}`);
        // Turn for 0.3 s, keep holding 0.4 s, then let go (well before the fork).
        if (side !== 'straight') { this.steerToward(side === 'left' ? -.5 : .5, .3); holdLeft = .7; }
      }
      if (holdLeft > 0 && this.wheelPointer !== null && (holdLeft -= this.dt) <= 0) this.releaseWheel();
      const cue = `${r.transitions}:${this.story.mission.stage}`;
      if (stopForStory && this.story.arrivalGuide === 'stop' && s.moving && braked !== cue) { braked = cue; this.brake(); }
      if (cooldown > 0) { cooldown--; return; }
      if (!s.moving && s.engineOn && s.gear === 'D' && !s.blocked && this.guide === 'go') { this.gas(); cooldown = 6; }
    }, label, timeout);
  }
  /** Reach the next fork's selection window and choose `side`, letting go before the fork. */
  chooseAtNextFork(side) {
    const startTransitions = this.state.route.transitions;
    this.cruiseUntil(s => s.state.route.choosing, 'fork selection window', 120);
    if (side !== 'straight') this.turnTo({left: -.5, right: .5}[side]).wait(.4).releaseWheel();
    return this.check(this.state.route.transitions === startTransitions, `choice ${side} made before the fork`);
  }
  /** Drive through the next fork (whatever is selected) and return. */
  passFork(timeout = 120) {
    const t = this.state.route.transitions;
    return this.cruiseUntil(s => s.state.route.transitions > t, 'pass the fork', timeout);
  }
}

export const session = options => new Session(options);
export {ScenarioError};
