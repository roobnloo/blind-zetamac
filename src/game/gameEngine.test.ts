import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NullSpeechPort } from '../speech/speechPort.ts'
import { createDefaultConfig } from './defaultConfig.ts'
import { GameEngine } from './gameEngine.ts'
import type { GameConfig } from './types.ts'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function additionOnlyConfig(durationSeconds = 60): GameConfig {
  const config = createDefaultConfig()
  config.operations = { add: true, sub: false, mul: false, div: false }
  // deterministic: every problem is "2 plus 2"
  config.ranges.add = { left: { min: 2, max: 2 }, right: { min: 2, max: 2 } }
  config.durationSeconds = durationSeconds
  return config
}

describe('GameEngine', () => {
  it('starts idle', () => {
    const engine = new GameEngine(new NullSpeechPort())
    expect(engine.getState().status).toBe('idle')
  })

  it('start() generates and speaks the first problem, transitions to playing', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)
    engine.start(additionOnlyConfig())

    const state = engine.getState()
    expect(state.status).toBe('playing')
    if (state.status !== 'playing') throw new Error('unreachable')
    expect(state.currentProblem.prompt).toBe('2 plus 2')
    expect(state.remainingMs).toBe(60_000)
    expect(speech.spoken).toEqual(['2 plus 2'])
  })

  it('a matching input scores it and immediately advances to the next problem, without needing Enter', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)
    engine.start(additionOnlyConfig())

    const advanced = engine.checkInput('4')

    expect(advanced).toBe(true)
    const state = engine.getState()
    expect(state.status).toBe('playing')
    if (state.status !== 'playing') throw new Error('unreachable')
    expect(state.history).toHaveLength(1)
    expect(state.history[0]).toEqual({
      problem: { op: 'add', a: 2, b: 2, answer: 4, prompt: '2 plus 2' },
      givenAnswer: 4,
      correct: true,
    })
    expect(state.currentProblem.prompt).toBe('2 plus 2')
    expect(speech.spoken).toEqual(['2 plus 2', '2 plus 2'])
  })

  it('a non-matching input does not advance and is not recorded', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)
    engine.start(additionOnlyConfig())

    const advanced = engine.checkInput('99')

    expect(advanced).toBe(false)
    const state = engine.getState()
    if (state.status !== 'playing') throw new Error('unreachable')
    expect(state.history).toHaveLength(0)
    expect(speech.spoken).toEqual(['2 plus 2'])
  })

  it('an empty input is a no-op', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)
    engine.start(additionOnlyConfig())

    expect(engine.checkInput('')).toBe(false)
    const state = engine.getState()
    if (state.status !== 'playing') throw new Error('unreachable')
    expect(state.history).toHaveLength(0)
  })

  it('a still-incomplete number (correct prefix) does not advance', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)
    engine.start(additionOnlyConfig())

    // answer is 4; typing "-4" isn't a match even though "4" is a substring
    expect(engine.checkInput('-4')).toBe(false)
    const state = engine.getState()
    if (state.status !== 'playing') throw new Error('unreachable')
    expect(state.history).toHaveLength(0)
  })

  it('repeatCurrent re-speaks without affecting history or score', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)
    engine.start(additionOnlyConfig())

    engine.repeatCurrent()

    const state = engine.getState()
    if (state.status !== 'playing') throw new Error('unreachable')
    expect(state.history).toHaveLength(0)
    expect(speech.spoken).toEqual(['2 plus 2', '2 plus 2'])
  })

  it('discards an in-progress (unmatched) answer when time runs out', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)
    engine.start(additionOnlyConfig(1)) // 1 second round

    engine.checkInput('9') // never matches "2 plus 2"
    vi.advanceTimersByTime(1000)

    const state = engine.getState()
    expect(state.status).toBe('finished')
    if (state.status !== 'finished') throw new Error('unreachable')
    expect(state.history).toHaveLength(0)
    expect(state.lastProblem).toEqual({ op: 'add', a: 2, b: 2, answer: 4, prompt: '2 plus 2' })
  })

  it('finishing cancels speech, preserves the answered history, and records the unanswered last problem', () => {
    const speech = new NullSpeechPort()
    const cancelSpy = vi.spyOn(speech, 'cancel')
    const engine = new GameEngine(speech)
    engine.start(additionOnlyConfig(1))

    engine.checkInput('4')
    vi.advanceTimersByTime(1000)

    const state = engine.getState()
    expect(state.status).toBe('finished')
    if (state.status !== 'finished') throw new Error('unreachable')
    expect(state.history).toHaveLength(1)
    // the problem generated right after the correct answer, never solved before time ran out
    expect(state.lastProblem).toEqual({ op: 'add', a: 2, b: 2, answer: 4, prompt: '2 plus 2' })
    expect(cancelSpy).toHaveBeenCalled()
  })

  it('checkInput is a no-op once the game is finished or before it starts', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)

    expect(engine.checkInput('4')).toBe(false) // before start
    expect(engine.getState().status).toBe('idle')

    engine.start(additionOnlyConfig(1))
    vi.advanceTimersByTime(1000)
    expect(engine.getState().status).toBe('finished')

    expect(engine.checkInput('4')).toBe(false) // after finish
    const state = engine.getState()
    if (state.status !== 'finished') throw new Error('unreachable')
    expect(state.history).toHaveLength(0)
  })

  it('emits stateChanged, answered, and finished events', () => {
    const speech = new NullSpeechPort()
    const engine = new GameEngine(speech)
    const stateChanged = vi.fn()
    const answered = vi.fn()
    const finished = vi.fn()
    engine.addEventListener('stateChanged', stateChanged)
    engine.addEventListener('answered', answered)
    engine.addEventListener('finished', finished)

    engine.start(additionOnlyConfig(1))
    expect(stateChanged).toHaveBeenCalledTimes(1)

    engine.checkInput('4')
    expect(answered).toHaveBeenCalledTimes(1)
    expect(stateChanged).toHaveBeenCalledTimes(2)
    // (the initial tick inside timer.start() fires synchronously and accounts
    // for the first stateChanged; checkInput's own emit accounts for the second)

    vi.advanceTimersByTime(1000)
    expect(finished).toHaveBeenCalledTimes(1)
  })
})
