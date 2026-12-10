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

The same values are in `js/script.js` (`LEVELS`) and in `supabase/schema.sql` (`level_cfg`). If you change one, change the other.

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
├── supabase/schema.sql # leaderboard tables, security (RLS) and validation functions
├── css/style.css
├── js/
│   ├── script.js       # game logic, screens, scoring, game history
│   ├── sort.js         # Insertion Sort (used by "My games")
│   ├── i18n.js         # Spanish / English texts
│   ├── cloud.js        # Google sign-in and leaderboard (Supabase)
│   └── supabase-config.js
└── icons/
```

## Supabase setup (leaderboard)

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor** → paste and run `supabase/schema.sql` (tables, RLS and validation functions).
3. **Authentication → Providers → Google**: enable it with your Google OAuth client ID and secret (the callback URL is shown there).
4. **Authentication → URL Configuration**: set *Site URL* to where the game is hosted and add the same URL to *Redirect URLs*.
5. Put the project URL and `anon` key in `js/supabase-config.js` (Project Settings → API).

Without this setup the game still works with the local history only.

## Install

- **Android (Chrome):** menu ⋮ → Install app or Add to Home screen
- **iOS (Safari):** Share → Add to Home Screen

## Video Link

- https://drive.google.com/file/d/1b9r6pkY1K2N9zEQg9PYbqddCrUzPUUZ8/view?usp=sharing
