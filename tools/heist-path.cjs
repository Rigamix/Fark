'use strict';
// Independent search on a finer grid. Use all of the individual painted
// strips and leave room for a whole card plus eight pixels on each side.
module.exports = function route(layout) {
  const mouth = 102.75, card = {halfWidth:34, halfHeight:34*680/480};
  const { start, clutter } = layout;
  const stride = 3, x0 = 96, nx = 57;
  const ny = 1 + Math.ceil((start.y - mouth + card.halfHeight + 6) / stride);
  const dx = card.halfWidth + 8, dy = card.halfHeight + 8;
  const buf = new Int32Array((ny + 1) * (nx + 1));
  for (const item of clutter) for (const s of item.parts) {
    const x1 = Math.max(0, Math.ceil((s.left - dx - x0) / stride));
    const x2 = Math.min(nx, 1 + Math.floor((s.right + dx - x0) / stride));
    const y1 = Math.max(0, Math.ceil((start.y - s.bottom - dy) / stride));
    const y2 = Math.min(ny, 1 + Math.floor((start.y - s.top + dy) / stride));
    if (x1 >= x2 || y1 >= y2) continue;
    buf[y1 * (nx + 1) + x1]++;
    buf[y1 * (nx + 1) + x2]--;
    buf[y2 * (nx + 1) + x1]--;
    buf[y2 * (nx + 1) + x2]++;
  }
  const blocked = new Uint8Array(nx * ny);
  for (let r = 0; r < ny; r++) {
    let line = 0;
    for (let c = 0; c < nx; c++) {
      const idx = r * (nx + 1) + c;
      if (r) buf[idx] += buf[idx - nx - 1];
      line += buf[idx];
      blocked[r * nx + c] = line > 0;
    }
  }
  const origin = Math.round((start.x - x0) / stride);
  if (blocked[origin] || origin * stride + x0 !== start.x) throw Error('Unsafe starting point');
  const prev = new Int32Array(nx * ny).fill(-1);
  const todo = new Int32Array(nx * ny);
  todo[0] = origin;
  prev[origin] = origin;
  let at = 0, end = 1, last = -1;
  const visit = (cur, next) => {
    if (!blocked[next] && prev[next] < 0) {
      prev[next] = cur;
      todo[end++] = next;
    }
  };
  while (at < end) {
    const cell = todo[at++];
    if (cell >= (ny - 1) * nx) { last = cell; break; }
    visit(cell, cell + nx);
    if (cell % nx) visit(cell, cell - 1);
    if (cell % nx < nx - 1) visit(cell, cell + 1);
  }
  if (last < 0) throw Error('No safe path from ' + JSON.stringify(start));
  const path = [];
  let previous = null;
  for (let k = last; k !== origin; k = prev[k]) {
    if (k - prev[k] !== previous) path.push({x:x0 + stride * (k % nx), y:start.y - stride * Math.floor(k/nx)});
    previous = k - prev[k];
  }
  path.push(start);
  return path.reverse();
};
