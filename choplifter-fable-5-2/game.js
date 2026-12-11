const W = 960, H = 540, WORLD = 4200, CAP = 6, SKID = 14, HILL = 500;
const PAD = { x: 140, w: 200 };
// SURF[0] is the hospital hill; the rest are rooftops.
const SURF = [
  { x: 0, w: HILL, y: 330 },
  { x: 1100, w: 180, y: 380 },
  { x: 1900, w: 160, y: 410 },
  { x: 2700, w: 200, y: 350 },
  { x: 3500, w: 180, y: 395 },
];
const clamp = Phaser.Math.Clamp;

// ponytail: collision uses the helicopter's centre point only; upgrade to a box if edge clipping bothers anyone.
function touchdown(bottom, vy, surfY) {
  if (bottom < surfY) return 'air';
  return vy > 150 || bottom > surfY + 14 ? 'crash' : 'land'; // too fast, or flew into the side
}
console.assert(
  touchdown(100, 0, 200) === 'air' && touchdown(201, 50, 200) === 'land' &&
  touchdown(201, 200, 200) === 'crash' && touchdown(230, 0, 200) === 'crash',
  'touchdown self-check failed');

class Game extends Phaser.Scene {
  create() {
    this.g = this.add.graphics();
    this.hud = this.add.text(12, 10, '', { font: '16px monospace', color: '#fff' }).setScrollFactor(0);
    this.add.text(12, H - 24, 'Arrows: fly. Ease off before touchdown. Land on roofs to load, on the pad to unload. R: restart.',
      { font: '13px monospace', color: '#cfd8e3' }).setScrollFactor(0);
    this.msg = this.add.text(W / 2, H / 2 - 60, '', { font: '28px monospace', color: '#fff', align: 'center' })
      .setOrigin(0.5).setScrollFactor(0);
    this.keys = this.input.keyboard.createCursorKeys();
    this.input.keyboard.on('keydown-R', () => this.scene.restart());
    this.water = 460; this.lives = 3; this.over = false; this.t = 0; this.unload = 0; this.on = null;
    this.spawn();
    this.people = SURF.slice(1).flatMap(s =>
      [0, 1, 2, 3].map(j => ({ roof: s, x: s.x + 30 + j * (s.w - 60) / 3, state: 'wait' })));
    this.clouds = [900, 1500, 2300, 3100, 3800].map((x, i) =>
      ({ x, y: 90 + (i % 3) * 25, vx: i % 2 ? 35 : -35, timer: 2 + i, bolt: 0 }));
  }

  spawn() {
    this.h = { x: PAD.x + PAD.w / 2, y: SURF[0].y - SKID, vx: 0, vy: 0, face: 1, dead: 0 };
  }

  count(state) { return this.people.filter(p => p.state === state).length; }

  crash() {
    this.lives--; this.h.dead = 1.5; this.on = null;
    for (const p of this.people) if (p.state === 'aboard') p.state = 'lost';
  }

  update(_, ms) {
    const dt = Math.min(ms, 50) / 1000;
    this.t += dt;
    if (!this.over) {
      this.water -= 0.5 * dt;
      if (this.h.dead > 0) { if ((this.h.dead -= dt) <= 0 && this.lives > 0) this.spawn(); }
      else this.fly(dt);
      this.stepPeople(dt);
      this.stepClouds(dt);
      if (this.lives === 0 || this.count('wait') + this.count('aboard') === 0) {
        this.over = true;
        this.msg.setText(`${this.count('saved')} of ${this.people.length} rescued\nPress R to fly again`);
      }
    }
    this.hud.setText(`Helicopters ${this.lives}   Aboard ${this.count('aboard')}/${CAP}   ` +
      `Rescued ${this.count('saved')}   Lost ${this.count('lost')}   Waiting ${this.count('wait')}`);
    this.draw();
  }

  fly(dt) {
    const h = this.h, k = this.keys;
    const ax = k.right.isDown - k.left.isDown;
    if (ax) h.face = ax;
    h.vx = (h.vx + ax * 600 * dt) * (1 - 1.8 * dt);
    const target = k.up.isDown ? -220 : k.down.isDown ? 200 : 25; // sinks slowly when idle
    h.vy += (target - h.vy) * Math.min(1, 6 * dt);
    h.x = clamp(h.x + h.vx * dt, 30, WORLD - 30);
    h.y = Math.max(40, h.y + h.vy * dt);
    this.on = null;
    const s = SURF.find(s => h.x > s.x && h.x < s.x + s.w), bottom = h.y + SKID;
    const r = s ? touchdown(bottom, h.vy, s.y) : 'air';
    if (r === 'land') { h.y = s.y - SKID; h.vx = h.vy = 0; this.on = s; }
    if (r === 'crash' || (h.x > HILL && bottom > this.water)) this.crash();
  }

