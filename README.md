# blind zetamac

A mental-math trainer inspired by [zetamac](https://arithmetic.zetamac.com/), except problems are
**spoken aloud** instead of shown on screen. You hear "seven times eight," hold it in your head,
and type the answer — nothing about the problem is ever displayed.

## Playing

1. On the settings screen, pick which operations are enabled, their operand ranges, round length,
   and a voice/speech rate.
2. Click **Start**. As soon as the round begins, the first problem is spoken.
3. Type your answer — no need to press Enter. As soon as what you've typed exactly matches the
   answer, it's scored and the next problem plays immediately, just like zetamac.
4. Press **R** at any time during play to have the current problem repeated.
5. When the timer runs out, a results screen shows your score and a full review of every problem
   in the round.

Speech uses the browser's built-in Web Speech API, so voice quality and availability depend on
your browser/OS. No audio is pre-recorded and nothing is sent to a server — the whole game runs
client-side.

## Development

```sh
npm install
npm run dev      # start the dev server
npm test         # run the unit test suite (Vitest)
npm run lint      # ESLint
npm run format    # Prettier
npm run build     # type-check + production build to dist/
```

### Project structure

- `src/game/` — pure game logic: problem generation, scoring, timer, and the headless state
  machine (`gameEngine.ts`) that drives a round. Fully unit-tested without touching the DOM or any
  real speech API.
- `src/speech/` — `announcer.ts` wraps `window.speechSynthesis`; `speechPort.ts` defines the
  interface the game engine depends on (with a fake implementation used in tests).
- `src/storage/` — persists settings to `localStorage`.
- `src/ui/` — vanilla-DOM views (settings, play, results) and the top-level view-switching in
  `app.ts`.

### Manual browser QA

Automated tests cover problem generation, scoring, timing, and the game state machine headlessly.
Actual speech output can't be verified by a test runner, so check by hand in each target browser:

- Voices populate in the settings dropdown.
- The first utterance plays immediately after clicking Start (autoplay/gesture policies vary by
  browser).
- The repeat hotkey (`R`) works during play.
- Backgrounding and refocusing the tab mid-round doesn't leave speech stuck silent.

Browsers to check: Chrome, Firefox, Safari (desktop), and at least one mobile browser.
