export const WIDTH = 3500;
export const GROUND = 397;
export const BASE = 250;
export const CAPACITY = 8;
export const SITES = [1050, 1990, 2960];
export const TOTAL = SITES.length * CAPACITY;
export const PAD_RADIUS = 51;
export const PICKUP_RADIUS = 105;
const MAX_HULL = 3;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const approach = (value, target, maxChange) =>
  value + clamp(target - value, -maxChange, maxChange);
const newHeli = () => ({
  x: BASE, y: GROUND, vx: 0, vy: 0, face: 1, front: false, hull: MAX_HULL,
  grace: 0, cooldown: 0, landed: true,
});

export function newMission() {
  const sites = SITES.map((x, index) => ({
    x, label: String.fromCharCode(65 + index), opened: false,
    people: Array.from({ length: CAPACITY }, (_, seat) => ({
      x: x + 33 + seat * 5, delay: seat * 0.17,
    })),
  }));
  const hazards = sites.flatMap(({ x }, index) => [
    { kind: 'sentry', origin: x + 235, x: x + 235, y: GROUND - 12, timer: 2.3 - index * 0.25 },
    { kind: 'drone', origin: x + 35, x: x + 35, y: 182, timer: 3.2 - index * 0.3 },
  ]);
  return {
    heli: newHeli(), sites, hazards, shots: [], effects: [],
    airframes: 3, rescued: 0, onboard: 0, lost: 0,
    clock: 0, unload: 0, respawn: 0, end: '', events: [],
  };
}

function impact(mission) {
  const h = mission.heli;
  if (h.grace > 0 || mission.respawn) return;
  h.grace = 1.25;
  h.hull--;
  mission.events.push('hit');
  mission.effects.push({ x: h.x, y: h.y - 13, age: 0.37, enemy: true });
  if (h.hull === 0) {
    mission.airframes--;
    mission.lost += mission.onboard;
    mission.onboard = 0;
    mission.respawn = 1.15;
    mission.shots = [];
  }
}

