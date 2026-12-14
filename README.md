# OverloadLog

Progressive overload, without the subscription. A private, offline-first gym
tracker that runs in your browser and installs like a native app.

No accounts. No analytics. No network calls. Your training log lives in this
browser and nowhere else.

## Run it locally

```bash
cd Overloadlog
python3 serve.py --open
```

Open **http://localhost:4173**. That is it — Python 3 is the only requirement.

```bash
python3 serve.py                 # serve on port 4173
python3 serve.py 8080            # custom port
python3 serve.py --open         # serve and open the browser
python3 serve.py --host 127.0.0.1   # this machine only (recommended in public Wi-Fi)
```

The tiny server serves static files with strict security headers, blocks
dotfiles and Python sources, and disables directory listings. There is no
build step and no npm install.

> Service workers, offline mode, and “Install app” require `localhost` or
> HTTPS. Opening `index.html` directly still works, but without PWA features.

## What is inside

### Training
- **Starter templates** — Push/Pull/Legs, Upper/Lower, or Full Body × 3. Or
  build a routine from scratch.
- **Weekly or cycle routines** — pick weekdays, or let Push/Pull/Legs repeat.
- **Editable every day** — rename days and exercises, change sets, rep ranges,
  and working weights inline.
- **Today dashboard** — current streak, weekly sets, overloads and workouts,
  plus a live set-completion ring for the session.
- **Last-set hints** — each exercise shows what you lifted last time and how
  many sets you have logged today.
- **Editable sessions** — add exercises you did that were not in the plan, or
  fix/remove logged sets. Session edits never change the saved routine.
- **Session exercises in Overload** — ad-hoc exercises get their own Overload
  card, so you can keep progressing them without editing the routine. Names
  match regardless of case or plural spelling (`tricep pushdowns` =
  `Tricep Pushdown`).
- **Workout history** — a day-by-day log of every exercise, set, rep and
  weight you actually performed.
- **Rest timer** — 60/90/120/180 second presets, pause/resume, +30 s, audio
  beep, vibration, and a floating timer that survives tab changes.
- **Plate calculator** — bar weight plus plate inventory, per side, with the
  closest loadable weight when the target is not exact.

### Progress
- **Overload history** with a six-level milestone ladder for every exercise.
- **Streak calendar** — a five-week heat map of done, rest, skipped, and missed
  days.
- **Muscle-group doughnut** — weekly, monthly, or all-time sets, with editable
  guesses and your own custom groups (Forearms included).
- **Graphs** — weight over time, overloads per exercise, days since last
  overload, and strongest current lifts.
- **Targets** — goal weight and date, with time remaining or missed-by status.

### App
- **Automatic light/dark theme** with a system/light/dark toggle.
- **kg ↔ lb conversion** — converts the entire saved history on request.
- **JSON backup / restore** and **CSV export** of every logged set.
- **Installable PWA** — home-screen icon, standalone window, app shortcuts,
  and full offline support.
- **Private by design** — all user text is inserted with `textContent`, never
  HTML. The CSP blocks inline and third-party code.

## Data and backups

Everything is stored in `localStorage` under `overloadlog:v1`. Clearing site
data, using private browsing, or “Erase all data” deletes it permanently.
Export a JSON backup from **Backup & settings** regularly. The app shows a
reminder when it has been more than 30 days since the last export.

## Project layout

```
index.html            app shell and metadata
style.css             design tokens, components, responsive layout
app.js                all app logic (vanilla JS, no dependencies)
theme.js              pre-paint theme resolution (avoids a flash)
sw.js                 service worker (network-first, offline fallback)
manifest.webmanifest  PWA manifest with app shortcuts
icons/                generated PNG icons + scalable favicon
serve.py              zero-dependency local server
tools/make_icons.py   regenerates every icon
```

Regenerate icons after changing the logo:

```bash
python3 tools/make_icons.py
```

## Notes for contributors

- Keep user-provided text out of `innerHTML`; use `h()`/`textContent`.
- The page runs under a strict CSP. Add external scripts/styles, not inline
  ones. Style properties set through the CSSOM are fine.
- The service worker is network-first, so edits show on refresh. Offline mode
  falls back to the last successful cache.
- `app.js` deliberately uses plain DOM builders and SVG, so there is no build
  tooling to maintain.

## License

MIT — see [LICENSE](LICENSE).
