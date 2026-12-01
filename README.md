# Iron Log

A logbook app for bodybuilding and powerlifting, by Skyhook. Phone-first (iOS and Android) with Expo.

## What works now (Phase 1 logbook)

- Logbook home: month calendar of training days, weekly sessions, work sets and volume.
- Workouts: add exercises, log warm-up, main and back-off sets with weight, reps, RPE and a note per set.
  - "+ Warm-ups" builds a ramp from your working weight (bar, about 40, 60, 80%).
  - "+ Back-off" suggests about 12% lighter for 3 more reps.
  - Each set is drawn as a loaded bar in competition plate colours.
  - Ticking a set starts a red LED rest timer (1:00 warm-up, 3:00 main, 2:00 back-off) and stamps PRs.
  - New exercises prefill from the last time you did them.
  - Gym or home tag per workout.
- Exercise library: about 75 lifts including strongman events, plus custom lifts; "How to" opens form videos.
- Progress per lift: estimated 1RM, rep PRs (1, 3, 5, 8, 10), plate-stack chart of recent sessions, notes.
- Settings: lb or kg.
- Everything is stored on the phone in SQLite, so it works with no signal.

## Run it

```sh
npm install
npx expo start        # scan the QR code with Expo Go
npm test              # unit tests for plate math, PRs, warm-ups
npm run typecheck
npx eslint src
```

## Layout

- `src/app/` screens (Expo Router)
- `src/db/` SQLite schema, migrations, queries, exercise library
- `src/lib/` pure training logic with tests
- `src/ui/` theme, barbell, LED clock, shared components

## Next

Phase 2: programs (5/3/1, PPL, Upper/Lower) with auto-progression, gym and home swaps.
Phase 3: LLM router, voice logging and notes, AI coach with memory (Premium).
