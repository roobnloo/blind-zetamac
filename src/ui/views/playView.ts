import type { GameEngine } from '../../game/gameEngine.ts'
import { scoreSession } from '../../game/scoring.ts'
import { el, on, type View } from '../domUtils.ts'

export interface PlayViewProps {
  engine: GameEngine
}

// NOTE: this view must never render the current problem's numbers anywhere in
// the DOM — the whole point of "blind" play is that the only representation
// of the problem lives in the engine's in-memory state and the announcer's
// speech queue.
export function renderPlayView({ engine }: PlayViewProps): View {
  const timerDisplay = el('div', { class: 'timer', role: 'status' }, ['—'])
  const scoreDisplay = el('div', { class: 'score', role: 'status' }, ['Score: 0'])
  const input = el('input', {
    id: 'answer',
    type: 'text',
    inputmode: 'numeric',
    pattern: '-?[0-9]*',
    autocomplete: 'off',
    class: 'answer-input',
    'aria-label': 'Your answer',
  }) as HTMLInputElement

  function render(): void {
    const state = engine.getState()
    if (state.status !== 'playing') return
    const secondsLeft = Math.ceil(state.remainingMs / 1000)
    timerDisplay.textContent = `${secondsLeft}s`
    scoreDisplay.textContent = `Score: ${scoreSession(state.history).correct}`
  }

  const disposers: Array<() => void> = [
    on(engine, 'stateChanged', render),
    // Checked on every keystroke, no Enter needed — matches zetamac: as soon
    // as the input exactly matches the answer, advance to the next problem.
    on(input, 'input', () => {
      if (engine.checkInput(input.value)) {
        input.value = ''
      }
    }),
    on(input, 'keydown', (event) => {
      const key = (event as KeyboardEvent).key
      if (key === 'r' || key === 'R') {
        event.preventDefault()
        engine.repeatCurrent()
      }
    }),
  ]

  render()

  const element = el('div', { class: 'play-view' }, [
    el('div', { class: 'play-hud' }, [timerDisplay, scoreDisplay]),
    el('label', { for: 'answer', class: 'answer-label' }, ['Your answer']),
    input,
    el('p', { class: 'hint' }, ['Press R to repeat the problem']),
  ])

  queueMicrotask(() => input.focus())

  return {
    element,
    dispose: () => disposers.forEach((dispose) => dispose()),
  }
}
