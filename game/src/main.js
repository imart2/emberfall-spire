// Emberfall Spire — run state and screens. You are the Ashwarden, climbing a
// burning tower to rebind the Heartflame. Twelve floors, one deck, and a Heat
// meter that makes every Ember card a small act of arson against yourself.
import { STARTER_DECK, RELICS, POTIONS, rewardPool, cardDef } from './cards.js';
import { encounterFor } from './enemies.js';
import { generateMap, makeRng, EVENTS, NODE_INFO } from './map.js';
import { startCombat, playCard, endTurn, aliveEnemies, heatBonus, combatLog } from './combat.js';
import { el, cardElement, enemyElement, heatMeter, mapElement } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let run = null;
let screen = 'title';
let selectedCard = null; // hand index awaiting a target
let showDeck = false;

function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, floor: 0, hp: 72, maxHp: 72, gold: 99,
    deck: [...STARTER_DECK], relics: [], potions: ['fire'],
    map: generateMap(rng), current: null, combat: null,
    phoenixUsed: false, kills: 0, cardsPlayed: 0, startedAt: Date.now(),
  };
}

function reachableNodes() {
  if (!run.current) return run.map[0];
  return run.current.next.map((j) => run.map[run.current.floor + 1][j]);
}

function topBar() {
  const bar = el('div', 'topbar');
  bar.append(el('span', 'brand', '♨ EMBERFALL SPIRE'));
  bar.append(el('span', 'stat', `♥ ${Math.max(0, run.hp)} / ${run.maxHp}`));
  bar.append(el('span', 'stat', `⛃ ${run.gold} gold`));
  bar.append(el('span', 'stat', `Floor ${run.floor + 1} / 12`));
  const relicText = run.relics.map((id) => RELICS.find((r) => r.id === id)?.glyph).join(' ');
  bar.append(el('span', 'stat relics', relicText || 'no relics yet'));
  const deckBtn = el('button', 'chip', `Deck (${run.deck.length})`);
  deckBtn.addEventListener('click', () => { showDeck = !showDeck; render(); });
  bar.append(deckBtn);
  const muteBtn = el('button', 'chip', isMuted() ? 'Sound: off' : 'Sound: on');
  muteBtn.addEventListener('click', () => { setMuted(!isMuted()); render(); });
  bar.append(muteBtn);
  return bar;
}

function deckOverlay() {
  const wrap = el('div', 'overlay');
  const panel = el('div', 'panel wide');
  panel.append(el('h2', '', `Your deck (${run.deck.length} cards)`));
  const grid = el('div', 'card-grid');
  [...run.deck].sort().forEach((id) => grid.append(cardElement(id, { small: true })));
  panel.append(grid);
  const close = el('button', 'primary', 'Close');
  close.addEventListener('click', () => { showDeck = false; render(); });
  panel.append(close);
  wrap.append(panel);
  return wrap;
}

function titleScreen() {
  const wrap = el('div', 'screen title-screen');
  wrap.append(el('div', 'title-flame', '♨'));
  wrap.append(el('h1', 'game-title', 'EMBERFALL SPIRE'));
  wrap.append(el('p', 'tagline', 'A roguelike deckbuilder about playing with fire — literally.'));
  wrap.append(el('p', 'lore', 'The Heartflame that warmed the valley has broken its binding and set the spire alight. You are the Ashwarden. Climb twelve floors, build a deck from Ember, Frost and Stone, and rebind it — before your own Heat burns you.'));
  const how = el('div', 'how-grid');
  const items = [
    ['▲ Ember stokes Heat', 'Heat adds damage to every attack. End a turn at 8+ and it burns you.'],
    ['❄ Frost vents Heat', 'Cool the meter, weaken enemies, and set up the next inferno.'],
    ['✦ Resonance', 'Chain cards of one school: each repeat adds +2 damage or block.'],
    ['⚔ Read intents', 'Every enemy telegraphs its next move. Block the slam, punish the buff.'],
  ];
  items.forEach(([h, b]) => {
    const box = el('div', 'how-box');
    box.append(el('h3', '', h), el('p', '', b));
    how.append(box);
  });
  wrap.append(how);
  const seedRow = el('div', 'seed-row');
  const input = el('input', 'seed-input');
  input.placeholder = 'Run seed (optional)';
  input.value = params.get('seed') || '';
  const start = el('button', 'primary big', 'Begin the climb');
  start.addEventListener('click', () => {
    run = newRun(input.value.trim() || `spire-${Math.floor(Math.random() * 1e9)}`);
    screen = 'map';
    sfx.turn();
    render();
  });
  seedRow.append(input, start);
  wrap.append(seedRow);
  wrap.append(el('p', 'keys-hint', 'Mouse to play cards · keys 1–9 play a card · E ends turn · same seed, same spire'));
  return wrap;
}

