// Each step holds an ordered array of immutable records, never a pointer to
// an older step. Dropping a step or clearing a board releases its unique data.
export function createHistory() {
  function snapshot(items, previous) {
    const prev = Array.isArray(previous) ? previous : [];
    let byId;
    const next = new Array(items.length);
    let same = items.length === prev.length;
    for (let i = 0; i < items.length; ++i) {
      const item = items[i], id = item?.id;
      let old = prev[i];
      if (prev.length && old?.id !== id) {
        // Build the index only for insertions, deletions or a new order.
        byId ??= new Map(prev.map(row => [row.id, row]));
        old = byId.get(id);
      }
      // Items (including drafts and paths) are mutated in place by the editor.
      // Identity alone cannot tell us whether a row is still unchanged.
      const json = JSON.stringify(item) ?? "null";
      next[i] = old?.json === json ? old : Object.freeze({id, json});
      if (next[i] !== prev[i]) same = false;
    }
    return same && previous === prev ? prev : Object.freeze(next);
  }

  function restore(step) {
    if (typeof step === "string") return JSON.parse(step);
    return step.map(row => JSON.parse(row.json));
  }

  // One completion can update all 70 steps. Share the resulting rows across
  // both stacks without retaining completed tasks after their list is gone.
  const results = new WeakMap();
  function replaceJob(step, id, items) {
    if (typeof step === "string") {
      const rows = JSON.parse(step);
      return rows.some(row => row.id === id)
        ? JSON.stringify(rows.flatMap(row => row.id === id ? items : row))
        : step;
    }
    if (!step.some(row => row.id === id)) return step;
    const replacement = snapshot(items, results.get(items));
    results.set(items, replacement);
    return Object.freeze(step.flatMap(row => row.id === id ? replacement : row));
  }
  return {snapshot, restore, replaceJob};
}
