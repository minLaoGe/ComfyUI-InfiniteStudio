import {thumbnail} from "./fast-thumbs.mjs";

// Keep a tiny local symbol even at fit-to-board scale. No request is made for it.
function symbol(path) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48">' +
    '<path stroke="#69807e" stroke-width="2" fill="none" stroke-linejoin="round" d="'+path+'"/></svg>';
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
const still = symbol("M18 14h28v20H18z M18 31l8-9 6 6 4-4 10 10 M37 19h2v2h-2z");
const film = symbol("M18 14h21v20H18z M39 21l8-5v16l-8-5z");
const failed = symbol("M18 14h28v20H18z M27 19l10 10 M37 19L27 29");

export function createFastMedia() {
  const records = new WeakMap(), roots = new WeakSet(), nearby = new Set();
  const groups = new Map(), waiting = new Set();
  let busy = 0, videos = 0, disposed = false, refreshTimer, frame;

  // One job, URL and decoded resource per source, shared across cards and rails.
  function show(r) {
    const g = r.group;
    const value = g?.url || (g?.errors ? failed : r.video ? film : still);
    if (r.img.getAttribute("src") !== value) r.img.src = value;
  }
  function release(r) {
    const g = r.group;
    if (!g) return;
    r.group = null;
    g.members.delete(r);
    if (!g.members.size) {
      groups.delete(g.key);
      waiting.delete(g);
      clearTimeout(g.retry);
      g.controller?.abort();
      if (g.url) URL.revokeObjectURL(g.url);
    } else {
      consider(g);
    }
  }
  function leave(r) {
    if (!nearby.delete(r)) return;
    release(r);
    r.img.removeAttribute("src");
  }
  function consider(g) {
    g.edge = 0;
    g.priority = Infinity;
    for (const r of g.members) {
      g.edge = Math.max(g.edge, r.edge);
      g.priority = Math.min(g.priority, r.priority);
    }
    if (g.controller || g.retry || g.errors > 1 || g.edge === g.loaded) waiting.delete(g);
    else waiting.add(g);
  }
  async function load(g) {
    const controller = g.controller = new AbortController();
    const edge = g.edge;
    busy++;
    if (g.video) videos++;
    try {
      const blob = await thumbnail(g.src, g.video, edge, controller.signal);
      if (controller.signal.aborted) return;
      const old = g.url;
      g.url = URL.createObjectURL(blob);
      g.loaded = edge;
      g.errors = 0;
      for (const r of g.members) show(r);
      if (old) URL.revokeObjectURL(old);
    } catch {
      if (controller.signal.aborted) return;
      g.errors++;
      for (const r of g.members) show(r);
      if (g.errors === 1) g.retry = setTimeout(() => {
        g.retry = 0;
        if (g.members.size && !disposed) {
          consider(g);
          pump();
        }
      }, 3500);
    } finally {
      busy--;
      if (g.video) videos--;
      g.controller = null;
      if (g.members.size) consider(g);
      pump();
    }
  }
  function pump() {
    // At most one transient video decoder and three total jobs, even after a pan.
    while (!disposed && busy < 3 && waiting.size) {
      let next;
      for (const g of waiting) {
        if (g.video && videos) continue;
        if (!next || g.priority < next.priority) next = g;
      }
      if (!next) break;
      waiting.delete(next);
      load(next);
    }
  }
  function update(r, rect) {
    const span = Math.max(rect.width, rect.height);
    const tiny = r.primary ? span < 30 : span < 10;
    if (tiny) {
      release(r);
      show(r);
      return;
    }
    const onscreen = rect.right > 0 && rect.bottom > 0 && rect.left < innerWidth && rect.top < innerHeight;
    const size = r.primary && onscreen ? span * Math.min(devicePixelRatio || 1, 2) : 0;
    // Hysteresis avoids re-encoding at every small zoom around a boundary.
    r.edge = size > (r.edge === 1024 ? 500 : 590) ? 1024 :
      size > (r.edge >= 512 ? 245 : 290) ? 512 : 256;
    r.priority = (onscreen ? 0 : 100000) + (r.primary ? 0 : 400)
      + Math.abs(rect.left + rect.right - innerWidth) + Math.abs(rect.top + rect.bottom - innerHeight);
    if (!r.group) {
      let g = groups.get(r.key);
      if (!g) {
        g = {key:r.key, src:r.src, video:r.video, members:new Set(), loaded:0, errors:0};
        groups.set(r.key, g);
      }
      g.members.add(r);
      r.group = g;
      show(r);
    }
    consider(r.group);
  }

  // Rootless IO also respects the clipping ancestors of a scrollable asset grid.
  const io = new IntersectionObserver(entries => {
    if (disposed) return;
    for (const entry of entries) {
      const r = records.get(entry.target);
      if (!r?.observed) continue;
      if (!entry.isIntersecting || !r.img.isConnected) leave(r);
      else {
        nearby.add(r);
        update(r, entry.boundingClientRect);
      }
    }
    pump();
  }, {rootMargin:"170px"});

  // An offscreen node removed by replaceChildren may never trigger IO again.
  // Unobserve it here, and allow the same node to be mounted again later.
  function attach(img) {
    const r = records.get(img);
    if (!r || disposed) return;
    if (!img.isConnected) {
      if (r.observed) {
        io.unobserve(img);
        r.observed = false;
        leave(r);
      }
      return;
    }
    const root = img.getRootNode();
    if (!roots.has(root)) {
      roots.add(root);
      changes.observe(root, {subtree:true, childList:true});
    }
    if (!r.observed) {
      r.observed = true;
      io.observe(img);
    }
  }
  function scan(node) {
    if (node.nodeType !== 1 || node instanceof SVGElement) return;
    if (records.has(node)) attach(node);
    else if (node.childElementCount) node.querySelectorAll("img[data-fast-media]").forEach(attach);
  }
  const changes = new MutationObserver(list => {
    for (const change of list) {
      change.removedNodes.forEach(scan);
      change.addedNodes.forEach(scan);
    }
  });
  function make(src, video, primary = false) {
    const img = document.createElement("img");
    img.dataset.fastMedia = video ? "video" : "image";
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    records.set(img, {img, src, video, primary, key:(video ? "v:" : "i:") + src});
    queueMicrotask(() => attach(img));
    return img;
  }
  function refresh() {
    // CSS transforms don't change intrinsic sizes or always cross IO thresholds.
    // Recheck nearby items once the gesture settles. Batch all reads first.
    if (disposed) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rects = Array.from(nearby, r => [r, r.img.getBoundingClientRect()]);
        for (const [r, rect] of rects) {
          if (!r.img.isConnected || !rect.width || !rect.height) leave(r);
          else update(r, rect);
        }
        pump();
      });
    }, 100);
  }
  function dispose() {
    disposed = true;
    clearTimeout(refreshTimer);
    cancelAnimationFrame(frame);
    changes.disconnect();
    io.disconnect();
    nearby.forEach(leave);
    waiting.clear();
  }
  return {make, refresh, dispose};
}
