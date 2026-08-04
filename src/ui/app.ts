import { GameEngine } from '../game/gameEngine.ts'
import { Announcer } from '../speech/announcer.ts'
import { loadConfig, saveConfig } from '../storage/configStore.ts'
import type { View } from './domUtils.ts'
import { renderPlayView } from './views/playView.ts'
import { renderResultsView } from './views/resultsView.ts'
import { renderSettingsView } from './views/settingsView.ts'

export async function mountApp(root: HTMLElement): Promise<void> {
  let config = loadConfig()
  const announcer = new Announcer(config.speech)
  const engine = new GameEngine(announcer)

  await announcer.init()

  // Default to Samantha (once known) if no voice has been explicitly chosen yet.
  if (config.speech.voiceURI === null) {
    const samantha = announcer.listVoices().find((voice) => voice.name === 'Samantha')
    if (samantha) {
      config = { ...config, speech: { ...config.speech, voiceURI: samantha.voiceURI } }
      saveConfig(config)
      announcer.updateSettings(config.speech)
    }
  }

  let currentDispose: (() => void) | null = null

  function mount(view: View): void {
    currentDispose?.()
    currentDispose = view.dispose
    root.replaceChildren(view.element)
  }

  function showSettings(): void {
    mount(
      renderSettingsView({
        config,
        voices: announcer.listVoices(),
        onConfigChange: (next) => {
          config = next
          saveConfig(config)
          announcer.updateSettings(config.speech)
        },
        onStart: () => {
          // Must run synchronously in this click handler to satisfy the
          // browser's autoplay/user-gesture requirement for speech.
          announcer.unlock()
          engine.start(config)
          showPlay()
        },
      }),
    )
  }

  function showPlay(): void {
    mount(renderPlayView({ engine }))
  }

  function showResults(): void {
    const state = engine.getState()
    if (state.status !== 'finished') {
      showSettings()
      return
    }
    mount(
      renderResultsView({
        history: state.history,
        lastProblem: state.lastProblem,
        onReplay: () => {
          engine.start(config)
          showPlay()
        },
        onBackToSettings: showSettings,
      }),
    )
  }

  engine.addEventListener('finished', showResults)

  showSettings()
}
