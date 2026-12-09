# Sudoku

A colorful, responsive Sudoku game that you can install on Android and iOS and play offline. Built with plain HTML, CSS and JavaScript.

## Features

<<<<<<< HEAD
- Four difficulty levels (Easy, Medium, Hard and Extreme) plus a **daily challenge**: everyone gets the same board each day
- Randomly generated puzzles with a single solution
- Timer (paused while the tab is hidden), mistake counter and hints (each hint costs 150 points)
- **Resume game**: the game in progress is saved on the device and can be continued after closing the app
- Highlighting of the selected row, column, box and matching numbers
- Sound and vibration feedback, with a mute button
- Light and dark themes (follows your device by default)
- Animated header and custom SVG icons
- Responsive layout for portrait and landscape
- Spanish and English interface
- Global leaderboard (Google sign-in): one entry per player with their best game from any level
- Installable Progressive Web App (PWA) with offline support

## Scoring

```
points = level base + (reference time − seconds, if positive) × level rate − 100 × mistakes − 150 × hints
```

| Level | Base | Reference time | Rate (per second) |
| --- | --- | --- | --- |
| Easy | 1000 | 600 s | 1 |
| Medium | 2000 | 900 s | 2 |
| Hard | 3000 | 1200 s | 3 |
| Extreme | 5000 | 1500 s | 4 |
| Daily challenge | 3000 | 1200 s | 3 |

The same values are in `js/script.js` (`LEVELS`) and in `firestore.rules`. If you change one, change the other.

## How to play

Fill the 9×9 board so that every row, column and 3×3 box contains the numbers 1 to 9 without repeats. Tap an empty cell, then tap a number (or use the keyboard).
=======
- Four difficulty levels: Easy, Medium, Hard and Extreme
- Randomly generated puzzles with a single solution
- Timer and mistake counter
- Highlighting of the selected row, column, box and matching numbers
- Light and dark themes (follows your device by default)
- Animated header and custom SVG icons
- Responsive layout for portrait and landscape
- Global points leaderboard per level (Google sign-in): level base points + time bonus − 100 per mistake − 150 per hint, plus a daily challenge
- Installable Progressive Web App (PWA) with offline support

The interface is available in Spanish and English.

## How to play

Fill the 9×9 board so that every row, column and 3×3 box contains the numbers 1 to 9 without repeats. Tap an empty cell, then tap a number.
>>>>>>> c378ac1d81eecedec9c4ad00d767ddbc02498b73

## Project structure

```
├── index.html
├── manifest.json
<<<<<<< HEAD
├── sw.js               # service worker (offline cache)
├── firestore.rules     # security rules for the leaderboard
├── css/style.css
├── js/
│   ├── script.js       # game logic, screens, scoring
│   ├── i18n.js         # Spanish / English texts
│   ├── cloud.js        # Google sign-in and leaderboard (Firebase)
│   └── firebase-config.js
=======
├── sw.js
├── css/style.css
├── js/            # script.js, i18n.js
>>>>>>> c378ac1d81eecedec9c4ad00d767ddbc02498b73
└── icons/
```

## Run locally

```bash
python -m http.server 8000
```

Then open http://localhost:8000. On some systems the command is `python3`.

## Deploy with GitHub Pages

1. Upload the project to a public repository.
2. Go to **Settings → Pages**.
3. Choose **Deploy from a branch**, then `main` and `/ (root)`.

## Install

- **Android (Chrome):** menu ⋮ → Install app or Add to Home screen
- **iOS (Safari):** Share → Add to Home Screen

## Updating

After changing any file, bump the `CACHE` version in `sw.js` so installed apps get the update.

## Online leaderboard (optional)

<<<<<<< HEAD
Google sign-in and the global leaderboard use Firebase (free Spark plan). Fill in `js/firebase-config.js` and publish `firestore.rules` (Firebase console → Firestore → Rules). Without it, the game still works but scores are not saved.

You must publish the rules again every time `firestore.rules` changes.

### Score validation

Scores are written straight from the browser, so the rules check what they can:

- The score must match the formula above for the level, time, mistakes and hints.
- When a signed-in player starts a game, the app stores a start marker (`ranking/global/starts/{uid}`) with the **server's** clock.
- A score is only accepted if the server time since that marker is at least the minimum time for the level (Easy 60 s, Medium 90 s, Hard 120 s, Extreme 150 s, Daily 120 s) and is not shorter than the time the player reports (10 s of margin).
- Players must be signed in **before** starting the game; a game started signed out is not submitted.
- A new score only replaces the old one if it is higher.

This stops fake scores written from the console, but it cannot check that the puzzle was really solved, so a determined cheater can still wait the minimum time and report made-up mistakes and hints. Full protection needs a server (for example a Cloud Function that rebuilds the puzzle and checks the moves).

## Roadmap

- Pencil notes and undo
- Server-side validation of scores (Cloud Functions, Firebase Blaze plan)
=======
Google sign-in and the global leaderboard use Firebase (free Spark plan). Fill in `js/firebase-config.js` and publish `firestore.rules`. Without it, the game still works but scores are not saved.

## Roadmap

- Save the game in progress
>>>>>>> c378ac1d81eecedec9c4ad00d767ddbc02498b73
