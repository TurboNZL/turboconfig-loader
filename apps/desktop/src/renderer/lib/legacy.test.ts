import { describe, expect, it } from 'vitest'
import { adoptOldPageSettings } from './legacy'

const fake = (init: Record<string, string>) => {
  const m = new Map(Object.entries(init))
  return { get length() { return m.size }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }
}
describe('adoptOldPageSettings', () => {
  it('copies old keys to the new prefix and removes them; a new value wins; other keys are left alone', () => {
    const s = fake({ 'obscl.startTab': 'presets', 'obscl.lastTab': 'home', 'turboconfig.lastTab': 'about', 'turbothemes.appearance': '{}' })
    expect(adoptOldPageSettings(s)).toBe(2)
    expect(Object.fromEntries(s.m)).toEqual({ 'turboconfig.startTab': 'presets', 'turboconfig.lastTab': 'about', 'turbothemes.appearance': '{}' })
    expect(adoptOldPageSettings(s)).toBe(0)
  })
})
