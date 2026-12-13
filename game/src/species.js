// The eight fish of Dawn Tide Angler: where each one lives, when it feeds,
// how it announces a bite, how hard it fights, and what the shop pays for it.
// Shapes are parameters the renderer turns into a silhouette, so every
// species reads differently in the water and on the catch card.

export const SPECIES = [
  {
    id: 'sprat', name: 'Silver Sprat', spots: ['shallows'], depths: [0.15, 0.45],
    hours: [6, 18], weight: 34, kg: [0.08, 0.35], pricePerKg: 14,
    body: '#cfe3ee', belly: '#f4fafc', fin: '#8fb6c9', mark: 'stripe', markColor: '#5f8fa8',
    length: 0.72, girth: 0.30, tail: 'fork', fight: 0.35, stamina: 0.6,
    tell: 'three quick taps', tellPattern: [0.35, 0.35, 0.9], blurb: 'A bright little schooling fish that flashes near the surface.',
  },
  {
    id: 'perch', name: 'Dawn Perch', spots: ['shallows', 'kelp'], depths: [0.3, 0.65],
    hours: [6, 11], weight: 26, kg: [0.4, 1.6], pricePerKg: 22,
    body: '#e8a34c', belly: '#fbe3b8', fin: '#c46a2b', mark: 'bars', markColor: '#8a4a1d',
    length: 0.95, girth: 0.48, tail: 'round', fight: 0.55, stamina: 1.0,
    tell: 'two slow dips, then a pull', tellPattern: [0.5, 0.5, 1], blurb: 'Feeds hardest in the first light, stripes dark as pier shadows.',
  },
  {
    id: 'wrasse', name: 'Kelp Wrasse', spots: ['kelp'], depths: [0.45, 0.8],
    hours: [8, 17], weight: 22, kg: [0.6, 2.4], pricePerKg: 30,
    body: '#3f9e7a', belly: '#cdeeda', fin: '#256b52', mark: 'spots', markColor: '#e8f6c8',
    length: 1.0, girth: 0.52, tail: 'round', fight: 0.75, stamina: 1.3,
    tell: 'a sideways drag through the kelp', tellPattern: [0.65, 1], blurb: 'Green as the bed it hides in; it runs for the fronds when hooked.',
  },
  {
    id: 'emberfin', name: 'Emberfin', spots: ['shallows', 'kelp'], depths: [0.35, 0.7],
    hours: [15, 18], weight: 15, kg: [0.5, 1.9], pricePerKg: 38,
    body: '#d95436', belly: '#ffd9a8', fin: '#8f2f1d', mark: 'flame', markColor: '#ffb03a',
    length: 0.92, girth: 0.46, tail: 'fan', fight: 0.8, stamina: 1.2,
    tell: 'one teasing nibble, then it commits', tellPattern: [0.3, 1], blurb: 'Comes up glowing at dusk, as if it swallowed the sunset.',
  },
  {
    id: 'mackerel', name: 'Moon Mackerel', spots: ['kelp', 'trench'], depths: [0.25, 0.6],
    hours: [6, 10], weight: 18, kg: [0.7, 2.8], pricePerKg: 34,
    body: '#4a7fb5', belly: '#e8f2f8', fin: '#2c5378', mark: 'waves', markColor: '#20303e',
    length: 1.18, girth: 0.36, tail: 'fork', fight: 0.95, stamina: 1.4,
    tell: 'a fast rattle, gone if you blink', tellPattern: [0.4, 0.4, 0.4, 1], blurb: 'A dawn sprinter with a crescent mark behind the gill.',
  },
  {
    id: 'eel', name: 'Glass Eel', spots: ['kelp', 'trench'], depths: [0.7, 1],
    hours: [12, 18], weight: 12, kg: [0.9, 3.4], pricePerKg: 46,
    body: '#9fd8d2', belly: '#eefcf8', fin: '#5aa79e', mark: 'glowline', markColor: '#eaffb0',
    length: 1.55, girth: 0.22, tail: 'point', fight: 1.05, stamina: 1.7,
    tell: 'the bobber sinks slowly and keeps sinking', tellPattern: [0.45, 0.7, 1], blurb: 'Nearly transparent, with a thread of light down its spine.',
  },
  {
    id: 'cod', name: 'Trench Cod', spots: ['trench'], depths: [0.75, 1],
    hours: [6, 18], weight: 16, kg: [2.2, 7.5], pricePerKg: 28,
    body: '#7a6a4f', belly: '#e6dcc4', fin: '#57492f', mark: 'mottle', markColor: '#4a3d28',
    length: 1.3, girth: 0.58, tail: 'square', fight: 1.15, stamina: 2.2,
    tell: 'a heavy, patient weight on the line', tellPattern: [0.6, 0.6, 1], blurb: 'Old, slow and strong; it simply leans away from the pier.',
  },
  {
    id: 'tidefin', name: 'King Tidefin', spots: ['trench'], depths: [0.55, 0.95],
    hours: [6, 8], weight: 4, kg: [4.5, 11], pricePerKg: 85,
    body: '#2e4a8f', belly: '#d9e6ff', fin: '#c9a227', mark: 'crown', markColor: '#ffd95e',
    length: 1.45, girth: 0.55, tail: 'fan', fight: 1.5, stamina: 3.0,
    tell: 'stillness, then the whole float vanishes', tellPattern: [1], blurb: 'The dawn king of the trench. One cast in twenty even meets it.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0];
}

// Pick who is down there: spot, sink depth and the hour all filter the pool,
// a glow lure doubles the deep rarities, and the weights do the rest.
export function pickSpecies({ spot, depth, hour, glowLure, rand }) {
  const pool = [];
  for (const s of SPECIES) {
    if (!s.spots.includes(spot)) continue;
    if (depth < s.depths[0] - 0.12 || depth > s.depths[1] + 0.12) continue;
    if (hour < s.hours[0] || hour > s.hours[1]) continue;
    let w = s.weight;
    if (glowLure && (s.id === 'eel' || s.id === 'tidefin')) w *= 2.2;
    if (depth >= s.depths[0] && depth <= s.depths[1]) w *= 1.6;
    pool.push({ s, w });
  }
  if (pool.length === 0) return SPECIES[0];
  let roll = rand() * pool.reduce((sum, p) => sum + p.w, 0);
  for (const p of pool) {
    roll -= p.w;
    if (roll <= 0) return p.s;
  }
  return pool[pool.length - 1].s;
}

export function rollCatch(species, rand) {
  const t = Math.pow(rand(), 1.35); // big ones are rare
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const cm = Math.round(14 + Math.cbrt(kg) * 26 * species.length);
  const value = Math.max(2, Math.round(kg * species.pricePerKg * (0.9 + rand() * 0.25)));
  return { speciesId: species.id, name: species.name, kg: Math.round(kg * 100) / 100, cm, value };
}
