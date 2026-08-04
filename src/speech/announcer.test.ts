import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SpeechSettings } from '../game/types.ts'
import { Announcer } from './announcer.ts'

class FakeUtterance {
  text: string
  rate = 1
  pitch = 1
  voice: SpeechSynthesisVoice | null = null
  constructor(text: string) {
    this.text = text
  }
}

class FakeSpeechSynthesis {
  spoken: string[] = []
  cancelCount = 0
  resumeCount = 0
  private voices: SpeechSynthesisVoice[] = []
  private voicesChangedHandler: (() => void) | null = null

  getVoices(): SpeechSynthesisVoice[] {
    return this.voices
  }

  setVoicesAsync(voices: SpeechSynthesisVoice[]): void {
    this.voices = voices
    this.voicesChangedHandler?.()
  }

  addEventListener(event: string, handler: () => void): void {
    if (event === 'voiceschanged') this.voicesChangedHandler = handler
  }

  removeEventListener(): void {}

  speak(utterance: FakeUtterance): void {
    this.spoken.push(utterance.text)
  }

  cancel(): void {
    this.cancelCount++
  }

  resume(): void {
    this.resumeCount++
  }
}

function fakeVoice(voiceURI: string, name = voiceURI, lang = 'en-US'): SpeechSynthesisVoice {
  return {
    voiceURI,
    lang,
    name,
    default: false,
    localService: true,
  } as SpeechSynthesisVoice
}

function settings(overrides: Partial<SpeechSettings> = {}): SpeechSettings {
  return { rate: 1, pitch: 1, voiceURI: null, ...overrides }
}

beforeEach(() => {
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Announcer', () => {
  it('init() resolves immediately when voices are already loaded', async () => {
    const synth = new FakeSpeechSynthesis()
    synth.setVoicesAsync([fakeVoice('samantha-uri', 'Samantha')])
    const announcer = new Announcer(settings(), synth as unknown as SpeechSynthesis)

    await announcer.init()
    expect(announcer.listVoices()).toHaveLength(1)
  })

  it('init() waits for the async voiceschanged event', async () => {
    const synth = new FakeSpeechSynthesis()
    const announcer = new Announcer(settings(), synth as unknown as SpeechSynthesis)

    const initPromise = announcer.init()
    synth.setVoicesAsync([fakeVoice('samantha-uri', 'Samantha'), fakeVoice('aaron-uri', 'Aaron')])
    await initPromise

    expect(announcer.listVoices()).toHaveLength(2)
  })

  it('listVoices only returns Samantha and Aaron, filtering out everything else', async () => {
    const synth = new FakeSpeechSynthesis()
    synth.setVoicesAsync([
      fakeVoice('samantha-uri', 'Samantha'),
      fakeVoice('aaron-uri', 'Aaron'),
      fakeVoice('alex-uri', 'Alex'),
      fakeVoice('victoria-uri', 'Victoria'),
    ])
    const announcer = new Announcer(settings(), synth as unknown as SpeechSynthesis)
    await announcer.init()

    const names = announcer.listVoices().map((v) => v.name)
    expect(names.sort()).toEqual(['Aaron', 'Samantha'])
  })

  it('speak() cancels any pending utterance before speaking the new one', () => {
    const synth = new FakeSpeechSynthesis()
    const announcer = new Announcer(settings(), synth as unknown as SpeechSynthesis)

    announcer.speak('7 times 8')

    expect(synth.cancelCount).toBe(1)
    expect(synth.spoken).toEqual(['7 times 8'])
  })

  it('repeatLast() re-speaks the last text without a new problem', () => {
    const synth = new FakeSpeechSynthesis()
    const announcer = new Announcer(settings(), synth as unknown as SpeechSynthesis)

    announcer.speak('7 times 8')
    announcer.repeatLast()

    expect(synth.spoken).toEqual(['7 times 8', '7 times 8'])
    expect(synth.cancelCount).toBe(2)
  })

  it('repeatLast() is a no-op when nothing has been spoken yet', () => {
    const synth = new FakeSpeechSynthesis()
    const announcer = new Announcer(settings(), synth as unknown as SpeechSynthesis)

    announcer.repeatLast()

    expect(synth.spoken).toEqual([])
    expect(synth.cancelCount).toBe(0)
  })

  it('cancel() flushes the queue', () => {
    const synth = new FakeSpeechSynthesis()
    const announcer = new Announcer(settings(), synth as unknown as SpeechSynthesis)

    announcer.cancel()
    expect(synth.cancelCount).toBe(1)
  })

  it('unlock() speaks a zero-length utterance to satisfy the autoplay gesture requirement', () => {
    const synth = new FakeSpeechSynthesis()
    const announcer = new Announcer(settings(), synth as unknown as SpeechSynthesis)

    announcer.unlock()
    expect(synth.spoken).toEqual([''])
  })

  it('applies rate, pitch, and a matching voice from settings', async () => {
    const synth = new FakeSpeechSynthesis()
    const aaron = fakeVoice('aaron-uri', 'Aaron')
    synth.setVoicesAsync([fakeVoice('samantha-uri', 'Samantha'), aaron])
    const announcer = new Announcer(
      settings({ rate: 1.5, pitch: 0.8, voiceURI: 'aaron-uri' }),
      synth as unknown as SpeechSynthesis,
    )
    await announcer.init()

    const spy = vi.spyOn(synth, 'speak')
    announcer.speak('5 plus 5')

    const utterance = spy.mock.calls[0]![0] as unknown as FakeUtterance
    expect(utterance.rate).toBe(1.5)
    expect(utterance.pitch).toBe(0.8)
    expect(utterance.voice).toBe(aaron)
  })

  it('falls back to Samantha when no voice is configured', async () => {
    const synth = new FakeSpeechSynthesis()
    const samantha = fakeVoice('samantha-uri', 'Samantha')
    synth.setVoicesAsync([samantha, fakeVoice('aaron-uri', 'Aaron')])
    const announcer = new Announcer(
      settings({ voiceURI: null }),
      synth as unknown as SpeechSynthesis,
    )
    await announcer.init()

    const spy = vi.spyOn(synth, 'speak')
    announcer.speak('5 plus 5')

    const utterance = spy.mock.calls[0]![0] as unknown as FakeUtterance
    expect(utterance.voice).toBe(samantha)
  })

  it('ignores a stored voiceURI that is not Samantha or Aaron, falling back to Samantha', async () => {
    const synth = new FakeSpeechSynthesis()
    const samantha = fakeVoice('samantha-uri', 'Samantha')
    synth.setVoicesAsync([samantha, fakeVoice('aaron-uri', 'Aaron'), fakeVoice('alex-uri', 'Alex')])
    const announcer = new Announcer(
      settings({ voiceURI: 'alex-uri' }),
      synth as unknown as SpeechSynthesis,
    )
    await announcer.init()

    const spy = vi.spyOn(synth, 'speak')
    announcer.speak('5 plus 5')

    const utterance = spy.mock.calls[0]![0] as unknown as FakeUtterance
    expect(utterance.voice).toBe(samantha)
  })
})
