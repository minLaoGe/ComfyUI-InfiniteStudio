const wireGap = 192, rowGap = 86, blockGapX = 132, blockGapY = 122;

function components(items) {
  const all = items.map(item => ({
    item, w:item.w, h:item.h, prev:[], next:[], rank:0, center:0
  }));
  const byID = new Map(all.map(v => [v.item.id, v]));
  for (const v of all) {
    const ids = new Set(v.item.inputs || []);
    if (v.item.parent != null) ids.add(v.item.parent);
    for (const id of ids) {
      const u = byID.get(id);
      if (!u || u === v) continue;
      u.next.push(v);
      v.prev.push(u);
    }
  }
  const groups = [];
  for (const root of all) {
    if (root.seen) continue;
    const group = [root];
    root.seen = true;
    for (const v of group) {
      for (const u of [...v.prev, ...v.next]) {
        if (u.seen) continue;
        u.seen = true;
        group.push(u);
      }
    }
    groups.push(group);
  }
  return groups;
}

// Longest-path ranks. A cycle in an imported board must not block the queue.
function layers(group) {
  const ready = [];
  for (const v of group) {
    v.pending = v.prev.length;
    if (!v.pending) ready.push(v);
  }
  let fallback = 0;
  for (let i = 0; i < group.length; ++i) {
    if (i === ready.length) {
      while (group[fallback].done) fallback++;
      ready.push(group[fallback]);
    }
    const v = ready[i];
    v.done = true;
    for (const u of v.next) {
      if (u.done) continue;
      u.rank = Math.max(u.rank, v.rank + 1);
      if (--u.pending === 0) ready.push(u);
    }
  }
  // Move additional references close to their first downstream shot.
  const columns = [];
  for (const v of ready) {
    if (!v.prev.length && v.next.length)
      v.rank = v.next.reduce((min, u) => Math.min(min, u.rank - 1), Infinity);
    (columns[v.rank] ??= []).push(v);
  }
  return columns;
}

// Align ports to adjacent branches. Pool colliding rows and move each pool
// together so even unequal card heights keep a full gap above their labels.
function align(column, side) {
  for (const v of column) {
    const peers = v[side];
    v.target = peers.length ? peers.reduce((sum, u) => sum + u.center, 0) / peers.length : v.center;
  }
  column.sort((a,b) => a.target - b.target);
  let top = 0;
  const pools = [];
  for (const v of column) {
    v.center = top + v.h / 2;
    top += v.h + rowGap;
    const pool = {sum:v.target - v.center, count:1};
    while (pools.length) {
      const last = pools.at(-1);
      if (last.sum / last.count <= pool.sum / pool.count) break;
      pools.pop();
      pool.sum += last.sum;
      pool.count += last.count;
    }
    pools.push(pool);
  }
  let i = 0;
  for (const {sum, count} of pools)
    for (let n = 0; n < count; ++n) column[i++].center += sum / count;
}

function layout(group) {
  const columns = layers(group);
  // Seed ties from the consumer's input order, not the board's drawing order.
  for (let i = columns.length - 1; i > 0; --i) {
    const order = new Map();
    for (const v of columns[i])
      for (const u of v.prev) if (!order.has(u)) order.set(u, order.size);
    columns[i - 1].sort((a,b) => (order.get(a) ?? Infinity) - (order.get(b) ?? Infinity));
  }
  for (const column of columns) align(column, 'prev');
  for (let i = columns.length - 2; i >= 0; --i) align(columns[i], 'next');
  for (let i = 1; i < columns.length; ++i) align(columns[i], 'prev');

  let x = 0, top = Infinity, bottom = -Infinity;
  for (const column of columns) {
    const width = column.reduce((w,v) => Math.max(w, v.w), 0);
    for (const v of column) {
      v.x = x + (v.prev.length ? 0 : width - v.w);
      v.y = v.center - v.h / 2;
      top = Math.min(top, v.y);
      bottom = Math.max(bottom, v.y + v.h);
    }
    x += width + wireGap;
  }
  for (const v of group) v.y -= top;
  return {group, w:x - wireGap, h:bottom - top};
}

// Choose a shelf width that makes good use of a landscape canvas.
function pack(blocks) {
  const aspect = 1.85;
  blocks.sort((a,b) => b.h - a.h);
  const area = blocks.reduce((s,b) => s + (b.w + blockGapX) * (b.h + blockGapY), 0);
  const ideal = Math.sqrt(area * aspect);
  let best;
  for (const factor of [.75, .9, 1, 1.1, 1.25, 1.5]) {
    const positions = [];
    let x = 0, y = 0, height = 0, width = 0;
    for (const block of blocks) {
      if (x && x + block.w > ideal * factor) {
        x = 0;
        y = height + blockGapY;
      }
      positions.push({block, x, y});
      width = Math.max(width, x + block.w);
      height = Math.max(height, y + block.h);
      x += block.w + blockGapX;
    }
    const score = Math.max(width / aspect, height);
    if (!best || score < best.score) best = {positions, score};
  }
  return best.positions;
}

export function organizeCanvas(items) {
  if (!items?.length) return false;
  for (const {block, x, y} of pack(components(items).map(layout))) {
    for (const v of block.group) {
      v.item.x = x + v.x;
      v.item.y = y + v.y;
    }
  }
  return true;
}
