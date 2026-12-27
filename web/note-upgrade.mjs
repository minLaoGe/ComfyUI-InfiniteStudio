// Legacy flows assembled prefix lines, then note lines, then the local draft.
// Consume only direct note inputs. Parent links are historical and may cycle.
export function upgradeNotes(state) {
  if (!Array.isArray(state?.boards)) return false
  let changed = false
  for (const board of state.boards) {
    if (!Array.isArray(board?.items)) continue
    const notes = new Map()
    for (const item of board.items) {
      if (item?.kind === 'note' && item.id != null) notes.set(item.id, item)
    }
    if (!notes.size) continue
    const owners = new Map()
    for (const flow of board.items) {
      if (flow?.kind !== 'flow' || !flow.draft || !Array.isArray(flow.inputs)) continue
      const linked = flow.inputs.map(id => notes.get(id)).filter(Boolean)
      if (!linked.length) continue

      const lines = []
      for (const note of linked) {
        if (!owners.has(note)) owners.set(note, new Set(Array.isArray(note.memoFor) ? note.memoFor : []))
        owners.get(note).add(flow.id)
        if (note.text?.trim()) lines.push(note.text)
      }
      if (lines.length) {
        if (flow.draft.prompt?.trim()) lines.push(flow.draft.prompt)
        flow.draft = {...flow.draft, prompt: lines.join('\n')}
      }
      // Removing the consumed IDs makes repeated loads safe, even if the
      // original author used identical text in two different input cards.
      flow.inputs = flow.inputs.filter(id => !notes.has(id))
      changed = true
    }
    for (const [note, ids] of owners) note.memoFor = [...ids]
  }
  return changed
}