function mapScreen() {
  const wrap = el('div', 'screen');
  wrap.append(topBar());
  wrap.append(el('h2', 'screen-title', run.current ? 'Choose your next room' : 'The spire rises. Choose a door.'));
  wrap.append(el('p', 'hint', '⚔ battle · ♛ elite (relic) · ☾ rest · ⚖ merchant · ? strange room · ♨ the Heartflame. Paths only go up.'));
  wrap.append(mapElement(run.map, run.current, reachableNodes(), enterNode));
  return wrap;
}

function enterNode(node) {
  run.current = node;
  run.floor = node.floor;
  node.done = true;
  selectedCard = null;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    run.combat = startCombat(run, encounterFor(node.floor, node.kind, run.rng), run.rng);
    screen = 'combat';
  } else if (node.kind === 'rest') screen = 'rest';
  else if (node.kind === 'shop') { run.shop = makeShop(); screen = 'shop'; }
  else { run.event = EVENTS[Math.floor(run.rng() * EVENTS.length)]; run.eventDone = null; screen = 'event'; }
  render();
}

function makeShop() {
  return {
    cards: [rewardPool(run.rng), rewardPool(run.rng), rewardPool(run.rng)]
      .map((id) => ({ id, price: 45 + Math.floor(run.rng() * 40), sold: false })),
    potion: { id: POTIONS[Math.floor(run.rng() * POTIONS.length)].id, price: 35, sold: false },
    removePrice: 75, removed: false,
  };
}

function combatScreen() {
  const c = run.combat;
  const wrap = el('div', 'screen combat-screen');
  wrap.append(topBar());
  const arena = el('div', 'arena');
  const player = el('div', 'player-side');
  player.append(el('div', 'player-art', '♨'));
  player.append(el('div', 'enemy-name', 'The Ashwarden'));
  const pbar = el('div', 'hpbar big');
  const pfill = el('div', 'hpfill player-fill');
  pfill.style.width = `${Math.max(0, (run.hp / run.maxHp) * 100)}%`;
  pbar.append(pfill, el('span', 'hptext', `${Math.max(0, run.hp)} / ${run.maxHp}`));
  player.append(pbar);
  const ptags = [];
  if (c.block) ptags.push(`🛡 Block ${c.block}`);
  if (c.strength) ptags.push(`Strength +${c.strength}`);
  if (c.weak) ptags.push(`Weak ${c.weak}`);
  if (c.vuln) ptags.push(`Vulnerable ${c.vuln}`);
  if (c.resonance) ptags.push(`Resonance ×${c.resonance}`);
  player.append(el('div', 'tags', ptags.join(' · ') || ' '));
  player.append(heatMeter(c.heat, heatBonus(run, c)));
  const potionRow = el('div', 'potion-row');
  run.potions.forEach((pid, i) => {
    const p = POTIONS.find((x) => x.id === pid);
    const btn = el('button', 'chip potion', `${p.glyph} ${p.name}`);
    btn.title = p.text;
    btn.addEventListener('click', () => usePotion(i));
    potionRow.append(btn);
  });
  player.append(potionRow);
  arena.append(player);

  const foes = el('div', 'foes');
  c.enemies.forEach((enemy) => {
    foes.append(enemyElement(enemy, {
      targetable: selectedCard != null && !enemy.dead,
      onClick: () => {
        if (selectedCard != null) tryPlay(selectedCard, enemy);
      },
    }));
  });
  arena.append(foes);
  // floating combat text
  c.floaters.slice(-8).forEach((f, i) => {
    const node = el('div', `floater ${f.cls}`, f.text);
    node.style.left = f.target === 'player' ? '16%' : `${58 + (i % 3) * 12}%`;
    node.style.top = `${26 + (i % 4) * 7}%`;
    arena.append(node);
  });
  wrap.append(arena);

  const mid = el('div', 'combat-mid');
  mid.append(el('span', 'pile', `Draw pile ${c.drawPile.length}`));
  mid.append(el('span', 'energy', `⚡ Energy ${c.energy} / ${c.maxEnergy}`));
  mid.append(el('span', 'pile', `Discard ${c.discard.length}`));
  const endBtn = el('button', 'primary end-turn', 'End Turn (E)');
  endBtn.addEventListener('click', doEndTurn);
  mid.append(endBtn);
  wrap.append(mid);
  if (selectedCard != null) wrap.append(el('p', 'hint target-hint', 'Choose a target — click an enemy, or press Esc to cancel.'));

  const hand = el('div', 'hand');
  c.hand.forEach((id, i) => {
    const card = cardDef(id);
    hand.append(cardElement(id, {
      key: i + 1,
      disabled: card.cost > c.energy,
      selected: selectedCard === i,
      onClick: () => onCardClick(i),
    }));
  });
  wrap.append(hand);
  const logBox = el('div', 'combat-log', c.log.join('  ·  '));
  wrap.append(logBox);
  return wrap;
}

