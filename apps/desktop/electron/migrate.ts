import * as fs from 'node:fs'
import * as path from 'node:path'

/**
 * Migration for the rename to TurboConfig Loader (2026-12-09). The app used to keep its own files under another name; this carries them over
 * once, never overwriting anything the new name already has, and never moves or deletes the old ones. Remove it once every computer has run the
 * new version (and see CLAUDE.md "Naming").
 */

/** The app's own files in its settings folder (everything else there is Electron's cache and can be rebuilt). `Local Storage` holds the saved look. */
export const USER_DATA_FILES = ['settings.json', 'locations.json', 'sync-marks.json', 'pending-issues.json', 'setup-ran.json', 'github.bin', 'secrets.bin', 'storage.bin', 'Local Storage']

/** Where the settings folder used to be, relative to the system's app-data folder (Electron named it after the package: a scoped name made two folders). */
export const OLD_USER_DATA_NAMES = [path.join('@obs-config-loader', 'desktop'), 'obs-config-loader', 'OBS Config Loader']

/** Copies the old settings files into `newDir` where it has none. Returns what was copied. */
export function adoptOldUserData(appData: string, newDir: string, names: string[] = OLD_USER_DATA_NAMES, io: Pick<typeof fs, 'existsSync' | 'mkdirSync' | 'cpSync'> = fs): string[] {
  const copied: string[] = []
  for (const name of names) {
    const old = path.join(appData, name)
    if (path.resolve(old) === path.resolve(newDir) || !io.existsSync(old)) continue
    for (const f of USER_DATA_FILES) {
      const from = path.join(old, f), to = path.join(newDir, f)
      if (!io.existsSync(from) || io.existsSync(to)) continue
      try { io.mkdirSync(newDir, { recursive: true }); io.cpSync(from, to, { recursive: true }); copied.push(f) } catch { /* unreadable: the app starts as if new */ }
    }
  }
  return copied
}

/** New presets go in the new folder, unless an older version already made the old one: then they stay together there. */
export function pickPresetsRoot(next: string, old: string[], exists: (p: string) => boolean = fs.existsSync): string {
  if (exists(next)) return next
  return old.find((o) => exists(o)) ?? next
}
