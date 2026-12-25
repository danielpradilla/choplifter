import Phaser from 'phaser';
import { LEVELS, SEA } from './levels.js';
import { createGame, step, groundAt, docked, SEATS, HULL, PASS } from './sim.js';
import { S, CHUNK, makeSprites, makeLevelArt } from './art.js';
import { initSound, play, setEngine, toggleMute } from './sound.js';

const W = 960;
const H = 540;
const DT = 1 / 60;
const FONT = '"Avenir Next", "Trebuchet MS", "Segoe UI", sans-serif';
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The canvas is S times larger than the 960x540 view the game is laid out in.
const setupCamera = (scene) => scene.cameras.main.setOrigin(0, 0).setZoom(S);
const image = (scene, x, y, key) => scene.add.image(x, y, key).setScale(1 / S);
const label = (scene, x, y, text, size, color = '#fff6e2', weight = '600') =>
  scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: weight, color, resolution: S, align: 'center', lineSpacing: 5 }).setScrollFactor(0);

function backdrop(scene, level) {
  makeLevelArt(scene, level);
  image(scene, 0, 0, 'sky').setOrigin(0).setScrollFactor(0);
  const volcano = image(scene, 640, 30, 'volcano').setOrigin(0.5, 0).setScrollFactor(0);
  const smoke = scene.add.particles(0, 0, 'puff', {
    x: { min: -22, max: 22 }, speedY: { min: -26, max: -12 }, speedX: { min: 6, max: 24 }, lifespan: 7000,
    scale: { start: 0.7, end: 4 }, alpha: { start: 0.34, end: 0 }, frequency: 260, tint: 0x2a2230, advance: 7000,
  }).setScrollFactor(0);
  const strip = (y, key) => scene.add.tileSprite(0, y, W * S, 260 * S, key).setOrigin(0).setScale(1 / S).setScrollFactor(0);
  const far = strip(265, 'far');
  const mid = strip(320, 'mid');
  const scroll = (x) => {
    volcano.x = 640 - x * 0.05;
    smoke.setPosition(volcano.x, 196);
    far.tilePositionX = x * 0.16 * S;
    mid.tilePositionX = x * 0.38 * S;
  };
  scroll(0);
  return scroll;
}

export class Title extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    setupCamera(this);
    makeSprites(this);
    this.scroll = backdrop(this, LEVELS[0]);
    this.add.rectangle(0, 0, W, H, 0x0a0a10, 0.42).setOrigin(0).setScrollFactor(0);

    label(this, W / 2, 96, 'CINDER RUN', 76, '#fff6e2', '800').setOrigin(0.5);
    label(this, W / 2, 158, 'The Orrin islands are erupting and the station crews are sealed in their shelters.\nFly the Heron out, open the shelters and bring the crews back to the Tern.', 17, '#ecd9b4', '500').setOrigin(0.5);
    this.craft = image(this, W / 2, 246, 'heron').setScale(1.5 / S);

    const rows = [
      ['Arrows or WASD', 'Fly. The craft drifts, so brake early.'],
      ['Space or J', 'Fire the gun. Holding it locks the direction you face.'],
      ['X or K', 'Drop a charge while flying.'],
      ['Down', 'Land on flat ground. Crews run to a landed craft.'],
      ['P / M / Esc', 'Pause / mute / return to this screen'],
    ];
    rows.forEach(([key, text], i) => {
      label(this, 392, 318 + i * 25, key, 15, '#ffd98a', '700').setOrigin(1, 0);
      label(this, 412, 318 + i * 25, text, 15).setOrigin(0, 0);
    });
    label(this, W / 2, 482, 'Press Enter to start, or 1, 2 or 3 to choose an island', 19, '#7dffb0', '700').setOrigin(0.5);

    const start = (level) => {
      initSound(this.sound.context);
      this.scene.start('Play', { level });
    };
    this.input.keyboard.on('keydown-ENTER', () => start(0));
    ['ONE', 'TWO', 'THREE'].forEach((key, i) => this.input.keyboard.on(`keydown-${key}`, () => start(i)));
    this.input.on('pointerdown', () => start(0));
  }

  update(time) {
    if (calm) return;
    this.scroll(time * 0.03);
    this.craft.setPosition(W / 2, 246 + Math.sin(time / 600) * 5).setRotation(Math.sin(time / 900) * 0.05);
  }
}