function onCardClick(i) {
  const c = run.combat;
  const card = cardDef(c.hand[i]);
  if (card.cost > c.energy) return;
  const needsTarget = (card.dmg || card.dmgPerHeat || card.dmgFromBlock || card.burn || card.vuln || card.weak) && !card.all;
  const foes = aliveEnemies(c);
  if (needsTarget && foes.length > 1) {
    selectedCard = selectedCard === i ? null : i;
    render();
    return;
  }
  tryPlay(i, needsTarget ? foes[0] : null);
}

function tryPlay(i, target) {
  const result = playCard(run, run.combat, i, target, run.rng);
  selectedCard = null;
  if (result.ok) {
    run.cardsPlayed += 1;
    sfx[result.school] ? sfx[result.school]() : sfx.card();
    if (result.school === 'trick') sfx.card();
  }
  afterCombatAction();
}

function doEndTurn() {
  selectedCard = null;
  endTurn(run, run.combat, run.rng);
  sfx.turn();
  afterCombatAction();
}

function usePotion(i) {
  const pid = run.potions[i];
  const c = run.combat;
  run.potions.splice(i, 1);
  if (pid === 'fire') {
    const foes = aliveEnemies(c);
    const target = foes[Math.floor(run.rng() * foes.length)];
    if (target) { target.hp -= 12; target.flash = Date.now(); if (target.hp <= 0) target.dead = true; }
    c.heat = Math.min(10, c.heat + 2);
    combatLog(c, 'Fire Flask shatters. +2 Heat.');
    sfx.fire();
  } else if (pid === 'frost') { c.block += 12; c.heat = 0; combatLog(c, 'Frost Flask: +12 Block, Heat vented.'); sfx.frost(); }
  else if (pid === 'vigor') { run.hp = Math.min(run.maxHp, run.hp + 12); sfx.coin(); }
  else if (pid === 'swift') {
    c.energy += 1;
    for (let n = 0; n < 3 && c.drawPile.length; n += 1) c.hand.push(c.drawPile.pop());
    sfx.card();
  }
  if (aliveEnemies(c).length === 0) { c.over = true; c.won = true; }
  afterCombatAction();
}

