// Emberfall Spire — the things that live in the burning tower. Each enemy is
// a small intent machine: a weighted move list the combat engine telegraphs
// one turn ahead, so every hit you take was readable first.
export const ENEMIES = {
  ashimp: {
    name: 'Ash Imp', hp: [18, 24], hue: 18, shape: 'imp',
    moves: [
      { kind: 'attack', dmg: 6, w: 3, label: 'Scratch' },
      { kind: 'attack', dmg: 3, hits: 2, w: 2, label: 'Double Swipe' },
      { kind: 'buff', strength: 2, w: 1, label: 'Stoke' },
    ],
  },
  cinderwolf: {
    name: 'Cinder Wolf', hp: [26, 34], hue: 32, shape: 'wolf',
    moves: [
      { kind: 'attack', dmg: 9, w: 3, label: 'Lunge' },
      { kind: 'attack', dmg: 5, w: 2, label: 'Snap' },
      { kind: 'debuff', weak: 1, w: 1, label: 'Smoke Howl' },
    ],
  },
  slagbrute: {
    name: 'Slag Brute', hp: [44, 54], hue: 8, shape: 'brute',
    moves: [
      { kind: 'attack', dmg: 13, w: 2, label: 'Overhead Slam' },
      { kind: 'block', block: 10, w: 2, label: 'Harden' },
      { kind: 'attack', dmg: 7, w: 2, label: 'Backhand' },
    ],
  },
  pyrepriest: {
    name: 'Pyre Priest', hp: [30, 38], hue: 275, shape: 'priest',
    moves: [
      { kind: 'attack', dmg: 8, w: 2, label: 'Ember Bolt' },
      { kind: 'buff', strength: 3, w: 1, label: 'Litany of Coals' },
      { kind: 'debuff', vuln: 2, w: 2, label: 'Brand' },
      { kind: 'block', block: 8, w: 1, label: 'Ash Veil' },
    ],
  },
  glasswraith: {
    name: 'Glass Wraith', hp: [24, 30], hue: 195, shape: 'wraith',
    moves: [
      { kind: 'attack', dmg: 4, hits: 3, w: 2, label: 'Shard Flurry' },
      { kind: 'attack', dmg: 11, w: 2, label: 'Pierce' },
      { kind: 'debuff', weak: 2, w: 1, label: 'Cold Stare' },
    ],
  },
  kilngolem: {
    name: 'Kiln Golem', hp: [58, 70], hue: 24, shape: 'golem', elite: true,
    moves: [
      { kind: 'attack', dmg: 15, w: 2, label: 'Kiln Fist' },
      { kind: 'block', block: 14, w: 2, label: 'Firebrick Shell' },
      { kind: 'buff', strength: 2, w: 1, label: 'Overfire' },
      { kind: 'attack', dmg: 6, hits: 2, w: 2, label: 'Twin Pistons' },
    ],
  },
  sootknight: {
    name: 'Soot Knight', hp: [52, 62], hue: 220, shape: 'knight', elite: true,
    moves: [
      { kind: 'attack', dmg: 12, w: 3, label: 'Cinder Blade' },
      { kind: 'block', block: 12, w: 1, label: 'Soot Aegis' },
      { kind: 'debuff', vuln: 1, w: 1, label: 'Challenge' },
      { kind: 'attack', dmg: 18, w: 1, label: 'Execution Arc' },
    ],
  },
  heartflame: {
    name: 'The Heartflame, Unbound', hp: [130, 130], hue: 45, shape: 'heart', boss: true,
    moves: [
      { kind: 'attack', dmg: 14, w: 2, label: 'Solar Lash' },
      { kind: 'attack', dmg: 6, hits: 3, w: 2, label: 'Corona' },
      { kind: 'buff', strength: 2, w: 1, label: 'Feed the Fire' },
      { kind: 'debuff', weak: 2, w: 1, label: 'Blinding Glare' },
      { kind: 'block', block: 16, w: 1, label: 'Ashen Mantle' },
    ],
  },
};

export function encounterFor(floor, kind, rng) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (kind === 'boss') return ['heartflame', 'ashimp'];
  if (kind === 'elite') return [pick(['kilngolem', 'sootknight'])];
  if (floor <= 2) return [pick(['ashimp', 'cinderwolf'])];
  if (floor <= 5) return rng() < 0.5 ? [pick(['slagbrute', 'pyrepriest'])] : [pick(['ashimp', 'glasswraith']), pick(['cinderwolf', 'ashimp'])];
  return rng() < 0.45
    ? [pick(['slagbrute', 'pyrepriest', 'glasswraith']), pick(['ashimp', 'cinderwolf'])]
    : [pick(['slagbrute', 'glasswraith', 'pyrepriest'])];
}

export function rollIntent(enemy, rng) {
  const moves = enemy.def.moves;
  let total = 0;
  for (const m of moves) total += m.w;
  let r = rng() * total;
  for (const m of moves) { r -= m.w; if (r <= 0) return m; }
  return moves[0];
}

export function intentText(move, strength) {
  if (!move) return '';
  if (move.kind === 'attack') {
    const d = move.dmg + strength;
    return move.hits ? `⚔ ${d}×${move.hits} ${move.label}` : `⚔ ${d} ${move.label}`;
  }
  if (move.kind === 'block') return `🛡 ${move.block} ${move.label}`;
  if (move.kind === 'buff') return `↑ +${move.strength} Str ${move.label}`;
  return `☠ ${move.label}`;
}
