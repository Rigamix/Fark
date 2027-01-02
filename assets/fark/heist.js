// The Heist. Place each trinket at its painted scale, then keep that pocket
// and the last safe grip until the card is out or the player is caught.
const FarkHeist = (() => {
'use strict';
const width = 360, height = 564;
const card = { halfWidth: 34, halfHeight: 34 * 680 / 480, radius: 5 };

const lining = new Image(), keepsakes = new Image(), coin = new Image(), pocketCard = new Image();
let loading;
function prepare() {
  if (loading) return loading;
  const load = (img, src) => {
    img.src = src;
    return img.decode();
  };
  loading = Promise.all([
    load(lining, 'assets/fark/heist/lining.webp'),
    load(keepsakes, 'assets/fark/heist/trinkets.webp'),
    load(coin, 'Art/Assets/Icons/optimized/coin_opt.webp'),
    load(pocketCard, 'assets/fark/faces/royal_heist.webp?glass=1')
  ]).then(() => {
    props.forEach((spec, i) => { art[spec.kind] = prepareArt(spec, i); });
  }).catch(error => { loading = null; throw error; });
  return loading;
}

// The collision boundary follows the lining along the inside of the ink.
// Markers are measured in the pocket's source pixels as [row, left, right].
const scale = width / 1024;
const artTop = 24;
const seams = [
  [224, 143, 877], [296, 144, 874], [322, 135, 886], [375, 133, 889],
  [750, 131, 891], [1190, 131, 893], [1280, 132, 892], [1327, 134, 887],
  [1353, 143, 878], [1372, 157, 865], [1391, 193, 832], [1398, 232, 782]
].map(([y, left, right]) => ({
  y: artTop + y * scale, left: left * scale, right: right * scale
}));
const mouth = seams[0].y, floor = seams.at(-1).y;
const art = {};
// One scale throughout the pocket, measured against the 68 x 96 card.
// Use Fark's loose gold piece in place of the third cell of the sheet.
const props = [
  { kind: 'key', width: 62, angle: -.19 },
  { kind: 'letter', width: 154, angle: .055 },
  { kind: 'coin', width: 25, angle: -.1, source: coin },
  { kind: 'scroll', width: 111, angle: -.12 },
  { kind: 'comb', width: 122, angle: .105 },
  { kind: 'brooch', width: 84, angle: -.115 }
];

function section(y) {
  if (y <= mouth) return seams[0];
  const i = seams.findIndex(knot => y <= knot.y);
  if (i < 0) return seams.at(-1);
  const a = seams[i - 1], b = seams[i];
  const t = (y - a.y) / (b.y - a.y);
  return { left: a.left + (b.left - a.left) * t, right: a.right + (b.right - a.right) * t };
}

function box(x, y, w, h) {
  return { left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 };
}

function prepareArt({ width, angle, source = keepsakes }, index) {
  const side = source === keepsakes ? source.naturalWidth / 3 : source.naturalWidth;
  const cell = source === keepsakes ? index : 0;
  const column = cell % 3, row = Math.floor(cell / 3);
  const rotated = document.createElement('canvas');
  rotated.width = rotated.height = Math.ceil(side * 1.25);
  const ink = rotated.getContext('2d', { willReadFrequently: true });
  ink.translate(rotated.width / 2, rotated.height / 2);
  ink.rotate(angle);
  ink.drawImage(source, column * side, row * side, side, side, -side / 2, -side / 2, side, side);

  const { width: w, height: h } = rotated;
  const pixels = ink.getImageData(0, 0, w, h).data;
  const solid = (x, y) => pixels[(y * w + x) * 4 + 3] >= 140;
  let left = w, right = -1, top = h, bottom = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!solid(x, y)) continue;
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  const texture = document.createElement('canvas');
  const span = texture.width = right - left + 1;
  texture.height = bottom - top + 1;
  texture.getContext('2d').drawImage(rotated, -left, -top);

  // A small set of two-pixel tiles is enough to try different positions
  // without redrawing an entire sprite for every possible angle.
  const unit = width / span;
  const height = unit * texture.height;
  const stride = Math.max(1, Math.floor(2 / unit));
  const tiles = [];
  for (let y = top; y <= bottom; y += stride) {
    const stopY = Math.min(bottom + 1, y + stride);
    for (let x = left; x <= right; x += stride) {
      const stopX = Math.min(right + 1, x + stride);
      let painted = false;
      for (let py = y; py < stopY && !painted; py++) {
        for (let px = x; px < stopX; px++) if (solid(px, py)) { painted = true; break; }
      }
      if (painted) tiles.push(((x + stopX) / 2 - left) * unit - width / 2,
        ((y + stopY) / 2 - top) * unit - height / 2);
    }
  }
  return { texture, width, height, tilt: angle, tiles, poses: new Map() };
}

function orientation(kind, turn) {
  const image = art[kind];
  if (image.poses.has(turn)) return image.poses.get(turn);
  const angle = turn * Math.PI / 36;
  const c = Math.cos(angle), s = Math.sin(angle);
  const rows = [], tiles = image.tiles;
  const margin = Math.SQRT2; // Maximum radius of a rotated two-pixel tile.
  const radius = Math.ceil(Math.hypot(image.width, image.height) / 2);
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (let i = 0; i < tiles.length; i += 2) {
    const x = tiles[i] * c - tiles[i + 1] * s;
    const y = tiles[i] * s + tiles[i + 1] * c;
    const k = Math.floor((y + radius) / 4);
    const band = rows[k] ||= { left: x, right: x, top: y, bottom: y };
    band.left = Math.min(band.left, x - margin);
    band.right = Math.max(band.right, x + margin);
    band.top = Math.min(band.top, y - margin);
    band.bottom = Math.max(band.bottom, y + margin);
  }
  const bands = rows.filter(Boolean);
  for (const band of bands) {
    left = Math.min(left, band.left);
    right = Math.max(right, band.right);
    top = Math.min(top, band.top);
    bottom = Math.max(bottom, band.bottom);
  }
  const pose = { angle, left, right, top, bottom, bands };
  image.poses.set(turn, pose);
  return pose;
}

// A turn changes the angle of the original painting, never its dimensions.
// Use the same transform for the visible object and its collision shape.
function placeArt(ink, image, x, y, angle) {
  ink.save();
  ink.translate(x, y);
  ink.rotate(angle);
  ink.drawImage(image.texture, -image.width / 2, -image.height / 2, image.width, image.height);
  ink.restore();
}

const mask = document.createElement('canvas');
const stencil = mask.getContext('2d', { willReadFrequently: true });
// Only the chosen objects need full contact shapes. Draw the same art at
// the same angle, keeping each run of paint at half-pixel precision.
function traceItem(item) {
  const image = art[item.kind];
  const radius = Math.ceil(Math.hypot(image.width, image.height) / 2) + 2;
  const side = radius * 4;
  if (mask.height < side) mask.width = mask.height = side;
  stencil.setTransform(2, 0, 0, 2, 0, 0);
  stencil.clearRect(0, 0, radius * 2, radius * 2);
  stencil.imageSmoothingQuality = 'high';
  placeArt(stencil, image, radius, radius, item.angle);
  const pixels = stencil.getImageData(0, 0, side, side).data;
  const parts = [];
  let left = Infinity, right = -Infinity;
  for (let row = 0; row < side; row++) {
    const y = item.y + row / 2 - radius;
    let start = -1;
    for (let col = 0; col <= side; col++) {
      const solid = col < side && pixels[4 * (row * side + col) + 3] >= 128;
      if (solid && start < 0) start = col;
      if (solid || start < 0) continue;
      const a = item.x + start / 2 - radius, b = item.x + col / 2 - radius;
      parts.push({ left: a, right: b, top: y, bottom: y + .5 });
      left = Math.min(left, a);
      right = Math.max(right, b);
      start = -1;
    }
  }
  item.frame = { left, right, top: parts[0].top, bottom: parts.at(-1).bottom };
  item.parts = parts;
}

function shifted(rect, x, y) {
  return { left: rect.left + x, right: rect.right + x, top: rect.top + y, bottom: rect.bottom + y };
}

function object(kind, pose, x, y) {
  const { width: size, height: h } = art[kind];
  return { kind, x, y, size, h, angle: pose.angle, frame: shifted(pose, x, y),
    bands: pose.bands.map(band => shifted(band, x, y)), name: 'the ' + kind };
}

function overlaps(rect, part) {
  return rect.left <= part.right && rect.right >= part.left &&
    rect.top <= part.bottom && rect.bottom >= part.top;
}

function touchesPaint(rect, part) {
  if (!overlaps(rect, part)) return false;
  // Leave the clear corners of the rounded card free to pass a painted edge.
  const r = card.radius;
  const dx = Math.max(0, part.left - rect.right + r, rect.left + r - part.right);
  const dy = Math.max(0, part.top - rect.bottom + r, rect.top + r - part.bottom);
  return dx * dx + dy * dy <= r * r;
}

function collision(layout, point, clearance = 0) {
  const rect = box(point.x, point.y, 2 * (card.halfWidth + clearance), 2 * (card.halfHeight + clearance));
  if (rect.bottom < mouth) return null;
  if (rect.bottom >= floor) return { x: point.x, y: floor, name: 'the bottom seam' };
  const top = Math.max(rect.top, mouth);
  const checks = [top, rect.bottom, rect.bottom - card.radius];
  if (rect.top >= mouth) checks.push(rect.top + card.radius);
  for (const seam of seams) if (seam.y > top && seam.y < rect.bottom) checks.push(seam.y);
  // Include each bend along the stitched edge, even between the corners.
  for (const y of checks) {
    if (y < mouth) continue;
    const { left, right } = section(y);
    const r = card.radius;
    const dy = Math.max(0, rect.top + r - y, y - rect.bottom + r);
    const inset = r - Math.sqrt(Math.max(0, r * r - dy * dy));
    if (rect.left + inset <= left) return { x: left, y, name: 'the left seam' };
    if (rect.right - inset >= right) return { x: right, y, name: 'the right seam' };
  }
  for (const item of layout.clutter) {
    if (!overlaps(rect, item.frame)) continue;
    const part = item.parts.find(part => touchesPaint(rect, part));
    if (part) {
      const x = (Math.max(rect.left, part.left) + Math.min(rect.right, part.right)) / 2;
      const y = (Math.max(rect.top, part.top) + Math.min(rect.bottom, part.bottom)) / 2;
      return { x, y, name: item.name };
    }
  }
  return null;
}

const between = (a, b) => a + (b - a) * Math.random();
const pick = list => list[Math.floor(Math.random() * list.length)];

// Each bit represents a possible horizontal position of the card. Work
// down from the opening, retaining every position connected to the exit.
const step = 6, leftLane = 96, lanes = 29, full = (1 << lanes) - 1;
function block(cells, bottom, item, padding) {
  const dx = card.halfWidth + padding, dy = card.halfHeight + padding;
  for (const band of item.bands) {
    const left = Math.max(0, Math.ceil((band.left - dx - leftLane) / step));
    const right = Math.min(lanes - 1, Math.floor((band.right + dx - leftLane) / step));
    if (right < left) continue;
    const bits = (1 << (right + 1)) - (1 << left);
    const low = Math.max(0, Math.ceil((bottom - band.bottom - dy) / step));
    const high = Math.min(cells.length - 1, Math.floor((bottom - band.top + dy) / step));
    for (let i = low; i <= high; i++) cells[i] |= bits;
  }
}

function connected(cells, direction = 0) {
  let open = full;
  for (let i = cells.length - 1; i >= 0; i--) {
    const clear = full & ~cells[i];
    open &= clear;
    if (!open) return 0;
    let prior;
    do {
      prior = open;
      if (direction <= 0) open |= (prior >>> 1) & clear;
      if (direction >= 0) open |= (prior << 1) & clear;
    } while (prior !== open);
  }
  return open;
}

// Estimate the least side-to-side travel from each possible starting point.
function distances(cells) {
  const cost = new Uint16Array(lanes);
  for (let i = cells.length - 1; i >= 0; i--) {
    for (let j = 0; j < lanes; j++) {
      if (cells[i] & (1 << j)) cost[j] = 9999;
      else if (j) cost[j] = Math.min(cost[j], cost[j - 1] + step);
    }
    for (let j = lanes - 2; j >= 0; j--) {
      if (!(cells[i] & (1 << j))) cost[j] = Math.min(cost[j], cost[j + 1] + step);
    }
  }
  return cost;
}

function near(a, b, gap) {
  const close = (u, v) => u.left < v.right + gap && v.left < u.right + gap &&
    u.top < v.bottom + gap && v.top < u.bottom + gap;
  if (a.kind === 'coin' && b.kind === 'coin') {
    return Math.hypot(a.x - b.x, a.y - b.y) < 115;
  }
  return close(a.frame, b.frame) && a.bands.some(u => b.bands.some(v => close(u, v)));
}

function spread(sign, power) {
  const f = .5 * Math.random() ** power;
  return sign === 1 ? 1 - f : f;
}

function contents() {
  const small = pick([['key', 'brooch'], ['brooch', 'key']]);
  const roll = Math.random();
  const kinds = roll < .37 ? ['letter', ...small] :
    roll < .62 ? [pick(['comb','scroll']), ...small] :
    [...pick([['comb','scroll'], ['scroll','comb']]), ...pick([small, [small[0]]])];
  kinds.push('coin');
  if (Math.random() < .4) kinds.push('coin');
  return kinds;
}

function scatter(kinds, target) {
  const y = between(433, 448);
  const cells = new Uint32Array(1 + Math.ceil((y - mouth + card.halfHeight + 10) / step));
  const trial = new Uint32Array(cells.length);
  const clutter = [];
  const padding = between(9.75, 12);
  let starts = full;
  const side = pick([-1, 1]), end = pick([-1, 1]);
  const anchors = pick([0, 1, 2, 2, 2]);
  for (const [index, kind] of kinds.entries()) {
    let placed = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      const turn = Math.floor(Math.random() * 72);
      // Use the actual tilt in the illustration when avoiding parallel items.
      const facing = turn * Math.PI / 36 + art[kind].tilt;
      if (kind !== 'coin' && attempt < 30 && clutter.some(item =>
        Math.abs(Math.sin(item.angle + art[item.kind].tilt - facing)) < .28)) continue;
      const pose = orientation(kind, turn);
      // Vary where the heavier pieces settle. Smaller items fill the gaps.
      const cluster = index < anchors && attempt < 36;
      const u = cluster ? spread(index ? -side : side, 1.35) : Math.random();
      const v = cluster ? spread(index ? -end : end, 2.2) : Math.random();
      const x = 55 - pose.left + (width - 110 + pose.left - pose.right) * u;
      const cy = mouth + 7 - pose.top + (floor - mouth - 21 + pose.top - pose.bottom) * v;
      const item = object(kind, pose, x, cy);
      const gap = between(6, 14);
      if (clutter.some(other => near(item, other, gap))) continue;
      trial.set(cells);
      block(trial, y, item, padding);
      const valid = connected(trial);
      if (!valid) continue;
      starts = valid;
      cells.set(trial);
      clutter.push(item);
      placed = true;
      break;
    }
    if (!placed) return null;
  }

  // Leave generous steering room on the safe path, but check difficulty
  // without that margin so a quick straight pull cannot bypass the puzzle.
  trial.fill(0);
  for (const item of clutter) block(trial, y, item, -3);
  const simple = connected(trial, -1) | connected(trial, 1);
  const travel = distances(trial);
  const middle = Math.min(...clutter.map(o => Math.hypot(o.x - width / 2, o.y - (floor + mouth) / 2)));
  let best = null;
  for (let i = 0; i < lanes; i++) {
    if (!(starts & (1 << i)) || travel[i] < 54) continue;
    const bend = !(simple & (1 << i));
    const x = leftLane + step * i;
    const score = Math.min(144, travel[i]) + (bend ? 64 : 0) + Math.random() * 30
      - Math.abs(x - target) * .18 - Math.min(middle, 125) * .38;
    if (!best || score > best.score) {
      best = { start: { x, y }, clutter, score, bend, middle, distance: travel[i] };
    }
  }
  return best;
}