function afterCombatAction() {
  const c = run.combat;
  if (run.hp <= 0) {
    if (run.relics.includes('phoenix') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = 15;
      combatLog(c, 'Phoenix Down! You rise from your own ashes at 15 HP.');
      render();
      return;
    }
    screen = 'dead';
    sfx.lose();
    render();
    return;
  }
  if (c.over && c.won) {
    run.kills += c.enemies.length;
    if (run.current.kind === 'boss') { screen = 'victory'; sfx.win(); render(); return; }
    run.gold += 15 + Math.floor(run.rng() * 20) + (run.current.kind === 'elite' ? 25 : 0);
    run.reward = [rewardPool(run.rng), rewardPool(run.rng), rewardPool(run.rng)];
    run.rewardRelic = null;
    if (run.current.kind === 'elite') {
      const owned = new Set(run.relics);
      const pool = RELICS.filter((r) => !owned.has(r.id));
      if (pool.length) {
        run.rewardRelic = pool[Math.floor(run.rng() * pool.length)];
        run.relics.push(run.rewardRelic.id);
      }
    }
    if (run.rng() < 0.35 && run.potions.length < 3) {
      run.potions.push(POTIONS[Math.floor(run.rng() * POTIONS.length)].id);
    }
    screen = 'reward';
    sfx.win();
  }
  render();
}

function rewardScreen() {
  const wrap = el('div', 'screen');
  wrap.append(topBar());
  wrap.append(el('h2', 'screen-title', 'The room falls silent. Take one card.'));
  if (run.rewardRelic) {
    wrap.append(el('p', 'relic-banner', `${run.rewardRelic.glyph} Relic claimed: ${run.rewardRelic.name} — ${run.rewardRelic.text}`));
  }
  const row = el('div', 'reward-row');
  run.reward.forEach((id) => {
    row.append(cardElement(id, {
      onClick: () => { run.deck.push(id); sfx.coin(); screen = 'map'; render(); },
    }));
  });
  wrap.append(row);
  const skip = el('button', 'chip', 'Skip — keep the deck lean');
  skip.addEventListener('click', () => { screen = 'map'; render(); });
  wrap.append(skip);
  return wrap;
}

function restScreen() {
  const wrap = el('div', 'screen');
  wrap.append(topBar());
  wrap.append(el('h2', 'screen-title', '☾ A landing out of the wind'));
  wrap.append(el('p', 'hint', 'Rest, or hone one card at the whetstone.'));
  const row = el('div', 'choice-row');
  const heal = el('button', 'choice', `Rest — heal ${Math.round(run.maxHp * 0.3)} HP`);
  heal.addEventListener('click', () => {
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
    screen = 'map'; render();
  });
  row.append(heal);
  wrap.append(row);
  wrap.append(el('h3', '', 'Or upgrade a card:'));
  const grid = el('div', 'card-grid');
  run.deck.forEach((id, i) => {
    if (id.endsWith('+')) return;
    grid.append(cardElement(id, {
      small: true,
      onClick: () => { run.deck[i] = `${id}+`; sfx.coin(); screen = 'map'; render(); },
    }));
  });
  wrap.append(grid);
  return wrap;
}

function shopScreen() {
  const wrap = el('div', 'screen');
  wrap.append(topBar());
  wrap.append(el('h2', 'screen-title', '⚖ The merchant of the ninth landing'));
  wrap.append(el('p', 'hint', `“Gold melts up here, Ashwarden. Spend it.” You carry ${run.gold}.`));
  const row = el('div', 'reward-row');
  run.shop.cards.forEach((item) => {
    const box = el('div', 'shop-item');
    box.append(cardElement(item.id, { disabled: item.sold || run.gold < item.price }));
    const buy = el('button', 'chip', item.sold ? 'Sold' : `Buy — ${item.price} gold`);
    buy.disabled = item.sold || run.gold < item.price;
    buy.addEventListener('click', () => {
      run.gold -= item.price; item.sold = true; run.deck.push(item.id); sfx.coin(); render();
    });
    box.append(buy);
    row.append(box);
  });
  wrap.append(row);
  const misc = el('div', 'choice-row');
  const potion = POTIONS.find((p) => p.id === run.shop.potion.id);
  const buyPotion = el('button', 'choice', `${potion.glyph} ${potion.name} — ${run.shop.potion.price} gold (${potion.text})`);
  buyPotion.disabled = run.shop.potion.sold || run.gold < run.shop.potion.price || run.potions.length >= 3;
  buyPotion.addEventListener('click', () => {
    run.gold -= run.shop.potion.price; run.shop.potion.sold = true; run.potions.push(potion.id); sfx.coin(); render();
  });
  misc.append(buyPotion);
  wrap.append(misc);
  if (!run.shop.removed) {
    wrap.append(el('h3', '', `Remove a card from your deck — ${run.shop.removePrice} gold:`));
    const grid = el('div', 'card-grid');
    run.deck.forEach((id, i) => {
      grid.append(cardElement(id, {
        small: true, disabled: run.gold < run.shop.removePrice,
        onClick: () => {
          if (run.gold < run.shop.removePrice) return;
          run.gold -= run.shop.removePrice;
          run.deck.splice(i, 1);
          run.shop.removed = true;
          sfx.coin(); render();
        },
      }));
    });
    wrap.append(grid);
  }
  const leave = el('button', 'primary', 'Climb on');
  leave.addEventListener('click', () => { screen = 'map'; render(); });
  wrap.append(leave);
  return wrap;
}

