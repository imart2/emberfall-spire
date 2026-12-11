// Emberfall Spire — rendering helpers: card faces, enemy portraits drawn as
// inline SVG (no image files), health/heat bars, and the branching map.
import { SCHOOLS, cardDef } from './cards.js';
import { intentText } from './enemies.js';
import { NODE_INFO } from './map.js';

export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

export function cardElement(id, opts = {}) {
  const card = cardDef(id);
  const school = SCHOOLS[card.school];
  const node = el('button', `card school-${card.school}${opts.small ? ' small' : ''}`);
  node.style.setProperty('--school', school.color);
  if (opts.disabled) node.classList.add('disabled');
  if (opts.selected) node.classList.add('selected');
  const head = el('div', 'card-head');
  head.append(el('span', 'card-cost', String(card.cost)), el('span', 'card-name', card.name));
  const art = el('div', 'card-art', school.glyph);
  const kind = el('div', 'card-kind', `${school.name} · ${card.rarity}${card.exhaust ? ' · Exhaust' : ''}`);
  const text = el('div', 'card-text', card.text);
  node.append(head, art, kind, text);
  if (opts.key != null) node.append(el('span', 'card-key', String(opts.key)));
  if (opts.onClick) node.addEventListener('click', opts.onClick);
  return node;
}

// Original SVG silhouettes per enemy shape, tinted by hue, with a glowing core.
export function enemyArt(enemy) {
  const { hue, shape } = enemy.def;
  const body = `hsl(${hue} 55% 26%)`;
  const dark = `hsl(${hue} 60% 14%)`;
  const glow = `hsl(${hue} 95% 62%)`;
  const shapes = {
    imp: '<path d="M50 18 L34 4 L40 26 Q50 20 60 26 L66 4 Z"/><circle cx="50" cy="40" r="17"/><path d="M33 52 Q50 44 67 52 L72 88 L28 88 Z"/>',
    wolf: '<path d="M14 62 L38 34 L52 30 L78 44 L90 40 L80 58 L62 62 L66 88 L54 88 L48 68 L34 68 L30 88 L18 88 L24 66 Z"/><path d="M38 34 L30 16 L46 26 Z"/>',
    brute: '<circle cx="50" cy="26" r="14"/><path d="M22 44 Q50 32 78 44 L84 88 L16 88 Z"/><path d="M16 48 L4 78 L18 82 L26 58 Z M84 48 L96 78 L82 82 L74 58 Z"/>',
    priest: '<path d="M50 6 L64 34 L60 88 L40 88 L36 34 Z"/><circle cx="50" cy="30" r="10"/><path d="M36 44 L16 66 L24 72 L38 56 Z M64 44 L84 66 L76 72 L62 56 Z"/>',
    wraith: '<path d="M50 8 Q72 22 68 48 L76 88 L60 74 L50 90 L40 74 L24 88 L32 48 Q28 22 50 8 Z"/>',
    golem: '<rect x="34" y="10" width="32" height="24" rx="4"/><path d="M24 38 L76 38 L82 88 L18 88 Z"/><path d="M24 40 L6 70 L20 76 L28 54 Z M76 40 L94 70 L80 76 L72 54 Z"/>',
    knight: '<path d="M50 6 L62 20 L62 40 L38 40 L38 20 Z"/><path d="M32 44 L68 44 L74 88 L26 88 Z"/><path d="M70 30 L92 66 L84 70 L64 42 Z"/>',
    heart: '<path d="M50 88 Q14 58 20 32 Q25 12 42 16 Q50 18 50 30 Q50 18 58 16 Q75 12 80 32 Q86 58 50 88 Z"/>',
  };
  const svg = `<svg viewBox="0 0 100 96" class="enemy-svg" aria-hidden="true">
    <ellipse cx="50" cy="90" rx="34" ry="5" fill="rgba(0,0,0,.45)"/>
    <g fill="${body}" stroke="${dark}" stroke-width="2">${shapes[shape] || shapes.imp}</g>
    <circle cx="50" cy="52" r="9" fill="${glow}" opacity="0.9"/>
    <circle cx="50" cy="52" r="4" fill="#fff7e0"/>
    <circle cx="43" cy="34" r="2.6" fill="${glow}"/><circle cx="57" cy="34" r="2.6" fill="${glow}"/>
  </svg>`;
  const wrap = el('div', 'enemy-art');
  wrap.innerHTML = svg;
  return wrap;
}

