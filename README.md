# Sudoku

A colorful, responsive Sudoku game that you can install on Android and iOS and play offline. Built with plain HTML, CSS and JavaScript.

## Features

- Four difficulty levels (Easy, Medium, Hard and Extreme) plus a **daily challenge**: everyone gets the same board each day
- Randomly generated puzzles with a single solution
- Timer (paused while the tab is hidden), mistake counter and hints (each hint costs 150 points and the revealed cell earns nothing)
- **Resume game**: the game in progress is saved on the device and can be continued after closing the app
- Highlighting of the selected row, column, box and matching numbers
- Sound and vibration feedback, with a mute button
- Light and dark themes (follows your device by default)
- Animated header and custom SVG icons
- Responsive layout for portrait and landscape
- Spanish and English interface
- Global leaderboards (Google sign-in): one table per level, plus a table for each day's challenge. Each player has one entry per table: their best game
- Installable Progressive Web App (PWA) with offline support
- **My games**: history of the games you won on this device, sortable by points, time, mistakes or date with **Insertion Sort**

## Scoring

```
points = 500 + cells you filled × points per cell + time bonus − 100 × mistakes − 150 × hints
```

- **500** for winning, the same in every level.
- **Cells you filled:** the empty cells you filled in yourself. Cells revealed by a hint don't count.
- **Time bonus:** 1 point for every second under the reference time, only when you win.
- The score never goes below 0. While playing, the counter shows the points earned so far (without the time bonus).

| Level | Empty cells | Points per cell | Reference time |
| --- | --- | --- | --- |
| Easy | 36 | 10 | 300 s |
| Medium | 44 | 15 | 450 s |
| Hard | 50 | 20 | 600 s |
| Extreme | 55 | 30 | 750 s |
| Daily challenge | 48 | 20 | 600 s |

A clean win without hints, in the reference time, gives 860 (Easy), 1160 (Medium), 1500 (Hard), 2150 (Extreme) or 1460 (Daily) points.

The same values are in `js/script.js` (`LEVELS`) and in `firestore.rules` (`cfg`). If you change one, change the other.

## Sorting algorithm: Insertion Sort

The **My games** screen sorts your game history with our own implementation of **Insertion Sort** (`js/sort.js`), not with JavaScript's built-in `sort()`.

- Every won game is saved on the device (`localStorage`, last 50 games), signed in or not.
- The buttons sort by **points** (highest first), **time** (fastest first), **mistakes** (fewest first) or **date** (newest first). Tapping the same button again reverses the order.
- Under the buttons the app shows how many **comparisons** and **moves** the algorithm made.

How it works: the list is walked from left to right, and each game is *inserted* into its place in the already sorted part on its left, shifting the bigger ones one place to the right (like sorting cards in your hand).

Why Insertion Sort:

- It is **stable**: games with the same value keep their previous order (Selection Sort and Shell Sort are not stable).
- It is very fast on small or nearly sorted lists, which is exactly what a game history is.

| Case | Complexity |
| --- | --- |
| Best (already sorted) | O(n) |
| Average / worst | O(n²) |
| Extra memory | O(n) (it sorts a copy) |

To try it without playing many games, open the browser console (F12) and run `historyDemo()`: it adds 15 sample games.

## How to play

Fill the 9×9 board so that every row, column and 3×3 box contains the numbers 1 to 9 without repeats. Tap an empty cell, then tap a number (or use the keyboard).

## Project structure

```
├── index.html
├── manifest.json
├── sw.js               # service worker (offline cache)
├── firestore.rules     # security rules for the leaderboard
├── css/style.css
├── js/
│   ├── script.js       # game logic, screens, scoring, game history
│   ├── sort.js         # Insertion Sort (used by "My games")
│   ├── i18n.js         # Spanish / English texts
│   ├── cloud.js        # Google sign-in and leaderboard (Firebase)
│   └── firebase-config.js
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

Google sign-in and the global leaderboard use Firebase (free Spark plan). Fill in `js/firebase-config.js` and publish `firestore.rules` (Firebase console → Firestore → Rules). Without it, the game still works but scores are not saved.

You must publish the rules again every time `firestore.rules` changes.

### Leaderboard tables

- `ranking/{level}/entries/{uid}` for `easy`, `medium`, `hard` and `extreme`.
- `ranking/daily-YYYY-MM-DD/entries/{uid}` for each day's challenge (the date is the player's local date).
- `starts/{uid}`: the start marker described below.

If you used an earlier version of the game, its single table (`ranking/global`) is no longer read. You can delete it from the Firebase console.

### Score validation

Scores are written straight from the browser, so the rules check what they can:

- The score must match the formula above for the level, time, mistakes and hints.
- When a signed-in player starts a game, the app stores a start marker (`starts/{uid}`) with the level and the **server's** clock.
- A score is only accepted if the marker is for the same level, the server time since the marker is at least the minimum time (60 s in every level, `min` in `cfg`) and is not shorter than the time the player reports (10 s of margin).
- Players must be signed in **before** starting the game; a game started signed out is not submitted.
- A new score only replaces the old one in that table if it is higher.

This stops fake scores written from the console, but it cannot check that the puzzle was really solved, so a determined cheater can still wait the minimum time and report made-up mistakes and hints. Full protection needs a server (for example a Cloud Function that rebuilds the puzzle and checks the moves).

## Roadmap

- Pencil notes and undo
- Server-side validation of scores (Cloud Functions, Firebase Blaze plan)
