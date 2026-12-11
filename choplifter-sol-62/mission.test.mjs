import assert from 'node:assert/strict';
import { BASE, CAPACITY, GROUND, TOTAL, newMission, stepMission } from './mission.mjs';

function tick(mission, seconds, controls = {}) {
  for (let frame = 0; frame < seconds * 60; frame++) stepMission(mission, controls, 1 / 60);
}

const mission = newMission();
tick(mission, 0.6, { up: true, right: true });
assert.ok(mission.heli.x > BASE && mission.heli.y < GROUND);
assert.equal(mission.rescued, 0);
for (const site of mission.sites) {
  Object.assign(mission.heli, { x: site.x, y: GROUND, vx: 0, vy: 0, landed: true });
  tick(mission, 3.2);
  assert.equal(mission.onboard, CAPACITY);
  assert.equal(site.people.length, 0);
  Object.assign(mission.heli, { x: BASE, y: GROUND, vx: 0, vy: 0, landed: true });
  tick(mission, 1.6);
  assert.equal(mission.onboard, 0);
}
assert.equal(mission.rescued, TOTAL);
assert.equal(mission.end, 'win');

const crash = newMission();
Object.assign(crash.heli, { x: 750, y: GROUND - 1, vx: 275, vy: 125, hull: 1, landed: false });
crash.onboard = crash.sites[0].people.splice(0, 3).length;
tick(crash, 0.05, { right: true, down: true });
assert.equal(crash.airframes, 2);
assert.equal(crash.lost, 3);
assert.equal(crash.onboard, 0);
assert.equal(crash.rescued + crash.lost + crash.sites.flatMap(({ people }) => people).length, TOTAL);
tick(crash, 1.3);
assert.equal(crash.heli.x, BASE);
assert.equal(crash.heli.hull, 3);

const pulse = newMission();
const sentry = pulse.hazards[0];
Object.assign(pulse.heli, { x: sentry.x, y: sentry.y - 105, landed: false });
stepMission(pulse, { turn: true, pulse: true }, 1 / 60);
tick(pulse, 0.4);
assert.equal(sentry.disabled, true);
console.log('Mission checks passed.');
