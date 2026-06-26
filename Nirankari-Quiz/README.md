# Sant Nirankari Mission — Knowledge Quest 2026

A premium, offline, kiosk-ready quiz web app for exhibitions. Pure HTML/CSS/JS — no server, no build step, no internet required.

## Run it

Open `index.html` in any modern browser (double-click it, or right-click → Open With → Chrome/Edge). For a true kiosk feel, open it in your browser's full-screen mode (F11) or use your browser's "kiosk mode" launch flag.

## Pages

| File | Purpose |
|---|---|
| `index.html` | Welcome screen — name entry, Start Quiz, links to Leaderboard & Admin |
| `quiz.html` | One question at a time, 4 options, circular countdown timer, progress bar |
| `result.html` | Score, accuracy, time, trophy + confetti, motivational message, leaderboard |
| `admin.html` | Password-gated panel: manage questions, settings, leaderboard |
| `style.css` | Shared design system (blue/white/gold glassmorphism) |
| `script.js` | Shared logic for welcome, quiz, and result pages |
| `questions.js` | Default question bank + settings storage helpers |
| `leaderboard.js` | Leaderboard storage, sorting, rendering, CSV export |
| `admin.js` | Admin panel logic |
| `assets/` | Background photo + mascot cutout |

## Defaults

- **Admin password:** `nirankari2026` (change it from Admin → Settings → Change Admin Password)
- **Time per question:** 15 seconds
- **Questions per quiz:** up to 10 (currently 5 are loaded — see note below)
- Everything is stored in the browser's **Local Storage**, so it persists between visitors on the same kiosk machine until you reset it from the Admin panel.

## ⚠️ You currently have 5 of the 10 questions

The brief asked for 10 questions; only 5 were supplied, and I didn't want to invent facts about Sant Nirankari Mission history that I'm not certain are accurate. The app already treats 5 as a complete quiz (no broken "Question 6 of 10" gaps), but to reach 10:

1. Go to **Admin → Questions → + Add Question**, or
2. Prepare a JSON file shaped like this and use **Admin → Questions → Import JSON**:
   ```json
   [
     { "question": "Your question?", "options": ["A", "B", "C", "D"], "correctIndex": 0 }
   ]
   ```

## About the assets

- `assets/background.jpg` — your uploaded Titagarh Satsang Bhawan photo, compressed for fast offline loading.
- `assets/child.png` — the 3D mascot cropped from your photo with a soft feathered edge so it floats naturally over the glass card.
- **Logo:** there was no separate logo file, so the brand mark is a small original SVG icon (drawn in the app's blue/gold palette) rather than a low-resolution crop of the signage emblem in your photo. Swap it out by editing the `<svg class="brand-mark">` block in `index.html`, or drop in your own `assets/logo.png` and replace that block with an `<img>` tag.
- **Trophy:** uses the 🏆 emoji plus CSS animation instead of a `trophy.png`, so there's nothing to load or break offline.
- **Sound effects:** correct/wrong/finish sounds are synthesized live with the Web Audio API (a few lines in `script.js`) instead of `.mp3` files — this keeps the whole kiosk build self-contained with zero missing-file risk. If you'd rather use real recorded sounds, add `sounds/correct.mp3`, `sounds/wrong.mp3`, `sounds/finish.mp3` and swap the `NQSound` functions in `script.js` for `new Audio(...).play()` calls.
- **Background music:** not included (no source file was provided). Drop an `assets/music.mp3` in and a couple of lines can be added to loop it — ask if you'd like that wired up.

## Admin panel features

- Add / edit / delete questions, with the correct answer marked
- Import questions from JSON (merge or replace), export current bank to JSON
- Change timer length, total questions per quiz, shuffle on/off, sound on/off
- Change the admin password
- View, reset, and export (CSV) the leaderboard

## Notes for exhibition day

- Because everything lives in Local Storage, **use the same browser profile** every time you open the kiosk, or the leaderboard/admin settings won't carry over.
- Local Storage is per-browser, not per-file — if you copy this folder to another laptop, it starts with a fresh leaderboard and the default 5 questions until you re-import/re-add.
- To wipe everything and start fresh, clear the browser's site data for this page, or use Admin → Reset Leaderboard for just the scores.
