// All artwork is drawn here with canvas 2D at S pixels per world unit.
import { DECK, SEA } from './levels.js';
import { groundAt } from './sim.js';

export const S = 2;
export const CHUNK = 480;
const TAU = Math.PI * 2;

function canvas(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, w * S, h * S);
  const g = texture.getContext();
  g.scale(S, S);
  g.lineCap = g.lineJoin = 'round';
  draw(g);
  texture.refresh();
}

const poly = (g, pts, fill, stroke, width = 1.5) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
};
const box = (g, x, y, w, h, r, fill) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
};
const disc = (g, x, y, r, fill) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fillStyle = fill;
  g.fill();
};
const line = (g, pts, color, width) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
};
const glow = (g, x, y, r, color) => {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};

export function makeSprites(scene) {
  // The Heron: a ducted-fan rescue craft, nose to the right.
  canvas(scene, 'heron', 100, 50, (g) => {
    line(g, [[34, 40], [30, 48]], '#2a3b45', 2.5);
    line(g, [[66, 40], [70, 48]], '#2a3b45', 2.5);
    line(g, [[24, 48], [37, 48]], '#5b7480', 3);
    line(g, [[63, 48], [76, 48]], '#5b7480', 3);
    poly(g, [[8, 10], [16, 8], [28, 24], [22, 30]], '#e4572e'); // tail fin
    g.beginPath(); // hull
    g.moveTo(16, 27);
    g.bezierCurveTo(28, 17, 58, 14, 74, 18);
    g.bezierCurveTo(88, 21, 95, 29, 93, 34);
    g.bezierCurveTo(88, 42, 40, 44, 28, 38);
    g.closePath();
    const hull = g.createLinearGradient(0, 15, 0, 43);
    hull.addColorStop(0, '#fff6e2');
    hull.addColorStop(0.55, '#ecd9b4');
    hull.addColorStop(1, '#a98f6c');
    g.fillStyle = hull;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#e4572e';
    g.fillRect(14, 32, 84, 4);
    g.restore();
    g.beginPath(); // canopy
    g.moveTo(70, 18);
    g.bezierCurveTo(86, 20, 93, 28, 92, 31);
    g.lineTo(74, 31);
    g.closePath();
    g.fillStyle = '#17566b';
    g.fill();
    line(g, [[76, 21], [86, 25]], '#9fe3e8', 1.8);
    box(g, 43, 21, 17, 19, 3, '#3c4d55'); // door
    box(g, 46, 24, 11, 8, 2, '#ffd98a');
    for (const x of [24, 66]) { // fan ducts
      box(g, x - 2, 12, 5, 9, 1, '#5b7480');
      box(g, x - 14, 5, 30, 9, 4, '#33464f');
      box(g, x - 14, 5, 30, 3, 1.5, '#7f99a3');
    }
  });
  canvas(scene, 'fan', 40, 6, (g) => {
    g.fillStyle = 'rgba(220,245,250,0.75)';
    g.beginPath();
    g.ellipse(20, 3, 19, 2, 0, 0, TAU);
    g.fill();
  });

  // Station crew in hooded heat suits.
  const person = (arms, legs) => (g) => {
    line(g, [[8, 14], [8 - legs, 21]], '#2c3a40', 2.4);
    line(g, [[8, 14], [8 + legs, 21]], '#2c3a40', 2.4);
    line(g, [[8, 9], [3, 9 + arms[0]]], '#f2b53c', 2.2);
    line(g, [[8, 9], [13, 9 + arms[1]]], '#f2b53c', 2.2);
    box(g, 5, 7, 6, 8, 2, '#f7c548');
    g.fillStyle = '#fff3c9';
    g.fillRect(5, 11, 6, 1.4);
    disc(g, 8, 4.4, 3.4, '#f7c548');
    box(g, 6, 3.4, 4.6, 2.4, 1, '#1d3b46');
  };
  canvas(scene, 'crew0', 16, 22, person([4, 4], 1.6));
  canvas(scene, 'crew1', 16, 22, person([1, 4], 4));
  canvas(scene, 'crew2', 16, 22, person([4, 1], 1));
  canvas(scene, 'crew3', 16, 22, person([4, -7], 1.8));

  const shelter = (open) => (g) => {
    g.beginPath();
    g.moveTo(8, 48);
    g.bezierCurveTo(10, 8, 86, 8, 88, 48);
    g.closePath();
    const shell = g.createLinearGradient(0, 14, 0, 48);
    shell.addColorStop(0, '#d7e3df');
    shell.addColorStop(1, '#6d8587');
    g.fillStyle = shell;
    g.fill();
    line(g, [[30, 21], [27, 48]], '#4e6467', 1.5);
    line(g, [[66, 21], [69, 48]], '#4e6467', 1.5);
    box(g, 37, 24, 22, 24, 3, '#2f3f42');
    line(g, [[76, 26], [76, 6]], '#8ea3a5', 1.5);
    disc(g, 76, 6, 2.4, open ? '#7dffb0' : '#ff5b3a');
    if (open) {
      box(g, 40, 27, 16, 21, 2, '#ffd98a');
      poly(g, [[4, 48], [12, 40], [22, 48]], '#2b2326');
      poly(g, [[72, 48], [84, 41], [94, 48]], '#2b2326');
      return;
    }
    // Cooled lava crust over the door
    poly(g, [[20, 48], [24, 32], [34, 20], [47, 15], [62, 21], [72, 33], [76, 48]], '#2b2326', '#151012', 1);
    line(g, [[30, 44], [38, 32], [46, 36], [54, 24]], '#ff7a35', 1.8);
    line(g, [[46, 36], [56, 40], [66, 36]], '#ff7a35', 1.4);
  };
  canvas(scene, 'sealed', 96, 48, shelter(false));
  canvas(scene, 'opened', 96, 48, shelter(true));

  // Crawler: a runaway drilling rig on four legs.
  for (const f of [0, 1]) {
    canvas(scene, `crawler${f}`, 68, 34, (g) => {
      const a = f ? 4 : -2;
      for (const [x, d] of [[16, a], [27, -a], [41, a], [52, -a]]) {
        line(g, [[x, 18], [x + d - 5, 25], [x + d, 33]], '#6b4a7a', 3);
      }
      poly(g, [[8, 20], [14, 10], [54, 10], [60, 20], [52, 25], [16, 25]], '#432b57', '#8a62a0', 1.4);
      box(g, 24, 4, 20, 9, 4, '#5d3f73');
      disc(g, 34, 17, 3.6, '#ffce4a');
      disc(g, 34, 17, 1.6, '#7a1f10');
    });
  }
  canvas(scene, 'barrel', 26, 8, (g) => {
    box(g, 0, 1.5, 22, 5, 1.5, '#8a62a0');
    box(g, 19, 0.5, 6, 7, 1.5, '#c59ad6');
  });

  canvas(scene, 'skimmer', 68, 26, (g) => { // flying wing, nose to the right
    glow(g, 9, 14, 9, 'rgba(120,255,214,0.9)');
    poly(g, [[66, 14], [44, 9], [18, 1], [24, 11], [10, 14], [24, 17], [18, 25], [44, 19]], '#2a5b57', '#7de0c4', 1.3);
    box(g, 42, 11.5, 11, 4, 2, '#d8fff2');
  });

  canvas(scene, 'seeker', 48, 48, (g) => {
    glow(g, 24, 24, 24, 'rgba(255,60,120,0.55)');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      line(g, [[24 + Math.cos(a) * 8, 24 + Math.sin(a) * 8], [24 + Math.cos(a) * 15, 24 + Math.sin(a) * 15]], '#ff9ab8', 2);
    }
    disc(g, 24, 24, 9.5, '#5a1230');
    disc(g, 24, 24, 4.5, '#ffd0dd');
  });

  const orb = (r, core, halo) => (g) => { glow(g, 12, 12, 12, halo); disc(g, 12, 12, r, core); };
  canvas(scene, 'slug', 24, 24, orb(4, '#ffe08a', 'rgba(255,150,40,0.7)'));
  canvas(scene, 'bomb', 24, 24, orb(5, '#d8fff2', 'rgba(90,255,200,0.6)'));
  canvas(scene, 'charge', 24, 24, orb(4.5, '#fff6e2', 'rgba(228,87,46,0.6)'));
  canvas(scene, 'bolt', 18, 4, (g) => box(g, 0, 0.5, 18, 3, 1.5, '#fff2b0'));
  canvas(scene, 'dart', 30, 8, (g) => { box(g, 0, 2.5, 18, 3, 1.5, 'rgba(125,224,196,0.6)'); box(g, 14, 1, 15, 6, 3, '#eafff8'); });
  canvas(scene, 'rock', 40, 40, (g) => {
    glow(g, 20, 20, 20, 'rgba(255,110,30,0.7)');
    poly(g, [[10, 18], [16, 9], [27, 10], [32, 20], [26, 31], [14, 29]], '#3a2320', '#ff8a3d', 2);
  });
  canvas(scene, 'dot', 16, 16, (g) => glow(g, 8, 8, 8, '#ffffff'));
  canvas(scene, 'puff', 32, 32, (g) => glow(g, 16, 16, 16, 'rgba(255,255,255,0.55)'));
  canvas(scene, 'chip', 6, 6, (g) => poly(g, [[0, 2], [4, 0], [6, 4], [2, 6]], '#ffffff'));

  // The Tern: the rescue ship. Its deck lines up with DECK in levels.js.
  canvas(scene, 'tern', 470, 160, (g) => {
    const d = 82; // deck height inside this texture
    poly(g, [[10, d], [462, d], [436, 158], [44, 158]], '#1f4654');
    poly(g, [[34, 134], [448, 134], [436, 158], [44, 158]], '#e4572e');
    g.fillStyle = '#fff6e2';
    g.fillRect(8, d, 456, 7);
    box(g, 26, 34, 108, 48, 6, '#ecd9b4');
    box(g, 42, 12, 66, 26, 5, '#fff6e2');
    for (let x = 48; x < 100; x += 14) box(g, x, 18, 10, 8, 2, '#17566b');
    for (let x = 36; x < 104; x += 16) disc(g, x + 5, 52, 4, '#ffd98a');
    box(g, 114, 48, 16, 34, 2, '#3c4d55');
    line(g, [[76, 12], [76, 0]], '#8ea3a5', 2);
    for (const x of [160, 440]) { box(g, x - 3, d - 6, 6, 6, 1, '#7dffb0'); }
    g.setLineDash([12, 8]);
    line(g, [[190, d + 3.5], [410, d + 3.5]], '#e4572e', 3);
    g.setLineDash([]);
    g.fillStyle = '#ecd9b4';
    g.font = '700 26px "Avenir Next", "Trebuchet MS", sans-serif';
    g.fillText('TERN', 214, 122);
  });

  canvas(scene, 'sea', 240, 64, (g) => {
    const w = g.createLinearGradient(0, 0, 0, 64);
    w.addColorStop(0, '#2f7383');
    w.addColorStop(1, '#0d2a38');
    g.fillStyle = w;
    g.beginPath();
    g.moveTo(0, 64);
    for (let x = 0; x <= 240; x += 4) g.lineTo(x, 5 + Math.sin((x / 80) * TAU) * 2.5);
    g.lineTo(240, 64);
    g.fill();
    for (let i = 0; i < 9; i++) line(g, [[12 + i * 25, 17 + (i % 3) * 12], [24 + i * 25, 17 + (i % 3) * 12]], 'rgba(200,240,240,0.25)', 1.5);
  });
}

