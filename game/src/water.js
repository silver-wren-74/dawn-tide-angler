// The three fishing spots, the day clock that runs dawn to dusk, and the
// sky-and-water palettes the clock blends between. Spot and hour are real
// choices: they decide which species can even be under the float.

export const SPOTS = [
  {
    id: 'shallows', name: 'Sunny Shallows', key: '1',
    note: 'Sprat all day, perch at dawn, emberfin at dusk.',
    deep: '#1d6f8e', shallow: '#57b8c9', floor: '#d9c08a', kelp: 0.15, rocks: 3,
  },
  {
    id: 'kelp', name: 'Kelp Bed', key: '2',
    note: 'Wrasse in the fronds, eel below, mackerel early.',
    deep: '#14586b', shallow: '#3d9a8c', floor: '#8a9a6a', kelp: 1, rocks: 5,
  },
  {
    id: 'trench', name: 'Deep Trench', key: '3',
    note: 'Cod on the bottom; the King Tidefin only at dawn.',
    deep: '#0b2f52', shallow: '#2a6b96', floor: '#4a5a6e', kelp: 0.3, rocks: 7,
  },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) ?? SPOTS[0];
}

// The day runs 06:00 to 18:00. Every cast costs about half an hour of it.
export const DAY_START = 6;
export const DAY_END = 18;
export const CAST_MINUTES = 32;

export function clockLabel(hourFloat) {
  const h = Math.floor(hourFloat);
  const m = Math.floor((hourFloat - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayPhase(hourFloat) {
  if (hourFloat < 8) return 'dawn';
  if (hourFloat < 11) return 'morning';
  if (hourFloat < 14.5) return 'midday';
  if (hourFloat < 16.5) return 'afternoon';
  return 'dusk';
}

// Keyframed sky palettes; paletteAt blends the two nearest by the clock so
// the light visibly travels while you fish.
const SKIES = [
  { hour: 6, top: '#3a4a8f', mid: '#e88a5a', low: '#ffd9a0', sun: '#fff0c0', cloud: '#f7c9a8' },
  { hour: 8.5, top: '#4a90c9', mid: '#a8d4ec', low: '#fdf3d8', sun: '#fff8dc', cloud: '#ffffff' },
  { hour: 13, top: '#3d8fd1', mid: '#9fd8f2', low: '#eafafc', sun: '#ffffff', cloud: '#ffffff' },
  { hour: 16.5, top: '#5a7fc0', mid: '#f2b879', low: '#ffe3b0', sun: '#ffe9b0', cloud: '#ffd9b8' },
  { hour: 18, top: '#4a3a7a', mid: '#e06a4a', low: '#ffb37a', sun: '#ffd0a0', cloud: '#e8a88a' },
];

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}

export function paletteAt(hourFloat) {
  const h = Math.max(DAY_START, Math.min(DAY_END, hourFloat));
  let lo = SKIES[0];
  let hi = SKIES[SKIES.length - 1];
  for (let i = 0; i < SKIES.length - 1; i++) {
    if (h >= SKIES[i].hour && h <= SKIES[i + 1].hour) {
      lo = SKIES[i];
      hi = SKIES[i + 1];
      break;
    }
  }
  const t = hi.hour === lo.hour ? 0 : (h - lo.hour) / (hi.hour - lo.hour);
  const out = {};
  for (const key of ['top', 'mid', 'low', 'sun', 'cloud']) out[key] = mixHex(lo[key], hi[key], t);
  // Sun arcs from the left horizon at dawn to the right at dusk.
  const dayT = (h - DAY_START) / (DAY_END - DAY_START);
  out.sunX = 0.14 + dayT * 0.72;
  out.sunY = 0.34 - Math.sin(dayT * Math.PI) * 0.22;
  out.phase = dayPhase(h);
  return out;
}

// Depth is a fraction of the water column: 0 at the surface, 1 on the floor.
export function depthLabel(depth) {
  if (depth < 0.35) return 'near surface';
  if (depth < 0.65) return 'mid-water';
  if (depth < 0.88) return 'deep';
  return 'on the bottom';
}