// Project each painted silhouette onto the opening from the starting
// position. An unblocked angle would let a single diagonal swipe win.
function straightExit({ start, clutter }) {
  const distance = start.y - mouth + card.halfHeight;
  const dx = card.halfWidth - 2, dy = card.halfHeight - 2;
  const spans = clutter.map(item => {
    let left = Infinity, right = -Infinity;
    for (const part of item.parts) {
      const far = start.y - part.top + dy;
      if (far <= 0) continue;
      const close = Math.max(0, start.y - part.bottom - dy);
      const a = part.left - start.x - dx, b = part.right - start.x + dx;
      left = Math.min(left, a / (a < 0 ? close : far));
      right = Math.max(right, b / (b > 0 ? close : far));
    }
    return { left, right };
  });
  let slope = (seams[0].left + card.halfWidth - card.radius - start.x) / distance;
  const end = (seams[0].right - card.halfWidth + card.radius - start.x) / distance;
  for (const span of spans.sort((a, b) => a.left - b.left)) {
    if (span.left > slope) break;
    slope = Math.max(slope, span.right);
  }
  return slope < end;
}

function makePocket() {
  for (let round = 0; round < 3; round++) {
    const kinds = contents(), target = between(96, 264);
    let best = null;
    for (let n = 0; n < 64; n++) {
      const candidate = scatter(n < 28 ? kinds : contents(), target);
      if (!candidate) continue;
      if (!best || candidate.score > best.score) best = candidate;
      if (best.bend && best.distance >= 102 && best.middle < 100) break;
    }
    if (!best) continue;
    best.clutter.forEach(traceItem);
    if (!straightExit(best)) return best;
  }
  // Even if the random source repeats, the player gets a tested way out.
  const reserve = {
    start: { x: 132, y: 447 }, backup: true,
    clutter: [['scroll',39,121,139], ['brooch',12,211,456], ['key',63,181,355],
      ['coin',2,258,412], ['coin',54,202,149]].map(([kind, turn, x, y]) =>
        object(kind, orientation(kind, turn), x, y))
  };
  reserve.clutter.forEach(traceItem);
  return reserve;
}


