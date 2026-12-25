// Game rules with no Phaser dependency, so node can test them.
import { DECK, SEA } from './levels.js';

export const SEATS = 12;
export const HULL = 3;
export const CRAFTS = 3;
export const PASS = 0.6;

const TOP = 84;
const SPEED = 330;
const SKID = 24;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const onDeck = (x) => x >= DECK.x1 && x <= DECK.x2;
const shore = (level) => level.ground[0][0];

export function groundAt(level, x) {
  if (onDeck(x)) return DECK.y;
  if (x <= shore(level)) return SEA;
  const g = level.ground;
  const i = g.findIndex((p) => p[0] >= x);
  if (i < 0) return g[g.length - 1][1];
  const [x1, y1] = g[i - 1];
  const [x2, y2] = g[i];
  return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
}

export function hazardAt(level, x) {
  if (x < shore(level)) return onDeck(x) ? null : 'water';
  return level.lava.some(([a, b]) => x > a && x < b) ? 'lava' : null;
}

// The stretch of ground around x that can be walked without entering water or lava.
export function spanAt(level, x) {
  const edges = [shore(level), ...level.lava.flat(), level.width];
  return [Math.max(...edges.filter((e) => e <= x)), Math.min(...edges.filter((e) => e > x))];
}

const newCraft = () => ({
  x: 305, y: DECK.y, vx: 0, vy: 0, tilt: 0, face: 1, hull: HULL, aboard: 0,
  landed: true, down: 0, safe: 0, gunT: 0, chargeT: 0, repairT: 0,
});

export function createGame(level, rand = Math.random) {
  const s = {
    level, rand, t: 0, threat: 0, delivered: false, crafts: CRAFTS, over: null, events: [],
    craft: newCraft(),
    shelters: level.shelters.map((x) => ({ x, y: groundAt(level, x), hp: 3, inside: level.crew, outT: 0 })),
    people: [], crawlers: [], skimmers: [], shots: [], seeker: null, incoming: null,
    skimT: 9, seekT: 8, rockT: level.rocks, boardT: 0,
    saved: 0, lost: 0, total: level.crew * level.shelters.length,
  };
  spawnCrawlers(s);
  return s;
}

export const docked = (s) => s.craft.landed && !s.craft.down && onDeck(s.craft.x);

const emit = (s, type, x, y, extra) => s.events.push({ type, x, y, ...extra });

function spawnCrawlers(s) {
  const want = s.level.crawlers + s.threat;
  while (s.crawlers.length < want) {
    const home = s.level.shelters[(s.crawlers.length + s.threat) % s.level.shelters.length];
    const [lo, hi] = spanAt(s.level, home);
    const side = s.rand() < 0.5 ? -1 : 1;
    const x = clamp(home + side * (180 + s.rand() * 200), lo + 40, hi - 40);
    s.crawlers.push({ x, y: groundAt(s.level, x), home: x, lo: lo + 30, hi: hi - 30, v: 0, dir: side, hp: 2, fireT: 1.5 + s.rand() * 2, aim: -1.2 });
  }
}

export function damage(s, n) {
  const c = s.craft;
  if (c.safe > 0 || c.down) return;
  c.hull -= n;
  c.safe = 1.3;
  if (c.hull > 0) emit(s, 'hit', c.x, c.y - 16);
  else wreck(s);
}

function wreck(s) {
  const c = s.craft;
  if (c.down) return;
  s.lost += c.aboard;
  emit(s, 'wreck', c.x, c.y - 16, { aboard: c.aboard });
  c.aboard = 0;
  c.hull = 0;
  c.landed = false;
  c.down = 0.001;
  s.crafts--;
}

function losePerson(s, p) {
  p.gone = true;
  s.lost++;
  emit(s, 'lost', p.x, p.y);
}

