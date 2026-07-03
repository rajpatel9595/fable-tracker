# Fable — a calm habit journal

A local-first habit tracker built around three ideas: logging must be one tap,
a missed day must never reset your progress, and the question that matters is
"trending up or drifting?", not "how long is my streak?".

## The desktop app (normal daily use)

Fable is installed as a regular macOS app — open it from **Applications**,
Spotlight, or the Dock like anything else. No terminal needed. Your data is
stored permanently inside the app's own storage
(`~/Library/Application Support/Fable`) and survives quitting, restarting,
and rebooting.

To rebuild and reinstall the app after changing the code:

```sh
npm run app:install   # builds and copies Fable.app into /Applications
```

## Development

```sh
npm install
npm run dev      # browser version at http://localhost:5173
npm test         # momentum + insights math tests
npm run app      # run the desktop app against a fresh build
```

Note: the browser version and the desktop app each have their own storage.
Move data between them with **Habits → Export data as JSON** and
**Habits → Import from JSON**.

## Using it

- **Today** is home. One tap on the circle logs a habit. For quantity/duration
  habits, one tap logs the full daily goal; the − / + stepper logs partial
  amounts. Tap a habit's name to see its momentum trend.
- **Keyboard:** `1`–`9` log habits, `↑`/`↓` + `Enter` navigate and log,
  `n` new habit, `e` export, `Esc` back to Today.
- **Pause** a habit (travel, injury) and it freezes — no decay while paused.
  **Archive** removes it from daily life but keeps its history.
- Every 7 days a short reflection appears, computed entirely from your own
  logs. If there's nothing honest to say, it says nothing.

## The momentum formula

Momentum is a number from 0 to 1 per habit, recomputed from raw logs on every
render (never stored). Starting at 0 on the habit's creation day, each
calendar day applies one rule:

```
credit = min(loggedValue / target, 1)      # partial work counts partially

paused day:   m unchanged
credit > 0:   m += GAIN * credit * (1 - m)
credit == 0:  m *= DECAY
```

Both constants live at the top of [src/momentum.ts](src/momentum.ts):

- **`GAIN = 0.15`** — build speed. Each completion closes 15% of the gap
  between where you are and 1.0, so early days move fast and the top is an
  asymptote you maintain rather than a ceiling you hit.
- **`DECAY = 0.95`** — forgiveness. A missed day keeps 95% of your momentum.
  A 2-week gap keeps `0.95^14 ≈ 49%` — dented, not destroyed.

Tweak either constant and your entire history is re-scored under the new
rules, since momentum is always derived from the raw logs.

## Dev helpers (dev builds only, in the browser console)

```js
__seedDemo()            // ~10 weeks of realistic history for 3 sample habits
__seedDemo({ gap: 14 }) // same, but as if returning after a 14-day absence
__resetData()           // wipe back to first run
```
