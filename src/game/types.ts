export type Operation = 'add' | 'sub' | 'mul' | 'div'

export interface OperationRange {
  min: number
  max: number
}

/** The range for each side of a binary operation, e.g. (2 to 100) + (2 to 100). */
export interface OperandRanges {
  left: OperationRange
  right: OperationRange
}

export interface SpeechSettings {
  rate: number
  pitch: number
  voiceURI: string | null
}

export interface GameConfig {
  durationSeconds: number
  operations: Record<Operation, boolean>
  ranges: Record<Operation, OperandRanges>
  allowNegative: boolean
  speech: SpeechSettings
}

export interface Problem {
  op: Operation
  a: number
  b: number
  answer: number
  prompt: string
}

export interface AnsweredProblem {
  problem: Problem
  givenAnswer: number | null
  correct: boolean
}

export type GameState =
  | { status: 'idle' }
  | {
      status: 'playing'
      config: GameConfig
      currentProblem: Problem
      history: AnsweredProblem[]
      remainingMs: number
    }
  | {
      status: 'finished'
      config: GameConfig
      history: AnsweredProblem[]
      /** The problem that was in progress (and never solved) when time ran out. */
      lastProblem: Problem
    }