  stepPeople(dt) {
    const h = this.h;
    for (const p of this.people) {
      if (p.state !== 'wait') continue;
      if (this.water <= p.roof.y) { p.state = 'lost'; continue; }
      if (this.on !== p.roof || this.count('aboard') >= CAP) continue;
      const d = h.x - p.x;
      if (Math.abs(d) < 8) p.state = 'aboard'; else p.x += Math.sign(d) * 70 * dt;
    }
    const onPad = this.on === SURF[0] && h.x > PAD.x && h.x < PAD.x + PAD.w;
    if (onPad && (this.unload -= dt) <= 0) {
      const p = this.people.find(p => p.state === 'aboard');
      if (p) { p.state = 'saved'; this.unload = 0.35; }
    }
  }

  stepClouds(dt) {
    const h = this.h;
    for (const c of this.clouds) {
      c.x += c.vx * dt;
      if (c.x < 700 || c.x > WORLD - 100) c.vx *= -1;
      c.bolt -= dt;
      if ((c.timer -= dt) <= 0) {
        c.timer = 3 + Math.random() * 3; c.bolt = 0.15;
        if (h.dead <= 0 && Math.abs(h.x - c.x) < 30 && h.y > c.y) this.crash();
      }
    }
  }

  draw() {
    const g = this.g, h = this.h, hillY = SURF[0].y;
    g.clear();
    this.cameras.main.scrollX = clamp(h.x - W / 2, 0, WORLD - W);

    g.fillStyle(0x3f6b3a).fillRect(0, hillY, HILL, H - hillY);
    g.fillStyle(0xe8e8e8).fillRect(20, hillY - 70, 90, 70);
    g.fillStyle(0xdd3333).fillRect(58, hillY - 55, 14, 40).fillRect(45, hillY - 42, 40, 14);
    g.fillStyle(0x99a2ad).fillRect(PAD.x, hillY - 4, PAD.w, 4);

    for (const s of SURF.slice(1)) {
      g.fillStyle(0x8a6f5a).fillRect(s.x, s.y, s.w, H - s.y);
      g.fillStyle(0x5b4636).fillRect(s.x - 6, s.y, s.w + 12, 6);
    }
    g.fillStyle(0xffd24a);
    for (const p of this.people) if (p.state === 'wait')
      g.fillRect(p.x - 2, p.roof.y - 10, 4, 10).fillCircle(p.x, p.roof.y - 13, 3);

    g.fillStyle(0x2f6fa8, 0.8).fillRect(HILL, this.water, WORLD - HILL, H - this.water);

    for (const c of this.clouds) {
      g.fillStyle(c.timer < 1 ? 0xd8d2a0 : 0x59616d) // pale = about to strike
        .fillEllipse(c.x, c.y, 110, 40).fillEllipse(c.x - 22, c.y - 14, 60, 34).fillEllipse(c.x + 24, c.y - 10, 50, 28);
      if (c.bolt > 0) {
        g.lineStyle(3, 0xfff37a).beginPath().moveTo(c.x, c.y);
        for (let y = c.y + 40, i = 0; y < H; y += 40, i++) g.lineTo(c.x + (i % 2 ? 10 : -10), y);
        g.strokePath();
      }
    }

    if (h.dead > 0) { g.fillStyle(0xff9a3c, h.dead / 1.5).fillCircle(h.x, h.y, 20 + 30 * (1.5 - h.dead)); return; }
    const f = h.face, tx = f > 0 ? h.x - 46 : h.x + 16;
    g.fillStyle(0xe2572b).fillEllipse(h.x, h.y, 36, 20).fillRect(tx, h.y - 3, 30, 5)
      .fillRect(f > 0 ? tx : tx + 26, h.y - 12, 4, 10);
    g.fillStyle(0xbfe6ff).fillEllipse(h.x + f * 9, h.y - 2, 12, 9);
    const r = 6 + 28 * Math.abs(Math.sin(this.t * 30));
    g.lineStyle(2, 0x111111)
      .lineBetween(h.x - 14, h.y + SKID, h.x + 14, h.y + SKID)
      .lineBetween(h.x - 8, h.y + 8, h.x - 8, h.y + SKID).lineBetween(h.x + 8, h.y + 8, h.x + 8, h.y + SKID)
      .lineBetween(h.x, h.y - 10, h.x, h.y - 13).lineBetween(h.x - r, h.y - 13, h.x + r, h.y - 13);
  }
}

window.game = new Phaser.Game({
  type: Phaser.AUTO, width: W, height: H, backgroundColor: '#27313d', scene: Game,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
});