function stepCraft(s, input, dt) {
  const c = s.craft;
  const L = s.level;
  c.safe = Math.max(0, c.safe - dt);
  c.gunT -= dt;
  c.chargeT -= dt;

  if (c.down) {
    c.down += dt;
    if (c.down > 2.4 && s.crafts > 0) {
      s.craft = newCraft();
      s.craft.safe = 2;
    }
    return;
  }

  // Holding fire locks the facing, so the craft can back away while shooting.
  if (input.x && !input.fire) c.face = Math.sign(input.x);

  if (c.landed) {
    c.vx = c.vy = 0;
    c.tilt *= Math.exp(-8 * dt);
    if (docked(s)) unload(s, dt);
    if (input.y < 0) {
      if (docked(s) && s.delivered) {
        s.delivered = false;
        s.threat = Math.min(5, s.threat + 1);
        spawnCrawlers(s);
        emit(s, 'threat', c.x, c.y);
      }
      c.landed = false;
      c.vy = -60;
    }
  } else {
    const alt = groundAt(L, c.x) - c.y;
    const sink = alt < 70 ? 115 : 215;
    c.vx += (input.x * SPEED - c.vx) * (1 - Math.exp(-(input.x ? 1.7 : 1.1) * dt));
    c.vy += ((input.y ? input.y * (input.y > 0 ? sink : 215) : 8) - c.vy) * (1 - Math.exp(-3.4 * dt));
    const lean = ((input.x * SPEED - c.vx) / SPEED) * 0.22 + (c.vx / SPEED) * 0.2;
    c.tilt += (lean - c.tilt) * (1 - Math.exp(-6 * dt));
    const px = c.x;
    c.x = clamp(c.x + c.vx * dt, 60, L.width - 60);
    c.y = Math.max(TOP, c.y + c.vy * dt);
    touchGround(s, px);
  }

  if (c.down) return;
  if (input.fire && c.gunT <= 0) {
    c.gunT = 0.16;
    const cos = Math.cos(c.tilt) * c.face;
    const sin = Math.sin(c.tilt) * c.face;
    const x = c.x + cos * 40;
    const y = c.y - 14 + sin * 40;
    s.shots.push({ kind: 'bolt', x, y, vx: cos * 640 + c.vx * 0.5, vy: sin * 640, g: 0, life: 0.85, r: 0 });
    emit(s, 'gun', x, y);
  }
  if (input.charge && c.chargeT <= 0 && !c.landed) {
    c.chargeT = 0.75;
    s.shots.push({ kind: 'charge', x: c.x, y: c.y + 4, vx: c.vx * 0.8, vy: Math.max(0, c.vy) + 40, g: 520, life: 5, r: 48 });
    emit(s, 'drop', c.x, c.y);
  }
}

function touchGround(s, px) {
  const c = s.craft;
  const L = s.level;
  const left = groundAt(L, c.x - SKID);
  const right = groundAt(L, c.x + SKID);
  const top = Math.min(left, right, groundAt(L, c.x));
  if (c.y < top) return;

  if (c.y - top > 26) { // flew into the side of the ship or a cliff
    c.x = px;
    if (Math.abs(c.vx) > 90) damage(s, 1);
    c.vx *= -0.4;
    return;
  }
  if (hazardAt(L, c.x)) {
    emit(s, 'splash', c.x, c.y, { hazard: hazardAt(L, c.x) });
    wreck(s);
    return;
  }
  const speed = Math.abs(c.vx);
  const fall = c.vy;
  c.y = top;
  if (speed > 190 || fall > 180) {
    damage(s, 1);
    c.vy = -110;
    c.vx *= 0.5;
    return;
  }
  if (Math.abs(left - right) > 6) { // too steep to land: slide downhill
    c.vx += Math.sign(right - left) * 14;
    c.vy = -20;
    return;
  }
  c.landed = true;
  c.vx = c.vy = 0;
  emit(s, 'land', c.x, c.y);
  if (fall > 95) for (const p of s.people) if (!p.deck && Math.abs(p.x - c.x) < 20) losePerson(s, p);
}

