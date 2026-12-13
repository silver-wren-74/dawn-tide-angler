// Dawn Tide Angler — the game loop and input. One day runs dawn to dusk:
// choose a spot and a depth, charge and throw the cast, read the float's
// tell, hook on the take, then fight the surges without snapping the line.
// The log counts every catch and the shop turns the day into better gear.

import { SPECIES, pickSpecies, rollCatch } from './species.js';
import { SPOTS, spotById, DAY_START, DAY_END, CAST_MINUTES, clockLabel, depthLabel } from './water.js';
import { chargePower, castDistance, castQuality, biteSchedule, judgeHookSet } from './cast.js';
import { newFight, stepFight } from './tension.js';
import { newLedger, recordCatch, sellAll, buyUpgrade, gearEffects, startNextDay, unsoldValue } from './shop.js';
import { drawScene, W, H, SURFACE_Y, FLOOR_Y, ROD_TIP } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const game = {
  time: 0,
  hour: DAY_START + 0.05,
  spot: SPOTS[0],
  mode: 'aim', // aim | charge | cast | wait | bite | fight | landed
  panel: 'none', // none | log | shop | catch | dayend
  depth: 0.45,
  castPower: 0,
  chargeHeld: 0,
  castAnim: null,
  floatPos: null,
  bobberDip: 0,
  dipAnim: 0,
  rings: [],
  particles: [],
  ambient: [],
  ledger: newLedger(),
  species: null,
  schedule: null,
  waitElapsed: 0,
  nibbleIndex: 0,
  fight: null,
  hooked: null,
  pendingCatch: null,
  lastCatch: null,
  airFish: null,
  tension: 0,
  snapLine: 1,
  reeling: false,
  baitArmed: true,
  message: '',
  messageUntil: 0,
  hint: '',
  lean: 0,
  castSwing: 0,
  shotFrozen: false,
  splashAt(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const sp = 90 + Math.random() * 240;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 2 + Math.random() * 3.6, age: 0, life: 0.55 + Math.random() * 0.5,
        color: Math.random() < 0.3 ? '#ffffff' : '#bfe8f2',
      });
    }
  },
};

// Ambient fish: the water is alive even between casts.
for (let i = 0; i < 10; i++) {
  const species = SPECIES[i % SPECIES.length];
  game.ambient.push({
    speciesId: species.id,
    x: 360 + Math.random() * 860,
    y: SURFACE_Y + 60 + Math.random() * (FLOOR_Y - SURFACE_Y - 110),
    size: 30 + Math.random() * 30,
    dir: Math.random() < 0.5 ? -1 : 1,
    speed: 14 + Math.random() * 26,
    phase: Math.random() * 9,
  });
}

// ---- tiny original sound: oscillator blips, no audio files -----------------
let audio = null;
function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + dur);
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch { /* sound is a garnish, never a gate */ }
}
const sfx = {
  cast: () => tone(620, 0.28, 'sine', 0.05, 240),
  splash: () => tone(210, 0.18, 'triangle', 0.07, 90),
  nibble: () => tone(880, 0.07, 'sine', 0.045),
  take: () => { tone(1174, 0.12, 'square', 0.05); setTimeout(() => tone(1568, 0.16, 'square', 0.05), 90); },
  surge: () => tone(160, 0.3, 'sawtooth', 0.04, 90),
  snap: () => tone(1400, 0.2, 'square', 0.06, 200),
  coin: () => { tone(988, 0.09, 'square', 0.045); setTimeout(() => tone(1318, 0.18, 'square', 0.045), 80); },
  caught: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 110)),
};

function say(message, seconds = 3.2) {
  game.message = message;
  game.messageUntil = game.time + seconds;
  status.textContent = message;
}

function hintForMode() {
  const bait = game.ledger.bait > 0 ? ` · bait ${game.baitArmed ? 'ON' : 'off'} (T), ${game.ledger.bait} left` : ' · no bait';
  switch (game.mode) {
    case 'aim': return `${game.spot.name}: ${game.spot.note}  HOLD Space/mouse to charge · ↑↓ depth (${depthLabel(game.depth)})${bait}`;
    case 'charge': return 'Release to throw — longer casts reach deeper, rarer water.';
    case 'cast': return 'Away it goes…';
    case 'wait': return 'Watch the float. Nibbles tease; the big dip is the take. Do not mash.';
    case 'bite': return 'NOW! Space / click to set the hook!';
    case 'fight': return 'HOLD to reel · RELEASE through a surge · keep tension out of the red.';
    case 'landed': return 'Up it comes, with weight!';
    default: return '';
  }
}

