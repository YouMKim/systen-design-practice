// Integration smoke: boot the whole app against a mini fake DOM and play
// through learn + review flows with simulated clicks/keys.
// Run: node tests/dom-smoke.mjs

let failures = 0;
let count = 0;
function ok(cond, label) {
  count++;
  if (!cond) { failures++; console.error(`✗ ${label}`); }
}

// --- mini fake DOM -----------------------------------------------------------

const registry = new Map(); // id -> El
const winHandlers = { keydown: [], hashchange: [] };

class El {
  constructor(tag = 'div', attrs = {}) {
    this.tagName = tag.toUpperCase();
    this.attrs = attrs;
    this.dataset = {};
    this.value = '';
    this.textContent = '';
    this.style = {};
    this.children = [];
    this._html = '';
    this._handlers = {};
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('data-')) {
        this.dataset[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
      }
    }
  }
  get className() { return this.attrs.class || ''; }
  set innerHTML(html) {
    this._html = html;
    this.children = [];
    // flat parse: every opening tag with its attributes becomes a child stub
    for (const m of html.matchAll(/<(\w+)((?:\s+[\w-]+="[^"]*")*)\s*\/?\s*>/g)) {
      const attrs = {};
      for (const am of m[2].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[am[1]] = am[2];
      const el = new El(m[1], attrs);
      this.children.push(el);
      if (attrs.id) registry.set(attrs.id, el);
    }
  }
  get innerHTML() { return this._html; }
  hasClass(c) { return this.className.split(/\s+/).includes(c); }
  querySelectorAll(sel) {
    if (sel.startsWith('.')) return this.children.filter((c) => c.hasClass(sel.slice(1)));
    if (sel.startsWith('#')) return this.children.filter((c) => c.attrs.id === sel.slice(1));
    return [];
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(type, fn) { (this._handlers[type] ||= []).push(fn); }
  fire(type, ev = {}) {
    ev.preventDefault ||= () => {};
    ev.target ||= this;
    for (const fn of this._handlers[type] || []) fn(ev);
  }
  click() { this.fire('click'); }
  focus() {}
  appendChild(c) { this.children.push(c); return c; }
  remove() {}
}

const appEl = new El('div', { id: 'app' });
registry.set('app', appEl);

globalThis.document = {
  getElementById: (id) => registry.get(id) || null,
  createElement: (tag) => new El(tag),
};
globalThis.window = {
  addEventListener: (type, fn) => { (winHandlers[type] ||= []).push(fn); },
};
globalThis.location = {
  _hash: '',
  get hash() { return this._hash; },
  set hash(v) {
    v = v.startsWith('#') ? v : v ? '#' + v : '';
    if (this._hash === v) return;
    this._hash = v;
    for (const fn of winHandlers.hashchange) fn({});
  },
};
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, v),
  removeItem: (k) => storage.delete(k),
};
globalThis.alert = () => {};
globalThis.confirm = () => true;

function pressGlobal(key) {
  for (const fn of winHandlers.keydown) fn({ key, preventDefault() {}, target: null });
}

// --- boot the app ---------------------------------------------------------------

const { RATING } = await import('../js/engine/fsrs.js');
const { templateLines } = await import('../js/engine/cloze.js');
const { trickById } = await import('../js/content/index.js');
await import('../js/main.js');

ok(appEl.innerHTML.includes('SYSTEM DESIGN GRIMOIRE'), 'home renders title');
ok(appEl.querySelectorAll('.world-card').length === 15, 'home shows 15 worlds');

// --- learn flow: caching/cache-aside ----------------------------------------------------

location.hash = 'world/caching';
ok(appEl.querySelectorAll('.trick-row').length === 6, 'caching world lists 6 concepts');

location.hash = 'trick/caching/0'; // Cache-aside
ok(appEl.innerHTML.includes('Cache-aside'), 'concept view renders');
ok(!!registry.get('btn-learn'), 'learn button present');

registry.get('btn-learn').click(); // start practice: cloze with ALL blanks
const input = registry.get('cloze-input-0');
const input1 = registry.get('cloze-input-1');
const input2c = registry.get('cloze-input-2');
ok(!!input && !!input1 && !!input2c, 'cloze exercise shows every blank as an input');
input.value = 'db.read(key)';
input1.value = '300';
input2c.value = 'delete';
input.fire('keydown', { key: 'Enter' });

const saveAfterLearn = JSON.parse(storage.get('sysdesign-grimoire-save-v1'));
const card = saveAfterLearn.cards['caching/cache-aside'];
ok(!!card, 'learn creates an FSRS card');
ok(card.state === 'review', 'clean fast answer graduates immediately');
ok(card.reps === 1, 'card has one rep');
ok(!!saveAfterLearn.learned['caching/cache-aside'], 'trick marked learned');
ok(registry.get('trick-view').innerHTML.includes('next review in'), 'reveal shows next interval');

registry.get('btn-next').click();
ok(location.hash === '#world/caching', 'continue returns to world');
ok(appEl.innerHTML.includes('in '), 'world row shows next-due status');

// --- wrong answer path: learn another trick and fail twice --------------------------

location.hash = 'trick/caching/1'; // write strategies
registry.get('btn-learn').click();
const input2 = registry.get('cloze-input-0');
input2.value = 'wrong-answer';
input2.fire('keydown', { key: 'Enter' });
ok(registry.get('trick-view').innerHTML.includes('blanks right'), 'wrong answer shows retry message');
const input2b = registry.get('cloze-input-0');
input2b.value = 'still-wrong';
input2b.fire('keydown', { key: 'Enter' });

const save2 = JSON.parse(storage.get('sysdesign-grimoire-save-v1'));
ok(save2.cards['caching/write-strategies'].state === 'learning', 'two misses → Again → learning state');
registry.get('btn-next').click();

// --- review session -----------------------------------------------------------------

// Force both cards due now.
{
  const s = JSON.parse(storage.get('sysdesign-grimoire-save-v1'));
  for (const c of Object.values(s.cards)) c.due = Date.now() - 1000;
  storage.set('sysdesign-grimoire-save-v1', JSON.stringify(s));
}
// Reload the app state by re-navigating (save is module state — simulate fresh visit)
// The app keeps `save` in memory; our direct storage edit isn't visible to it.
// Instead: drive the in-memory path — set due via the app's own save by another review.
// Simpler: use location routing only for what the in-memory save knows.
// The learning-state card (write-strategies) is due in ~10 min, not now, so review
// via the in-memory app sees only what's genuinely due. To make the session
// testable we re-import the module fresh below.

delete globalThis.__grimoire; // (no-op, clarity)
location._hash = '#review';
// Re-fire route via hashchange handlers registered by the loaded module:
for (const fn of winHandlers.hashchange) fn({});

// The in-memory save still has cache-aside due far in the future and
// write-strategies due in ~10min, so the review screen should say nothing is due.
ok(appEl.innerHTML.includes('Nothing due') || appEl.innerHTML.includes('ex-head'), 'review screen renders');

// --- fresh import with a doctored save: full session walkthrough ---------------------

{
  // Build a save where three tricks are due NOW with chosen rep counts.
  // Rotation: odd reps = type; even reps cycle [cloze, parsons, quiz, match]
  // → reps 4 = quiz, reps 8 = cloze, reps 3 = full-type.
  const now = Date.now();
  const doctored = {
    version: 1,
    cards: {
      'replication/quorums': { state: 'review', S: 4, D: 5, due: now - 9000, lastReview: now - 4 * 86400000, reps: 4, lapses: 0 },
      'caching/cache-aside': { state: 'review', S: 4, D: 5, due: now - 5000, lastReview: now - 4 * 86400000, reps: 8, lapses: 0 },
      'numbers/qps-math': { state: 'review', S: 4, D: 5, due: now - 1000, lastReview: now - 4 * 86400000, reps: 3, lapses: 0 },
    },
    learned: {
      'caching/cache-aside': now - 8 * 86400000,
      'replication/quorums': now - 8 * 86400000,
      'numbers/qps-math': now - 8 * 86400000,
    },
    solved: {},
    reviewLog: [],
  };
  storage.set('sysdesign-grimoire-save-v1', JSON.stringify(doctored));
}

// Fresh module instance sees the doctored save.
registry.clear();
registry.set('app', appEl);
winHandlers.keydown.length = 0;
winHandlers.hashchange.length = 0;
location._hash = '#review';
await import('../js/main.js?fresh=1');

ok(registry.get('session-count').textContent.includes('3 left'), 'session counter shows queue');

// Card 1: replication/quorums (oldest due), reps=4 → quiz.
const sessionEl = registry.get('session');
ok(sessionEl.innerHTML.includes('Quiz'), 'first exercise is the quiz (rotation by reps)');
// Its quiz: "N=3, W=1, R=1 gives you…" answer index 1.
pressGlobal('2');
ok(sessionEl.innerHTML.includes('Continue'), 'quiz answered → reveal');
pressGlobal('Enter');

// Card 2: caching/cache-aside, reps=8 → all-blanks cloze.
const clz0 = registry.get('cloze-input-0');
const clz1 = registry.get('cloze-input-1');
const clz2 = registry.get('cloze-input-2');
ok(!!clz0 && !!clz1 && !!clz2, 'second exercise is all-blanks cloze');
clz0.value = 'db.read(key)';
clz1.value = '300';
clz2.value = 'delete';
clz0.fire('keydown', { key: 'Enter' });
pressGlobal('Enter'); // continue past reveal

// Card 3: numbers/qps-math, reps=3 (odd) → FULL-TEMPLATE TYPE.
const area = registry.get('type-area');
ok(!!area, 'third exercise is full-template typing');
area.value = templateLines(trickById('numbers/qps-math').code).join('\n');
registry.get('btn-submit').click();
pressGlobal('Enter'); // continue past reveal

ok(appEl.innerHTML.includes('Session complete'), 'session summary shown');
const finalSave = JSON.parse(storage.get('sysdesign-grimoire-save-v1'));
ok(finalSave.reviewLog.length === 3, 'three reviews logged');
ok(finalSave.cards['replication/quorums'].reps === 5, 'quorums card rep incremented');
ok(finalSave.cards['numbers/qps-math'].reps === 4, 'qps card rep incremented');
ok(finalSave.cards['caching/cache-aside'].due > Date.now(), 'reviewed card scheduled into the future');

pressGlobal('Enter');
ok(location.hash === '' || location.hash === '#', 'summary Enter goes home');

// --- stats screen ---------------------------------------------------------------------

location.hash = 'stats';
ok(appEl.innerHTML.includes('day streak'), 'stats renders streak tile');
ok(appEl.innerHTML.includes('Mastery by world'), 'stats renders world bars');

// --- drill modes (ungraded muscle-memory reps) -------------------------------------------

location.hash = 'trick/numbers/2'; // DAU → QPS in your head
registry.get('btn-trick-drill').click();
ok(!!registry.get('type-area'), 'trick drill opens the full-type exercise');
registry.get('type-area').value = templateLines(trickById('numbers/qps-math').code).join('\n');
registry.get('btn-submit').click();
ok(registry.get('trick-view').innerHTML.includes('Nailed it'), 'clean drill acknowledged');
const savedBefore = JSON.parse(storage.get('sysdesign-grimoire-save-v1'));
ok(savedBefore.cards['numbers/qps-math'].reps === 4, 'drill does NOT touch the FSRS card');
registry.get('btn-done').click();
ok(!!registry.get('btn-trick-drill'), 'drill Done returns to the trick view');

location.hash = 'drill/framework'; // whole-world drill
ok(!!registry.get('type-area'), 'world drill starts with a type exercise');
registry.get('btn-reveal').click(); // give up on the first template
ok(registry.get('session').innerHTML.includes('Study it'), 'world drill reveals the template on a miss');
pressGlobal('Enter');
ok(!!registry.get('type-area'), 'world drill advances to the next template');

// --- report ------------------------------------------------------------------------------

if (failures) {
  console.error(`\n${failures}/${count} integration checks FAILED`);
  process.exit(1);
} else {
  console.log(`all ${count} integration checks passed ✔`);
}
