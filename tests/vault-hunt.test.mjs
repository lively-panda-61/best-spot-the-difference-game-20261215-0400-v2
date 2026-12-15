// Logic and catalog tests for The Clockmaker's Vault.
// Run: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, DIFF_KINDS, resolveDiffs, totalDifferences } from '../game/src/scene-catalog.js';
import { PANEL_W, PANEL_H, layoutFor } from '../game/src/room-layout.js';
import {
  DIFFICULTIES, createHunt, attemptSpot, useHint, tickHunt,
  remainingCount, starsFor, HINT_LIMIT, MISS_TIME_PENALTY,
} from '../game/src/hunt-state.js';

test('catalog holds six distinct workshops with rising difficulty', () => {
  assert.equal(SCENES.length, 6);
  const ids = new Set(SCENES.map((s) => s.id));
  assert.equal(ids.size, 6);
  const centerpieces = new Set(SCENES.map((s) => s.centerpiece));
  assert.equal(centerpieces.size, 6, 'every workshop needs its own centerpiece');
  for (let i = 1; i < SCENES.length; i++) {
    assert.ok(SCENES[i].diffs.length >= SCENES[i - 1].diffs.length, 'difficulty never drops');
  }
  assert.ok(totalDifferences() >= 48, `expected >=48 differences, got ${totalDifferences()}`);
});

test('every difference resolves inside the panel with a fair radius', () => {
  for (const scene of SCENES) {
    const diffs = resolveDiffs(scene);
    assert.equal(diffs.length, scene.diffs.length);
    const seen = new Set();
    for (const d of diffs) {
      assert.ok(!seen.has(d.id), `duplicate diff id ${d.id}`);
      seen.add(d.id);
      assert.ok(DIFF_KINDS.includes(d.kind), `unknown kind ${d.kind}`);
      assert.ok(d.label.length > 8, `diff ${d.id} needs a teaching label`);
      assert.ok(d.x - d.r >= 0 && d.x + d.r <= PANEL_W, `${d.id} escapes panel horizontally`);
      assert.ok(d.y - d.r >= 0 && d.y + d.r <= PANEL_H, `${d.id} escapes panel vertically`);
      assert.ok(d.r >= 24 && d.r <= 48, `${d.id} radius ${d.r} is unfair`);
    }
  }
});

test('differences in a scene do not overlap each other', () => {
  for (const scene of SCENES) {
    const diffs = resolveDiffs(scene);
    for (let i = 0; i < diffs.length; i++) {
      for (let j = i + 1; j < diffs.length; j++) {
        const a = diffs[i];
        const b = diffs[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(dist > (a.r + b.r) * 0.72, `${scene.id}: ${a.id} overlaps ${b.id}`);
      }
    }
  }
});

test('layout is deterministic so both panels match exactly', () => {
  for (const scene of SCENES) {
    const a = layoutFor(scene);
    const b = layoutFor(scene);
    assert.deepEqual(a.books, b.books);
    assert.deepEqual(a.jars, b.jars);
    assert.ok(a.books.length >= 40, 'shelves should be densely packed');
    assert.ok(a.jars.length >= 10, 'jar shelf should be populated');
  }
});

test('a spot inside a difference rings it once and scores with combo', () => {
  const hunt = createHunt(SCENES[0], 'steady');
  const [first, second] = hunt.diffs;
  const hit = attemptSpot(hunt, first.x, first.y);
  assert.equal(hit.result, 'found');
  assert.equal(hunt.found.size, 1);
  assert.ok(hunt.score >= 100);
  const again = attemptSpot(hunt, first.x, first.y);
  assert.equal(again.result, 'already');
  const before = hunt.score;
  attemptSpot(hunt, second.x, second.y);
  assert.ok(hunt.score - before > 100, 'second find in a row earns a combo bonus');
  assert.equal(remainingCount(hunt), hunt.diffs.length - 2);
});

test('a miss costs time, breaks the combo, and never goes negative', () => {
  const hunt = createHunt(SCENES[0], 'steady');
  attemptSpot(hunt, hunt.diffs[0].x, hunt.diffs[0].y);
  const timeBefore = hunt.timeLeft;
  const miss = attemptSpot(hunt, 400, 595);
  assert.equal(miss.result, 'miss');
  assert.equal(hunt.combo, 0);
  assert.ok(Math.abs(timeBefore - hunt.timeLeft - MISS_TIME_PENALTY) < 0.001);
  hunt.timeLeft = 2;
  attemptSpot(hunt, 400, 595);
  assert.equal(hunt.timeLeft, 0);
  assert.equal(hunt.status, 'lost');
});

test('hints are limited, cost score, and point at an unfound difference', () => {
  const hunt = createHunt(SCENES[1], 'steady');
  hunt.score = 500;
  for (let i = 0; i < HINT_LIMIT; i++) {
    const hint = useHint(hunt);
    assert.ok(hint, 'hint should be available');
    assert.ok(!hunt.found.has(hint.id));
  }
  assert.equal(useHint(hunt), null, 'hints run out');
  assert.ok(hunt.score < 500, 'hints cost score');
});

test('the clock ticks down, pauses cleanly, and ends the hunt', () => {
  const hunt = createHunt(SCENES[2], 'brisk');
  const start = hunt.timeLeft;
  tickHunt(hunt, 3);
  assert.ok(Math.abs(start - hunt.timeLeft - 3) < 0.001);
  hunt.paused = true;
  tickHunt(hunt, 10);
  assert.ok(Math.abs(start - hunt.timeLeft - 3) < 0.001, 'paused clock must not move');
  hunt.paused = false;
  tickHunt(hunt, start);
  assert.equal(hunt.status, 'lost');
  assert.equal(attemptSpot(hunt, hunt.diffs[0].x, hunt.diffs[0].y).result, 'done');
});

test('finding every difference wins and earns stars by time and misses', () => {
  const hunt = createHunt(SCENES[0], 'steady');
  for (const d of hunt.diffs) attemptSpot(hunt, d.x, d.y);
  assert.equal(hunt.status, 'won');
  assert.equal(remainingCount(hunt), 0);
  assert.equal(starsFor(hunt), 3, 'a clean fast hunt earns three stars');
  const sloppy = createHunt(SCENES[0], 'steady');
  sloppy.misses = 6;
  sloppy.timeLeft = 4;
  for (const d of sloppy.diffs) attemptSpot(sloppy, d.x, d.y);
  assert.equal(starsFor(sloppy), 1);
});

test('difficulty scales time and hint count', () => {
  const relaxed = createHunt(SCENES[3], 'relaxed');
  const brisk = createHunt(SCENES[3], 'brisk');
  assert.ok(relaxed.timeLeft > brisk.timeLeft);
  assert.ok(DIFFICULTIES.relaxed.hints >= DIFFICULTIES.brisk.hints);
  assert.throws(() => createHunt(SCENES[0], 'impossible'));
});