// ---- the cast-to-catch flow --------------------------------------------------
function beginCharge() {
  if (game.panel === 'catch') { game.panel = 'none'; return; }
  if (game.panel === 'dayend') return;
  if (game.mode === 'aim') {
    game.panel = 'none';
    game.mode = 'charge';
    game.chargeHeld = 0;
  } else if (game.mode === 'wait' || game.mode === 'bite') {
    attemptHookSet();
  } else if (game.mode === 'fight') {
    game.reeling = true;
  }
}

function releaseHold() {
  if (game.mode === 'charge') throwCast();
  game.reeling = false;
}

function throwCast() {
  const gear = gearEffects(game.ledger);
  const power = chargePower(game.chargeHeld, gear.castBonus);
  game.castPower = power;
  const targetX = 372 + castDistance(power) * 838;
  game.castAnim = { t: 0, dur: 0.72, fromX: ROD_TIP.x, fromY: ROD_TIP.y, toX: targetX, toY: SURFACE_Y };
  game.mode = 'cast';
  game.castSwing = 1;
  sfx.cast();
  say(`${castQuality(power)} at ${game.spot.name}.`);
}

function settleFloat() {
  game.floatPos = { x: game.castAnim.toX, y: SURFACE_Y };
  game.castAnim = null;
  game.splashAt(game.floatPos.x, SURFACE_Y, 22);
  game.rings.push({ age: 0, life: 1.2 });
  sfx.splash();
  game.hour = Math.min(DAY_END, game.hour + CAST_MINUTES / 60);
  const baited = game.baitArmed && game.ledger.bait > 0;
  if (baited) game.ledger.bait -= 1;
  game.species = pickSpecies({
    spot: game.spot.id, depth: game.depth, hour: game.hour,
    glowLure: gearEffects(game.ledger).glowLure, rand: Math.random,
  });
  game.schedule = biteSchedule(game.species, Math.random, baited);
  game.waitElapsed = 0;
  game.nibbleIndex = 0;
  game.mode = 'wait';
  if (baited) say('Shrimp bait on — something will find it fast.');
}

function attemptHookSet() {
  const verdict = judgeHookSet(game.schedule, game.waitElapsed);
  if (verdict.result === 'early' || verdict.result === 'late') {
    say(verdict.note, 3.6);
    game.mode = 'aim';
    game.floatPos = null;
    game.bobberDip = 0;
    checkDayEnd();
    return;
  }
  const species = game.species;
  game.pendingCatch = rollCatch(species, Math.random);
  game.fight = newFight(species, game.pendingCatch.kg, verdict.result === 'perfect');
  game.snapLine = gearEffects(game.ledger).snapLine;
  game.mode = 'fight';
  game.bobberDip = 0;
  game.splashAt(game.floatPos.x, SURFACE_Y, 34);
  sfx.splash();
  say(verdict.note);
}

function landFish() {
  const from = game.hooked;
  game.airFish = {
    speciesId: game.pendingCatch.speciesId,
    t: 0, dur: 0.95,
    fromX: from.x, fromY: Math.min(from.y, SURFACE_Y + 30),
    x: from.x, y: from.y, angle: -0.5,
    size: Math.min(190, 92 + game.pendingCatch.kg * 13),
  };
  game.splashAt(from.x, SURFACE_Y, 42);
  game.hooked = null;
  game.fight = null;
  game.tension = 0;
  game.mode = 'landed';
  sfx.splash();
}

function finishLanding() {
  const caught = recordCatch(game.ledger, game.pendingCatch, clockLabel(game.hour), game.spot.name);
  game.lastCatch = caught;
  game.pendingCatch = null;
  game.airFish = null;
  game.floatPos = null;
  game.mode = 'aim';
  game.panel = 'catch';
  sfx.caught();
  say(`Counted: catch #${game.ledger.catches.length} today.`);
}

