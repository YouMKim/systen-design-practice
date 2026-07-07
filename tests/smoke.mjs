// Engine unit tests + full content validation. Run: node tests/smoke.mjs
import {
  W, RATING, newCard, review, retrievability, intervalFor, formatMs, previewIntervals, DAY_MS,
} from '../js/engine/fsrs.js';
import {
  parseLine, blanks, stripMarkers, renderPlan, renderPlanAll, grade, normalize, pickBlank,
  gradeFull, templateLines,
} from '../js/engine/cloze.js';
import { puzzleLines, eligible, makePuzzle, isSolved, correctCount, mulberry32 } from '../js/engine/parsons.js';
import { dueCards, exerciseTypes, pickExercise, matchQuestion, gradeOutcome, streakDays } from '../js/engine/session.js';
import { validateAll } from '../js/content/schema.js';
import { mergeSaves } from '../js/engine/merge.js';
import { WORLDS, ALL_TRICKS, trickById } from '../js/content/index.js';

let failures = 0;
let count = 0;

function eq(actual, expected, label) {
  count++;
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    failures++;
    console.error(`✗ ${label}\n    expected: ${b}\n    actual:   ${a}`);
  }
}
function ok(cond, label) {
  count++;
  if (!cond) { failures++; console.error(`✗ ${label}`); }
}
function approx(actual, expected, tol, label) {
  count++;
  if (Math.abs(actual - expected) > tol) {
    failures++;
    console.error(`✗ ${label}: expected ≈${expected}, got ${actual}`);
  }
}

// --- FSRS ------------------------------------------------------------------

{
  const NOW = 1700000000000;
  // At the target retention 0.9, interval == stability exactly.
  approx(intervalFor(5), 5, 1e-9, 'fsrs interval(S) == S at retention 0.9');
  approx(retrievability(5, 5), 0.9, 1e-9, 'fsrs R(t=S) == 0.9');
  approx(retrievability(0, 5), 1, 1e-9, 'fsrs R(0) == 1');

  // First review: Good.
  const c0 = newCard(NOW);
  eq(c0.state, 'new', 'fsrs new card state');
  const good = review(c0, RATING.GOOD, NOW);
  approx(good.S, W[2], 1e-9, 'fsrs first Good stability = w2');
  approx(good.D, W[4], 1e-9, 'fsrs first Good difficulty = w4');
  eq(good.state, 'review', 'fsrs Good graduates to review');
  eq(good.due, NOW + Math.round(W[2]) * DAY_MS, 'fsrs first Good due ≈ 4 days');

  // First review: Easy schedules further than Good.
  const easy = review(newCard(NOW), RATING.EASY, NOW);
  ok(easy.due > good.due, 'fsrs Easy > Good interval');

  // First review: Again goes to learning, due in minutes.
  const again = review(newCard(NOW), RATING.AGAIN, NOW);
  eq(again.state, 'learning', 'fsrs Again enters learning');
  ok(again.due - NOW <= 15 * 60000, 'fsrs Again due within minutes');
  ok(again.D > good.D, 'fsrs Again difficulty > Good difficulty');

  // Learning -> Good graduates.
  const grad = review(again, RATING.GOOD, NOW + 10 * 60000);
  eq(grad.state, 'review', 'fsrs learning graduates on Good');
  ok(grad.S >= W[2] - 1e-9, 'fsrs graduation restores initial stability');

  // On-time Good review grows stability.
  const later = NOW + Math.round(good.S) * DAY_MS;
  const second = review(good, RATING.GOOD, later);
  ok(second.S > good.S, 'fsrs stability grows on successful review');
  ok(second.due > later + good.S * DAY_MS * 0.8, 'fsrs second interval longer');

  // Again from review state: lapse + stability drop.
  const lapsed = review(second, RATING.AGAIN, second.due);
  eq(lapsed.lapses, 1, 'fsrs lapse counted');
  ok(lapsed.S < second.S, 'fsrs forgetting shrinks stability');

  // Preview intervals are human strings for all four ratings.
  const prev = previewIntervals(good, later);
  ok([1, 2, 3, 4].every((g) => typeof prev[g] === 'string' && prev[g].length > 0), 'fsrs preview intervals');
  eq(formatMs(60000), '1m', 'fsrs formatMs minutes');
  eq(formatMs(3 * DAY_MS), '3d', 'fsrs formatMs days');
}

// --- Cloze ------------------------------------------------------------------

