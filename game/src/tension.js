// The fight. Holding reels the fish in and loads the line; the fish surges
// in telegraphed bursts and reeling through a surge is what snaps lines.
// Letting go bleeds tension but gives line back, and a fully slack line
// lets the fish shake the hook. Reading the fish beats holding the button.

export function newFight(species, kg, perfectSet) {
  const heft = 0.7 + Math.min(1.6, kg / 3);
  return {
    speciesId: species.id,
    distance: 1, // 1 = at the cast point, 0 = at the pier
    tension: 0.32,
    stamina: species.stamina * heft * (perfectSet ? 0.85 : 1),
    staminaMax: species.stamina * heft * (perfectSet ? 0.85 : 1),
    fight: species.fight * heft,
    surgeIn: 1.1 + Math.random() * 1.2, // seconds until the next surge
    surging: 0, // seconds of surge remaining
    warn: 0, // telegraph time before a surge
    redTime: 0, // time spent past the snap line
    slackTime: 0,
    state: 'fighting',
  };
}

// Advance the fight one tick. `reeling` is the player's hold; `gear` carries
// the rod and line upgrades. Returns events the main loop turns into sound
// and splashes: 'surge-start', 'landed', 'snapped', 'escaped'.
export function stepFight(f, dt, reeling, gear) {
  const events = [];
  if (f.state !== 'fighting') return events;

  // Surge clock: a short visible warning (fish turns, line shivers), then
  // the run itself.
  if (f.surging > 0) {
    f.surging -= dt;
    if (f.surging <= 0) f.surgeIn = 1.4 + Math.random() * 1.8 / f.fight;
  } else {
    f.surgeIn -= dt;
    f.warn = f.surgeIn < 0.45 ? 1 - f.surgeIn / 0.45 : 0;
    if (f.surgeIn <= 0) {
      f.surging = 0.7 + Math.random() * 0.7;
      f.warn = 0;
      events.push('surge-start');
    }
  }
  const surging = f.surging > 0;

  // Tension: reeling loads it, a surge loads it far more, resting bleeds it.
  let load = 0;
  if (reeling) load += 0.15 + f.fight * 0.07;
  if (surging) load += reeling ? 0.55 * f.fight : 0.08 * f.fight;
  if (!reeling && !surging) load -= 0.7;
  if (!reeling && surging) load -= 0.34;
  f.tension = Math.max(0, Math.min(1.25, f.tension + load * dt * (gear.lineGrip ?? 1)));

  // Distance: you gain line while reeling under control, lose it on a run.
  const tired = 1 - f.stamina / f.staminaMax;
  if (reeling && f.tension < 1) {
    const gain = (0.085 + tired * 0.10) * (surging ? 0.25 : 1);
    f.distance -= gain * dt * 2.2;
    f.stamina -= dt * (f.tension > 0.45 && f.tension < 0.85 ? 0.30 : 0.16);
  }
  if (surging) f.distance += dt * 0.055 * f.fight * (reeling ? 0.35 : 1);
  if (!reeling && !surging) f.distance += dt * 0.012;
  f.distance = Math.max(0, Math.min(1.12, f.distance));

  // Failure clocks.
  const snapLine = gear.snapLine ?? 1;
  if (f.tension > snapLine) {
    f.redTime += dt;
    if (f.redTime > 0.75) {
      f.state = 'snapped';
      events.push('snapped');
      return events;
    }
  } else {
    f.redTime = Math.max(0, f.redTime - dt * 2);
  }
  if (f.tension < 0.06 && !reeling) {
    f.slackTime += dt;
    if (f.slackTime > 2.4) {
      f.state = 'escaped';
      events.push('escaped');
      return events;
    }
  } else {
    f.slackTime = 0;
  }

  if (f.distance <= 0.02 || f.stamina <= 0) {
    f.state = 'landed';
    events.push('landed');
  }
  return events;
}

export function tensionZone(tension) {
  if (tension < 0.25) return 'slack';
  if (tension < 0.6) return 'steady';
  if (tension < 0.85) return 'tight';
  if (tension <= 1) return 'danger';
  return 'snapping';
}
