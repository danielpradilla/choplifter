import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, DECK } from '../src/levels.js';
import { createGame, step, groundAt, hazardAt, docked, SEATS, HULL } from '../src/sim.js';

const DT = 1 / 60;
const idle = { x: 0, y: 0, fire: false, charge: false };
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647);
const place = (s, x, y) => Object.assign(s.craft, { x, y, vx: 0, vy: 0, landed: false });
const run = (s, input, seconds) => {
  const seen = [];
  for (let i = 0; i < seconds * 60; i++) { step(s, input, DT); seen.push(...s.events.map((e) => ({ ...e }))); }
  return seen;
};

// Flies the rescue loop. Enemies are active, but the hull is topped up so the route itself is tested.
function pilot(s) {
  const c = s.craft;
  c.hull = HULL;
  const goTo = (x) => {
    const dx = x - c.x;
    const near = Math.abs(dx) < 14 && Math.abs(c.vx) < 25;
    const want = Math.max(-1, Math.min(1, (dx - c.vx * 0.7) / 90));
    if (near) return { x: 0, y: 1 };
    const floor = Math.min(...[-120, 0, 120].map((d) => groundAt(s.level, Math.max(0, c.x + d))));
    return { x: want, y: c.y > floor - 130 ? -1 : 0 };
  };
  const waiting = s.people.filter((p) => !p.deck);
  const sealed = s.shelters.find((h) => h.hp > 0);
  const emptying = s.shelters.find((h) => h.hp <= 0 && h.inside);
  if (docked(s) && c.aboard) return idle;
  if (c.aboard === SEATS || (c.aboard && !waiting.length && !sealed && !emptying)) return { ...idle, ...goTo(305) };
  if (c.landed && waiting.some((p) => Math.abs(p.x - c.x) < 440)) return idle;
  if (waiting.length || emptying) return { ...idle, ...goTo(waiting[0]?.home ?? emptying.x) };
  if (!sealed) return idle;
  const move = goTo(sealed.x);
  return Math.abs(c.x - sealed.x) < 14 && !c.landed ? { ...idle, charge: true } : { ...idle, ...move };
}

for (const level of LEVELS) {
  test(`${level.name}: every shelter can be emptied and brought home`, () => {
    const s = createGame(level, seeded(7));
    for (let i = 0; i < 60 * 1200 && !s.over; i++) step(s, pilot(s), DT);
    assert.ok(s.over, `not finished: saved ${s.saved}, lost ${s.lost} of ${s.total}`);
    assert.equal(s.saved + s.lost, s.total);
    assert.ok(s.over.passed, `saved only ${s.saved} of ${s.total}`);
  });

  test(`${level.name}: shelters stand on flat, safe ground`, () => {
    for (const x of level.shelters) {
      assert.equal(groundAt(level, x - 110), groundAt(level, x + 110));
      assert.equal(hazardAt(level, x), null);
    }
  });
}

const openShelter = (s) => {
  s.crawlers = [];
  s.shelters[0].hp = 0;
  run(s, idle, 6);
};

test('boarding stops when the seats are full', () => {
  const s = createGame(LEVELS[2], seeded(3));
  openShelter(s);
  s.craft.aboard = SEATS - 2;
  place(s, s.shelters[0].x, s.shelters[0].y - 1);
  run(s, idle, 8);
  assert.equal(s.craft.aboard, SEATS);
  assert.equal(s.people.length, LEVELS[2].crew - 2);
});

test('a gentle landing spares people and a fast one does not', () => {
  for (const [vy, lost] of [[60, 0], [150, 1]]) {
    const s = createGame(LEVELS[0], seeded(3));
    s.crawlers = [];
    s.people = [{ x: 1300, y: 408, v: 0, home: 1300 }];
    place(s, 1300, 407);
    s.craft.vy = vy;
    step(s, { ...idle, y: 1 }, DT);
    assert.equal(s.lost, lost);
  }
});

test('lava and water wreck the craft and lose its passengers', () => {
  for (const x of [1760, 520]) {
    const s = createGame(LEVELS[0], seeded(3));
    s.craft.aboard = 5;
    place(s, x, groundAt(LEVELS[0], x) - 2);
    run(s, { ...idle, y: 1 }, 0.5);
    assert.equal(s.lost, 5);
    assert.equal(s.crafts, 2);
  }
});

test('danger rises only after a delivery', () => {
  const s = createGame(LEVELS[0], seeded(3));
  run(s, { ...idle, y: -1 }, 0.1);
  assert.equal(s.threat, 0);
  place(s, 305, DECK.y - 1);
  s.craft.aboard = 1;
  run(s, idle, 1);
  assert.equal(s.saved, 1);
  run(s, { ...idle, y: -1 }, 0.1);
  assert.equal(s.threat, 1);
  assert.equal(s.crawlers.length, LEVELS[0].crawlers + 1);
});

test('the game ends when the last craft is gone', () => {
  const s = createGame(LEVELS[0], seeded(3));
  s.crafts = 1;
  place(s, 520, 480);
  run(s, { ...idle, y: 1 }, 4);
  assert.deepEqual(s.over, { passed: false });
});