function loseFish(kind) {
  say(kind === 'snapped'
    ? 'The line snaps in the red! Release through the next surge.'
    : 'Slack line — it shook the hook free. Keep some tension on.', 4);
  if (kind === 'snapped') sfx.snap();
  game.fight = null;
  game.hooked = null;
  game.pendingCatch = null;
  game.floatPos = null;
  game.tension = 0;
  game.mode = 'aim';
  checkDayEnd();
}

function checkDayEnd() {
  if (game.hour >= DAY_END && game.mode === 'aim' && game.panel === 'none') {
    game.panel = 'dayend';
    say('Dusk. The day is counted in the log.');
  }
}

function nextDay() {
  startNextDay(game.ledger);
  game.hour = DAY_START + 0.05;
  game.panel = 'none';
  game.mode = 'aim';
  say(`Day ${game.ledger.day} dawns. The King Tidefin feeds until 08:00 at the trench.`, 4.5);
}

// ---- per-frame update ---------------------------------------------------------
function update(dt) {
  game.time += dt;
  if (game.message && !game.shotFrozen && game.time > game.messageUntil) game.message = '';
  game.castSwing = Math.max(0, game.castSwing - dt * 2.4);
  game.lean += ((game.mode === 'fight' ? -0.05 - game.tension * 0.05 : 0) - game.lean) * dt * 5;

  for (const a of game.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x > W + 90) { a.x = -90; }
    if (a.x < -90) { a.x = W + 90; }
  }
  for (const p of game.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
  }
  game.particles = game.particles.filter((p) => p.age < p.life);
  for (const r of game.rings) r.age += dt;
  game.rings = game.rings.filter((r) => r.age < r.life);
  if (game.shotFrozen) { game.hint = game.hint || hintForMode(); return; }

  if (game.mode === 'charge') {
    game.chargeHeld += dt;
    game.castPower = chargePower(game.chargeHeld, gearEffects(game.ledger).castBonus);
  } else if (game.mode === 'cast' && game.castAnim) {
    const a = game.castAnim;
    a.t += dt;
    const t = Math.min(1, a.t / a.dur);
    game.floatPos = {
      x: a.fromX + (a.toX - a.fromX) * t,
      y: a.fromY + (a.toY - a.fromY) * t - Math.sin(t * Math.PI) * 120,
    };
    if (t >= 1) settleFloat();
  } else if (game.mode === 'wait' || game.mode === 'bite') {
    game.waitElapsed += dt;
    const events = game.schedule.events;
    while (game.nibbleIndex < events.length && game.waitElapsed >= events[game.nibbleIndex].at) {
      const ev = events[game.nibbleIndex];
      game.nibbleIndex += 1;
      game.dipAnim = ev.dip;
      game.rings.push({ age: 0, life: 1.1 });
      if (ev.kind === 'nibble') {
        sfx.nibble();
        say(`A nibble… its tell: ${game.species.tell}. Wait for the big dip.`, 2.4);
      } else {
        game.mode = 'bite';
        game.splashAt(game.floatPos.x, SURFACE_Y, 18);
        sfx.take();
        say('The float vanishes — strike now!', 1.6);
      }
    }
    game.dipAnim = Math.max(game.mode === 'bite' ? 1 : 0, game.dipAnim - dt * 2.2);
    game.bobberDip = game.dipAnim + Math.sin(game.time * 2.4) * 0.05;
    if (game.mode === 'bite' && game.waitElapsed > game.schedule.takeAt + game.schedule.window) {
      say('Too late — it felt the hook and spat the bait.', 3.4);
      game.mode = 'aim';
      game.floatPos = null;
      game.bobberDip = 0;
      checkDayEnd();
    }
  } else if (game.mode === 'fight' && game.fight) {
    const gear = gearEffects(game.ledger);
    const events = stepFight(game.fight, dt, game.reeling, gear);
    game.tension = game.fight.tension;
    const castX = game.floatPos?.x ?? 860;
    const fx = 372 + game.fight.distance * (castX - 372);
    const fy = SURFACE_Y + game.depth * (FLOOR_Y - SURFACE_Y - 40)
      + Math.sin(game.time * 3.1) * 16 - (game.fight.surging > 0 ? 26 : 0);
    game.hooked = {
      species: game.species, x: fx, y: Math.max(SURFACE_Y + 42, fy),
      size: Math.min(196, 92 + game.pendingCatch.kg * 13),
      dir: game.fight.surging > 0 ? 1 : -1,
      surging: game.fight.surging > 0,
      warn: game.fight.warn,
    };
    if (events.includes('surge-start')) { sfx.surge(); game.splashAt(fx, SURFACE_Y, 12); }
    if (events.includes('landed')) landFish();
    else if (events.includes('snapped')) loseFish('snapped');
    else if (events.includes('escaped')) loseFish('escaped');
  } else if (game.mode === 'landed' && game.airFish) {
    const a = game.airFish;
    a.t += dt;
    const t = Math.min(1, a.t / a.dur);
    a.x = a.fromX + (86 - a.fromX) * t;
    a.y = a.fromY + (238 - a.fromY) * t - Math.sin(t * Math.PI) * 190;
    a.angle = -0.6 + t * 1.5;
    if (t >= 1) finishLanding();
  }
  game.hint = hintForMode();
}

