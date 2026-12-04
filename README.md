# Sudoku

A colorful, responsive Sudoku game that you can install on Android and iOS and play offline. Built with plain HTML, CSS and JavaScript.

## Features

- Randomly generated puzzles with a single solution
- Timer and mistake counter
- Highlighting of the selected row, column, box and matching numbers
- Animations and custom SVG icons
- Responsive layout for portrait and landscape
- Local top 10 best times (30-second penalty per mistake)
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



- **Android (Chrome):** menu ⋮ → Install app or Add to Home screen
- **iOS (Safari):** Share → Add to Home Screen


## Roadmap

- Online leaderboard
- Difficulty levels
- Save the game in progress