// Ridge outlines use whole periods, so the parallax textures tile without a seam.
const ridge = (x, w, seed, amp) => {
  const u = (x / w) * TAU;
  return amp * (Math.sin(u * 2 + seed) * 0.5 + Math.sin(u * 5 + seed * 2.3) * 0.3 + Math.sin(u * 11 + seed * 4.1) * 0.14 + Math.sin(u * 23 + seed) * 0.06);
};

export function makeLevelArt(scene, level) {
  const c = level.colors;
  canvas(scene, 'sky', 960, 540, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 460);
    c.sky.forEach((color, i) => sky.addColorStop(i / (c.sky.length - 1), color));
    g.fillStyle = sky;
    g.fillRect(0, 0, 960, 540);
    for (let i = 0; i < 6; i++) { // ash bands
      g.fillStyle = 'rgba(20,14,24,0.10)';
      g.beginPath();
      g.ellipse(120 + i * 170, 110 + ((i * 53) % 130), 260, 12 + (i % 3) * 7, 0, 0, TAU);
      g.fill();
    }
  });
  canvas(scene, 'volcano', 620, 430, (g) => {
    g.translate(0, 100); // headroom for the glow
    glow(g, 310, 60, 150, 'rgba(255,110,40,0.55)');
    poly(g, [[0, 330], [120, 250], [215, 150], [268, 62], [292, 70], [318, 64], [350, 60], [410, 156], [500, 245], [620, 330]], c.far);
    line(g, [[300, 70], [306, 110], [292, 150], [312, 200], [300, 240]], 'rgba(255,130,50,0.85)', 4);
    line(g, [[330, 66], [342, 106], [364, 140], [370, 176]], 'rgba(255,130,50,0.6)', 3);
  });
  for (const [key, base, amp, seed] of [['far', 120, 60, 1.4], ['mid', 110, 46, 4.2]]) {
    canvas(scene, key, 1440, 260, (g) => {
      const pts = [[0, 260]];
      for (let x = 0; x <= 1440; x += 6) pts.push([x, base - ridge(x, 1440, seed, amp)]);
      poly(g, [...pts, [1440, 260]], c[key]);
    });
  }

  const from = level.ground[0][0];
  for (let i = 0; i * CHUNK < level.width; i++) {
    const x0 = i * CHUNK;
    canvas(scene, `ground${i}`, CHUNK, 280, (g) => { // covers y 260 to 540
      g.translate(-x0, -260);
      const top = [];
      for (let x = Math.max(x0 - 12, from - 40); x <= x0 + CHUNK + 12; x += 4) {
        top.push([x, x < from ? SEA + (from - x) * 1.6 : groundAt(level, x)]);
      }
      if (!top.length) return;
      const body = [...top, [top[top.length - 1][0], 560], [top[0][0], 560]];
      const rock = g.createLinearGradient(0, 300, 0, 540);
      rock.addColorStop(0, c.mid);
      rock.addColorStop(0.55, c.rock);
      rock.addColorStop(1, '#0a0a10');
      poly(g, body, rock);
      g.save();
      g.beginPath();
      body.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.clip();
      for (let k = 1; k < 5; k++) line(g, top.map(([x, y]) => [x, y + k * 24 + Math.sin(x / 47 + k) * 5]), 'rgba(255,255,255,0.045)', 3);
      for (const [a, b] of level.lava) {
        const y = groundAt(level, (a + b) / 2);
        const hot = g.createLinearGradient(0, y - 2, 0, y + 40);
        hot.addColorStop(0, '#fff0a0');
        hot.addColorStop(0.2, '#ff9a2e');
        hot.addColorStop(1, '#8a1c10');
        g.fillStyle = hot;
        g.beginPath();
        g.moveTo(a, groundAt(level, a) - 2);
        g.lineTo(b, groundAt(level, b) - 2);
        g.quadraticCurveTo((a + b) / 2, y + 78, a, groundAt(level, a) - 2);
        g.fill();
      }
      g.restore();
      const dry = top.filter(([x]) => x >= from);
      for (let n = 1; n < dry.length; n++) {
        const x = dry[n][0];
        if (!level.lava.some(([a, b]) => x > a && x <= b)) line(g, [dry[n - 1], dry[n]], c.rim, 3);
      }
    });
  }
}