// ---- input: keyboard and mouse do the same jobs ------------------------------
function pressAction() { beginCharge(); }
function panelAction(id) {
  if (id === 'log') game.panel = game.panel === 'log' ? 'none' : 'log';
  else if (id === 'shop') game.panel = game.panel === 'shop' ? 'none' : 'shop';
  else if (id === 'sell') {
    const value = sellAll(game.ledger);
    if (value > 0) { sfx.coin(); say(`Sold the creel for ${value}c. Coins: ${game.ledger.coins}c.`); }
  } else if (id.startsWith('buy:')) {
    const result = buyUpgrade(game.ledger, id.slice(4));
    say(result.note);
    if (result.ok) sfx.coin();
  }
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

function hit(list, p) {
  return (list ?? []).find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
}

canvas.addEventListener('mousedown', (event) => {
  const p = canvasPoint(event);
  const tab = hit(game.spotTabs, p);
  if (tab && game.mode === 'aim') { game.spot = spotById(tab.id); say(`${game.spot.name} — ${game.spot.note}`); return; }
  const button = hit(game.buttons, p);
  if (button) { panelAction(button.id); return; }
  const panelButton = hit(game.panelButtons, p);
  if (panelButton && (game.panel === 'log' || game.panel === 'shop')) { panelAction(panelButton.id); return; }
  pressAction();
});
window.addEventListener('mouseup', releaseHold);
canvas.addEventListener('wheel', (event) => {
  if (game.mode !== 'aim') return;
  game.depth = Math.max(0.08, Math.min(1, game.depth + Math.sign(event.deltaY) * 0.07));
}, { passive: true });

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (event.code === 'Space') { event.preventDefault(); pressAction(); }
  else if (key === '1' || key === '2' || key === '3') {
    if (game.mode === 'aim') { game.spot = SPOTS[Number(key) - 1]; say(`${game.spot.name} — ${game.spot.note}`); }
  } else if (event.key === 'ArrowDown' && game.mode === 'aim') game.depth = Math.min(1, game.depth + 0.09);
  else if (event.key === 'ArrowUp' && game.mode === 'aim') game.depth = Math.max(0.08, game.depth - 0.09);
  else if (key === 'l') panelAction('log');
  else if (key === 'b') panelAction('shop');
  else if (key === 's' && unsoldValue(game.ledger) > 0) panelAction('sell');
  else if (key === 't') { game.baitArmed = !game.baitArmed; say(`Shrimp bait ${game.baitArmed ? 'armed for the next cast' : 'kept in the pocket'}.`); }
  else if (event.key === 'Escape') game.panel = 'none';
  else if (event.key === 'Enter') {
    if (game.panel === 'dayend') nextDay();
    else if (game.panel === 'catch') { game.panel = 'none'; checkDayEnd(); }
  }
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') releaseHold();
});

// ---- stage sizing and the loop ------------------------------------------------
function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) applyShot(game, shot);
else say('Dawn at the pier. The King Tidefin feeds at the Deep Trench until 08:00.', 5);
game.hint = hintForMode();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
