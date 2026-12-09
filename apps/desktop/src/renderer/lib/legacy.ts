/**
 * Migration (rename 2026-12-09): the app's saved settings in the page used the prefix `obscl.`; they use `turboconfig.` now. Copies each old
 * value once (a new one wins) and removes the old key. Delete this once every computer has run the new version.
 */
export function adoptOldPageSettings(storage: Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'> = localStorage): number {
  const old: string[] = []
  for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && k.startsWith('obscl.')) old.push(k) }
  for (const k of old) {
    const next = 'turboconfig.' + k.slice('obscl.'.length)
    try { if (storage.getItem(next) === null) { const v = storage.getItem(k); if (v !== null) storage.setItem(next, v) }; storage.removeItem(k) } catch { /* full or blocked: leave it */ }
  }
  return old.length
}