function record(pocket, target) {
  return {
    v: 1, id: target.id, tier: target.tier, start: pocket.start, position: pocket.start,
    items: pocket.clutter.map(p => [p.kind, Math.round(p.angle * 36 / Math.PI), p.x, p.y])
  };
}

function unpack(state) {
  const valid = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    p.x > 0 && p.x < width && p.y + card.halfHeight >= mouth && p.y < floor;
  if (state.v !== 1 || !valid(state.start) || !valid(state.position) ||
      !Array.isArray(state.items) || state.items.length < 4 || state.items.length > 6) return null;
  const clutter = [];
  for (const item of state.items) {
    if (!Array.isArray(item)) return null;
    const [kind, turn, x, y] = item;
    if (!Object.hasOwn(art, kind) || !Number.isInteger(turn) || turn < 0 || turn >= 72 ||
        !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > width || y < mouth || y > floor) return null;
    const piece = object(kind, orientation(kind, turn), x, y);
    traceItem(piece);
    clutter.push(piece);
  }
  const pocket = { start: state.start, clutter };
  return collision(pocket, pocket.start) ? null : pocket;
}

// The normal glass-card action already gives a chance to back out. Once
// played, this is a single attempt owned by this match and player turn.
function open(inst, target, saved) {
  const scope = _activeTurn(G);
  if (!inst || !target || inst.broken || !inst.charges || window._transDie ||
      !_turns.accepts('p') || !['idle', 'choosing'].includes(G.phase) || !S.pendingMatch) return false;
  if (!saved) {
    if (G.phase === 'idle') saveMatchState();
    else if (!_saveSettledHand('epic')) {
      famLog('Let the dice settle first.');
      return false;
    }
  }
  const pending = S.pendingMatch;
  if (saved) { pending.heist = saved; save(); }
  const token = { scope, heist: true };
  const quiet = _quietMotion();
  const screen = document.getElementById('screen-match');
  const inert = screen.inert;
  const valid = () => window._transDie === token && _currentScreen === 'match' &&
    _turnCurrent(scope, false) && S.pendingMatch === pending;
  _gbModalOpen('<section id="heistPocket" role="dialog" aria-modal="true" aria-busy="true" aria-labelledby="heistTitle">' +
    '<header aria-live="polite" aria-atomic="true"><h1 id="heistTitle">The Heist</h1>' +
    '<p id="heistMessage">Drag the card out by its bottom edge.<br>Avoid the seams and trinkets.</p></header>' +
    '<canvas tabindex="0" width="360" height="564" aria-label="Drag the raven card or move it with the arrow keys" ' +
    'aria-describedby="heistMessage"></canvas></section>');
  const modal = document.getElementById('gbModalHost');
  const parent = modal.parentElement;
  const main = modal.querySelector('#heistPocket');
  const title = main.querySelector('h1'), message = main.querySelector('p');
  const canvas = main.querySelector('canvas');
  const abort = new AbortController();
  const listen = (node, type, fn) => node.addEventListener(type, fn, { signal: abort.signal });
  const landscape = matchMedia('(orientation: landscape) and (max-height: 540px)');
  // A phone loaded on its side can inherit the desktop preview frame.
  function frame() {
    if (parent.id !== 'phoneShell') return;
    const host = landscape.matches ? document.body : parent;
    if (modal.parentElement !== host) host.append(modal);
  }
  frame();
  listen(landscape, 'change', frame);
  window._transDie = token;
  modal.classList.add('heist-active');
  main.classList.toggle('quiet', quiet);
  screen.inert = true;
  _dlgIdleClear();
  window.DLG?.hide();
  let pocket, position, drag, result, impact;
  let animation, deadline, leave, checkpointTimer;
  modal._disposePicker = () => {
    abort.abort();
    if (window._transDie === token) window._transDie = null;
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    cancelAnimationFrame(animation);
    clearTimeout(deadline);
    clearTimeout(leave);
    clearTimeout(checkpointTimer);
    screen.inert = inert;
    modal.classList.remove('heist-active');
    if (modal.parentElement !== parent) parent.append(modal);
    if (_turnCurrent(scope, false)) _dlgIdleArm();
  };
  function unavailable() {
    if (!valid()) return;
    if (pending.heist) {
      delete pending.heist;
      save();
    }
    _gbModalClose();
    _cardRead('p', inst.id, 'Couldn’t open the pocket. You still have The Heist.');
  }
  deadline = setTimeout(() => { loading = null; unavailable(); }, 10000);
  prepare().then(() => {
    if (!valid()) return;
    clearTimeout(deadline);
    if (_heistTarget() !== target || famInst(inst.id) !== inst ||
        !getComputedStyle(main).getPropertyValue('--controls')) return unavailable();
    pocket = saved ? unpack(saved) : makePocket();
    if (!pocket) return unavailable();
    // Canvas antialiasing can differ by a fraction on another device.
    position = saved && !collision(pocket, saved.position) ? saved.position : pocket.start;
    const state = saved || record(pocket, target);
    token.pocket = pocket;
    pending.heist = state;
    state.position = position;
    save();
    play();
  }).catch(error => {
    console.warn('Heist unavailable', error);
    unavailable();
  });
  return true;

  function play() {
    const ctx = canvas.getContext('2d');
    const prizeArt = _liveCard('o', target.id)?.querySelector('.fcvIn img');
    // Keep enough detail for the stamped coin and fine comb teeth on 1x screens.
    const density = Math.min(3, Math.max(2, devicePixelRatio || 1));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.imageSmoothingQuality = 'medium';
    const background = document.createElement('canvas');
    background.width = canvas.width;
    background.height = canvas.height;
    const paint = background.getContext('2d');
    paint.scale(canvas.width / width, canvas.height / height);
    paint.imageSmoothingQuality = 'high';

    function drawObject(ink, item) {
      ink.save();
      ink.shadowColor = '#1b070bd9';
      ink.shadowOffsetY = 3 * density;
      ink.shadowBlur = 3.5 * density;
      placeArt(ink, art[item.kind], item.x, item.y, item.angle);
      ink.restore();
    }

    function paintPocket() {
      paint.clearRect(0, 0, width, height);
      paint.save();
      paint.shadowColor = '#0c0304bd';
      paint.shadowBlur = 11 * density;
      paint.shadowOffsetY = 6 * density;
      paint.drawImage(lining, 0, artTop, width, height - artTop);
      paint.restore();
      for (const item of pocket.clutter) drawObject(paint, item);
    }

    function drawExit() {
      ctx.save();
      ctx.translate(width / 2, mouth - 15);
      ctx.scale(.84, .84);
      const arrow = new Path2D('M -12 1 L 0 -13 L 12 1 L 3 -2 L 3 9 L 0 12 L -3 9 L -3 -2 Z');
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#36151a';
      ctx.stroke(arrow);
      ctx.fillStyle = '#f9d792';
      ctx.fill(arrow);
      ctx.restore();
    }

    function drawCard(progress) {
      const w = card.halfWidth, h = card.halfHeight;
      ctx.save();
      ctx.translate(position.x, position.y);
      // Turn the raven over at the lip to reveal the rival's actual print.
      const flip = result === 'stolen' && prizeArt?.naturalWidth;
      if (result === 'stolen') ctx.rotate(-.055 * progress);
      if (flip) ctx.scale(Math.max(.035, Math.abs(Math.cos(Math.PI * progress))), 1);
      const carried = drag || result === 'stolen';
      ctx.shadowColor = '#16050acf';
      ctx.shadowOffsetY = (carried ? 7 : 3) * density;
      ctx.shadowBlur = (carried ? 9 : 4) * density;
      ctx.drawImage(flip && progress > .5 ? prizeArt : pocketCard, -w, -h, 2 * w, 2 * h);
      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.roundRect(-w + 1, -h + 1, 2 * w - 2, 2 * h - 2, card.radius);
      if (carried) {
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = '#ffdf9f';
        ctx.stroke();
      }
      if (impact) {
        ctx.fillStyle = '#6c101346';
        ctx.fill();
        ctx.strokeStyle = '#f6855c';
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawImpact(progress) {
      ctx.save();
      ctx.translate(impact.x, impact.y);
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#ffb785';
      ctx.shadowColor = '#7f1009';
      ctx.shadowBlur = 3 * density;
      ctx.beginPath();
      ctx.arc(0, 0, 10 - progress * 2, 0, 2 * Math.PI);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(0, 20 - 5 * progress);
        ctx.stroke();
      }
      ctx.restore();
    }

    function draw(progress = 1) {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(background, 0, 0, width, height);
      if (result !== 'stolen') drawExit();
      drawCard(progress);
      if (impact) drawImpact(progress);
    }


    function finish(hit) {
      if (!valid() || result) return;
      result = hit ? 'caught' : 'stolen';
      impact = hit;
      if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
      drag = null;
      canvas.classList.remove('dragging');
      // Commit before showing a result. Backgrounding during the animation
      // cannot refund the epic or recreate the rival's stolen card.
      if (famInst(inst.id) !== inst || _heistTarget() !== target) return unavailable();
      token.committed = true;
      const reveal = _consumeRare(inst, hit ? null : target, true);
      if (!reveal) return unavailable();
      main.dataset.result = result;
      title.textContent = hit ? 'Caught!' : 'Stolen!';
      const prize = famDef(target.id).name;
      if (hit) {
        message.replaceChildren('You touched ' + hit.name + '.', document.createElement('br'), 'The Heist is spent.');
      } else {
        message.textContent = prize + ' is yours for the night.';
      }
      leave = setTimeout(() => {
        if (!valid()) return;
        _gbModalClose(true);
        reveal();
        _patronCue('caught');
        SFX.speak?.(FarkRegulars.identity(G) || _bossKey(G.rung), G, 'HEIST');
        _cardRead('p', inst.id, hit ? 'Caught! They kept ' + prize + '.' :
          'Stole ' + prize + ' for the rest of the night.', quiet ? 0 : 540);
      }, hit ? 1150 : 940);
      draw(quiet ? 1 : 0);
      if (quiet) return;
      const start = performance.now();
      function settle(now) {
        const progress = Math.min(1, Math.max(0, now - start) / (hit ? 240 : 330));
        draw(hit ? 1 - (1 - progress) ** 3 : progress * progress * (3 - 2 * progress));
        if (progress < 1) animation = requestAnimationFrame(settle);
      }
      animation = requestAnimationFrame(settle);
    }

    function persist() {
      clearTimeout(checkpointTimer);
      checkpointTimer = 0;
      if (!result && valid() && pending.heist) {
        pending.heist.position = position;
        save();
      }
    }
    function pause() {
      if (result || !valid()) return;
      const held = drag;
      drag = null;
      if (held && canvas.hasPointerCapture(held.id)) canvas.releasePointerCapture(held.id);
      canvas.classList.remove('dragging');
      persist();
      draw();
    }

    function move(target, repaint = true) {
      const start = position;
      const dx = target.x - start.x, dy = target.y - start.y;
      // Sweep the actual rectangle, even when a quick finger move skips across
      // an item between two pointer events.
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 1.5));
      for (let i = 1; i <= steps; i++) {
        position = { x: start.x + dx * i / steps, y: start.y + dy * i / steps };
        const hit = collision(pocket, position);
        if (hit || position.y + card.halfHeight < mouth) {
          return finish(hit);
        }
      }
      if (!checkpointTimer) checkpointTimer = setTimeout(persist, 220);
      if (repaint) draw();
    }

    function pointer(event) {
      const rect = canvas.getBoundingClientRect();
      return { x: (event.clientX - rect.left) * width / rect.width,
        y: (event.clientY - rect.top) * height / rect.height };
    }

    listen(canvas, 'pointerdown', event => {
      if (!valid() || result || drag || event.button !== 0 || event.isPrimary === false) return;
      const { x, y } = pointer(event);
      const dx = x - position.x, dy = y - position.y;
      // Leave a thumb-sized grip below the bottom edge. Preserve where the player
      // actually grabbed it, so the card never jumps into a prop on pickup.
      const factor = width / canvas.getBoundingClientRect().width;
      const extra = event.pointerType === 'touch' ? 24 * factor : 6;
      const gripWidth = Math.max(card.halfWidth + 5, 23 * factor);
      if (Math.abs(dx) > gripWidth || dy < -card.halfHeight - 5 || dy > card.halfHeight + extra) return;
      event.preventDefault();
      drag = { id: event.pointerId, dx, dy };
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('dragging');
      draw();
    });
    listen(canvas, 'pointermove', event => {
      if (!valid() || drag?.id !== event.pointerId) return;
      const history = event.getCoalescedEvents?.();
      for (const sample of history?.length ? history : [event]) {
        if (!drag) break;
        const { x, y } = pointer(sample);
        move({ x: x - drag.dx, y: y - drag.dy }, false);
      }
      if (!result) draw();
    });
    listen(canvas, 'pointerup', event => {
      if (!valid() || drag?.id !== event.pointerId) return;
      const { x, y } = pointer(event);
      move({ x: x - drag.dx, y: y - drag.dy }, false);
      releasePointer(event);
    });

    function releasePointer(event) {
      if (drag?.id === event.pointerId) pause();
    }
    listen(canvas, 'pointercancel', releasePointer);
    listen(canvas, 'lostpointercapture', releasePointer);
    listen(window, 'blur', pause);
    listen(window, 'resize', pause);
    listen(window, 'pagehide', pause);
    listen(document, 'visibilitychange', () => { if (document.hidden) pause(); });
    listen(document, 'keydown', event => {
      if (!valid()) return;
      if (event.key === 'Tab') {
        event.preventDefault();
        canvas.focus({ preventScroll: true });
        return;
      }
      const directions = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
      const direction = directions[event.key];
      if (!direction || result || drag) return;
      event.preventDefault();
      move({ x: position.x + direction[0], y: position.y + direction[1] });
    });

    paintPocket();
    draw();
    main.removeAttribute('aria-busy');
    canvas.focus({ preventScroll: true });
  }
}

function resume(saved) {
  const inst = famInst('royal_heist'), target = _heistTarget();
  if (target && saved.id === target.id && saved.tier === target.tier &&
      !_rareBlocked('royal_heist') && open(inst, target, saved)) return true;
  // Never apply a stale attempt to a different opponent or card.
  if (S.pendingMatch) {
    delete S.pendingMatch.heist;
    save();
  }
  return false;
}

return Object.freeze({ open, resume });
})();