function unload(s, dt) {
  const c = s.craft;
  s.boardT -= dt;
  c.repairT += dt;
  if (c.hull < HULL && c.repairT > 1) {
    c.hull++;
    c.repairT = 0;
    emit(s, 'repair', c.x, c.y);
  }
  if (c.aboard && s.boardT <= 0) {
    s.boardT = 0.17;
    c.aboard--;
    s.saved++;
    s.delivered = true;
    s.people.push({ deck: true, x: c.x - 16, y: DECK.y, v: -62, home: 0 });
    emit(s, 'saved', c.x, c.y);
  }
}

function stepPeople(s, dt) {
  const c = s.craft;
  const L = s.level;
  for (const h of s.shelters) {
    h.outT -= dt;
    if (h.hp <= 0 && h.inside && h.outT <= 0) {
      h.outT = 0.45;
      h.inside--;
      s.people.push({ x: h.x, y: h.y, v: 0, home: h.x + (s.rand() * 2 - 1) * 100 });
    }
  }
  if (!docked(s)) s.boardT -= dt;
  for (const p of s.people) {
    if (p.gone) continue; // crushed earlier in this step
    if (p.deck) {
      p.x += p.v * dt;
      if (p.x < DECK.door) p.gone = true;
      continue;
    }
    const dx = c.x - p.x;
    const dist = Math.abs(dx);
    const room = c.aboard < SEATS;
    p.wave = false;
    p.v = 0;
    if (!c.down && c.landed && room && dist < 460) {
      p.v = Math.sign(dx) * 80;
      if (dist < 12) {
        p.v = 0;
        if (s.boardT <= 0) {
          s.boardT = 0.22;
          c.aboard++;
          p.gone = true;
          emit(s, 'board', p.x, p.y, { full: c.aboard === SEATS });
        }
      }
    } else if (!c.down && dist < 46 && p.y - c.y < 110) {
      p.v = -(Math.sign(dx) || 1) * 85; // step clear of the downwash
    } else if (Math.abs(p.home - p.x) > 6) {
      p.v = Math.sign(p.home - p.x) * 42;
    } else {
      p.wave = dist < 420;
    }
    const [lo, hi] = spanAt(L, p.x);
    p.x = clamp(p.x + p.v * dt, lo + 8, hi - 8);
    p.y = groundAt(L, p.x);
  }
}

function stepCrawlers(s, dt) {
  const c = s.craft;
  for (const k of s.crawlers) {
    const dx = c.x - k.x;
    const dist = Math.abs(dx);
    const chase = !c.down && dist < 620;
    if (chase) k.dir = Math.sign(dx) || 1;
    else if (Math.abs(k.x - k.home) > 120) k.dir = Math.sign(k.home - k.x);
    k.v = chase && dist < 170 ? 0 : k.dir * (chase ? 44 : 24);
    const x = clamp(k.x + k.v * dt, k.lo, k.hi);
    if (x !== k.x + k.v * dt) { k.v = 0; if (!chase) k.dir *= -1; }
    k.x = x;
    k.y = groundAt(s.level, x);

    k.fireT -= dt;
    let target = null;
    if (!c.down && dist < 400 && k.y - c.y < 230) target = { x: c.x + c.vx * 0.35, y: c.y - 14, err: 46 };
    else if (s.threat > 0) {
      const p = s.people.find((q) => !q.deck && Math.abs(q.x - k.x) < 260);
      if (p) target = { x: p.x, y: p.y, err: 110 };
    }
    if (!target) continue;
    const gx = k.x;
    const gy = k.y - 26;
    const T = Math.max(0.35, Math.hypot(target.x - gx, target.y - gy) / 330);
    const vx = (target.x + (s.rand() * 2 - 1) * target.err - gx) / T;
    const vy = (target.y - gy) / T - 0.5 * 170 * T;
    k.aim = Math.atan2((target.y - gy) / T - 0.5 * 170 * T, (target.x - gx) / T);
    if (k.fireT > 0) continue;
    k.fireT = 2.6 - s.threat * 0.22 + s.rand() * 0.8;
    s.shots.push({ kind: 'slug', foe: true, x: gx, y: gy, vx, vy, g: 170, life: 5, r: 14 });
    emit(s, 'slug', gx, gy);
  }
}

