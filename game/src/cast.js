// Casting and the bite. Hold to charge the cast, release to throw: power
// sets how far out the float lands, the depth dial sets how far the bait
// sinks. Then the fish talks through the float in its own tell pattern and
// the player has to read the big dip, not mash through the nibbles.

export function chargePower(heldSeconds, rodBonus) {
  const swing = 0.5 - 0.5 * Math.cos(Math.min(heldSeconds, 2.4) * 2.6);
  return Math.min(1, 0.12 + swing * (0.88 + rodBonus));
}

// Where the float lands, as a fraction across the water (0 at the pier).
export function castDistance(power) {
  return 0.18 + power * 0.72;
}

export function castQuality(power) {
  if (power > 0.92) return 'a huge cast, right over the drop-off';
  if (power > 0.65) return 'a long cast into open water';
  if (power > 0.38) return 'a neat cast past the pier shadow';
  return 'a short cast by the pilings';
}

// Build the bite schedule for one species: nibbles first (each dip smaller
// than the last pattern value), then the real take. Times in seconds from
// the float settling. Shrimp bait shortens the wait, never the reading.
export function biteSchedule(species, rand, baited) {
  const waitScale = baited ? 0.55 : 1;
  const events = [];
  let t = (1.6 + rand() * 2.6) * waitScale;
  const pattern = species.tellPattern;
  for (let i = 0; i < pattern.length - 1; i++) {
    events.push({ at: t, dip: pattern[i] * 0.55, kind: 'nibble' });
    t += 0.55 + rand() * 0.7;
  }
  events.push({ at: t + 0.25, dip: 1, kind: 'take' });
  return { events, takeAt: t + 0.25, window: species.id === 'mackerel' ? 0.55 : 0.85 };
}

// What a hook-set attempt means at this moment of the bite.
export function judgeHookSet(schedule, elapsed) {
  const sinceTake = elapsed - schedule.takeAt;
  if (sinceTake < -0.05) return { result: 'early', note: 'Too soon — that was only a nibble. The fish is gone.' };
  if (sinceTake <= schedule.window * 0.45) return { result: 'perfect', note: 'Perfect hook-set, right on the take!' };
  if (sinceTake <= schedule.window) return { result: 'hooked', note: 'Hooked! Now read the surges.' };
  return { result: 'late', note: 'Too late — it felt the hook and spat the bait.' };
}
