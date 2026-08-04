import { scoreSession } from '../../game/scoring.ts'
import type { AnsweredProblem, Problem } from '../../game/types.ts'
import { el, type View } from '../domUtils.ts'

export interface ResultsViewProps {
  history: AnsweredProblem[]
  /** The problem still in progress when time ran out — never solved, so it's not in history. */
  lastProblem: Problem
  onReplay(): void
  onBackToSettings(): void
}

export function renderResultsView({
  history,
  lastProblem,
  onReplay,
  onBackToSettings,
}: ResultsViewProps): View {
  const score = scoreSession(history)

  const problemRows = history.map((entry) =>
    el('li', { class: entry.correct ? 'correct' : 'incorrect' }, [
      `${entry.problem.prompt} = ${entry.problem.answer}`,
      entry.correct ? ' ✓' : ` ✗ (you answered ${entry.givenAnswer ?? '—'})`,
    ]),
  )
  const lastProblemRow = el('li', { class: 'unanswered' }, [
    `${lastProblem.prompt} = ${lastProblem.answer}`,
    ' — not answered (time ran out)',
  ])

  const replayButton = el('button', { type: 'button' }, ['Play again'])
  replayButton.addEventListener('click', onReplay)

  const backButton = el('button', { type: 'button' }, ['Back to settings'])
  backButton.addEventListener('click', onBackToSettings)

  const element = el('div', { class: 'results-view' }, [
    el('h1', {}, ['Round complete']),
    el('p', { class: 'summary-stat' }, [`Score: ${score.correct}`]),
    el('ol', { class: 'problem-list' }, [...problemRows, lastProblemRow]),
    el('div', { class: 'results-actions' }, [replayButton, backButton]),
  ])

  return { element, dispose: () => {} }
}