{
  const line = 'heapq.heappush(heap, {{-num}})';
  const segs = parseLine(line);
  eq(segs.length, 3, 'cloze parseLine segments');
  eq(segs[1], { t: 'blank', answer: '-num' }, 'cloze blank segment');
  eq(stripMarkers(line), 'heapq.heappush(heap, -num)', 'cloze stripMarkers');

  const code = ['a = {{1}}', 'plain', 'b = {{2}} + {{3}}'];
  eq(blanks(code).length, 3, 'cloze blanks count');
  eq(blanks(code)[2], { line: 2, answer: '3' }, 'cloze blank order');

  const plan = renderPlan(code, 1);
  const flat = plan.flat();
  eq(flat.filter((s) => s.t === 'input').length, 1, 'cloze one input');
  eq(flat.find((s) => s.t === 'input').answer, '2', 'cloze right blank hidden');
  eq(flat.filter((s) => s.t === 'filled').length, 2, 'cloze others filled');

  ok(grade('  -num ', '-num'), 'cloze grade trims');
  ok(grade("x = 'a'", 'x = "a"'), 'cloze grade quote-insensitive');
  ok(grade('a  +  b', 'a + b'), 'cloze grade whitespace-collapse');
  ok(!grade('num', '-num'), 'cloze grade rejects wrong');
  eq(pickBlank(code, 4), 1, 'cloze blank rotation');

  const all = renderPlanAll(code).flat();
  eq(all.filter((s) => s.t === 'input').length, 3, 'cloze renderPlanAll hides every blank');
  eq(all.filter((s) => s.t === 'input').map((s) => s.idx), [0, 1, 2], 'cloze renderPlanAll indexes blanks');

  // full-template grading
  const tmpl = ['prev = None', 'while cur:', '    nxt = {{cur.next}}   # save it', '', '    prev = cur'];
  eq(templateLines(tmpl), ['prev = None', 'while cur:', '    nxt = cur.next   ', '    prev = cur'], 'type templateLines resolves/strips');
  ok(gradeFull('prev = None\nwhile cur:\nnxt = cur.next\nprev = cur', tmpl).ok, 'type grade ignores indentation');
  ok(gradeFull('prev = None\n\nwhile cur:\n  nxt  =  cur.next  # note\nprev = cur', tmpl).ok, 'type grade ignores blanks/comments/spacing');
  ok(!gradeFull('prev = None\nwhile cur:\nprev = cur', tmpl).ok, 'type grade catches missing line');
  ok(!gradeFull('prev = None\nwhile cur:\nnxt = cur\nprev = cur', tmpl).ok, 'type grade catches wrong line');
  ok(!gradeFull('prev = None\nwhile cur:\nnxt = cur.next\nprev = cur\nreturn prev', tmpl).ok, 'type grade catches extra line');
  const diff = gradeFull('prev = None\nwhile cur:\nWRONG\nprev = cur', tmpl);
  eq(diff.results.map((r) => r.ok), [true, true, false, true], 'type grade per-line diff');
}

// --- Parsons -----------------------------------------------------------------

{
  const code = ['a = 1', '', 'b = {{2}}', 'c = 3', 'd = 4'];
  eq(puzzleLines(code), ['a = 1', 'b = 2', 'c = 3', 'd = 4'], 'parsons lines strip blanks+markers');
  ok(eligible(code), 'parsons eligible with 4 lines');
  ok(!eligible(['a', 'b', 'c']), 'parsons ineligible with 3');

  const puzzle = makePuzzle(code, 7);
  ok(!isSolved(puzzle, puzzle.order), 'parsons shuffle is not identity');
  ok(isSolved(puzzle, [0, 1, 2, 3]), 'parsons identity arrangement solves');
  ok(correctCount(puzzle, [0, 1, 3, 2]) === 2, 'parsons correctCount');

  // duplicate lines are interchangeable
  const dup = { lines: ['x', 'y', 'x'] };
  ok(isSolved(dup, [2, 1, 0]), 'parsons duplicate content interchangeable');

  const rng = mulberry32(42);
  const seq1 = [rng(), rng()];
  const rng2 = mulberry32(42);
  eq([rng2(), rng2()], seq1, 'parsons rng deterministic');
}

// --- Session ------------------------------------------------------------------

