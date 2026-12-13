// Deterministic screenshot states (?shot=cover|bite|catch|shop). Each one
// poses the real game mid-moment — a fight with the log open, the take, a
// counted catch, the shop — so the screenshots are honest renders of play.

import { speciesById } from './species.js';
import { spotById } from './water.js';
import { newFight } from './tension.js';

function entry(speciesId, kg, cm, value, at, spot, sold = false) {
  return { speciesId, name: speciesById(speciesId).name, kg, cm, value, at, spot, sold };
}

function morningCreel(ledger) {
  ledger.catches = [
    entry('sprat', 0.24, 21, 4, '06:32', 'Sunny Shallows', true),
    entry('perch', 1.18, 38, 27, '07:04', 'Sunny Shallows', true),
    entry('mackerel', 1.92, 52, 68, '07:36', 'Kelp Bed'),
    entry('wrasse', 1.64, 44, 51, '08:08', 'Kelp Bed'),
    entry('perch', 0.86, 34, 19, '08:40', 'Sunny Shallows'),
    entry('eel', 2.31, 71, 112, '09:12', 'Kelp Bed'),
    entry('cod', 4.86, 78, 141, '09:44', 'Deep Trench'),
  ];
  ledger.totalCaught = 7;
  ledger.bestKg = 4.86;
  ledger.bestName = 'Trench Cod';
  ledger.coins = 214;
  ledger.soldToday = 31;
  ledger.bait = 3;
  ledger.owned.rod = true;
}

export function applyShot(game, name) {
  const ledger = game.ledger;
  morningCreel(ledger);
  game.shotFrozen = true;

  if (name === 'cover') {
    // Dawn at the trench: the King Tidefin is on, tension high, log open
    // showing the seven fish and what the morning is already worth.
    game.hour = 6.72;
    game.spot = spotById('trench');
    game.mode = 'fight';
    game.panel = 'log';
    game.depth = 0.72;
    const species = speciesById('tidefin');
    game.fight = newFight(species, 8.4, true);
    game.fight.tension = 0.78;
    game.fight.distance = 0.52;
    game.fight.stamina = game.fight.staminaMax * 0.62;
    game.tension = 0.78;
    game.hooked = { species, x: 618, y: 478, size: 196, dir: -1, surging: false, warn: 0.55 };
    game.pendingCatch = { speciesId: 'tidefin', name: species.name, kg: 8.4, cm: 96, value: 714 };
    game.floatPos = { x: 618, y: 302 };
    game.message = 'King Tidefin on the line at dawn!';
    game.hint = 'HOLD Space / mouse to reel · RELEASE when it surges · red tension snaps the line';
    game.lean = -0.06;
  } else if (name === 'bite') {
    // Dusk in the kelp: two teasing nibbles are past, the float has just
    // vanished, and the strike window is open.
    game.hour = 17.05;
    game.spot = spotById('kelp');
    game.mode = 'bite';
    game.panel = 'none';
    game.depth = 0.55;
    game.floatPos = { x: 806, y: 302 };
    game.bobberDip = 1;
    game.rings = [
      { age: 0.12, life: 1.1 },
      { age: 0.45, life: 1.1 },
      { age: 0.8, life: 1.1 },
    ];
    game.message = 'The float vanishes — strike now!';
    game.hint = 'One teasing nibble, then it commits: that tell says Emberfin. SPACE to hook!';
    game.splashAt(806, 302, 26);
  } else if (name === 'catch') {
    // The eighth fish of the day, counted on the card with the new total.
    game.hour = 17.42;
    game.spot = spotById('kelp');
    game.mode = 'aim';
    game.panel = 'catch';
    ledger.catches.push(entry('emberfin', 1.72, 46, 67, '17:25', 'Kelp Bed'));
    ledger.totalCaught = 8;
    game.lastCatch = ledger.catches[ledger.catches.length - 1];
    game.hint = 'Every catch is counted in the log — sell the creel at the shop before dusk.';
    game.splashAt(430, 302, 30);
  } else if (name === 'shop') {
    // Midday at the pier shop: gear that changes the cast, creel to sell.
    game.hour = 13.2;
    game.spot = spotById('shallows');
    game.mode = 'aim';
    game.panel = 'shop';
    ledger.coins = 186;
    ledger.owned.line = true;
    game.depth = 0.4;
    game.hint = 'Gear changes the fishing: rod for distance, braid for tension, glow lure for the deep rarities.';
  }
  return game;
}
