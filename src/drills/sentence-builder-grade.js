// Lesson 19 allows either marked noun group to come first after the verb.
// Compare complete orders so a marker cannot be detached from its noun.
export function gradeSentence(parts, tileIds) {
  const orders = [parts]
  if (parts.map(p => p.id).join(' ') === 'tm v dm doer om obj') {
    orders.push([...parts.slice(0, 2), ...parts.slice(4), ...parts.slice(2, 4)])
  }

  // Use the closest legal order for feedback. Prefer the model on a tie.
  let best
  for (const order of orders) {
    const matches = order.map(({ id, accepts = [] }, i) =>
      tileIds[i] === id || accepts.includes(tileIds[i])
    )
    const hits = matches.filter(Boolean).length
    if (!best || hits > best.hits) best = { order, matches, hits }
  }
  return {
    correct: tileIds.length === parts.length && best.hits === parts.length,
    matches: best.matches,
    order: best.order,
    twoOrders: orders.length === 2,
  }
}