function eventScreen() {
  const wrap = el('div', 'screen');
  wrap.append(topBar());
  const ev = run.event;
  wrap.append(el('h2', 'screen-title', ev.title));
  wrap.append(el('p', 'lore', ev.body));
  if (run.eventDone) {
    wrap.append(el('p', 'relic-banner', run.eventDone));
    const go = el('button', 'primary', 'Climb on');
    go.addEventListener('click', () => { screen = 'map'; render(); });
    wrap.append(go);
    return wrap;
  }
  const row = el('div', 'choice-row column');
  ev.choices.forEach((choice) => {
    const btn = el('button', 'choice', `${choice.label} — ${choice.detail}`);
    btn.addEventListener('click', () => { applyEvent(choice.effect); render(); });
    row.append(btn);
  });
  wrap.append(row);
  return wrap;
}

function applyEvent(effect) {
  const rng = run.rng;
  if (effect === 'bell') {
    run.hp -= 6;
    const pool = RELICS.filter((r) => !run.relics.includes(r.id));
    if (pool.length) {
      const relic = pool[Math.floor(rng() * pool.length)];
      run.relics.push(relic.id);
      run.eventDone = `The bell tolls through your bones. Relic: ${relic.name} — ${relic.text}`;
    } else run.eventDone = 'The bell tolls. Nothing answers.';
  } else if (effect === 'heal8') { run.hp = Math.min(run.maxHp, run.hp + 8); run.eventDone = 'You rest in the tolling dark. +8 HP.'; }
  else if (effect === 'sell') {
    const i = Math.floor(rng() * run.deck.length);
    const sold = cardDef(run.deck[i]).name;
    run.deck.splice(i, 1);
    run.gold += 60;
    run.eventDone = `You forget ${sold}. The ledger closes. +60 gold.`;
  } else if (effect === 'gold25') { run.gold += 25; run.eventDone = '“Sentimental,” it sighs, and pays anyway. +25 gold.'; }
  else if (effect === 'shrine') {
    run.hp -= 8;
    const candidates = run.deck.map((id, i) => [id, i]).filter(([id]) => !id.endsWith('+'));
    if (candidates.length) {
      const [id, i] = candidates[Math.floor(rng() * candidates.length)];
      run.deck[i] = `${id}+`;
      run.eventDone = `The kiln accepts. ${cardDef(id).name} is reforged stronger.`;
    } else run.eventDone = 'The kiln accepts, and gives nothing back.';
  } else if (effect === 'offer') {
    if (run.gold >= 50) { run.gold -= 50; run.hp = Math.min(run.maxHp, run.hp + 20); run.eventDone = 'Warmth returns to your hands. +20 HP.'; }
    else run.eventDone = 'You do not have 50 gold. The shrine waits, unimpressed.';
  } else if (effect === 'egg') {
    if (run.potions.length < 3) run.potions.push('fire');
    run.eventDone = 'The egg is warm as a coal. Fire Flask gained.';
  } else if (effect === 'heal12') { run.hp = Math.min(run.maxHp, run.hp + 12); run.eventDone = 'Sparks drift over you like slow snow. +12 HP.'; }
  else run.eventDone = 'You walk on. The spire does not mind.';
  if (run.hp <= 0) screen = 'dead';
}

