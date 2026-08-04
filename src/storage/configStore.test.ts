import { describe, expect, it } from 'vitest'
import { createDefaultConfig } from '../game/defaultConfig.ts'
import { loadConfig, saveConfig } from './configStore.ts'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size
    },
  } as Storage
}

describe('configStore', () => {
  it('returns defaults when nothing is stored', () => {
    expect(loadConfig(createMemoryStorage())).toEqual(createDefaultConfig())
  })

  it('round-trips a saved config', () => {
    const storage = createMemoryStorage()
    const config = createDefaultConfig()
    config.durationSeconds = 120
    config.operations.div = true

    saveConfig(config, storage)

    expect(loadConfig(storage)).toEqual(config)
  })

  it('falls back to defaults on corrupt JSON', () => {
    const storage = createMemoryStorage()
    storage.setItem('blind-zetamac:config', '{not json')
    expect(loadConfig(storage)).toEqual(createDefaultConfig())
  })

  it('falls back to defaults on a missing/mismatched schema version', () => {
    const storage = createMemoryStorage()
    storage.setItem(
      'blind-zetamac:config',
      JSON.stringify({ version: 999, config: createDefaultConfig() }),
    )
    expect(loadConfig(storage)).toEqual(createDefaultConfig())
  })

  it('falls back to defaults when the config field is missing', () => {
    const storage = createMemoryStorage()
    storage.setItem('blind-zetamac:config', JSON.stringify({ version: 1 }))
    expect(loadConfig(storage)).toEqual(createDefaultConfig())
  })
})
