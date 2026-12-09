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
│   ├── script.js       # game logic, screens, scoring
│   ├── i18n.js         # Spanish / English texts
│   ├── cloud.js        # Google sign-in and leaderboard (Firebase)
│   └── firebase-config.js
└── icons/
```



## Install

- **Android (Chrome):** menu ⋮ → Install app or Add to Home screen
- **iOS (Safari):** Share → Add to Home Screen