function stepFliers(s, dt) {
  const c = s.craft;
  const L = s.level;
  const away = !c.down && c.x > 900;

  if (s.threat >= 1 && away && !s.incoming) {
    s.skimT -= dt;
    if (s.skimT <= 0) {
      s.skimT = 15 - s.threat * 1.8;
      s.incoming = { t: 1.1, dir: s.rand() < 0.5 ? -1 : 1 };
      emit(s, 'warn', c.x, c.y, { dir: s.incoming.dir });
    }
  }
  if (s.incoming && (s.incoming.t -= dt) <= 0) {
    const { dir } = s.incoming;
    s.incoming = null;
    s.skimmers.push({ x: c.x - dir * 640, y: clamp(c.y - 14, 70, 380), vx: dir * 370, armed: true });
  }
  for (const k of s.skimmers) {
    const dx = c.x - k.x;
    const ahead = dx * k.vx > 0;
    const goal = c.landed ? c.y - 170 : c.y - 14;
    if (ahead) k.y += clamp(goal - k.y, -55 * dt, 55 * dt);
    k.x += k.vx * dt;
    k.y = clamp(k.y, 60, groundAt(L, k.x) - 50);
    if (k.armed && ahead && !c.down) {
      if (c.landed && Math.abs(dx) < 165) {
        k.armed = false;
        s.shots.push({ kind: 'bomb', foe: true, x: k.x, y: k.y + 8, vx: k.vx * 0.5, vy: 0, g: 420, life: 5, r: 34 });
      } else if (!c.landed && Math.abs(dx) < 430) {
        k.armed = false;
        s.shots.push({ kind: 'dart', foe: true, x: k.x + Math.sign(k.vx) * 26, y: k.y + 4, vx: Math.sign(k.vx) * 520, vy: 0, g: 0, life: 2, r: 0 });
        emit(s, 'dart', k.x, k.y);
      }
    }
    if (!c.down && Math.abs(dx) < 44 && Math.abs(c.y - 14 - k.y) < 20) {
      damage(s, 1);
      k.gone = true;
      emit(s, 'boom', k.x, k.y, { r: 30 });
    }
    if (!ahead && Math.abs(dx) > 900) k.gone = true;
  }

  if (!s.seeker && s.threat >= 2 && away && (s.seekT -= dt) <= 0) {
    s.seekT = 13 - s.threat;
    s.seeker = { x: c.x + 600, y: 90, vx: 0, vy: 0 };
    emit(s, 'seeker', s.seeker.x, s.seeker.y);
  }
  const k = s.seeker;
  if (k) {
    const hunt = !c.down && c.x > 700; // it breaks off near the ship
    const dx = (hunt ? c.x : k.x + 300) - k.x;
    const dy = (hunt ? c.y - 14 : -300) - k.y;
    const d = Math.hypot(dx, dy) || 1;
    const top = 120 + s.threat * 8;
    k.vx += ((dx / d) * top - k.vx) * 1.6 * dt;
    k.vy += ((dy / d) * top - k.vy) * 1.6 * dt;
    k.x += k.vx * dt;
    k.y = Math.min(k.y + k.vy * dt, groundAt(L, k.x) - 16);
    if (hunt && d < 34) {
      damage(s, 2);
      emit(s, 'boom', k.x, k.y, { r: 40 });
      s.seeker = null;
    } else if (k.y < -40) s.seeker = null;
  }

  if (L.rocks && away && (s.rockT -= dt) <= 0) {
    s.rockT = L.rocks * (0.7 + s.rand() * 0.6);
    const x = clamp(c.x + (s.rand() * 2 - 1) * 380, 700, L.width - 80);
    // Shelters are left clear, so a rock never kills people the player could not protect.
    if (L.shelters.every((h) => Math.abs(h - x) > 150)) {
      s.shots.push({ kind: 'rock', foe: true, x, y: -420, vx: 0, vy: 330, g: 0, life: 6, r: 26 });
      emit(s, 'rockfall', x, groundAt(L, x));
    }
  }
}

