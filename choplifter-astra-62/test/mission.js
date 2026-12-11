// Run in a fresh game tab with agent-browser eval --stdin < test/mission.js.
(() => {
  const check = (ok, message) => {
    if (!ok) throw new Error(message);
  };
  if (sound) $('audio').click();
  $('launch').click();
  const key = (code, pressed) =>
    document.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code, bubbles: true }));
  const active = new Set();
  const seen = new Set();
  function fly(keys, seconds) {
    for (const code of active)
      if (!keys.includes(code)) {
        key(code, false);
        active.delete(code);
      }
    for (const code of keys)
      if (!active.has(code)) {
        key(code, true);
        active.add(code);
      }
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      flight.update(0, 1000 / 60);
      flight.enemies.forEach((e) => seen.add(e.type));
      check(flight.aboard <= 16, 'Cabin capacity exceeded');
    }
  }
  function cruise(x, y) {
    for (let i = 0; i < 900; i++) {
      const dx = x - flight.x - flight.vx * 0.19,
        dy = y - flight.y - flight.vy * 0.18;
      const keys = [];
      if (Math.abs(dx) > 3) keys.push(dx < 0 ? 'ArrowLeft' : 'ArrowRight');
      if (Math.abs(dy) > 2) keys.push(dy < 0 ? 'ArrowUp' : 'ArrowDown');
      fly(keys, 1 / 60);
      if (Math.abs(x - flight.x) < 5 && Math.abs(y - flight.y) < 4 && Math.abs(flight.vx) < 8) return;
    }
    throw new Error('Missed waypoint ' + x + ', ' + y);
  }
  fly(['ArrowUp', 'ArrowLeft'], 1);
  fly(['ArrowLeft'], 2.15);
  fly([], 0.9);
  key('KeyX', true);
  key('KeyX', false);
  fly(['Space'], 1.5);
  fly(['ArrowDown'], 1.7);
  fly([], 5);
  check(flight.aboard === 16 && flight.saved === 0, 'First boarding');
  fly(['ArrowUp', 'ArrowRight'], 1);
  fly(['ArrowRight'], 2.16);
  fly([], 0.7);
  fly(['ArrowDown'], 1.7);
  fly([], 4);
  for (let i = 1; i < camps.length; i++) {
    check(flight.saved === 16 * i, 'Delivery ' + i);
    cruise(1675, 190);
    cruise(camps[i], 130);
    fly(['Space'], 0.12);
    fly([], 0.65);
    cruise(camps[i] + 92, 143);
    for (let frame = 0; frame < 420 && flight.aboard < 16; frame++) fly(['ArrowDown'], 1 / 60);
    cruise(HOME, 80);
    fly(['ArrowDown'], 2.3);
    fly([], 4);
  }
  check(flight.mode === 'over' && flight.saved === 64 && flight.lives === 3, 'Perfect game');
  check(
    ['tank', 'jet', 'mine'].every((type) => seen.has(type)),
    'Threat progression',
  );
  $('launch').click();
  for (let n = 0; n < 3; n++) {
    // Place the helicopter in enemy territory to isolate the collision and respawn path.
    flight.x = BORDER - 15;
    flight.shoot(flight.x, flight.y - 7, 0, 0, true);
    fly([], 1.5);
    check(flight.lives === 2 - n, 'Aircraft loss ' + (n + 1));
  }
  check(flight.mode === 'over' && flight.saved === 0, 'Fleet exhausted');
  return '64 rescued in four trips; all enemy types encountered; restart and three-crash ending passed.';
})();
