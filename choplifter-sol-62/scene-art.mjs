import { BASE, GROUND, PAD_RADIUS, PICKUP_RADIUS, WIDTH } from './mission.mjs';

export const VIEW_WIDTH = 900;
export const VIEW_HEIGHT = 450;
const G = GROUND;

function polygon(graphics, color, points) {
  graphics.fillStyle(color).beginPath().moveTo(...points[0]);
  for (const point of points.slice(1)) graphics.lineTo(...point);
  graphics.closePath().fillPath();
}

function label(scene, x, y, message, color) {
  scene.add.text(x, y, message, {
    fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color,
    backgroundColor: '#15252d', padding: { x: 6, y: 4 },
  }).setOrigin(0.5, 1);
}

function clearing(graphics, x, radius, color) {
  graphics.fillStyle(0x2e4245).fillRect(x - radius, G + 2, radius * 2, 5);
  graphics.fillStyle(color).fillRect(x - radius, G + 1, 5, 3).fillRect(x + radius - 5, G + 1, 5, 3);
  for (let offset = -radius + 13; offset < radius - 5; offset += 12) {
    graphics.fillStyle(color, 0.62).fillRect(x + offset, G + 2, 5, 1);
  }
}

export function drawTerrain(scene, sites) {
  const g = scene.add.graphics();
  g.fillStyle(0x23363e).fillRect(0, G, WIDTH, 53);
  g.fillStyle(0x364c50).fillRect(0, G, WIDTH, 2);
  g.fillStyle(0x1b2b34).fillRect(0, G + 16, WIDTH, 40);
  g.fillStyle(0x182730).fillRect(0, G + 35, WIDTH, 20);
  for (let x = 3; x < WIDTH; x += 17) {
    const seed = (x * 173) % 139;
    const y = G + 8 + seed % 39;
    g.fillStyle(seed % 2 ? 0x30414a : 0x344751, 0.52).fillRect(x, y, 3 + seed % 11, 2);
  }
  for (let x = 22; x < WIDTH; x += 29) {
    if (Math.abs(x - BASE) < 175 || sites.some((site) => Math.abs(x - site.x) < 148)) continue;
    const h = 16 + (x * 53) % 39;
    polygon(g, x % 3 ? 0x1a3036 : 0x21373d, [
      [x, G - h], [x + 5, G - h * 0.62], [x + 3, G - h * 0.62],
      [x + 10, G - h * 0.25], [x + 7, G - h * 0.25], [x + 13, G],
      [x - 13, G], [x - 7, G - h * 0.25], [x - 10, G - h * 0.25],
    ]);
  }

  const station = BASE - 142;
  g.fillStyle(0x59716c).fillRect(station, G - 32, 79, 32);
  polygon(g, 0x9c9e8a, [[station - 7, G - 31], [station + 3, G - 42], [station + 77, G - 42], [station + 85, G - 31]]);
  g.fillStyle(0xa7ba9b).fillRect(station + 3, G - 40, 73, 2);
  g.fillStyle(0x293c3f).fillRect(station + 54, G - 22, 16, 22);
  g.fillStyle(0xe6bb79).fillRect(station + 8, G - 23, 11, 9).fillRect(station + 24, G - 23, 11, 9);
  g.fillStyle(0xbdebcb).fillRect(station + 39, G - 26, 4, 14).fillRect(station + 34, G - 21, 14, 4);
  clearing(g, BASE, PAD_RADIUS, 0xbdebcb);
  label(scene, BASE, G - 53, '+  BASE', '#bdebcb');

  for (const site of sites) {
    const x = site.x + 71;
    g.fillStyle(0x576067).fillRect(x - 35, G - 28, 70, 28);
    polygon(g, 0x7e8883, [[x - 42, G - 28], [x - 28, G - 40], [x + 26, G - 40], [x + 41, G - 28]]);
    g.fillStyle(0x212b35).fillRect(x - 14, G - 21, 18, 21);
    g.fillStyle(0xebbe81).fillRect(x + 12, G - 21, 13, 8);
    g.fillStyle(0x627b7e).fillRect(x + 30, G - 53, 2, 14).fillRect(x + 24, G - 49, 13, 2);
    clearing(g, site.x, PICKUP_RADIUS, 0xe1b477);
    label(scene, site.x, G - 52, `SHELTER ${site.label}`, '#ffd39a');
  }
}

