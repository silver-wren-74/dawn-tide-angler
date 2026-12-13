// The day log and the pier shop: what the day was worth, counted catch by
// catch, and the gear that changes how the next cast fishes. Coins persist
// across days; the log resets each dawn and is the score that matters.

export const UPGRADES = [
  {
    id: 'rod', name: 'Carbon Rod', price: 120, once: true,
    note: 'Longer casts, softer hands: +18% cast power, tension loads 15% slower.',
  },
  {
    id: 'line', name: 'Braided Line', price: 90, once: true,
    note: 'The snap line moves from 100% to 112% tension.',
  },
  {
    id: 'lure', name: 'Glow Lure', price: 75, once: true,
    note: 'Glass eel and King Tidefin bite more than twice as often.',
  },
  {
    id: 'bait', name: 'Shrimp Bait ×5', price: 25, once: false,
    note: 'Five casts where the wait for a bite nearly halves.',
  },
];

export function newLedger() {
  return {
    coins: 40,
    day: 1,
    catches: [], // today's log entries, oldest first
    totalCaught: 0,
    bestKg: 0,
    bestName: '',
    owned: { rod: false, line: false, lure: false },
    bait: 2,
    soldToday: 0,
  };
}

export function recordCatch(ledger, caught, hourLabel, spotName) {
  const entry = { ...caught, at: hourLabel, spot: spotName, sold: false };
  ledger.catches.push(entry);
  ledger.totalCaught += 1;
  if (caught.kg > ledger.bestKg) {
    ledger.bestKg = caught.kg;
    ledger.bestName = caught.name;
  }
  return entry;
}

export function unsoldValue(ledger) {
  return ledger.catches.filter((c) => !c.sold).reduce((sum, c) => sum + c.value, 0);
}

export function dayWorth(ledger) {
  return ledger.catches.reduce((sum, c) => sum + c.value, 0);
}

export function dayWeight(ledger) {
  return Math.round(ledger.catches.reduce((sum, c) => sum + c.kg, 0) * 100) / 100;
}

export function sellAll(ledger) {
  const value = unsoldValue(ledger);
  for (const c of ledger.catches) c.sold = true;
  ledger.coins += value;
  ledger.soldToday += value;
  return value;
}

export function buyUpgrade(ledger, id) {
  const item = UPGRADES.find((u) => u.id === id);
  if (!item) return { ok: false, note: 'No such item.' };
  if (item.once && ledger.owned[id]) return { ok: false, note: `${item.name} is already yours.` };
  if (ledger.coins < item.price) return { ok: false, note: `Need ${item.price} coins for ${item.name}.` };
  ledger.coins -= item.price;
  if (id === 'bait') ledger.bait += 5;
  else ledger.owned[id] = true;
  return { ok: true, note: `Bought ${item.name}.` };
}

// The numbers the cast and fight read from the gear you own.
export function gearEffects(ledger) {
  return {
    castBonus: ledger.owned.rod ? 0.18 : 0,
    lineGrip: ledger.owned.rod ? 0.85 : 1,
    snapLine: ledger.owned.line ? 1.12 : 1,
    glowLure: ledger.owned.lure,
  };
}

export function startNextDay(ledger) {
  ledger.day += 1;
  ledger.catches = [];
  ledger.soldToday = 0;
}