{
  const NOW = 1700000000000;
  const save = {
    cards: {
      'a/x': { due: NOW - 1000, reps: 1 },
      'a/y': { due: NOW + 99999, reps: 1 },
      'a/z': { due: NOW - 50000, reps: 2 },
    },
    reviewLog: [],
  };
  eq(dueCards(save, NOW).map((d) => d.id), ['a/z', 'a/x'], 'session due sorted oldest first');

  const trick = trickById('caching/cache-aside');
  eq(exerciseTypes(trick), ['cloze', 'parsons', 'type', 'quiz', 'match'], 'session all exercise types');
  eq(pickExercise(trick, { reps: 0 }), 'cloze', 'session rotation 0 = cloze');
  eq(pickExercise(trick, { reps: 1 }), 'type', 'session odd reps = full type (muscle memory)');
  eq(pickExercise(trick, { reps: 2 }), 'parsons', 'session rotation 2 = parsons');
  eq(pickExercise(trick, { reps: 3 }), 'type', 'session rotation 3 = type again');
  eq(pickExercise(trick, { reps: 4 }), 'quiz', 'session rotation 4 = quiz');

  const mq = matchQuestion(trick, ALL_TRICKS, 3);
  eq(mq.options.length, 4, 'session match 4 options');
  eq(new Set(mq.options).size, 4, 'session match options unique');
  eq(mq.options[mq.answer], trick.name, 'session match answer index correct');

  eq(gradeOutcome({ kind: 'cloze', wrong: 0, hints: 0, ms: 5000 }), RATING.EASY, 'grade fast clean = Easy');
  eq(gradeOutcome({ kind: 'cloze', wrong: 0, hints: 0, ms: 60000 }), RATING.GOOD, 'grade slow clean = Good');
  eq(gradeOutcome({ kind: 'cloze', wrong: 1, ms: 5000 }), RATING.HARD, 'grade retry = Hard');
  eq(gradeOutcome({ kind: 'cloze', hints: 1, wrong: 0, ms: 5000 }), RATING.HARD, 'grade hint = Hard');
  eq(gradeOutcome({ kind: 'cloze', revealed: true }), RATING.AGAIN, 'grade reveal = Again');
  eq(gradeOutcome({ kind: 'quiz', wrong: 1 }), RATING.AGAIN, 'grade mcq miss = Again');
  eq(gradeOutcome({ kind: 'quiz', wrong: 0, ms: 3000 }), RATING.EASY, 'grade mcq fast = Easy');
  eq(gradeOutcome({ kind: 'type', wrong: 0, hints: 0, ms: 60000 }), RATING.EASY, 'grade type under 90s = Easy');
  eq(gradeOutcome({ kind: 'type', wrong: 1, ms: 60000 }), RATING.HARD, 'grade type retry = Hard');

  const day = 86400000;
  const today = Math.floor(NOW / day) * day + 1000;
  eq(streakDays([{ at: today }, { at: today - day }, { at: today - 2 * day }], NOW), 3, 'streak 3 days');
  eq(streakDays([{ at: today - day }], NOW), 1, 'streak survives if today unplayed');
  eq(streakDays([], NOW), 0, 'streak empty');
}

// --- Save merging (cloud sync) ------------------------------------------------------

{
  const local = {
    cards: { a: { reps: 3, lastReview: 100 }, c: { reps: 1, lastReview: 300 } },
    learned: { a: 50, c: 300 },
    solved: { x: 1 },
    reviewLog: [{ id: 'a', rating: 3, at: 100 }],
  };
  const cloud = {
    cards: { a: { reps: 5, lastReview: 200 }, b: { reps: 1, lastReview: 150 } },
    learned: { a: 40, b: 150 },
    solved: { y: 2 },
    reviewLog: [{ id: 'a', rating: 3, at: 100 }, { id: 'b', rating: 2, at: 150 }],
  };
  const m = mergeSaves(local, cloud);
  eq(m.cards.a.reps, 5, 'merge picks the later-reviewed card');
  eq(m.cards.b.reps, 1, 'merge keeps cloud-only cards');
  eq(m.cards.c.reps, 1, 'merge keeps local-only cards');
  eq(m.learned.a, 40, 'merge keeps the earliest learn time');
  ok(m.solved.x === 1 && m.solved.y === 2, 'merge unions solved problems');
  eq(m.reviewLog.length, 2, 'merge dedupes the review log by (id, at)');
  eq(m.reviewLog[0].at, 100, 'merge sorts the log chronologically');
  eq(mergeSaves(null, null).version, 1, 'merge tolerates empty saves');
}

// --- Content validation -----------------------------------------------------------

{
  const errs = validateAll(WORLDS);
  for (const e of errs) console.error(`  content: ${e}`);
  eq(errs.length, 0, 'content passes schema validation');
  eq(WORLDS.length, 17, 'content has 17 worlds');
  eq(ALL_TRICKS.length, 104, 'content has 104 concepts');
  ok(WORLDS.every((w) => w.tricks.length >= 5), 'content ≥5 tricks per world');

  // every trick supports cloze + full-type + match, and rotation never crashes
  for (const t of ALL_TRICKS) {
    const types = exerciseTypes(t);
    ok(types.includes('cloze') && types.includes('type') && types.includes('match'), `${t.id} has cloze+type+match`);
    ok(templateLines(t.code).length >= 2, `${t.id} typeable template`);
    for (let reps = 0; reps < 6; reps++) {
      const kind = pickExercise(t, { reps });
      ok(types.includes(kind), `${t.id} rotation valid at reps=${reps}`);
    }
    const mq = matchQuestion(t, ALL_TRICKS, 5);
    eq(mq.options[mq.answer], t.name, `${t.id} match question well-formed`);
    // parsons puzzles for eligible tricks shuffle safely
    if (eligible(t.code)) {
      const p = makePuzzle(t.code, 11);
      ok(!isSolved(p, p.order), `${t.id} parsons shuffled`);
    }
  }
}

// --- report -------------------------------------------------------------------------

if (failures) {
  console.error(`\n${failures}/${count} checks FAILED`);
  process.exit(1);
} else {
  console.log(`all ${count} checks passed ✔`);
}