export class Play extends Phaser.Scene {
  constructor() { super('Play'); }

  create({ level }) {
    this.index = level;
    this.level = LEVELS[level];
    this.sim = createGame(this.level);
    this.views = new Map();
    this.clock = 0;
    this.paused = false;
    this.ended = false;
    this.camX = 0;
    this.hinted = new Set();

    setupCamera(this);
    this.scroll = backdrop(this, this.level);
    this.buildWorld();
    this.buildEffects();
    this.buildHud();

    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard.addKeys({
      left: K.LEFT, right: K.RIGHT, up: K.UP, down: K.DOWN, a: K.A, d: K.D, w: K.W, s: K.S,
      gun: K.SPACE, gun2: K.J, charge: K.X, charge2: K.K,
    });
    const on = (key, fn) => this.input.keyboard.on(`keydown-${key}`, fn);
    on('P', () => this.setPaused(!this.paused));
    on('M', () => this.say(toggleMute() ? 'Sound off' : 'Sound on'));
    on('ESC', () => this.scene.start('Title'));
    on('ENTER', () => { if (this.ended) this.next(); });
    const blur = () => { if (!this.ended) this.setPaused(true); };
    this.game.events.on('blur', blur);
    this.events.once('shutdown', () => {
      this.game.events.off('blur', blur);
      setEngine(null);
    });

    this.say(`${this.level.name}\n${this.level.brief}`, 4200);
  }

