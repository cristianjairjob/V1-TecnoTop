// The supplied file-based detector is adapted to the transactional MySQL history/outbox.
// A failure stops this page before its cursor advances; an already saved hash is not queued twice.
/** @template T
 * @param {T[]} orders
 * @param {(order: T) => Promise<boolean>} saveOrder */
export async function saveAndDetectChanges(orders, saveOrder) {
  let changed = 0;
  for (const order of orders) if (await saveOrder(order)) changed++;
  return changed;
}
