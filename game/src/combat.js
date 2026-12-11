// Emberfall Spire — combat engine. The twist is Heat: Ember cards stoke it,
// Frost cards vent it. Heat adds damage to every attack you play, but ending
// your turn at 8+ Heat burns you, and 10 is a furnace. Resonance rewards
// chaining one school: each consecutive card of the same school adds +2 to
// its damage or block. Enemies telegraph intents; you plan around them.
import { cardDef } from './cards.js';
import { ENEMIES, rollIntent } from './enemies.js';

export function makeEnemy(id, floor, rng) {
  const def = ENEMIES[id];
  const [lo, hi] = def.hp;
  const scale = 1 + Math.max(0, floor - 3) * 0.06;
  const hp = Math.round((lo + rng() * (hi - lo)) * scale);
  return {
    id, def, hp, maxHp: hp, block: 0, strength: 0,
    burn: 0, vuln: 0, weak: 0, intent: null, flash: 0,
  };
}

export function startCombat(run, enemyIds, rng) {
  const relics = new Set(run.relics);
  const c = {
    enemies: enemyIds.map((id) => makeEnemy(id, run.floor, rng)),
    drawPile: shuffle([...run.deck], rng),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 1,
    block: relics.has('anvil') ? 6 : 0,
    heat: relics.has('coalheart') ? 2 : 0,
    strength: 0, weak: 0, vuln: 0,
    resonanceSchool: null, resonance: 0,
    emberPlayedThisTurn: 0,
    log: [], floaters: [], over: false, won: false,
  };
  if (relics.has('boots')) c.energy += 1;
  drawCards(c, 5 + (relics.has('lantern') ? 1 : 0), rng);
  for (const e of c.enemies) e.intent = rollIntent(e, rng);
  log(c, 'The spire breathes. Enemies show their intent — plan around it.');
  return c;
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function drawCards(c, n, rng) {
  for (let i = 0; i < n; i += 1) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(c.discard, rng);
      c.discard = [];
      log(c, 'Discard shuffled back into the deck.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function log(c, text) { c.log.unshift(text); c.log = c.log.slice(0, 6); }
export function combatLog(c, text) { log(c, text); }

function floater(c, target, text, cls) {
  c.floaters.push({ target, text, cls, id: Math.random().toString(36).slice(2) });
}

export function heatBonus(run, c) {
  return run.relics.includes('lens') ? c.heat : Math.floor(c.heat / 2);
}

function damageEnemy(run, c, enemy, raw, source) {
  let dmg = raw;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = Date.now();
  floater(c, enemy, dealt > 0 ? `-${dealt}` : 'blocked', dealt > 0 ? 'dmg' : 'blk');
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    log(c, `${enemy.def.name} crumbles to ash.`);
    floater(c, enemy, 'ASH', 'kill');
  }
  return dealt;
}

export function aliveEnemies(c) { return c.enemies.filter((e) => !e.dead); }

// Play hand[index] at target (enemy object or null for self/all cards).
// Returns {ok, school} so the UI can play the right sound and animation.
export function playCard(run, c, index, target, rng) {
  const id = c.hand[index];
  if (!id || c.over) return { ok: false };
  const card = cardDef(id);
  if (card.cost > c.energy) return { ok: false, reason: 'energy' };
  const needsTarget = (card.dmg || card.dmgPerHeat || card.dmgFromBlock || card.burn || card.vuln || card.weak) && !card.all;
  if (needsTarget && (!target || target.dead)) return { ok: false, reason: 'target' };

  c.energy -= card.cost;
  c.hand.splice(index, 1);

  // Resonance: chaining one school builds power.
  if (c.resonanceSchool === card.school) c.resonance += 1;
  else { c.resonanceSchool = card.school; c.resonance = 0; }
  const reso = c.resonance * 2;
  if (reso > 0) log(c, `Resonance ×${c.resonance}: +${reso} to ${card.name}.`);

  const bellows = card.school === 'ember' && c.emberPlayedThisTurn === 0 && run.relics.includes('bellows');
  if (card.school === 'ember') c.emberPlayedThisTurn += 1;

  // Heat changes first so Backdraft can read the meter before venting.
  let vented = 0;
  if (card.heat) {
    if (card.heat <= -99) { vented = c.heat; }
    else if (card.heat < 0) vented = Math.min(c.heat, -card.heat);
    c.heat = Math.max(0, Math.min(10, c.heat + (card.heat <= -99 ? -c.heat : card.heat) + (bellows ? 1 : 0)));
    if (vented > 0 && run.relics.includes('frostvein')) {
      const heal = Math.floor(vented / 2);
      if (heal > 0) { run.hp = Math.min(run.maxHp, run.hp + heal); floater(c, 'player', `+${heal}`, 'heal'); }
    }
  }

  const targets = card.all ? aliveEnemies(c) : target ? [target] : [];
  let baseDmg = 0;
  if (card.dmg) baseDmg = card.dmg + c.strength + heatBonus(run, c) + reso + (bellows ? 3 : 0);
  if (card.dmgPerHeat) baseDmg = vented * card.dmgPerHeat + c.strength + reso;
  if (card.dmgFromBlock) baseDmg = c.block + reso;
  if (c.weak > 0 && baseDmg > 0) baseDmg = Math.floor(baseDmg * 0.75);

  for (const e of targets) {
    const hits = card.hits || 1;
    for (let h = 0; h < hits; h += 1) if (baseDmg > 0 && !e.dead) damageEnemy(run, c, e, baseDmg, card.name);
    if (!e.dead) {
      if (card.burn) { e.burn += card.burn; floater(c, e, `Burn ${e.burn}`, 'burn'); }
      if (card.vuln) { e.vuln += card.vuln; floater(c, e, 'Vulnerable', 'debuff'); }
      if (card.weak) { e.weak += card.weak; floater(c, e, 'Weak', 'debuff'); }
    }
  }
  if (card.block) {
    const gained = card.block + reso;
    c.block += gained;
    floater(c, 'player', `+${gained} Block`, 'blk');
  }
  if (card.strength) { c.strength += card.strength; floater(c, 'player', `+${card.strength} Str`, 'buff'); }
  if (card.heal) { run.hp = Math.min(run.maxHp, run.hp + card.heal); floater(c, 'player', `+${card.heal}`, 'heal'); }
  if (card.energy) c.energy += card.energy;
  if (card.draw) drawCards(c, card.draw, rng);

  log(c, `You play ${card.name}. Heat ${c.heat}/10.`);
  if (card.exhaust) c.exhaust.push(id); else c.discard.push(id);
  checkWin(c);
  return { ok: true, school: card.school };
}

function checkWin(c) {
  if (aliveEnemies(c).length === 0) { c.over = true; c.won = true; }
}

// End turn: Heat burns if too high, then enemies act on their intents,
// burn ticks, statuses decay, and a fresh hand is drawn.
export function endTurn(run, c, rng) {
  if (c.over) return;
  c.discard.push(...c.hand);
  c.hand = [];
  c.resonance = 0; c.resonanceSchool = null; c.emberPlayedThisTurn = 0;

  if (c.heat >= 8) {
    const burnDmg = c.heat - 5;
    run.hp -= burnDmg;
    floater(c, 'player', `-${burnDmg} Heat!`, 'burn');
    log(c, `The Heat turns on you: ${burnDmg} damage. Vent with Frost next time.`);
    c.heat = 5;
  }

  for (const e of aliveEnemies(c)) {
    if (e.burn > 0) {
      e.hp -= e.burn;
      floater(c, e, `-${e.burn} Burn`, 'burn');
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) { e.dead = true; log(c, `${e.def.name} burns out.`); continue; }
    }
    const move = e.intent;
    if (!move) continue;
    if (move.kind === 'attack') {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h += 1) {
        let dmg = move.dmg + e.strength;
        if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
        const blocked = Math.min(c.block, dmg);
        c.block -= blocked;
        const dealt = dmg - blocked;
        run.hp -= dealt;
        floater(c, 'player', dealt > 0 ? `-${dealt}` : 'blocked', dealt > 0 ? 'dmg' : 'blk');
      }
      log(c, `${e.def.name} uses ${move.label}.`);
    } else if (move.kind === 'block') {
      e.block += move.block;
      floater(c, e, `+${move.block} Block`, 'blk');
    } else if (move.kind === 'buff') {
      e.strength += move.strength;
      floater(c, e, `+${move.strength} Str`, 'buff');
      log(c, `${e.def.name} grows stronger (${move.label}).`);
    } else if (move.kind === 'debuff') {
      if (move.weak) c.weak += move.weak;
      if (move.vuln) c.vuln += move.vuln;
      floater(c, 'player', move.label, 'debuff');
      log(c, `${e.def.name} afflicts you: ${move.label}.`);
    }
    if (run.hp <= 0) break;
  }

  for (const e of c.enemies) {
    e.vuln = Math.max(0, e.vuln - 1);
    e.weak = Math.max(0, e.weak - 1);
    e.block = 0;
    if (!e.dead) e.intent = rollIntent(e, rng);
  }
  c.weak = Math.max(0, c.weak - 1);
  c.vuln = Math.max(0, c.vuln - 1);
  checkWin(c);
  if (c.over || run.hp <= 0) return;

  c.turn += 1;
  c.block = 0;
  c.energy = c.maxEnergy;
  drawCards(c, 5, rng);
  log(c, `Turn ${c.turn}. Heat ${c.heat}/10 — attacks +${heatBonus(run, c)}.`);
}
