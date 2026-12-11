import { CAPACITY, TOTAL, WIDTH, dispatch, newMission, stepMission } from './mission.mjs';
import { VIEW_WIDTH, VIEW_HEIGHT, drawHeli, drawTerrain, drawTraffic } from './scene-art.mjs';

const byId = (id) => document.getElementById(id);
const every = (selector) => [...document.querySelectorAll(selector)];
const overlay = byId('overlay');
const launch = byId('launch');
const pause = byId('pause');
const restart = byId('restart');
const sound = byId('sound');
const touch = byId('touch');
const screen = byId('screen');
const pads = every('.map-stop');
const fields = Object.fromEntries(['rescued', 'onboard', 'waiting', 'airframes', 'hull', 'status', 'map-heli'].map((id) => [id, byId(id)]));

let mission = newMission();
let mode = 'loading';
let audio;
let muted = true;
const keys = new Map();
const fingers = new Map();
let turnPending = false;
let pulsePending = false;
const bindings = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'pulse', KeyX: 'turn',
};

function tone(event) {
  if (muted || !audio || audio.state !== 'running') return;
  const notes = {
    pulse: [360, 190, 0.11], board: [490, 720, 0.15], unload: [680, 970, 0.12],
    open: [260, 400, 0.15], hit: [160, 42, 0.3], clear: [570, 210, 0.19], land: [95, 48, 0.18],
  };
  const [start, end, duration] = notes[event];
  const clock = audio.currentTime;
  const oscillator = audio.createOscillator();
  oscillator.type = event === 'hit' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(start, clock);
  oscillator.frequency.exponentialRampToValueAtTime(end, clock + duration);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(event === 'hit' ? 0.08 : 0.045, clock);
  gain.gain.exponentialRampToValueAtTime(0.001, clock + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(clock);
  oscillator.stop(clock + duration);
}

function display(field, text) {
  if (field.textContent !== text) field.textContent = text;
}

function updateHud() {
  const { rescued, onboard, airframes, heli, sites } = mission;
  const two = (n) => String(n).padStart(2, '0');
  display(fields.rescued, two(rescued));
  display(fields.onboard, two(onboard));
  display(fields.waiting, two(sites.reduce((total, site) => total + site.people.length, 0)));
  if (displayAttribute(fields.airframes, 'aria-label', `${airframes} remaining`)) {
    display(fields.airframes, '◆'.repeat(airframes) + '◇'.repeat(3 - airframes));
  }
  if (displayAttribute(fields.hull, 'aria-label', `Hull integrity ${heli.hull} of 3`)) {
    fields.hull.classList.toggle('damaged', heli.hull < 3);
    display(fields.hull.lastElementChild, '▮'.repeat(heli.hull) + '▯'.repeat(3 - heli.hull));
  }
  fields['map-heli'].style.setProperty('--x', `${(heli.x / WIDTH * 100).toFixed(1)}%`);
  pads.forEach((pad, i) => pad.classList.toggle('clear', sites[i].people.length === 0));
  display(fields.status, dispatch(mission));
}

function displayAttribute(element, attribute, value) {
  if (element.getAttribute(attribute) === value) return false;
  element.setAttribute(attribute, value);
  return true;
}

function showOverlay(label, title, copy, action) {
  display(byId('overlay-label'), label);
  display(byId('overlay-title'), title);
  display(byId('overlay-copy'), copy);
  display(launch, action);
  byId('launch-key').hidden = true;
  restart.hidden = mode !== 'paused';
  overlay.hidden = false;
  touch.inert = true;
  launch.focus();
}

function play() {
  if (mode === 'loading' || mode === 'playing') return;
  if (mode !== 'paused') mission = newMission();
  keys.clear();
  fingers.clear();
  turnPending = false;
  pulsePending = false;
  mode = 'playing';
  pause.disabled = false;
  display(pause, 'Pause');
  overlay.hidden = true;
  touch.inert = false;
  screen.focus({ preventScroll: true });
  updateHud();
}

function togglePause() {
  if (mode === 'paused') {
    play();
  } else if (mode === 'playing') {
    mode = 'paused';
    display(pause, 'Resume');
    showOverlay('Flight paused', 'Paused', 'Resume when you’re ready to fly.', 'Resume flight');
  }
}

function endMission() {
  mode = 'ended';
  pause.disabled = true;
  const titles = { win: 'Valley cleared', partial: 'Evacuation complete', grounded: 'Mission ended' };
  const unrescued = TOTAL - mission.rescued - mission.lost;
  const summary = [`${mission.rescued} of ${TOTAL} rescued.`];
  if (mission.lost) summary.push(`${mission.lost} lost.`);
  if (unrescued) summary.push(`${unrescued} still waiting.`);
  showOverlay('Mission report', titles[mission.end], summary.join(' '), 'Fly again');
}

launch.addEventListener('click', play);
pause.addEventListener('click', togglePause);
restart.addEventListener('click', () => {
  mission = newMission();
  play();
});
sound.addEventListener('click', () => {
  muted = !muted;
  if (!muted) {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    tone('open');
  }
  sound.setAttribute('aria-pressed', String(!muted));
  display(sound, muted ? 'Sound off' : 'Sound on');
});
window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (!event.repeat && event.code === 'Enter' && (mode === 'briefing' || mode === 'ended') && event.target.tagName !== 'BUTTON') {
    play();
    return;
  }
  if (!event.repeat && (event.code === 'Escape' || event.code === 'KeyP')) {
    togglePause();
    return;
  }
  const control = bindings[event.code];
  if (mode !== 'playing' || !control) return;
  if (event.code === 'Space' && event.target.tagName === 'BUTTON') return;
  event.preventDefault();
  if (control === 'turn') turnPending ||= !event.repeat;
  else {
    keys.set(event.code, control);
    if (control === 'pulse' && !event.repeat) pulsePending = true;
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => { if (mode === 'playing') togglePause(); });

for (const button of every('[data-control]')) {
  const control = button.dataset.control;
  button.addEventListener('pointerdown', (event) => {
    if (mode !== 'playing' || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    if (control === 'turn') turnPending = true;
    else {
      fingers.set(event.pointerId, control);
      if (control === 'pulse') pulsePending = true;
    }
  });
  button.addEventListener('lostpointercapture', (event) => fingers.delete(event.pointerId));
}

screen.tabIndex = -1;
const Engine = window.Phaser;
if (!Engine) {
  display(fields.status, 'The game engine could not load. Reload to try again.');
} else {
  class FlightScene extends Engine.Scene {
    preload() {
      this.load.image('valley', 'art/valley.webp');
    }

    create() {
      if (this.textures.exists('valley')) {
        this.add.image(0, 0, 'valley').setOrigin(0).setDisplaySize(1430, VIEW_HEIGHT)
          .setScrollFactor(0.19, 0);
      }
      drawTerrain(this, mission.sites);
      this.traffic = this.add.graphics();
      this.aircraft = this.add.graphics();
      this.cameras.main.setBounds(0, 0, WIDTH, VIEW_HEIGHT);
      mode = 'briefing';
      launch.disabled = false;
    }

    update(time, delta) {
      if (mode === 'briefing') {
        const phase = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : time / 1000;
        drawHeli(this.aircraft, { x: 663, y: 242 + Math.sin(phase * 2.2) * 5, face: 1, vx: 54 }, phase, 2.15);
        return;
      }
      if (mode !== 'playing') return;
      const controls = Object.fromEntries([...keys.values(), ...fingers.values()].map((control) => [control, true]));
      controls.turn = turnPending;
      controls.pulse ||= pulsePending;
      turnPending = false;
      pulsePending = false;
      stepMission(mission, controls, Math.min(delta / 1000, 0.035));
      for (const event of new Set(mission.events)) tone(event);

      const h = mission.heli;
      this.cameras.main.scrollX = Math.max(0, Math.min(WIDTH - VIEW_WIDTH, h.x - VIEW_WIDTH * 0.49));
      drawTraffic(this.traffic, mission);
      drawHeli(this.aircraft, h, mission.clock);
      this.aircraft.setVisible(!mission.respawn && (h.grace <= 0 || Math.floor(h.grace * 13) % 2 === 0));
      updateHud();
      if (mission.end) endMission();
    }
  }

  new Engine.Game({
    type: Engine.CANVAS,
    parent: 'screen',
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: '#1e3140',
    pixelArt: true,
    scale: { mode: Engine.Scale.FIT, autoCenter: Engine.Scale.CENTER_BOTH },
    scene: FlightScene,
  });
}
