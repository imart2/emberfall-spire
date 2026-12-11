// Emberfall Spire — the card pool. Three schools (Ember, Frost, Stone) plus
// neutral tricks. Every card is data; combat.js interprets the effect fields:
// dmg, hits, block, draw, energy, heat (raise/lower the Heat meter), burn
// (damage over time on enemies), vuln, weak, strength, heal, exhaust, all.
export const SCHOOLS = {
  ember: { name: 'Ember', color: '#ff7a3c', glyph: '▲' },
  frost: { name: 'Frost', color: '#6fd3ff', glyph: '❄' },
  stone: { name: 'Stone', color: '#d8b36a', glyph: '◆' },
  trick: { name: 'Trick', color: '#c792ff', glyph: '✦' },
};

export const CARDS = {
  // --- starter deck ---
  spark:      { name: 'Spark Jab', school: 'ember', cost: 1, rarity: 'starter', dmg: 6, heat: 1, text: 'Deal 6. +1 Heat.' },
  guard:      { name: 'Ash Guard', school: 'stone', cost: 1, rarity: 'starter', block: 5, text: 'Gain 5 Block.' },
  chill:      { name: 'Chill Touch', school: 'frost', cost: 1, rarity: 'starter', dmg: 4, heat: -1, text: 'Deal 4. Vent 1 Heat.' },
  // --- ember: damage that stokes Heat ---
  flare:      { name: 'Flare Arc', school: 'ember', cost: 1, rarity: 'common', dmg: 8, heat: 1, text: 'Deal 8. +1 Heat.' },
  cinder:     { name: 'Cinder Rain', school: 'ember', cost: 2, rarity: 'common', dmg: 5, all: true, heat: 2, text: 'Deal 5 to ALL enemies. +2 Heat.' },
  kindle:     { name: 'Kindle', school: 'ember', cost: 0, rarity: 'common', heat: 2, draw: 1, text: '+2 Heat. Draw 1.' },
  immolate:   { name: 'Immolate', school: 'ember', cost: 2, rarity: 'uncommon', dmg: 14, heat: 3, burn: 3, text: 'Deal 14, apply 3 Burn. +3 Heat.' },
  wildfire:   { name: 'Wildfire', school: 'ember', cost: 3, rarity: 'rare', dmg: 10, all: true, burn: 4, heat: 3, text: 'Deal 10 to ALL, 4 Burn each. +3 Heat.' },
  backdraft:  { name: 'Backdraft', school: 'ember', cost: 1, rarity: 'uncommon', dmgPerHeat: 2, heat: -99, text: 'Deal 2 per Heat, then vent ALL Heat.' },
  pyre:       { name: 'Funeral Pyre', school: 'ember', cost: 2, rarity: 'rare', dmg: 9, hits: 3, heat: 2, exhaust: true, text: 'Deal 9 three times. +2 Heat. Exhaust.' },
  sear:       { name: 'Sear', school: 'ember', cost: 1, rarity: 'common', dmg: 5, burn: 2, heat: 1, text: 'Deal 5, apply 2 Burn. +1 Heat.' },
  // --- frost: vent Heat, weaken, control ---
  rime:       { name: 'Rime Shield', school: 'frost', cost: 1, rarity: 'common', block: 7, heat: -2, text: 'Gain 7 Block. Vent 2 Heat.' },
  shatter:    { name: 'Shatter', school: 'frost', cost: 2, rarity: 'uncommon', dmg: 12, vuln: 2, heat: -1, text: 'Deal 12, apply 2 Vulnerable. Vent 1 Heat.' },
  deepfreeze: { name: 'Deep Freeze', school: 'frost', cost: 2, rarity: 'rare', weak: 3, vuln: 2, all: true, heat: -3, text: 'ALL enemies: 3 Weak, 2 Vulnerable. Vent 3 Heat.' },
  glacier:    { name: 'Glacier Wall', school: 'frost', cost: 2, rarity: 'uncommon', block: 14, heat: -2, text: 'Gain 14 Block. Vent 2 Heat.' },
  hail:       { name: 'Hailstorm', school: 'frost', cost: 1, rarity: 'common', dmg: 3, hits: 3, heat: -1, text: 'Deal 3 three times. Vent 1 Heat.' },
  coldfront:  { name: 'Cold Front', school: 'frost', cost: 0, rarity: 'common', heat: -3, draw: 1, text: 'Vent 3 Heat. Draw 1.' },
  // --- stone: block that hits back ---
  bulwark:    { name: 'Bulwark', school: 'stone', cost: 2, rarity: 'common', block: 12, text: 'Gain 12 Block.' },
  slam:       { name: 'Shield Slam', school: 'stone', cost: 1, rarity: 'uncommon', dmgFromBlock: true, text: 'Deal damage equal to your Block.' },
  quake:      { name: 'Quake', school: 'stone', cost: 2, rarity: 'uncommon', dmg: 8, all: true, weak: 1, text: 'Deal 8 to ALL, 1 Weak each.' },
  bedrock:    { name: 'Bedrock Stance', school: 'stone', cost: 1, rarity: 'rare', block: 6, strength: 2, text: 'Gain 6 Block and 2 Strength.' },
  avalanche:  { name: 'Avalanche', school: 'stone', cost: 3, rarity: 'rare', dmg: 22, text: 'Deal 22.' },
  brace:      { name: 'Brace', school: 'stone', cost: 0, rarity: 'common', block: 4, text: 'Gain 4 Block.' },
  // --- tricks: draw, energy, tempo ---
  foresight:  { name: 'Foresight', school: 'trick', cost: 1, rarity: 'common', draw: 2, text: 'Draw 2.' },
  surge:      { name: 'Second Wind', school: 'trick', cost: 0, rarity: 'uncommon', energy: 2, exhaust: true, text: 'Gain 2 Energy. Exhaust.' },
  hexmark:    { name: 'Hex Mark', school: 'trick', cost: 1, rarity: 'common', vuln: 2, draw: 1, text: 'Apply 2 Vulnerable. Draw 1.' },
  siphon:     { name: 'Siphon', school: 'trick', cost: 1, rarity: 'uncommon', dmg: 6, heal: 4, text: 'Deal 6. Heal 4.' },
  gambit:     { name: 'Ash Gambit', school: 'trick', cost: 1, rarity: 'rare', draw: 3, energy: 1, exhaust: true, text: 'Draw 3, gain 1 Energy. Exhaust.' },
  mirror:     { name: 'Mirror Ward', school: 'trick', cost: 1, rarity: 'uncommon', block: 5, draw: 1, text: 'Gain 5 Block. Draw 1.' },
};

