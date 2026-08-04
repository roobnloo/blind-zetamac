import type { SpeechSettings } from '../game/types.ts'
import type { SpeechPort } from './speechPort.ts'

const VOICE_LOAD_TIMEOUT_MS = 2000

// The only voices this app offers — everything else is filtered out.
const ALLOWED_VOICE_NAMES = ['Samantha', 'Aaron']
const DEFAULT_VOICE_NAME = 'Samantha'

/**
 * Wraps window.speechSynthesis and isolates its cross-browser quirks:
 * async voice loading, cancel-before-speak so a new problem always
 * interrupts a stale utterance, and the user-gesture requirement for
 * autoplay policies (see unlock()).
 */
export class Announcer implements SpeechPort {
  private settings: SpeechSettings
  private readonly synth: SpeechSynthesis
  private lastText = ''
  private voicesCache: SpeechSynthesisVoice[] = []

  constructor(settings: SpeechSettings, synth: SpeechSynthesis = window.speechSynthesis) {
    this.settings = settings
    this.synth = synth

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.synth.resume()
        }
      })
    }
  }

  /** Resolves once the voice list is available (Chrome loads it asynchronously). */
  async init(): Promise<void> {
    const existing = this.synth.getVoices()
    if (existing.length > 0) {
      this.voicesCache = existing
      return
    }
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, VOICE_LOAD_TIMEOUT_MS)
      this.synth.addEventListener(
        'voiceschanged',
        () => {
          clearTimeout(timeout)
          resolve()
        },
        { once: true },
      )
    })
    this.voicesCache = this.synth.getVoices()
  }

  listVoices(): SpeechSynthesisVoice[] {
    return this.voicesCache.filter((voice) => ALLOWED_VOICE_NAMES.includes(voice.name))
  }

  updateSettings(settings: SpeechSettings): void {
    this.settings = settings
  }

  /** Must be called synchronously inside a user-gesture handler (e.g. the Start button's click). */
  unlock(): void {
    this.synth.speak(new SpeechSynthesisUtterance(''))
  }

  speak(text: string): void {
    this.synth.cancel()
    this.lastText = text
    this.speakInternal(text)
  }

  repeatLast(): void {
    if (!this.lastText) return
    this.synth.cancel()
    this.speakInternal(this.lastText)
  }

  cancel(): void {
    this.synth.cancel()
  }

  private speakInternal(text: string): void {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = this.settings.rate
    utterance.pitch = this.settings.pitch
    const voice = this.resolveVoice()
    if (voice) utterance.voice = voice
    this.synth.speak(utterance)
  }

  /** Only ever resolves to Samantha or Aaron, falling back to Samantha by default. */
  private resolveVoice(): SpeechSynthesisVoice | undefined {
    const allowed = this.listVoices()
    if (this.settings.voiceURI) {
      const matched = allowed.find((v) => v.voiceURI === this.settings.voiceURI)
      if (matched) return matched
    }
    return allowed.find((v) => v.name === DEFAULT_VOICE_NAME)
  }
}