export function enemyElement(enemy, opts = {}) {
  const node = el('div', `enemy${enemy.dead ? ' dead' : ''}${opts.targetable ? ' targetable' : ''}`);
  if (Date.now() - (enemy.flash || 0) < 350) node.classList.add('flash');
  const intent = el('div', 'intent', enemy.dead ? 'ash' : intentText(enemy.intent, enemy.strength));
  node.append(intent, enemyArt(enemy), el('div', 'enemy-name', enemy.def.name));
  const bar = el('div', 'hpbar');
  const fill = el('div', 'hpfill');
  fill.style.width = `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%`;
  bar.append(fill, el('span', 'hptext', `${Math.max(0, enemy.hp)} / ${enemy.maxHp}`));
  node.append(bar);
  const tags = [];
  if (enemy.block) tags.push(`🛡 ${enemy.block}`);
  if (enemy.strength) tags.push(`Str +${enemy.strength}`);
  if (enemy.burn) tags.push(`Burn ${enemy.burn}`);
  if (enemy.vuln) tags.push(`Vuln ${enemy.vuln}`);
  if (enemy.weak) tags.push(`Weak ${enemy.weak}`);
  node.append(el('div', 'tags', tags.join(' · ') || ' '));
  if (opts.onClick) node.addEventListener('click', opts.onClick);
  return node;
}

export function heatMeter(heat, bonus) {
  const wrap = el('div', 'heat');
  wrap.append(el('span', 'heat-label', `HEAT ${heat}/10 · attacks +${bonus}${heat >= 8 ? ' · BURNING!' : ''}`));
  const track = el('div', 'heat-track');
  for (let i = 0; i < 10; i += 1) {
    const seg = el('span', `heat-seg${i < heat ? ' on' : ''}${i >= 7 ? ' danger' : ''}`);
    track.append(seg);
  }
  wrap.append(track);
  return wrap;
}

export function mapElement(rows, current, reachable, onPick) {
  const wrap = el('div', 'map');
  const W = 760; const H = 560;
  const pos = (node) => {
    const row = rows[node.floor];
    const x = row.length === 1 ? W / 2 : 90 + (node.col / (row.length - 1)) * (W - 180);
    const y = H - 40 - node.floor * ((H - 90) / (rows.length - 1));
    return { x, y };
  };
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.classList.add('map-svg');
  rows.forEach((row) => row.forEach((node) => {
    const a = pos(node);
    node.next.forEach((j) => {
      const b = pos(rows[node.floor + 1][j]);
      const line = document.createElementNS(svgNs, 'line');
      line.setAttribute('x1', a.x); line.setAttribute('y1', a.y);
      line.setAttribute('x2', b.x); line.setAttribute('y2', b.y);
      const walked = node.done && rows[node.floor + 1][j].done;
      line.setAttribute('class', walked ? 'map-edge walked' : 'map-edge');
      svg.append(line);
    });
  }));
  wrap.append(svg);
  rows.forEach((row) => row.forEach((node) => {
    const { x, y } = pos(node);
    const info = NODE_INFO[node.kind];
    const isCurrent = current && current.floor === node.floor && current.col === node.col;
    const canPick = reachable.some((n) => n.floor === node.floor && n.col === node.col);
    const btn = el('button', `map-node kind-${node.kind}${node.done ? ' done' : ''}${isCurrent ? ' current' : ''}${canPick ? ' reachable' : ''}`);
    btn.style.left = `${(x / W) * 100}%`;
    btn.style.top = `${(y / H) * 100}%`;
    btn.title = `${info.name} — floor ${node.floor + 1}`;
    btn.append(el('span', 'map-glyph', info.glyph), el('span', 'map-floor', String(node.floor + 1)));
    if (canPick) btn.addEventListener('click', () => onPick(node));
    else btn.disabled = true;
    wrap.append(btn);
  }));
  return wrap;
}
