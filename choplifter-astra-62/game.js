'use strict';
const $ = (id) => document.getElementById(id);
const H = 248,
  GROUND = 235,
  WORLD = 2130,
  HOME = 1920,
  BORDER = 1640;
const camps = [1320, 970, 615, 240];
const facings = [-1, 0, 1, 0];
const down = new Set(),
  touch = new Map();
const bindings = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'fire',
};
const held = (action) =>
  [...down].some((code) => bindings[code] === action) || [...touch.values()].includes(action);
const within = (a, b, range) => Math.abs(a - b) < range;
const two = (n) => String(n).padStart(2, '0');
let audio,
  sound = true,
  flight;
function enableAudio() {
  if (!sound || !window.AudioContext) return;
  audio ||= new AudioContext();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}
function note(hz, duration = 0.09, end = hz, type = 'square', volume = 0.035) {
  if (!sound || audio?.state !== 'running') return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(hz, t);
  osc.frequency.exponentialRampToValueAtTime(end, t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + duration);
}
function setText(id, value) {
  const el = $(id);
  if (el.textContent !== value) el.textContent = value;
}
function stageWidth() {
  const box = $('stage').getBoundingClientRect();
  return Math.round((H * box.width) / box.height);
}
class RescueFlight extends Phaser.Scene {
  preload() {
    this.load.image('valley', 'assets/valley.webp');
  }
  create() {
    flight = this;
    createSprites(this);
    this.sky = this.add.image(0, 0, 'valley').setOrigin(0).setScrollFactor(0);
    this.map = this.add.graphics();
    this.signs = this.add.group();
    this.effects = this.add.graphics().setDepth(4);
    this.craft = this.add.sprite(HOME, GROUND, 'side').setOrigin(0.41, 1).setDepth(3);
    this.rotor = this.add.rectangle(0, 0, 41, 1, 0xe4d5a2).setDepth(3);
    this.resetMission();
    this.mode = 'ready';
    this.setStatus('Awaiting launch');
    this.resizeView();
    new ResizeObserver(() => this.resizeView()).observe($('stage'));
    this.renderFlight();
    $('launch').disabled = false;
  }
  resizeView() {
    this.width = stageWidth();
    this.scale.resize(this.width, H);
    this.cameras.main.setBounds(0, 0, WORLD, H);
    const width = Math.max(this.width + 180, H * 3);
    this.sky.setDisplaySize(width, H);
    this.follow(true);
  }
  clearActors() {
    for (const group of [this.people, this.enemies, this.shots])
      for (const entry of group || []) entry.sprite?.destroy();
  }
  resetMission() {
    this.clearActors();
    this.people = [];
    this.enemies = [];
    this.shots = [];
    this.sparks = [];
    this.opened = [true, false, false, false];
    this.saved = 0;
    this.lost = 0;
    this.aboard = 0;
    this.lives = 3;
    this.deliveries = 0;
    this.elapsed = 0;
    this.jetAt = 0;
    this.mineAt = 0;
    this.tankAt = 0;
    this.lastTransfer = -1;
    this.atBase = false;
    this.people = Array.from({ length: 64 }, (_, i) => {
      const camp = Math.floor(i / 16),
        x = camps[camp] + ((i % 16) - 7.5) * 5;
      return {
        camp,
        x,
        state: camp ? 'locked' : 'free',
        sprite: this.add.sprite(x, GROUND, 'person0').setOrigin(0.5, 1).setDepth(2).setVisible(!camp),
      };
    });
    this.respawn();
    this.drawMap();
    this.hud();
  }
  respawn() {
    this.x = HOME;
    this.y = GROUND;
    this.vx = 0;
    this.vy = 0;
    this.face = 0;
    this.grounded = true;
    this.nextFire = 0;
    this.rotorAt = 0;
    this.wreck = 0;
    this.cameraX = undefined;
    this.setStatus('Lift off and fly west  ←');
  }
  start() {
    enableAudio();
    if (this.mode === 'paused') {
      this.pause();
      return;
    }
    this.resetMission();
    this.mode = 'flying';
    this.follow(true);
    $('splash').hidden = true;
    $('pause').hidden = false;
    this.renderFlight();
    note(330, 0.18, 660);
  }
  setStatus(text) {
    setText('status', text);
  }
  hud() {
    setText('rescued', two(this.saved));
    setText('aboard', two(this.aboard));
    setText('lost', two(this.lost));
    [...$('lives').children].forEach((el, i) => el.classList.toggle('spent', i >= this.lives));
    $('lives').setAttribute('aria-label', this.lives + ' aircraft remaining');
    setText('time', two(Math.floor(this.elapsed / 60)) + ':' + two(Math.floor(this.elapsed % 60)));
  }
  banner(title, subtitle, action) {
    $('hero').hidden = true;
    $('splash').hidden = false;
    setText('title', title);
    setText('tagline', subtitle);
    setText('kicker', 'FLIGHT DECK');
    setText('year', 'DEBRIEF');
    setText('launchText', action);
    $('pause').hidden = true;
  }
  pause() {
    if (this.mode === 'flying') {
      this.mode = 'paused';
      down.clear();
      touch.clear();
      this.banner('PAUSED', 'Flight controls are on standby.', 'Resume mission');
      setText('year', 'HOLD');
      this.setStatus('Mission paused');
    } else if (this.mode === 'paused') {
      this.mode = 'flying';
      $('splash').hidden = true;
      $('pause').hidden = false;
      this.setStatus('Mission resumed');
    }
  }
  finish() {
    this.mode = 'over';
    this.hud();
    const perfect = this.saved === 64;
    this.banner(
      perfect ? 'ALL SAFE!' : 'GAME OVER',
      this.saved +
        ' of 64 rescued · ' +
        this.lost +
        ' lost · ' +
        (64 - this.saved - this.lost) +
        ' left behind',
      'Fly again',
    );
    this.setStatus(perfect ? 'All hostages evacuated' : 'Mission ended');
    note(perfect ? 523 : 220, 0.45, perfect ? 784 : 110);
  }
  follow(snap = false) {
    const goal = Phaser.Math.Clamp(this.x - this.width * 0.52, 0, Math.max(0, WORLD - this.width));
    this.cameraX =
      snap || this.cameraX === undefined ? goal : Phaser.Math.Linear(this.cameraX, goal, 0.14);
    this.cameras.main.scrollX = Math.round(this.cameraX);
    this.sky.x = -Math.round(
      (this.sky.displayWidth - this.width) * (this.cameraX / Math.max(1, WORLD - this.width)),
    );
  }
  drawMap() {
    const g = this.map.clear();
    this.signs.clear(true, true);
    const rect = (x, y, w, h, c) => g.fillStyle(c).fillRect(x, y, w, h);
    const label = (x, y, text, color = '#cbd4d2') =>
      this.signs.add(
        this.add
          .text(x, y, text, {
            fontFamily: 'monospace',
            fontStyle: 'bold',
            fontSize: '8px',
            color,
            backgroundColor: '#232c35',
            padding: { x: 2, y: 1 },
          })
          .setOrigin(0.5, 1),
      );
    rect(0, GROUND, WORLD, H - GROUND, 0x182124);
    rect(0, GROUND, WORLD, 2, 0x637052);
    for (let x = 7; x < WORLD; x += 13)
      rect(x, GROUND + 3 + (x % 7), 3 + (x % 4), 1, x % 2 ? 0x414c3b : 0x313a36);
    for (let x = BORDER - 32; x < BORDER + 32; x += 8) {
      rect(x, GROUND - 10, 2, 10, 0x615a56);
      rect(x, GROUND - 8, 8, 1, 0x85817c);
    }
    rect(HOME - 77, GROUND - 1, 154, 3, 0x91989a);
    for (let x = HOME - 72; x <= HOME + 72; x += 24) {
      rect(x, GROUND - 3, 4, 2, 0xf5c079);
      rect(x, GROUND + 3, 6, 1, 0x505b5c);
    }
    const bx = HOME + 84;
    rect(bx, GROUND - 20, 65, 20, 0x6b706b);
    rect(bx - 3, GROUND - 23, 71, 4, 0x444c53);
    rect(bx, GROUND - 19, 65, 2, 0xa9ada0);
    rect(bx + 9, GROUND - 11, 10, 11, 0x343e43);
    for (let x = bx + 26; x < bx + 62; x += 10) {
      rect(x, GROUND - 14, 7, 6, 0xf4c379);
      rect(x + 3, GROUND - 14, 1, 6, 0x635d4d);
    }
    label(bx + 32, GROUND - 23, 'POST OFFICE');
    rect(bx + 61, GROUND - 49, 1, 26, 0xaeb5b5);
    rect(bx + 62, GROUND - 48, 9, 5, 0xde915c);
    camps.forEach((x, i) => {
      rect(x - 27, GROUND - 16, 54, 16, 0x6d6864);
      rect(x - 31, GROUND - 20, 62, 4, 0x49535c);
      for (let n = -25; n < 25; n += 6) rect(x + n, GROUND - 15, 1, 15, 0x817a71);
      rect(x - 19, GROUND - 13, 8, 5, 0xb7bec0);
      rect(x + 12, GROUND - 13, 8, 5, 0xb7bec0);
      if (this.opened[i]) {
        rect(x - 8, GROUND - 18, 15, 18, 0x1c242c);
        rect(x - 5, GROUND - 21, 7, 3, 0x292d30);
      } else rect(x - 6, GROUND - 12, 12, 12, 0x454a4d);
      label(x, GROUND - 24, 'B' + (i + 1), this.opened[i] ? '#a5dcbd' : '#e0c2a0');
    });
  }
  release(camp) {
    this.opened[camp] = true;
    this.people
      .filter((p) => p.camp === camp && p.state === 'locked')
      .forEach((p) => {
        p.state = 'free';
        p.sprite.setVisible(true);
      });
    this.burst(camps[camp], GROUND - 13);
    this.drawMap();
    this.setStatus('Barracks open — land beside the hostages');
  }
  turn() {
    if (this.mode === 'flying' && !this.wreck) {
      this.face = (this.face + 1) % 4;
      this.setStatus(
        ['Facing west', 'Facing forward · fire down', 'Facing east', 'Facing forward · fire down'][
          this.face
        ],
      );
    }
  }
  fly(dt) {
    const dx = Number(held('right')) - Number(held('left')),
      dy = Number(held('down')) - Number(held('up'));
    const wasDown = this.grounded;
    this.vx = Phaser.Math.Linear(
      this.vx,
      this.grounded && dy >= 0 ? 0 : dx * 165,
      Math.min(1, dt * 4.8),
    );
    this.vy = Phaser.Math.Linear(this.vy, dy * 83, Math.min(1, dt * 5));
    this.x = Phaser.Math.Clamp(this.x + this.vx * dt, 22, WORLD - 22);
    this.y = Phaser.Math.Clamp(this.y + this.vy * dt, 24, GROUND);
    this.grounded = this.y >= GROUND;
    if (this.grounded) {
      if (!wasDown && Math.abs(this.vx) > 105) {
        this.crash();
        return;
      }
      if (!wasDown)
        this.people
          .filter((p) => p.state === 'free' && within(p.x, this.x, facings[this.face] ? 8 : 4))
          .forEach((p) => this.lose(p));
      this.vx = 0;
      this.vy = 0;
    }
    if (wasDown && !this.grounded)
      this.setStatus(this.aboard ? 'Return east to the landing pad  →' : 'Fly west to the barracks  ←');
    if (!this.grounded) this.atBase = false;
    if (held('fire') && this.elapsed > this.nextFire) {
      const dir = facings[this.face];
      this.shoot(this.x + dir * 13, this.y - 7, dir * 290, dir ? 12 : 195, false);
      this.nextFire = this.elapsed + 0.2;
      note(175, 0.075, 42, 'sawtooth');
    }
    if (!this.grounded && this.elapsed > this.rotorAt) {
      note(56, 0.055, 32, 'triangle', 0.07);
      this.rotorAt = this.elapsed + 0.107;
    }
  }
  lose(p) {
    p.state = 'lost';
    p.sprite.setVisible(false);
    this.lost++;
    this.hud();
  }
  rescue(dt) {
    const onPad = this.grounded && within(this.x, HOME, 79);
    for (const [i, p] of this.people.entries()) {
      if (p.state === 'safe' && p.sprite.visible) {
        p.x = Math.min(HOME + 94, p.x + dt * 33);
        if (p.x >= HOME + 94) p.sprite.setVisible(false);
      } else if (p.state === 'free') {
        const coming = within(p.x, this.x, 164) && this.y > GROUND - 62 && this.aboard < 16 && !onPad;
        const target = coming
          ? this.x
          : camps[p.camp] + ((i % 16) - 7.5) * 5 + Math.sin(this.elapsed * 0.55 + i) * 5;
        const dx = target - p.x;
        p.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * (coming ? 28 : 5));
        if (
          coming &&
          this.grounded &&
          within(p.x, this.x, 9) &&
          this.elapsed - this.lastTransfer > 0.19
        ) {
          p.state = 'aboard';
          p.sprite.setVisible(false);
          this.aboard++;
          this.lastTransfer = this.elapsed;
          note(490, 0.05, 600, 'triangle');
          this.setStatus(this.aboard === 16 ? 'Cabin full — return east  →' : 'Boarding hostages');
          this.hud();
        }
      } else continue;
      p.sprite
        .setPosition(Math.round(p.x), GROUND)
        .setTexture('person' + ((Math.floor(this.elapsed * 7) + i) % 2));
    }
    if (onPad && this.aboard && this.elapsed - this.lastTransfer > 0.2) {
      if (!this.atBase) {
        this.deliveries++;
        this.atBase = true;
        this.jetAt = this.elapsed + 6;
        this.mineAt = this.elapsed + 10;
      }
      const p = this.people.find((p) => p.state === 'aboard');
      p.state = 'safe';
      p.x = this.x + 10;
      p.sprite.setPosition(p.x, GROUND).setVisible(true);
      this.aboard--;
      this.saved++;
      this.lastTransfer = this.elapsed;
      this.hud();
      this.setStatus(this.aboard ? 'Unloading at base' : 'Delivery complete — fly west  ←');
      note(690, 0.07, 880, 'triangle');
    }
  }
  shoot(x, y, vx, vy, enemy) {
    const sprite = this.add
      .rectangle(
        x,
        y,
        Math.abs(vx) > Math.abs(vy) ? 5 : 2,
        Math.abs(vx) > Math.abs(vy) ? 2 : 5,
        enemy ? 0xff7b67 : 0xffdf88,
      )
      .setDepth(4);
    this.shots.push({ x, y, vx, vy, enemy, sprite, expires: this.elapsed + 3.2 });
  }
  spawn(type, x, y, vx = 0) {
    const sprite = this.add.sprite(x, y, type).setDepth(2);
    this.enemies.push({ type, x, y, vx, sprite, fireAt: this.elapsed + 2.9, shots: 0 });
  }
  threats(dt) {
    const hostile = this.x < BORDER;
    if (hostile && this.elapsed > this.tankAt && !this.enemies.some((e) => e.type === 'tank')) {
      this.spawn('tank', Math.max(35, this.x - 265), GROUND - 5);
      this.tankAt = this.elapsed + 12;
    }
    if (hostile && this.deliveries >= 1 && this.elapsed > this.jetAt) {
      this.spawn('jet', Math.max(-20, this.x - 340), Math.min(GROUND - 40, this.y - 8), 130);
      this.jetAt = this.elapsed + 12;
    }
    if (
      hostile &&
      this.deliveries >= 2 &&
      this.elapsed > this.mineAt &&
      !this.enemies.some((e) => e.type === 'mine')
    ) {
      this.spawn('mine', Math.max(15, this.x - 215), 55);
      this.mineAt = this.elapsed + 15;
    }
    for (const e of this.enemies) {
      const dx = this.x - e.x,
        dy = this.y - 7 - e.y;
      if (e.type === 'tank') {
        e.x = Phaser.Math.Clamp(e.x + Math.sign(dx) * dt * 13, 16, BORDER - 10);
        e.sprite.setFlipX(dx < 0);
        if (hostile && Math.abs(dx) < 250 && this.elapsed > e.fireAt) {
          const target = this.grounded
            ? { x: this.x, y: this.y - 6 }
            : this.people.find((p) => p.state === 'free' && within(p.x, e.x, 100));
          if (target) {
            const a = Math.atan2((target.y ?? GROUND - 4) - e.y, target.x - e.x);
            this.shoot(e.x, e.y - 1, Math.cos(a) * 70, Math.sin(a) * 70, true);
            e.fireAt = this.elapsed + 4;
          }
        }
      } else if (e.type === 'jet') {
        e.x += e.vx * dt;
        e.sprite.setFlipX(true);
        if (
          hostile &&
          dx > 25 &&
          dx < 165 &&
          this.y < GROUND - 18 &&
          e.shots < 2 &&
          this.elapsed > e.fireAt - 2
        ) {
          const a = Math.atan2(dy, dx);
          this.shoot(e.x + 9, e.y, 155 * Math.cos(a), 155 * Math.sin(a), true);
          e.shots++;
          e.fireAt = this.elapsed + 2.9;
        }
        if (e.x > BORDER) e.dead = true;
      } else {
        const dist = Math.max(1, Math.hypot(dx, dy));
        const speed = 20 + this.deliveries * 2;
        e.x += (dx / dist) * speed * dt;
        e.y += (dy / dist) * speed * dt;
        e.sprite.angle = Math.sin(this.elapsed * 5) * 13;
      }
      e.sprite.setPosition(Math.round(e.x), Math.round(e.y));
      if (!e.dead && Math.abs(dx) < 12 && Math.abs(dy) < 8) {
        this.crash();
        return;
      }
    }
    this.removeEnemies();
  }
  removeEnemies() {
    this.enemies = this.enemies.filter((e) => {
      if (e.dead) e.sprite.destroy();
      return !e.dead;
    });
  }
  bullets(dt) {
    for (const b of this.shots) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.sprite.setPosition(Math.round(b.x), Math.round(b.y));
      b.dead =
        b.y > GROUND + 1 ||
        b.x < 0 ||
        b.x > WORLD ||
        this.elapsed > b.expires ||
        (b.enemy && b.x >= BORDER);
      if (b.dead) continue;
      if (b.enemy && within(b.x, this.x, 11) && within(b.y, this.y - 7, 6)) {
        this.crash();
        return;
      }
      const enemy =
        !b.enemy &&
        this.enemies.find(
          (e) => !e.dead && within(e.x, b.x, e.type === 'mine' ? 6 : 13) && within(e.y, b.y, 6),
        );
      if (enemy) {
        enemy.dead = true;
        b.dead = true;
        this.burst(enemy.x, enemy.y);
        continue;
      }
      const camp = camps.findIndex((x, i) => !this.opened[i] && within(x, b.x, 29) && b.y > GROUND - 21);
      if (camp >= 0) {
        const blocked = this.people.some(
          (p) => p.camp < camp && p.state !== 'safe' && p.state !== 'lost',
        );
        if (blocked) this.setStatus('Finish the eastern barracks first  →');
        else this.release(camp);
        b.dead = true;
        continue;
      }
      const person = this.people.find(
        (p) => p.state === 'free' && within(p.x, b.x, 3) && within(GROUND - 4, b.y, 4),
      );
      if (person) {
        this.lose(person);
        b.dead = true;
      }
    }
    this.shots = this.shots.filter((b) => {
      if (b.dead) b.sprite.destroy();
      return !b.dead;
    });
    this.removeEnemies();
  }
  burst(x, y) {
    for (let i = 0; i < 22; i++)
      this.sparks.push({
        x,
        y,
        vx: Phaser.Math.Between(-63, 63),
        vy: Phaser.Math.Between(-65, 15),
        life: 0.3 + Math.random() * 0.5,
      });
    note(120, 0.24, 25, 'sawtooth', 0.075);
  }
  crash() {
    if (this.wreck) return;
    this.burst(this.x, this.y - 7);
    this.wreck = 1.3;
    this.lives--;
    this.people.filter((p) => p.state === 'aboard').forEach((p) => this.lose(p));
    this.aboard = 0;
    this.hud();
    this.setStatus('Aircraft lost');
    this.shots.forEach((b) => b.sprite.destroy());
    this.shots = [];
    this.enemies.forEach((e) => e.sprite.destroy());
    this.enemies = [];
  }
  renderFlight() {
    const visible = this.mode !== 'ready' && !this.wreck;
    const dir = facings[this.face];
    this.craft
      .setTexture(dir ? 'side' : 'nose')
      .setOrigin(dir ? (dir === 1 ? 0.59 : 0.41) : 0.5, 1)
      .setFlipX(dir === 1)
      .setPosition(Math.round(this.x), Math.round(this.y))
      .setAngle(this.grounded ? 0 : this.vx * 0.039)
      .setVisible(visible);
    this.rotor
      .setVisible(visible)
      .setPosition(Math.round(this.x), Math.round(this.y) - 15)
      .setAngle(this.craft.angle);
    this.rotor.width = 20 + 22 * Math.abs(Math.sin(this.elapsed * 39));
  }
  update(_, ms) {
    if (this.mode !== 'flying') return;
    const dt = Math.min(0.04, ms / 1000);
    this.elapsed += dt;
    if (this.wreck) {
      this.wreck = Math.max(0, this.wreck - dt);
      if (!this.wreck) {
        if (!this.lives || this.saved + this.lost === 64) {
          this.finish();
          return;
        }
        this.respawn();
      }
    } else {
      this.fly(dt);
      if (!this.wreck) {
        this.rescue(dt);
        this.threats(dt);
      }
      if (!this.wreck) this.bullets(dt);
      if (!this.wreck && this.saved + this.lost === 64) {
        this.finish();
        return;
      }
    }
    this.effects.clear();
    this.sparks = this.sparks.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 95 * dt;
      if (p.life > 0)
        this.effects
          .fillStyle(p.life > 0.34 ? 0xffd269 : 0xd97947)
          .fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
      return p.life > 0;
    });
    this.follow();
    this.renderFlight();
    setText('time', two(Math.floor(this.elapsed / 60)) + ':' + two(Math.floor(this.elapsed % 60)));
  }
}
$('launch').disabled = true;
const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'screen',
  width: stageWidth(),
  height: H,
  pixelArt: true,
  backgroundColor: '#111a31',
  audio: { noAudio: true },
  scene: RescueFlight,
  banner: false,
});
$('launch').onclick = () => flight.start();
$('pause').onclick = () => flight.pause();
$('audio').onclick = () => {
  sound = !sound;
  setText('audioLabel', sound ? 'Sound on' : 'Sound off');
  $('audio').setAttribute('aria-pressed', String(sound));
  if (sound) {
    enableAudio();
    note(524);
  }
};
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('app').requestFullscreen();
  } catch {
    flight?.setStatus('Fullscreen is unavailable in this browser');
  }
};
document.addEventListener('fullscreenchange', () =>
  setText('fullLabel', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'),
);
$('manual').onclick = () => {
  if (flight?.mode === 'flying') flight.pause();
  $('guide').showModal();
};
$('close').onclick = () => $('guide').close();
const keyCode = (e) =>
  e.code || (e.key === ' ' ? 'Space' : e.key.length === 1 ? 'Key' + e.key.toUpperCase() : e.key);
document.addEventListener('keydown', (e) => {
  const code = keyCode(e);
  if (e.altKey || e.ctrlKey || e.metaKey || $('guide').open || !flight) return;
  if (
    code === 'Enter' &&
    flight.mode !== 'flying' &&
    (!e.target.closest('button,a') || e.target === $('launch'))
  ) {
    e.preventDefault();
    if (!e.repeat) flight.start();
    return;
  }
  if (code === 'KeyP' || (code === 'Escape' && !document.fullscreenElement)) {
    e.preventDefault();
    if (!e.repeat) flight.pause();
    return;
  }
  if (flight.mode !== 'flying') return;
  if (code === 'KeyX') {
    e.preventDefault();
    if (!e.repeat) flight.turn();
  }
  if (bindings[code]) {
    e.preventDefault();
    down.add(code);
  }
});
document.addEventListener('keyup', (e) => down.delete(keyCode(e)));
function releaseInputs() {
  down.clear();
  touch.clear();
  if (flight?.mode === 'flying') flight.pause();
}
window.addEventListener('blur', releaseInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseInputs();
});
for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (flight?.mode !== 'flying') return;
    button.setPointerCapture(e.pointerId);
    if (button.dataset.key === 'turn') flight.turn();
    else touch.set(e.pointerId, button.dataset.key);
  });
  button.addEventListener('lostpointercapture', (e) => touch.delete(e.pointerId));
}