function endScreen(won) {
  const wrap = el('div', 'screen title-screen');
  wrap.append(el('div', 'title-flame', won ? '♨' : '☠'));
  wrap.append(el('h1', 'game-title small-title', won ? 'THE HEARTFLAME IS BOUND' : 'THE SPIRE KEEPS YOU'));
  wrap.append(el('p', 'lore', won
    ? 'You press the binding shut with both hands and the tower exhales. Below, windows light one by one. The valley will be warm again — and you will smell of smoke for the rest of your life.'
    : `Your ashes join the stairs on floor ${run.floor + 1}. Somewhere above, the Heartflame burns on, waiting for the next Ashwarden.`));
  const stats = el('div', 'how-grid');
  [
    ['Floors climbed', `${run.floor + 1} / 12`],
    ['Enemies ashed', String(run.kills)],
    ['Cards played', String(run.cardsPlayed)],
    ['Deck size', `${run.deck.length} cards · ${run.relics.length} relics`],
  ].forEach(([h, b]) => {
    const box = el('div', 'how-box');
    box.append(el('h3', '', h), el('p', '', b));
    stats.append(box);
  });
  wrap.append(stats);
  const again = el('button', 'primary big', 'Climb again');
  again.addEventListener('click', () => { run = null; screen = 'title'; render(); });
  wrap.append(again);
  return wrap;
}

function render() {
  app.replaceChildren();
  if (screen === 'title') app.append(titleScreen());
  else if (screen === 'map') app.append(mapScreen());
  else if (screen === 'combat') app.append(combatScreen());
  else if (screen === 'reward') app.append(rewardScreen());
  else if (screen === 'rest') app.append(restScreen());
  else if (screen === 'shop') app.append(shopScreen());
  else if (screen === 'event') app.append(eventScreen());
  else if (screen === 'victory') app.append(endScreen(true));
  else if (screen === 'dead') app.append(endScreen(false));
  if (showDeck && run) app.append(deckOverlay());
}

document.addEventListener('keydown', (e) => {
  if (screen !== 'combat' || !run?.combat) return;
  if (e.key === 'Escape') { selectedCard = null; render(); return; }
  if (e.key.toLowerCase() === 'e') { doEndTurn(); return; }
  const n = Number(e.key);
  if (n >= 1 && n <= run.combat.hand.length) onCardClick(n - 1);
});

// Screenshot presets (?shot=combat|map|reward|boss): real game states,
// reached by playing the run forward, used for the entry's screenshots.
function shotPreset(kind) {
  run = newRun('emberfall-cover');
  run.deck.push('flare', 'cinder', 'rime', 'shatter', 'foresight', 'slam');
  run.relics.push('coalheart', 'lantern');
  run.potions.push('frost');
  run.gold = 164;
  if (kind === 'map') {
    run.current = run.map[3][1] || run.map[3][0];
    run.current.done = true;
    run.map[0][0].done = true; run.map[1][1].done = true; run.map[2][1].done = true;
    run.floor = 3;
    screen = 'map';
  } else if (kind === 'reward') {
    run.floor = 5;
    run.reward = ['wildfire', 'deepfreeze', 'avalanche'];
    run.rewardRelic = RELICS[1];
    screen = 'reward';
  } else {
    run.floor = kind === 'boss' ? 11 : 6;
    run.current = { floor: run.floor, col: 0, kind: kind === 'boss' ? 'boss' : 'elite', next: [], done: true };
    run.combat = startCombat(run, kind === 'boss' ? ['heartflame', 'ashimp'] : ['kilngolem', 'pyrepriest'], run.rng);
    run.combat.heat = 6;
    run.combat.block = 9;
    run.combat.enemies[0].burn = 3;
    run.hp = 54;
    screen = 'combat';
  }
  render();
}

if (params.get('shot')) shotPreset(params.get('shot'));
else render();