export function drawHeli(g, h, phase, scale = 1) {
  g.clear().setPosition(h.x, h.y).setRotation(h.landed ? 0 : Math.max(-0.12, Math.min(0.12, h.vx / 2100)));
  g.setScale(h.front ? scale : h.face * scale, scale);
  const blade = [29, 23, 15, 33][Math.floor(phase * 25) % 4];
  g.fillStyle(0x091620).fillRect(-19, -3, 35, 3);
  g.fillStyle(0xd7d0ad).fillRect(-18, -4, 34, 2).fillRect(-11, -9, 2, 5).fillRect(9, -9, 2, 5);
  if (h.front) {
    g.fillStyle(0x253a3e).fillRect(-18, -21, 36, 9);
    g.fillStyle(0xedb879).fillRect(-14, -23, 28, 13).fillRect(-10, -26, 20, 4);
    g.fillStyle(0x284958).fillRect(-10, -22, 20, 8);
    g.fillStyle(0x9bd0c6).fillRect(-9, -21, 8, 2).fillRect(2, -21, 7, 2);
    g.fillStyle(0x2c4653).fillRect(-1, -22, 2, 8);
    g.fillStyle(0xffe4a6).fillRect(-3, -12, 6, 3);
  } else {
    polygon(g, 0x213740, [[-34, -24], [-15, -20], [-10, -26], [10, -26], [19, -22], [24, -13], [15, -8], [-10, -8], [-18, -13], [-34, -17]]);
    polygon(g, 0xf0bd80, [[-34, -22], [-14, -18], [-10, -24], [9, -24], [17, -21], [22, -14], [14, -10], [-10, -10], [-16, -14], [-34, -18]]);
    g.fillStyle(0xf7d5a0).fillRect(-7, -24, 15, 2);
    polygon(g, 0x294956, [[7, -22], [14, -21], [19, -15], [6, -15]]);
    g.fillStyle(0x8fc3bc).fillRect(8, -21, 6, 2);
    g.fillStyle(0x445a58).fillRect(-7, -21, 10, 8);
    g.fillStyle(0xdcc297).fillRect(-6, -20, 7, 5);
    g.fillStyle(0x476159).fillRect(-3, -20, 2, 5).fillRect(-5, -18, 6, 1);
    g.fillStyle(0xc69060).fillRect(-35, -29, 4, 12);
    g.fillStyle(0xa7b8ad, 0.75).fillRect(-39, -23, 12, 1).fillRect(-34, -28, 1, 11);
    g.fillStyle(0xffe7a8).fillRect(19, -13, 3, 2);
  }
  g.fillStyle(0xc3c2ae).fillRect(-2, -30, 4, 5);
  g.fillStyle(0x9db3ae, 0.45).fillRect(-34, -32, 68, 3);
  g.fillStyle(0xf0e3c2, 0.85).fillRect(-blade, -31, blade * 2, 1);
}

export function drawTraffic(g, mission) {
  g.clear();
  for (const site of mission.sites) {
    if (!site.opened) continue;
    for (const person of site.people) {
      const x = Math.round(person.x);
      const gait = Math.floor(mission.clock * 13 + x) % 2;
      g.fillStyle(0x231f24).fillRect(x - 3, G - 11, 7, 11);
      g.fillStyle(0xffddb3).fillRect(x - 1, G - 11, 3, 3);
      g.fillStyle(0xeac588).fillRect(x - 2, G - 8, 5, 4);
      g.fillStyle(0xf1e3c0).fillRect(x - 2 + gait, G - 4, 2, 3).fillRect(x + 1 + gait, G - 4, 2, 2 + gait);
    }
  }
  for (const hazard of mission.hazards) {
    const { x, y } = hazard;
    if (hazard.disabled) continue;
    g.fillStyle(0xf4a072);
    if (hazard.kind === 'drone') {
      g.fillRect(x - 13, y - 4, 26, 3).fillRect(x - 8, y - 1, 16, 7);
      g.fillStyle(0x3e414b).fillRect(x - 6, y + 1, 12, 7);
      g.fillStyle(0xffdd95).fillRect(x - 2, y + 2, 4, 3);
    } else {
      g.fillStyle(0x814f48).fillRect(x - 14, y + 7, 28, 5);
      g.fillStyle(0xbd7a58).fillRect(x - 7, y - 4, 14, 12).fillRect(x - 16, y - 1, 12, 3);
      g.fillStyle(0xffc984).fillRect(x - 3, y - 4, 6, 3);
    }
  }
  for (const shot of mission.shots) {
    const color = shot.enemy ? 0xffa46d : 0xc2f7cd;
    g.fillStyle(color, 0.3).fillCircle(shot.x, shot.y, shot.enemy ? 6 : 8);
    g.fillStyle(color).fillCircle(shot.x, shot.y, shot.enemy ? 2.5 : 3);
  }
  for (const effect of mission.effects) {
    const color = effect.enemy ? 0xff9b70 : 0xc2f7cd;
    const radius = 7 + (0.43 - effect.age) * 70;
    g.lineStyle(2, color, effect.age * 2).strokeCircle(effect.x, effect.y, radius);
  }
}