export function stepMission(mission, controls, dt) {
  if (mission.end) return;
  mission.events.length = 0;
  mission.clock += dt;
  for (const effect of mission.effects) effect.age -= dt;
  mission.effects = mission.effects.filter((effect) => effect.age > 0);

  if (mission.respawn > 0) {
    mission.respawn = Math.max(0, mission.respawn - dt);
    if (mission.respawn === 0) {
      if (mission.airframes === 0) mission.end = 'grounded';
      else {
        mission.heli = newHeli();
        mission.heli.grace = 1.5;
      }
    }
    return;
  }

  const h = mission.heli;
  const xInput = Number(Boolean(controls.right)) - Number(Boolean(controls.left));
  const yInput = Number(Boolean(controls.down)) - Number(Boolean(controls.up));
  if (controls.turn) h.front = !h.front;
  if (xInput && !h.front) h.face = xInput;
  h.grace = Math.max(0, h.grace - dt);
  h.cooldown = Math.max(0, h.cooldown - dt);
  const speed = h.front ? 153 : 280;
  h.vx = approach(h.vx, xInput * speed, dt * (xInput ? 490 : 690));
  h.vy = approach(h.vy, yInput * (yInput < 0 ? 171 : 128), dt * 495);
  h.x = clamp(h.x + h.vx * dt, 36, WIDTH - 36);
  h.y = clamp(h.y + h.vy * dt, 47, GROUND);
  const landed = h.y === GROUND;
  if (landed) {
    if (!h.landed) {
      mission.events.push('land');
      if (Math.abs(h.vx) > 200) impact(mission);
    }
    h.vy = 0;
    h.vx = approach(h.vx, xInput * 66, dt * 820);
  }
  h.landed = landed;
  if (mission.respawn) return;

  const settled = landed && Math.abs(h.vx) < 25;
  const atBase = Math.abs(h.x - BASE) <= PAD_RADIUS;
  if (settled && atBase) {
    h.hull = MAX_HULL;
    mission.unload = Math.max(0, mission.unload - dt);
    if (mission.onboard && mission.unload === 0) {
      mission.onboard--;
      mission.rescued++;
      mission.unload = 0.15;
      mission.events.push('unload');
    }
  }

  for (const site of mission.sites) {
    if (!settled || Math.abs(h.x - site.x) > PICKUP_RADIUS || !site.people.length) continue;
    if (!site.opened) {
      site.opened = true;
      mission.events.push('open');
    }
    if (mission.onboard === CAPACITY) continue;
    site.people = site.people.filter((person) => {
      person.delay -= dt;
      if (person.delay > 0) return true;
      person.x = approach(person.x, h.x, 69 * dt);
      if (Math.abs(person.x - h.x) > 10 || mission.onboard === CAPACITY) return true;
      mission.onboard++;
      mission.events.push('board');
      return false;
    });
  }

  if (controls.pulse && h.cooldown === 0 && (!h.front || !h.landed)) {
    mission.shots.push({
      x: h.x + (h.front ? 0 : h.face * 24), y: h.y - 11,
      vx: h.front ? 0 : h.face * 485, vy: h.front ? 375 : 0, age: 1.05, enemy: false,
    });
    h.cooldown = 0.29;
    mission.events.push('pulse');
  }

  for (const hazard of mission.hazards) {
    if (hazard.disabled) continue;
    if (hazard.kind === 'drone') {
      hazard.x = hazard.origin + Math.sin(mission.clock * 0.94 + hazard.origin) * 153;
      hazard.y = 170 + Math.sin(mission.clock * 1.73 + hazard.origin) * 39;
    }
    const dx = h.x - hazard.x;
    const dy = h.y - 12 - hazard.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 380) continue;
    hazard.timer -= dt;
    if (distance < 27) impact(mission);
    if (mission.respawn) return;
    if (hazard.timer > 0 || distance < 12) continue;
    const velocity = hazard.kind === 'sentry' ? 130 : 155;
    mission.shots.push({ x: hazard.x, y: hazard.y, vx: dx / distance * velocity, vy: dy / distance * velocity, age: 2.8, enemy: true });
    hazard.timer = hazard.kind === 'sentry' ? 2.6 : 3.8;
  }

  const remaining = [];
  for (const shot of mission.shots) {
    shot.age -= dt;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.age <= 0 || shot.y > GROUND + 2 || shot.y < 0) continue;
    if (shot.enemy) {
      if (Math.abs(shot.x - h.x) < 20 && Math.abs(shot.y - h.y + 12) < 14) {
        if (!atBase) impact(mission);
        if (mission.respawn) return;
        continue;
      }
    } else {
      const hit = mission.hazards.find((hazard) =>
        !hazard.disabled && Math.abs(hazard.x - shot.x) < 21 && Math.abs(hazard.y - shot.y) < 17);
      if (hit) {
        hit.disabled = true;
        mission.effects.push({ x: hit.x, y: hit.y, age: 0.42, enemy: false });
        mission.events.push('clear');
        continue;
      }
    }
    remaining.push(shot);
  }
  mission.shots = remaining;

  if (mission.rescued + mission.lost === TOTAL) {
    mission.end = mission.rescued === TOTAL ? 'win' : 'partial';
  }
}

export function dispatch(mission) {
  const { heli: h, sites, rescued, onboard, respawn, end } = mission;
  if (end === 'win') return 'Everyone is safely home';
  if (end) return 'Evacuation ended';
  if (respawn) return 'Airframe down';
  if (h.landed && Math.abs(h.x - BASE) <= PAD_RADIUS) {
    return onboard ? 'Unloading at base' : rescued ? 'Base clear · ready for takeoff' : 'Take off and head east to Shelter A';
  }
  if (onboard === CAPACITY) return 'Cabin full · return west to base';
  const site = sites.find(({ x, people }) => people.length && Math.abs(h.x - x) <= PICKUP_RADIUS);
  if (site) return h.landed ? `Shelter ${site.label} · boarding` : `Shelter ${site.label} · land in the clearing`;
  if (onboard) return 'Passengers aboard · land at base to unload';
  return 'Find the next shelter';
}
