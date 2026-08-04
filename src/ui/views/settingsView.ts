import type { GameConfig, OperandRanges, Operation, OperationRange } from '../../game/types.ts'
import { el, type View } from '../domUtils.ts'

export interface SettingsViewProps {
  config: GameConfig
  voices: SpeechSynthesisVoice[]
  onConfigChange(config: GameConfig): void
  onStart(): void
}

const OPERATION_LABELS: Record<Operation, string> = {
  add: 'Addition',
  sub: 'Subtraction',
  mul: 'Multiplication',
  div: 'Division',
}

const OPERATION_SYMBOLS: Record<Operation, string> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
}

const DURATION_OPTIONS_SECONDS = [30, 60, 120, 300]

function renderRangeGroup(
  range: OperationRange,
  enabled: boolean,
  onChange: (range: OperationRange) => void,
): { element: HTMLElement; setDisabled: (disabled: boolean) => void } {
  const minInput = el('input', {
    type: 'number',
    min: '1',
    value: String(range.min),
    class: 'range-input',
    'aria-label': 'from',
  }) as HTMLInputElement
  const maxInput = el('input', {
    type: 'number',
    min: '1',
    value: String(range.max),
    class: 'range-input',
    'aria-label': 'to',
  }) as HTMLInputElement
  minInput.disabled = !enabled
  maxInput.disabled = !enabled

  function emitChange(): void {
    const min = Number(minInput.value)
    const max = Number(maxInput.value)
    onChange({ min: Math.min(min, max), max: Math.max(min, max) })
  }
  minInput.addEventListener('change', emitChange)
  maxInput.addEventListener('change', emitChange)

  const element = el('span', { class: 'range-group' }, ['(', minInput, ' to ', maxInput, ')'])
  return {
    element,
    setDisabled: (disabled) => {
      minInput.disabled = disabled
      maxInput.disabled = disabled
    },
  }
}

function renderOperationRow(
  op: Operation,
  ranges: OperandRanges,
  enabled: boolean,
  onToggle: (enabled: boolean) => void,
  onLeftRangeChange: (range: OperationRange) => void,
  onRightRangeChange: (range: OperationRange) => void,
): HTMLElement {
  const checkbox = el('input', { type: 'checkbox', id: `op-${op}` }) as HTMLInputElement
  checkbox.checked = enabled

  const left = renderRangeGroup(ranges.left, enabled, onLeftRangeChange)
  const right = renderRangeGroup(ranges.right, enabled, onRightRangeChange)

  checkbox.addEventListener('change', () => {
    left.setDisabled(!checkbox.checked)
    right.setDisabled(!checkbox.checked)
    onToggle(checkbox.checked)
  })

  return el('div', { class: 'operation-row' }, [
    el('label', { for: `op-${op}`, class: 'operation-toggle' }, [
      checkbox,
      ` ${OPERATION_LABELS[op]}`,
    ]),
    el('span', { class: 'operation-range' }, [
      left.element,
      ` ${OPERATION_SYMBOLS[op]} `,
      right.element,
    ]),
  ])
}

export function renderSettingsView(props: SettingsViewProps): View {
  const config: GameConfig = structuredClone(props.config)

  function update(mutate: (config: GameConfig) => void): void {
    mutate(config)
    props.onConfigChange(config)
  }

  const operationRows = (Object.keys(OPERATION_LABELS) as Operation[]).map((op) =>
    renderOperationRow(
      op,
      config.ranges[op],
      config.operations[op],
      (enabled) => update((c) => (c.operations[op] = enabled)),
      (range) => update((c) => (c.ranges[op] = { ...c.ranges[op], left: range })),
      (range) => update((c) => (c.ranges[op] = { ...c.ranges[op], right: range })),
    ),
  )

  const durationSelect = el('select', { id: 'duration' }) as HTMLSelectElement
  for (const seconds of DURATION_OPTIONS_SECONDS) {
    const option = el('option', { value: String(seconds) }, [`${seconds}s`])
    if (seconds === config.durationSeconds) option.setAttribute('selected', 'selected')
    durationSelect.append(option)
  }
  durationSelect.addEventListener('change', () => {
    update((c) => (c.durationSeconds = Number(durationSelect.value)))
  })

  const rateInput = el('input', {
    type: 'range',
    min: '0.5',
    max: '2',
    step: '0.1',
    value: String(config.speech.rate),
  }) as HTMLInputElement
  rateInput.addEventListener('input', () => {
    update((c) => (c.speech.rate = Number(rateInput.value)))
  })

  const pitchInput = el('input', {
    type: 'range',
    min: '0',
    max: '2',
    step: '0.1',
    value: String(config.speech.pitch),
  }) as HTMLInputElement
  pitchInput.addEventListener('input', () => {
    update((c) => (c.speech.pitch = Number(pitchInput.value)))
  })

  const voiceSelect = el('select', { id: 'voice' }) as HTMLSelectElement
  voiceSelect.append(el('option', { value: '' }, ['Default voice']))
  for (const voice of props.voices) {
    const option = el('option', { value: voice.voiceURI }, [`${voice.name} (${voice.lang})`])
    if (voice.voiceURI === config.speech.voiceURI) option.setAttribute('selected', 'selected')
    voiceSelect.append(option)
  }
  voiceSelect.addEventListener('change', () => {
    update((c) => (c.speech.voiceURI = voiceSelect.value || null))
  })

  const startButton = el('button', { type: 'button', class: 'start-button' }, ['Start'])
  startButton.addEventListener('click', () => props.onStart())

  const element = el('div', { class: 'settings-view' }, [
    el('h1', {}, ['blind zetamac']),
    el('p', {}, ['Problems are spoken aloud — nothing is shown on screen.']),
    el('fieldset', {}, [el('legend', {}, ['Operations']), ...operationRows]),
    el('label', { for: 'duration', class: 'settings-field' }, ['Round length: ', durationSelect]),
    el('label', { class: 'settings-field' }, ['Speech rate: ', rateInput]),
    el('label', { class: 'settings-field' }, ['Speech pitch: ', pitchInput]),
    el('label', { for: 'voice', class: 'settings-field' }, ['Voice: ', voiceSelect]),
    startButton,
  ])

  return { element, dispose: () => {} }
}
