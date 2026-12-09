# Sudoku

A colorful, responsive Sudoku game that you can install on Android and iOS and play offline. Built with plain HTML, CSS and JavaScript.

## Features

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

## Project structure

```
├── index.html
├── manifest.json
├── sw.js
├── css/style.css
├── js/            # script.js, i18n.js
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

Google sign-in and the global leaderboard use Firebase (free Spark plan). Fill in `js/firebase-config.js` and publish `firestore.rules`. Without it, the game still works but scores are not saved.

## Roadmap

- Save the game in progress
