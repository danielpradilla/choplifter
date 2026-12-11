// Run with node flight.test.js
const assert = require('node:assert/strict');
const { Flight, BASE } = require('./flight.js');

for (const hz of [30, 60, 120]) {
  const f = new Flight();
  const events = [];
  while (!f.over && f.time < 120) {
    const keys = new Set();
    const target = f.target;
    const dist = target.x - f.x;
    if (Math.abs(dist) > 32) {
      keys.add(dist > 0 ? 'ArrowRight' : 'ArrowLeft');
      keys.add('ArrowUp');
    } else {
      keys.add(target === BASE || target.id === 2 ? 'ArrowDown' : 'Space');
    }
    if (f.drones.some(d => d.high && !d.stun && (d.x-f.x)*dist > 0 &&
        Math.hypot(f.x-d.x, f.y-d.y) < 92)) keys.add('KeyX');
    f.step(1/hz, keys, event => events.push(event));
    assert.ok(f.passengers.length <= 4);
    assert.equal(f.saved + f.passengers.length + f.camps.reduce((n,c) => n+c.waiting,0), 12);
  }
  assert.equal(f.over, 'won');
  assert.equal(f.saved, 12);
  assert.ok(events.includes('pulse'));
  assert.equal(events.filter(e => e === 'save').length, 12);
}

const f = new Flight();
const tick = () => f.step(1/60,new Set(),()=>{});
f.passengers.push(f.camps[0]);
f.camps[0].waiting--;
for (let lives = 2; lives >= 0; lives--) {
  f.landed = null;
  f.x = 150;
  f.y = 244;
  tick();
  assert.equal(f.lives, lives);
  assert.equal(f.passengers.length, 0);
  assert.equal(f.camps[0].waiting, 4);
  while (f.crash > 0) tick();
  if (lives) assert.equal(f.landed, BASE);
}
assert.equal(f.over, 'lost');

const approach = new Flight();
const camp = approach.camps[1];
approach.landed = null;
approach.x = camp.x - 185;
approach.y = 205;
for (let i=0; i<90 && !approach.landed; i++) {
  const previous = approach.y;
  approach.step(1/60, new Set(['ArrowRight']), () => {});
  assert.ok(Math.abs(approach.y - previous) < 2);
}
assert.equal(approach.landed, camp);