function hitFoe(s, k, n) {
  k.hp = (k.hp ?? 1) - n;
  if (k.hp > 0) return emit(s, 'spark', k.x, k.y - 12);
  k.gone = true;
  if (k === s.seeker) s.seeker = null;
  emit(s, 'boom', k.x, k.y - 8, { r: 36 });
}

function hitShelter(s, h, n) {
  if (h.hp <= 0) return;
  h.hp -= n;
  if (h.hp <= 0) emit(s, 'open', h.x, h.y);
  else emit(s, 'spark', h.x, h.y - 20);
}

function burst(s, sh) {
  sh.gone = true;
  if (!sh.r) return emit(s, 'spark', sh.x, sh.y);
  emit(s, 'boom', sh.x, sh.y, { r: sh.r });
  const c = s.craft;
  for (const p of s.people) if (!p.deck && !p.gone && Math.hypot(p.x - sh.x, p.y - 8 - sh.y) < sh.r) losePerson(s, p);
  if (sh.foe) {
    if (!c.down && Math.hypot(c.x - sh.x, c.y - 14 - sh.y) < sh.r + 18) damage(s, 1);
  } else {
    for (const k of s.crawlers) if (Math.abs(k.x - sh.x) < sh.r + 16 && Math.abs(k.y - sh.y) < 50) hitFoe(s, k, 2);
    for (const h of s.shelters) if (Math.abs(h.x - sh.x) < sh.r + 20 && Math.abs(h.y - sh.y) < 70) hitShelter(s, h, 3);
  }
}

function stepShots(s, dt) {
  const c = s.craft;
  const hits = (sh, k, dx, up, down = 0) => Math.abs(sh.x - k.x) < dx && sh.y > k.y - up && sh.y < k.y + down;
  for (const sh of s.shots) {
    if (sh.gone) continue;
    sh.vy += sh.g * dt;
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
    sh.life -= dt;
    if (sh.life <= 0) { sh.gone = true; continue; }
    if (sh.y >= groundAt(s.level, sh.x)) { burst(s, sh); continue; }
    if (sh.foe) {
      if (!c.down && hits(sh, c, 36, 34, 2)) { damage(s, 1); sh.r = 0; burst(s, sh); }
      continue;
    }
    const crawler = s.crawlers.find((k) => !k.gone && hits(sh, k, 28, 30));
    const flier = [...s.skimmers, s.seeker].find((k) => k && !k.gone && hits(sh, k, 26, 16, 16));
    const shot = s.shots.find((k) => k.foe && !k.gone && k.kind !== 'rock' && hits(sh, k, 12, 10, 10));
    const shelter = s.shelters.find((h) => h.hp > 0 && hits(sh, h, 36, 42));
    const person = s.people.find((p) => !p.deck && !p.gone && hits(sh, p, 7, 18));
    if (!(crawler || flier || shot || shelter || person)) continue;
    if (sh.r) { burst(s, sh); continue; }
    sh.gone = true;
    if (crawler || flier) hitFoe(s, crawler || flier, 1);
    else if (shot) { shot.gone = true; emit(s, 'spark', shot.x, shot.y); }
    else if (shelter) hitShelter(s, shelter, 1);
    else losePerson(s, person);
  }
}

// Advances the game by dt seconds. Read s.events after each call; the next call clears them.
export function step(s, input, dt) {
  s.events.length = 0;
  if (s.over) return;
  s.t += dt;
  stepCraft(s, input, dt);
  stepPeople(s, dt);
  stepCrawlers(s, dt);
  stepFliers(s, dt);
  stepShots(s, dt);
  for (const list of ['people', 'crawlers', 'skimmers', 'shots']) s[list] = s[list].filter((o) => !o.gone);

  const settled = s.saved + s.lost === s.total && !s.people.length && (!s.craft.down || s.craft.down > 2);
  if (settled || (s.crafts === 0 && s.craft.down > 2)) {
    s.over = { passed: s.saved >= Math.ceil(s.total * PASS) };
  }
}
