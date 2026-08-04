import { createDefaultConfig } from '../game/defaultConfig.ts'
import type { GameConfig } from '../game/types.ts'

const STORAGE_KEY = 'blind-zetamac:config'
const SCHEMA_VERSION = 1

interface StoredConfig {
  version: number
  config: GameConfig
}

/** Reads the persisted config, falling back to defaults on missing, corrupt, or outdated data. */
export function loadConfig(storage: Storage = window.localStorage): GameConfig {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return createDefaultConfig()

  try {
    const parsed = JSON.parse(raw) as Partial<StoredConfig>
    if (
      parsed.version !== SCHEMA_VERSION ||
      typeof parsed.config !== 'object' ||
      parsed.config === null
    ) {
      return createDefaultConfig()
    }
    return parsed.config
  } catch {
    return createDefaultConfig()
  }
}

export function saveConfig(config: GameConfig, storage: Storage = window.localStorage): void {
  const stored: StoredConfig = { version: SCHEMA_VERSION, config }
  storage.setItem(STORAGE_KEY, JSON.stringify(stored))
}
