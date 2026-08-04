import type { SpeechPort } from '../speech/speechPort.ts'
import { generateProblem, type RandomFn } from './problemGenerator.ts'
import { Timer, type NowFn } from './timer.ts'
import type { AnsweredProblem, GameConfig, GameState } from './types.ts'

export type GameEngineEvent = 'stateChanged' | 'answered' | 'finished'

export interface GameEngineOptions {
  now?: NowFn
  rng?: RandomFn
}

export class GameEngine extends EventTarget {
  private state: GameState = { status: 'idle' }
  private readonly timer: Timer
  private readonly speechPort: SpeechPort
  private readonly rng: RandomFn

  constructor(speechPort: SpeechPort, options: GameEngineOptions = {}) {
    super()
    this.speechPort = speechPort
    this.timer = new Timer(options.now)
    this.rng = options.rng ?? Math.random
  }

  getState(): GameState {
    return this.state
  }

  start(config: GameConfig): void {
    const problem = generateProblem(config, this.rng)
    this.state = {
      status: 'playing',
      config,
      currentProblem: problem,
      history: [],
      remainingMs: config.durationSeconds * 1000,
    }
    this.speechPort.speak(problem.prompt)
    // Timer.start() invokes onTick synchronously once before returning, which
    // emits the initial stateChanged for us — no separate emit needed here.
    this.timer.start(
      config.durationSeconds * 1000,
      (remainingMs) => this.handleTick(remainingMs),
      () => this.finish(),
    )
  }

  /** Re-speaks the current problem without affecting score, timer, or history. */
  repeatCurrent(): void {
    if (this.state.status !== 'playing') return
    this.speechPort.repeatLast()
  }

  /**
   * Called on every keystroke (no Enter needed, matching zetamac): if the input
   * exactly matches the current answer, records it and immediately advances to
   * the next problem. Returns true when it advanced, so the caller can clear
   * the input. Non-matching input (including a still-incomplete number) is a
   * no-op — there is no "wrong submission", the player just keeps typing.
   */
  checkInput(rawInput: string): boolean {
    if (this.state.status !== 'playing') return false
    const state = this.state

    const trimmed = rawInput.trim()
    if (trimmed === '') return false
    const parsed = Number(trimmed)
    if (Number.isNaN(parsed) || parsed !== state.currentProblem.answer) return false

    const answered: AnsweredProblem = {
      problem: state.currentProblem,
      givenAnswer: parsed,
      correct: true,
    }
    const history = [...state.history, answered]
    const nextProblem = generateProblem(state.config, this.rng)

    this.state = { ...state, currentProblem: nextProblem, history }
    this.speechPort.speak(nextProblem.prompt)
    this.emit('answered', answered)
    this.emit('stateChanged')
    return true
  }

  stop(): void {
    this.timer.stop()
    this.speechPort.cancel()
    this.state = { status: 'idle' }
    this.emit('stateChanged')
  }

  private handleTick(remainingMs: number): void {
    if (this.state.status !== 'playing') return
    this.state = { ...this.state, remainingMs }
    this.emit('stateChanged')
  }

  private finish(): void {
    if (this.state.status !== 'playing') return
    this.speechPort.cancel()
    this.state = {
      status: 'finished',
      config: this.state.config,
      history: this.state.history,
      lastProblem: this.state.currentProblem,
    }
    this.emit('stateChanged')
    this.emit('finished')
  }

  private emit(name: GameEngineEvent, detail?: unknown): void {
    this.dispatchEvent(new CustomEvent(name, { detail }))
  }
}