  buildWorld() {
    image(this, 72, 342, 'tern').setOrigin(0, 0).setX(10);
    this.sea = this.add.tileSprite(-20, SEA - 8, (this.level.ground[0][0] + 80) * S, 64 * S, 'sea').setOrigin(0).setScale(1 / S);
    for (let i = 0; i * CHUNK < this.level.width; i++) image(this, i * CHUNK, 260, `ground${i}`).setOrigin(0);
    this.shelterViews = this.sim.shelters.map((h) => image(this, h.x, h.y + 2, 'sealed').setOrigin(0.5, 1));
    for (const [a, b] of this.level.lava) {
      const y = groundAt(this.level, (a + b) / 2);
      const heat = this.add.image((a + b) / 2, y, 'puff').setTint(0xff7a28).setBlendMode('ADD').setDisplaySize((b - a) * 1.7, 120);
      if (!calm) this.tweens.add({ targets: heat, alpha: 0.55, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const fans = [-26, 16].map((x) => image(this, x, -19, 'fan'));
    this.fans = fans;
    this.craft = this.add.container(0, 0, [image(this, 0, 0, 'heron'), ...fans]).setDepth(5);
    this.turn = 1;
  }

  buildEffects() {
    const burst = (key, config) => this.add.particles(0, 0, key, { emitting: false, ...config }).setDepth(7);
    const k = 1 / S;
    this.fire = burst('dot', { speed: { min: 30, max: 230 }, lifespan: { min: 250, max: 650 }, scale: { start: 2.6 * k, end: 0 }, color: [0xffffff, 0xffd040, 0xff6020, 0x401818], blendMode: 'ADD' });
    this.sparks = burst('dot', { speed: { min: 60, max: 190 }, lifespan: 220, scale: { start: 0.8 * k, end: 0 }, tint: 0xffe9a0, blendMode: 'ADD' });
    this.chips = burst('chip', { speed: { min: 90, max: 300 }, angle: { min: 200, max: 340 }, gravityY: 520, lifespan: 1000, rotate: { start: 0, end: 540 }, scale: { start: 1.5 * k, end: 0.6 * k }, tint: [0x5b4a52, 0xecd9b4, 0xe4572e] });
    this.dust = burst('puff', { speedX: { min: -130, max: 130 }, speedY: { min: -26, max: 4 }, lifespan: 600, scale: { start: 0.7 * k, end: 2 * k }, alpha: { start: 0.4, end: 0 }, tint: 0xb9a89a });
    this.smoke = burst('puff', { speedY: { min: -60, max: -25 }, speedX: { min: -14, max: 14 }, lifespan: 1100, scale: { start: 0.6 * k, end: 2.6 * k }, alpha: { start: 0.5, end: 0 }, tint: 0x2a2428 });
    if (!calm) {
      this.add.particles(0, 0, 'dot', { // drifting embers
        x: { min: 0, max: W + 200 }, y: -10, speedY: { min: 18, max: 48 }, speedX: { min: -34, max: -8 }, lifespan: 13000,
        scale: { min: 0.15 * k, max: 0.5 * k }, alpha: { start: 0.7, end: 0.1 }, tint: [0xffb070, 0xd8c8c0], frequency: 170, advance: 13000,
      }).setScrollFactor(0).setDepth(6);
    }
  }

  buildHud() {
    const fixed = (o) => o.setScrollFactor(0).setDepth(20);
    fixed(this.add.rectangle(0, 0, W, 50, 0x0a0a10, 0.62).setOrigin(0));
    this.hud = fixed(this.add.graphics());
    this.crewText = fixed(label(this, W - 18, 8, '', 15, '#fff6e2', '700').setOrigin(1, 0));
    this.needText = fixed(label(this, W - 18, 28, '', 12, '#b9c7c9', '500').setOrigin(1, 0));
    fixed(label(this, 18, 8, 'HULL', 11, '#b9c7c9', '700'));
    fixed(label(this, 18, 28, 'CRAFT', 11, '#b9c7c9', '700'));
    fixed(label(this, 142, 8, 'SEATS', 11, '#b9c7c9', '700'));
    this.dangerText = fixed(label(this, 142, 28, '', 11, '#b9c7c9', '700'));
    this.message = fixed(label(this, W / 2, 92, '', 20, '#fff6e2', '700').setOrigin(0.5, 0).setShadow(0, 2, '#0a0a10', 6, false, true));
    this.warning = fixed(label(this, 0, 0, '', 30, '#7de0c4', '800').setOrigin(0.5).setVisible(false));
    this.shade = fixed(this.add.rectangle(0, 0, W, H, 0x0a0a10, 0.66).setOrigin(0).setVisible(false));
    this.panel = fixed(label(this, W / 2, H / 2, '', 26, '#fff6e2', '700').setOrigin(0.5).setVisible(false)).setDepth(21);
  }

  say(text, time = 2200) {
    this.message.setText(text);
    this.messageTimer?.remove();
    this.messageTimer = this.time.delayedCall(time, () => this.message.setText(''));
  }

  hint(id, text) {
    if (this.hinted.has(id)) return;
    this.hinted.add(id);
    this.say(text, 3800);
  }

  setPaused(on) {
    if (this.ended) return;
    this.paused = on;
    this.shade.setVisible(on);
    this.panel.setVisible(on).setText('Paused\nPress P to continue');
    if (on) setEngine(null);
  }

  next() {
    const passed = this.sim.over.passed;
    if (passed && this.index === LEVELS.length - 1) this.scene.start('Title');
    else this.scene.restart({ level: this.index + (passed ? 1 : 0) });
  }

  update(time, delta) {
    if (this.paused) return;
    const k = this.keys;
    const held = (...list) => list.some((key) => key.isDown);
    const input = {
      x: held(k.right, k.d) - held(k.left, k.a),
      y: held(k.down, k.s) - held(k.up, k.w),
      fire: held(k.gun, k.gun2),
      charge: held(k.charge, k.charge2),
    };
    this.clock = Math.min(this.clock + delta / 1000, 0.1);
    while (this.clock >= DT) {
      this.clock -= DT;
      step(this.sim, input, DT);
      for (const e of this.sim.events) this.react(e);
    }
    this.draw(time, delta / 1000);
    if (this.sim.over && !this.ended) this.finish();
  }

  react(e) {
    play(e.type);
    const shake = (ms, amount) => { if (!calm) this.cameras.main.shake(ms, amount); };
    switch (e.type) {
      case 'boom':
        this.fire.explode(Math.round(e.r * 0.7), e.x, e.y);
        this.chips.explode(6, e.x, e.y);
        this.smoke.explode(4, e.x, e.y);
        break;
      case 'spark': this.sparks.explode(5, e.x, e.y); break;
      case 'land': this.dust.explode(12, e.x, e.y); break;
      case 'lost': this.smoke.explode(3, e.x, e.y - 8); this.say('Crew member lost'); break;
      case 'hit': this.sparks.explode(16, e.x, e.y); shake(160, 0.005); break;
      case 'splash': this.dust.explode(20, e.x, e.y); break;
      case 'wreck':
        this.fire.explode(60, e.x, e.y);
        this.chips.explode(26, e.x, e.y);
        this.smoke.explode(16, e.x, e.y);
        shake(420, 0.012);
        this.say(e.aboard ? `Craft destroyed with ${e.aboard} aboard` : 'Craft destroyed', 2600);
        break;
      case 'open':
        this.chips.explode(24, e.x, e.y - 24);
        this.fire.explode(16, e.x, e.y - 24);
        this.hint('open', 'Shelter open. Land close by and wait for the crew.');
        break;
      case 'board': if (e.full) this.say('All seats taken. Return to the Tern.', 3000); break;
      case 'threat': this.say(`Danger level ${this.sim.threat}`); break;
      case 'warn': this.incoming = { dir: e.dir, until: this.time.now + 1500 }; break;
      case 'rockfall': {
        const mark = this.add.ellipse(e.x, e.y - 1, 54, 9, 0xff7a28, 0.75).setDepth(4);
        this.tweens.add({ targets: mark, scaleX: 0.35, alpha: 1, duration: 2300, onComplete: () => mark.destroy() });
        break;
      }
    }
  }

  // One display object per simulated object, removed when the simulation drops it.
  view(o, key, depth) {
    let v = this.views.get(o);
    if (!v) this.views.set(o, (v = image(this, o.x, o.y, key).setDepth(depth)));
    v.seen = this.frame;
    return v.setPosition(o.x, o.y);
  }

  draw(time, dt) {
    const s = this.sim;
    const c = s.craft;
    this.frame = (this.frame ?? 0) + 1;

    const lead = c.x - W / 2 + c.face * 90 + c.vx * 0.22;
    this.camX += (Phaser.Math.Clamp(lead, 0, this.level.width - W) - this.camX) * (1 - Math.exp(-3.2 * dt));
    this.cameras.main.scrollX = this.camX;
    this.scroll(this.camX);
    this.sea.tilePositionX = calm ? 0 : time * 0.02;

    this.turn += (c.face - this.turn) * (1 - Math.exp(-13 * dt));
    this.craft.setVisible(!c.down && !(c.safe > 0 && time % 160 < 60));
    this.craft.setPosition(c.x, c.y - 24).setRotation(c.tilt).setScale(Math.abs(this.turn) < 0.12 ? 0.12 : this.turn, 1);
    this.fans.forEach((f, i) => { f.scaleX = (0.55 + 0.45 * Math.abs(Math.sin(time / 23 + i))) / S; });
    setEngine(c.down || s.over ? null : Math.min(1, Math.hypot(c.vx, c.vy) / 330));
    const floor = groundAt(this.level, c.x);
    if (!c.down && !c.landed && floor - c.y < 70 && this.frame % 4 === 0) this.dust.explode(1, c.x, floor);
    if (!c.down && c.hull < HULL && this.frame % (c.hull * 7) === 0) this.smoke.explode(1, c.x - c.face * 24, c.y - 26);

    s.shelters.forEach((h, i) => { if (h.hp <= 0) this.shelterViews[i].setTexture('opened'); });
    for (const p of s.people) {
      const run = Math.floor(time / 110) % 2;
      const v = this.view(p, 'crew0', 4).setOrigin(0.5, 1).setFlipX(p.v < 0);
      v.setTexture(p.v ? `crew${1 + run}` : p.wave && Math.floor(time / 260 + p.home) % 2 ? 'crew3' : 'crew0');
    }
    for (const k of s.crawlers) {
      const barrel = this.barrel(k);
      barrel.setPosition(k.x, k.y - 24).setRotation(k.aim);
      this.view(k, 'crawler0', 4).setOrigin(0.5, 1).setTexture(`crawler${k.v ? Math.floor(time / 170) % 2 : 0}`);
    }
    for (const k of s.skimmers) this.view(k, 'skimmer', 5).setFlipX(k.vx < 0);
    if (s.seeker) this.view(s.seeker, 'seeker', 5).setRotation(time / 400);
    for (const sh of s.shots) this.view(sh, sh.kind, 6).setRotation(sh.kind === 'rock' ? time / 200 : Math.atan2(sh.vy, sh.vx));
    for (const [o, v] of this.views) if (v.seen !== this.frame) { v.destroy(); this.views.delete(o); }

    this.drawHud(time);
    if (s.t > 4.5) this.coach();
  }

  barrel(k) {
    k.barrelKey ??= {}; // a separate map key, so the barrel is removed with its crawler
    let v = this.views.get(k.barrelKey);
    if (!v) this.views.set(k.barrelKey, (v = image(this, k.x, k.y, 'barrel').setOrigin(0.1, 0.5).setDepth(3)));
    v.seen = this.frame;
    return v;
  }

  coach() {
    const s = this.sim;
    const c = s.craft;
    const sealed = s.shelters.find((h) => h.hp > 0 && Math.abs(h.x - c.x) < 420);
    if (docked(s) && !c.aboard && s.t < 12) this.hint('go', 'Press Up to lift off, then fly right.');
    else if (sealed) this.hint('sealed', 'This shelter is sealed. Break the crust with the gun or a charge.');
    else if (c.aboard && c.aboard < SEATS && !s.people.some((p) => Math.abs(p.x - c.x) < 460)) this.hint('home', 'Fly left to the Tern to unload, or look for more crew.');
  }

  drawHud(time) {
    const s = this.sim;
    const c = s.craft;
    const g = this.hud.clear();
    for (let i = 0; i < HULL; i++) g.fillStyle(i < c.hull ? (c.hull === 1 ? 0xff5b3a : 0x7dffb0) : 0x39454a).fillRoundedRect(62 + i * 20, 10, 16, 9, 2);
    for (let i = 0; i < 3; i++) g.fillStyle(i < s.crafts ? 0xecd9b4 : 0x39454a).fillTriangle(62 + i * 20, 39, 78 + i * 20, 34.5, 62 + i * 20, 30);
    for (let i = 0; i < SEATS; i++) g.fillStyle(i < c.aboard ? 0xf7c548 : 0x39454a).fillRoundedRect(186 + i * 11, 9, 8, 11, 2);
    this.dangerText.setText(`DANGER ${s.threat}`);
    this.crewText.setText(`${s.saved} saved   ${s.lost} lost   ${s.total - s.saved - s.lost} left`);
    this.needText.setText(`${Math.ceil(s.total * PASS)} of ${s.total} needed`);

    // Map strip: ship, shelters, loose crew, crawlers and the craft.
    const x0 = 350;
    const mw = 330;
    const mx = (x) => x0 + (x / this.level.width) * mw;
    g.fillStyle(0x1c2930).fillRoundedRect(x0 - 8, 10, mw + 16, 30, 5);
    g.fillStyle(0xffffff, 0.09).fillRect(mx(this.camX), 12, (W / this.level.width) * mw, 26);
    g.fillStyle(0x5b7480).fillRect(x0, 33, mw, 2);
    for (const [a, b] of this.level.lava) g.fillStyle(0xff7a28).fillRect(mx(a), 33, Math.max(2, mx(b) - mx(a)), 2);
    g.fillStyle(0xe4572e).fillRect(mx(170), 28, mx(440) - mx(170), 5);
    for (const h of s.shelters) g.fillStyle(h.hp > 0 ? 0xff9a5a : h.inside ? 0x7dffb0 : 0x5b7480).fillRect(mx(h.x) - 3, 27, 6, 6);
    for (const p of s.people) if (!p.deck) g.fillStyle(0xf7c548).fillRect(mx(p.x) - 1, 22, 2, 3);
    for (const k of s.crawlers) g.fillStyle(0xc59ad6).fillTriangle(mx(k.x) - 3, 39, mx(k.x) + 3, 39, mx(k.x), 35);
    if (!c.down) g.fillStyle(0xffffff).fillCircle(mx(c.x), 14 + (c.y / H) * 16, 2.6);

    const warn = this.incoming && time < this.incoming.until;
    this.warning.setVisible(!!warn);
    if (warn) this.warning.setText(this.incoming.dir > 0 ? '▶' : '◀').setPosition(this.incoming.dir > 0 ? 28 : W - 28, c.y - 14).setAlpha(time % 240 < 150 ? 1 : 0.3);
  }

  finish() {
    this.ended = true;
    const { over, saved, lost, total } = this.sim;
    const last = this.index === LEVELS.length - 1;
    play(over.passed ? 'win' : 'fail');
    this.message.setText('');
    this.shade.setVisible(true);
    const result = over.passed ? (last ? 'All islands evacuated' : `${this.level.name} evacuated`) : `${this.level.name}: evacuation failed`;
    const prompt = !over.passed ? 'Press Enter to try again' : last ? 'Press Enter for the title screen' : 'Press Enter for the next island';
    this.panel.setVisible(true).setText(`${result}\n${saved} of ${total} saved, ${lost} lost\n\n${prompt}`);
  }
}
