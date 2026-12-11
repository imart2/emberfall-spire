// Emberfall Spire — the climb. Twelve floors of branching rooms generated
// from the run seed: battles, elites, rests, a merchant, strange events, and
// the Heartflame waiting at the top. Paths are real choices: elites guard
// relics, rests are scarce, and the merchant is never where you want him.
export const NODE_INFO = {
  battle: { glyph: '⚔', name: 'Battle' },
  elite: { glyph: '♛', name: 'Elite — relic' },
  rest: { glyph: '☾', name: 'Rest' },
  shop: { glyph: '⚖', name: 'Merchant' },
  event: { glyph: '?', name: 'Strange room' },
  boss: { glyph: '♨', name: 'The Heartflame' },
};

export function makeRng(seedText) {
  let h = 2166136261;
  for (const ch of String(seedText)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateMap(rng) {
  const FLOORS = 12;
  const rows = [];
  for (let f = 0; f < FLOORS; f += 1) {
    const width = f === 0 ? 3 : f === FLOORS - 1 ? 1 : 2 + Math.floor(rng() * 3);
    const row = [];
    for (let i = 0; i < width; i += 1) {
      let kind = 'battle';
      if (f === FLOORS - 1) kind = 'boss';
      else if (f === FLOORS - 2) kind = 'rest';
      else if (f >= 3) {
        const r = rng();
        if (r < 0.14) kind = 'elite';
        else if (r < 0.24) kind = 'rest';
        else if (r < 0.34) kind = 'shop';
        else if (r < 0.48) kind = 'event';
      } else if (f >= 1 && rng() < 0.18) kind = 'event';
      row.push({ floor: f, col: i, kind, next: [], done: false });
    }
    rows.push(row);
  }
  // Guarantee at least one elite and one shop on the way up.
  if (!rows.flat().some((n) => n.kind === 'elite')) rows[6][0].kind = 'elite';
  if (!rows.flat().some((n) => n.kind === 'shop')) rows[4][rows[4].length - 1].kind = 'shop';
  // Wire paths: each node reaches the nearest nodes on the floor above.
  for (let f = 0; f < FLOORS - 1; f += 1) {
    const cur = rows[f]; const above = rows[f + 1];
    cur.forEach((node, i) => {
      const frac = cur.length === 1 ? 0.5 : i / (cur.length - 1);
      const targets = new Set();
      above.forEach((up, j) => {
        const uf = above.length === 1 ? 0.5 : j / (above.length - 1);
        if (Math.abs(uf - frac) <= 0.51) targets.add(j);
      });
      if (!targets.size) targets.add(Math.min(above.length - 1, Math.round(frac * (above.length - 1))));
      node.next = [...targets].sort((a, b) => a - b);
    });
    // Every node above must be reachable from somewhere.
    above.forEach((up, j) => {
      if (!cur.some((n) => n.next.includes(j))) {
        const frac = above.length === 1 ? 0.5 : j / (above.length - 1);
        const i = Math.round(frac * (cur.length - 1));
        cur[i].next = [...new Set([...cur[i].next, j])].sort((a, b) => a - b);
      }
    });
  }
  return rows;
}

export const EVENTS = [
  {
    title: 'The Drowned Bell',
    body: 'A bell hangs in a flooded stairwell, tolling under black water. Something glints inside it.',
    choices: [
      { label: 'Ring it bare-handed', detail: 'Lose 6 HP. Gain a random relic.', effect: 'bell' },
      { label: 'Leave it tolling', detail: 'Heal 8 HP.', effect: 'heal8' },
    ],
  },
  {
    title: 'A Merchant of Memories',
    body: '“I buy the moments you would rather forget,” says the figure, opening an empty ledger.',
    choices: [
      { label: 'Sell a memory', detail: 'Remove a card from your deck. Gain 60 gold.', effect: 'sell' },
      { label: 'Keep them all', detail: 'Gain 25 gold.', effect: 'gold25' },
    ],
  },
  {
    title: 'The Kiln Shrine',
    body: 'An altar of fired brick. Offerings of ash are stacked in careful spirals.',
    choices: [
      { label: 'Offer your blood', detail: 'Lose 8 HP. Upgrade a random card.', effect: 'shrine' },
      { label: 'Offer your gold', detail: 'Pay 50 gold. Heal 20 HP.', effect: 'offer' },
      { label: 'Walk on', detail: 'Nothing happens.', effect: 'none' },
    ],
  },
  {
    title: 'A Sleeping Salamander',
    body: 'It breathes slow sparks in its sleep, curled around a clutch of warm eggs.',
    choices: [
      { label: 'Take an egg', detail: 'Gain a Fire Flask potion.', effect: 'egg' },
      { label: 'Warm your hands', detail: 'Heal 12 HP.', effect: 'heal12' },
    ],
  },
];
