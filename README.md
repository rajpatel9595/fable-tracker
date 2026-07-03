# Fable — a calm habit journal

A local-first habit tracker for macOS (and the browser) built around three
convictions:

1. **Logging must be one tap.** If daily entry feels like data entry, the
   tracker has already failed.
2. **A missed day must never reset progress.** Habits carry *momentum*: each
   completion builds it, a miss decays it slightly. Come back after two weeks
   and you're dented, not destroyed.
3. **Trajectory beats tallies.** The question that matters is "trending up or
   drifting?" — so every habit shows a momentum line, not a guilt calendar.

No accounts, no cloud, no confetti. All data stays on your machine.

## Using the app

Fable installs as a normal macOS app — open it from Applications, Spotlight,
or the Dock. Data persists in `~/Library/Application Support/fable-tracker`
across quits, restarts, and reboots.

### Daily flow

- **Today** is home. Tap the circle to log a habit. Quantity and duration
  habits (30 pushups, 20 min reading) log their full goal in one tap; the
  − / + stepper records partial amounts, which earn proportional momentum.
- **Menu bar quick-log**: click the Fable curve in the macOS menu bar to log
  today's habits without opening the window. The tray shows a count of
  habits still open; closing the main window keeps Fable resident there.
- **Weekly cadence**: a habit can expect "3× a week" instead of daily. Off-days
  where you're on pace don't decay momentum at all — the row shows
  "2 of 3 this week ✓" so you always know where you stand.
- **Missed yesterday?** Use the `‹ ›` arrows (or ←/→ keys) to step back up to
  14 days and backfill. Forgiveness is a feature.
- **Evening reminder** (optional, off by default): one silent notification at
  a time you pick, only if something's unlogged, never twice a day. Configure
  it under Habits. Works while the app is running or menu-bar resident.
- Tap a habit's name for its **momentum trend** over the last 12 weeks, plus
  best run and this-week stats.
- **Insights** holds an always-current reflection computed from your own
  logs — strongest weekday, what's slipping, longest run. Every 7 days the
  same honest observations appear as a card on Today. Never a canned quote.
- **Pause** a habit (travel, injury) and it freezes instead of decaying.
  **Archive** removes it from daily life but keeps history. **Export /
  Import** moves your data as plain JSON.

### Keyboard

| Key | Action |
| --- | --- |
| `1`–`9` | Log habit *n* |
| `↑` `↓` / `j` `k` + `Enter` | Navigate and log |
| `←` `→` | Previous / next day (backfill) |
| `n` | New habit |
| `e` | Export JSON |
| `Esc` | Back to Today |

## The momentum model

Momentum is a number in [0, 1] per habit, **recomputed from raw logs on every
render** — never stored. Tweak the formula and your entire history is
re-scored. Starting at 0 on the habit's creation day, each day applies one
rule (see [src/momentum.ts](src/momentum.ts) for the full commentary):

```
credit = min(loggedValue / target, 1)      # partial work counts partially

paused day:   m unchanged                  # pausing freezes, never punishes
credit > 0:   m += GAIN * credit * (1 - m) # gains fill remaining headroom
credit == 0:  m *= DECAY                   # misses multiply, never reset
```

**Cadence:** a habit declaring `cadence: 3` ("3× a week") doesn't bleed on its
planned off-days — a miss only decays when the trailing 7 days hold fewer
completions than the cadence. Daily habits (the default) are unaffected by
this rule.

- **`GAIN = 0.15`** — build speed. ~9 consistent days reach 0.75. Because the
  gain works on headroom `(1 - m)`, recovery after a gap is steep — returning
  feels worth it.
- **`DECAY = 0.95`** — forgiveness. One miss costs 5% of what you have; a
  2-week gap keeps `0.95¹⁴ ≈ 49%`. A gap of *g* days keeps `DECAY^g`, so pick
  the survival you want and work backwards.

Trend per habit = momentum now vs 7 days ago → **building / steady /
drifting** (dead band ±0.02 to avoid flapping).

## Development

```sh
npm install
npm run dev          # browser version at http://localhost:5173
npm test             # 15 unit tests on the momentum + insights math
npm run app          # run the desktop shell against a fresh build
npm run app:install  # rebuild Fable.app and replace it in /Applications
```

Reinstalling the app never touches your data — it lives outside the bundle.

Dev-only console helpers in the browser: `__seedDemo()` (10 weeks of
realistic history), `__seedDemo({ gap: 14 })` (return after an absence),
`__resetData()`.

### Architecture notes

- React + TypeScript + Vite; zero runtime dependencies beyond React. Charts
  are hand-rolled SVG.
- All state lives in one `AppData` object, persisted synchronously to
  `localStorage` on every mutation ([src/store.ts](src/store.ts)), with a
  versioned schema and a `migrate()` hook.
- The Electron shell ([electron/main.cjs](electron/main.cjs)) is a thin
  sandboxed window; the renderer runs from `file://`. **Gotcha that bit us
  once:** in Electron's sandboxed renderer, `window.scrollTo()` returns a
  Promise — a concise-arrow `useEffect(() => window.scrollTo(0, 0))` makes
  React treat that Promise as an effect cleanup and crash. Effects here
  always use block bodies.
- Native `alert()`/`confirm()` are banned (Electron focus bug on macOS +
  they're ugly); use the in-app `Modal` component.
- The app icon is generated by a PIL script; regenerate with
  `python3 scripts/make_icon.py` if you restyle it.