export const STARTER_DECK = [
  'spark', 'spark', 'spark', 'spark', 'guard', 'guard', 'guard', 'guard', 'chill', 'chill',
];

export const RELICS = [
  { id: 'coalheart', name: 'Coal Heart', glyph: '♥', text: 'Start each fight with 2 Heat.' },
  { id: 'bellows', name: 'Bellows', glyph: '≋', text: 'Your first Ember card each turn gives +1 extra Heat and +3 damage.' },
  { id: 'frostvein', name: 'Frost Vein', glyph: '❄', text: 'Venting Heat heals you 1 per 2 vented.' },
  { id: 'anvil', name: 'Pocket Anvil', glyph: '⚒', text: 'Start each fight with 6 Block.' },
  { id: 'lantern', name: 'Storm Lantern', glyph: '✦', text: 'Draw 1 extra card on turn 1.' },
  { id: 'phoenix', name: 'Phoenix Down', glyph: '♨', text: 'Once per run, survive death at 15 HP.' },
  { id: 'lens', name: 'Ember Lens', glyph: '◎', text: 'Heat adds +1 damage per point instead of per 2.' },
  { id: 'boots', name: 'Cinder Boots', glyph: '»', text: 'Gain 1 Energy on turn 1.' },
];

export const POTIONS = [
  { id: 'fire', name: 'Fire Flask', glyph: '♨', text: 'Deal 12 to a random enemy, +2 Heat.' },
  { id: 'frost', name: 'Frost Flask', glyph: '❄', text: 'Gain 12 Block, vent all Heat.' },
  { id: 'vigor', name: 'Vigor Draught', glyph: '✚', text: 'Heal 12 HP.' },
  { id: 'swift', name: 'Swift Tonic', glyph: '»', text: 'Draw 3, gain 1 Energy.' },
];

export function rewardPool(rng) {
  const ids = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const roll = rng();
  const want = roll < 0.55 ? 'common' : roll < 0.87 ? 'uncommon' : 'rare';
  const pool = ids.filter((id) => CARDS[id].rarity === want);
  return pool[Math.floor(rng() * pool.length)];
}

// Upgraded copies are stored as "id+" in the deck; numbers scale here.
export function cardDef(id) {
  const up = id.endsWith('+');
  const base = CARDS[up ? id.slice(0, -1) : id];
  if (!up) return { ...base, id, upgraded: false };
  const c = { ...base, id, upgraded: true, name: base.name + '+' };
  if (c.dmg) c.dmg = Math.round(c.dmg * 1.5);
  if (c.block) c.block = Math.round(c.block * 1.5);
  if (c.burn) c.burn += 1;
  if (c.draw) c.draw += 0; // draw stays; cost drops instead for utility
  if (!base.dmg && !base.block && c.cost > 0) c.cost -= 1;
  c.text = base.text.replace(/\d+/g, (n) => {
    const v = Number(n);
    return String(base.dmg || base.block ? Math.round(v * 1.5) : v);
  });
  return c;
}
