export interface SpeechPort {
  speak(text: string): void
  repeatLast(): void
  cancel(): void
}

/** Records what would have been spoken, without touching any real audio API — used by headless tests. */
export class NullSpeechPort implements SpeechPort {
  readonly spoken: string[] = []
  private lastText = ''

  speak(text: string): void {
    this.lastText = text
    this.spoken.push(text)
  }

  repeatLast(): void {
    if (this.lastText) {
      this.spoken.push(this.lastText)
    }
  }

  cancel(): void {}
}
