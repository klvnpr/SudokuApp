const $ = (id) => document.getElementById(id);
const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// Niveles: casillas que se vacían del tablero resuelto, puntos por casilla que el jugador llena
// y tiempo de referencia (segundos) para el bonus de rapidez
const LEVELS = {
  easy: { name: "Fácil", icon: "sprout", color: "green", holes: 36, cell: 10, par: 300 },
  medium: { name: "Medio", icon: "target", color: "blue", holes: 44, cell: 15, par: 450 },
  hard: { name: "Difícil", icon: "flame", color: "orange", holes: 50, cell: 20, par: 600 },
  extreme: { name: "Extremo", icon: "bolt", color: "red", holes: 55, cell: 30, par: 750 },
  daily: { name: "Reto diario", icon: "calendar", color: "purple", holes: 48, cell: 20, par: 600 },
};
const BASE = 500; // puntos por ganar, iguales en todos los niveles

let level = "easy";
let puzzle, solution, board, selected, errors, seconds, timer;
let hints = 0, dailyKey = null, acc = 0, startAt = 0, rand = Math.random;

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ========== Lógica del sudoku ==========
function fits(g, p, n) {
  const r = Math.floor(p / 9);
  const c = p % 9;
  for (let i = 0; i < 9; i++) {
    if (g[r * 9 + i] === n || g[i * 9 + c] === n) return false;
    if (g[(r - (r % 3) + Math.floor(i / 3)) * 9 + c - (c % 3) + (i % 3)] === n)
      return false;
  }
  return true;
}

// Recursividad (backtracking): llena el tablero completo
function fill(g) {
  const p = g.indexOf(0);
  if (p < 0) return true;
  for (const n of shuffle([...digits])) {
    if (!fits(g, p, n)) continue;
    g[p] = n;
    if (fill(g)) return true;
    g[p] = 0;
  }
  return false;
}

// Recursividad: cuenta soluciones (se detiene en 2).
// Siempre elige la casilla con menos opciones, así es mucho más rápido.
function count(g) {
  let best = -1;
  let bestOptions = null;
  for (let p = 0; p < 81; p++) {
    if (g[p] !== 0) continue;
    const options = digits.filter((n) => fits(g, p, n));
    if (options.length === 0) return 0;
    if (!bestOptions || options.length < bestOptions.length) {
      best = p;
      bestOptions = options;
      if (options.length === 1) break;
    }
  }
  if (best < 0) return 1;
  let total = 0;
  for (const n of bestOptions) {
    g[best] = n;
    total += count(g);
    g[best] = 0;
    if (total >= 2) break;
  }
  return total;
}

function newGame() {
  // El reto diario usa una semilla (la fecha): todos reciben el mismo tablero
  if (level === "daily") {
    dailyKey = "daily-" + today();
    rand = seeded(dailyKey);
  } else dailyKey = null;
  // Si no se logra vaciar todas las casillas del nivel con solución única, se genera otro tablero
  let removed;
  do {
    solution = Array(81).fill(0);
    fill(solution);
    puzzle = [...solution];
    removed = 0;
    for (const p of shuffle([...Array(81).keys()])) {
      if (removed === LEVELS[level].holes) break;
      const old = puzzle[p];
      puzzle[p] = 0;
      if (count(puzzle) === 1) removed++;
      else puzzle[p] = old;
    }
  } while (removed < LEVELS[level].holes);
  rand = Math.random;
  board = [...puzzle];
  [...$("board").children].forEach((c) => c.classList.remove("pop", "shake"));
  selected = -1;
  errors = 0;
  hints = 0;
  seconds = 0;
  startTimer();
  draw();
  saveGame();
<<<<<<< HEAD
  // Con sesión iniciada, el servidor anota la hora de inicio (la usan la función submit_score de Supabase)
=======
  // Con sesión iniciada, el servidor anota la hora de inicio (la usan las reglas de Firestore)
>>>>>>> 2967616a7281ce92392b9105a50c7e7c6273fdcc
  if (window.Cloud?.user) Cloud.start(level).catch(console.error);
}

const won = () => board.every((v, i) => v === solution[i]);

// ========== Pantalla del juego ==========
function updateChip() {
  const l = LEVELS[level];
  $("chip").className = "chip " + l.color;
  $("chipIcon").setAttribute("href", "#i-" + l.icon);
  $("chipName").textContent = t(l.name);
}

function draw() {
  [...$("board").children].forEach((cell, i) => {
    cell.textContent = board[i] || "";
    // classList.toggle conserva las animaciones en curso
    const r = Math.floor(i / 9);
    const c = i % 9;
    const sr = Math.floor(selected / 9);
    const sc = selected % 9;
    const peer =
      selected >= 0 &&
      (r === sr ||
        c === sc ||
        (Math.floor(r / 3) === Math.floor(sr / 3) &&
          Math.floor(c / 3) === Math.floor(sc / 3)));
    cell.classList.toggle("fixed", !!puzzle[i]);
    cell.classList.toggle("wrong", !!board[i] && board[i] !== solution[i]);
    cell.classList.toggle("sel", i === selected);
    cell.classList.toggle("peer", peer);
    cell.classList.toggle(
      "same",
      selected >= 0 && !!board[selected] && board[i] === board[selected],
    );
  });
  $("time").textContent = formatTime(seconds);
  // Desactiva los números que ya están completos
  digits.forEach((n, k) => {
    $("pad").children[k].disabled =
      board.filter((v, i) => v === n && v === solution[i]).length === 9;
  });
  $("board").classList.toggle("won", won());
  $("errors").textContent = errors;
  $("pts").textContent = calcScore().toLocaleString();
  $("msg").textContent = won() ? winText() : "";
  updateChip();
}

// ========== Utilidades: fecha, tiempo, guardado, sonido ==========
const today = () => {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};

function seeded(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// El tiempo se calcula con Date.now() y se pausa si la pestaña no está visible
function startTimer() {
  clearInterval(timer);
  acc = seconds;
  startAt = Date.now();
  timer = setInterval(() => {
    seconds = acc + Math.floor((Date.now() - startAt) / 1000);
    draw();
  }, 1000);
}

document.addEventListener("visibilitychange", () => {
  if ($("game").hidden || won()) return;
  if (document.hidden) {
    clearInterval(timer);
    timer = null;
    saveGame();
  } else if (!timer) startTimer();
});
addEventListener("pagehide", () => saveGame());

const SAVE = "save2";
const stored = () => {
  try {
    return JSON.parse(localStorage.getItem(SAVE));
  } catch {
    return null;
  }
};
function saveGame() {
  if ($("game").hidden || won()) return;
  try {
    localStorage.setItem(SAVE, JSON.stringify({ level, dailyKey, puzzle, solution, board, errors, hints, seconds }));
  } catch {}
}
function clearSave() {
  try {
    localStorage.removeItem(SAVE);
  } catch {}
}
const refreshResume = () => ($("resume").hidden = !stored());

let soundOn = true;
try {
  soundOn = localStorage.getItem("sound") !== "off";
} catch {}
let actx;
function tone(f, d = 0.12, delay = 0) {
  if (!soundOn) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator();
    const g = actx.createGain();
    const t0 = actx.currentTime + delay;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.05, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g);
    g.connect(actx.destination);
    o.start(t0);
    o.stop(t0 + d);
  } catch {}
}
const buzz = (ms) => soundOn && navigator.vibrate?.(ms);
function feedback(ok) {
  if (ok) tone(660, 0.1);
  else {
    tone(180, 0.25);
    buzz(80);
  }
}
const showSound = () => {
  $("soundIcon").setAttribute("href", soundOn ? "#i-sound" : "#i-mute");
  $("soundBtn").classList.toggle("off", !soundOn);
};
$("soundBtn").onclick = () => {
  soundOn = !soundOn;
  try {
    localStorage.setItem("sound", soundOn ? "on" : "off");
  } catch {}
  showSound();
  tone(660, 0.1);
};
showSound();

function finish() {
  clearInterval(timer);
  timer = null;
  saveScore();
  addToHistory();
  clearSave();
  [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.18, k * 0.12));
  buzz([60, 40, 60]);
}

// Pista: revela la casilla elegida (o una al azar) y resta 150 puntos
$("hint").onclick = () => {
  if ($("game").hidden || won()) return;
  let i = selected;
  if (i < 0 || board[i] === solution[i]) {
    const open = [...Array(81).keys()].filter((k) => board[k] !== solution[k]);
    if (!open.length) return;
    i = open[Math.floor(Math.random() * open.length)];
  }
  hints++;
  board[i] = solution[i];
  selected = i;
  if (won()) finish();
  draw();
  const cell = $("board").children[i];
  cell.classList.remove("pop", "shake");
  void cell.offsetWidth;
  cell.classList.add("pop");
  tone(880, 0.1);
  saveGame();
};

function play(n) {
  if (
    $("game").hidden ||
    won() ||
    selected < 0 ||
    board[selected] === solution[selected]
  )
    return;
  if (n && n !== board[selected] && n !== solution[selected]) errors++;
  board[selected] = n;
  if (won()) finish();
  draw();
  const cell = $("board").children[selected];
  cell.classList.remove("pop", "shake");
  void cell.offsetWidth; // reinicia la animación
  if (n) {
    cell.classList.add(n === solution[selected] ? "pop" : "shake");
    feedback(n === solution[selected]);
  }
  saveGame();
}

for (let i = 0; i < 81; i++) {
  const b = document.createElement("button");
  b.style.setProperty("--r", Math.floor(i / 9));
  b.style.setProperty("--c", i % 9);
  b.onclick = () => {
    selected = i;
    draw();
  };
  $("board").append(b);
}

for (const n of [...digits, 0]) {
  const b = document.createElement("button");
  b.textContent = n || "⌫";
  b.onclick = () => play(n);
  $("pad").append(b);
}

document.addEventListener("keydown", (e) => {
  if (/^[1-9]$/.test(e.key)) play(Number(e.key));
  if (e.key === "Backspace" || e.key === "Delete") play(0);
});

$("new").onclick = () => newGame();

// ========== Puntuación y tablas por nivel ==========
// Puntos = 500 por ganar + puntos de cada casilla que el jugador llena (las reveladas con pista no cuentan)
// + 1 por cada segundo bajo el tiempo de referencia (solo al ganar) - 100 por error - 150 por pista
<<<<<<< HEAD
// (los mismos valores están en supabase/schema.sql)
=======
// (los mismos valores están en firestore.rules)
>>>>>>> 2967616a7281ce92392b9105a50c7e7c6273fdcc
const formatTime = (s) =>
  Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");

const calcScore = () => {
  const l = LEVELS[level];
  const filled = board.filter((v, i) => !puzzle[i] && v === solution[i]).length - hints;
  const bonus = won() ? Math.max(0, l.par - seconds) : 0;
  return Math.max(0, BASE + filled * l.cell + bonus - errors * 100 - hints * 150);
};

function winText() {
  let s = t("¡Ganaste!") + " " + calcScore().toLocaleString() + " pts";
  if (window.Cloud?.ready && !Cloud.user)
    s += " · " + t("Inicia sesión antes de jugar para guardar tu puntuación");
  return s;
}

// Cada nivel tiene su tabla; el reto diario tiene una por día
const boardKey = (tab) => (tab === "daily" ? "daily-" + today() : tab);

// Solo se guarda la puntuación si había sesión iniciada al empezar la partida:
// el servidor necesita la hora de inicio para validar el tiempo
function saveScore() {
  const game = { board: level === "daily" ? dailyKey : level, mode: level, seconds, errors, hints, score: calcScore() };
  if (window.Cloud?.user) Cloud.submit(game).catch(console.error);
}

const render = (rows) =>
  $("list").replaceChildren(
    ...rows.map((r) => {
      const li = document.createElement("li");
      li.textContent = r.text;
      if (r.empty) li.className = "empty";
      if (r.me) li.classList.add("me");
      if (r.n) li.value = r.n;
      return li;
    }),
  );
const none = () => [{ text: t("Aún no hay partidas ganadas"), empty: true }];

const rowText = (e) => e.name + " · " + e.score.toLocaleString() + " pts";

let scoreTab = "easy";

async function showScores() {
  const tab = scoreTab;
  document.querySelectorAll("#scoreTabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.board === tab));
  const ready = !!window.Cloud?.ready;
  $("noteLogin").hidden = !(ready && !Cloud.user);
  if (!ready) return render([{ text: t("No se pudo cargar la tabla"), empty: true }]);
  render([{ text: t("Cargando…"), empty: true }]);
  try {
    const key = boardKey(tab);
    const list = await Cloud.top(key);
    const rows = list.map((e) => ({ text: rowText(e), me: e.uid === Cloud.user?.uid }));
    if (Cloud.user && !list.some((e) => e.uid === Cloud.user.uid)) {
      const me = await Cloud.me(key);
      if (me) rows.push({ text: rowText(me), me: true, n: me.rank });
    }
    if (tab !== scoreTab) return; // se cambió de pestaña mientras cargaba
    render(rows.length ? rows : none());
  } catch (err) {
    console.error(err);
    if (tab === scoreTab) render([{ text: t("No se pudo cargar la tabla"), empty: true }]);
  }
}

document.querySelectorAll("#scoreTabs button").forEach((b) => {
  b.onclick = () => {
    scoreTab = b.dataset.board;
    showScores();
  };
});

// ========== Mis partidas: historial ordenado con Insertion Sort ==========
// Cada partida ganada se guarda en el dispositivo (localStorage), con o sin sesión iniciada.
// La función insertionSort() está en js/sort.js.
const HISTORY = "history";
const HISTORY_MAX = 50; // se guardan las 50 partidas más recientes

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY)) || [];
  } catch {
    return [];
  }
}

function addToHistory() {
  const list = loadHistory();
  list.push({ level, score: calcScore(), seconds, errors, hints, date: Date.now() });
  try {
    localStorage.setItem(HISTORY, JSON.stringify(list.slice(-HISTORY_MAX)));
  } catch {}
}

// Criterios de orden: cada uno es una función compare(a, b) para insertionSort()
const SORTS = {
  score: (a, b) => b.score - a.score, // más puntos primero
  seconds: (a, b) => a.seconds - b.seconds, // más rápido primero
  errors: (a, b) => a.errors - b.errors, // menos errores primero
  date: (a, b) => b.date - a.date, // más reciente primero
};
let sortBy = "date";
let sortReverse = false; // tocar otra vez el mismo botón invierte el orden

function showHistory() {
  document.querySelectorAll("#sortTabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.sort === sortBy));
  const list = loadHistory();
  const compare = sortReverse ? (a, b) => SORTS[sortBy](b, a) : SORTS[sortBy];
  const { sorted, comparisons, moves } = insertionSort(list, compare);

  $("sortInfo").textContent = list.length
    ? "Insertion Sort " + (sortReverse ? "↑" : "↓") + " · " + comparisons + " " + t("comparaciones") + " · " + moves + " " + t("movimientos")
    : "";
  const rows = sorted.map((g) => {
    const li = document.createElement("li");
    li.textContent = [
      t(LEVELS[g.level].name),
      g.score.toLocaleString() + " pts",
      formatTime(g.seconds),
      g.errors + " " + t(g.errors === 1 ? "error" : "errores"),
      new Date(g.date).toLocaleDateString(lang, { day: "numeric", month: "short" }),
    ].join(" · ");
    return li;
  });
  if (!rows.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = t("Aún no has ganado ninguna partida");
    rows.push(li);
  }
  $("historyList").replaceChildren(...rows);
}

document.querySelectorAll("#sortTabs button").forEach((b) => {
  b.onclick = () => {
    sortReverse = b.dataset.sort === sortBy ? !sortReverse : false;
    sortBy = b.dataset.sort;
    showHistory();
  };
});

$("history").onclick = () => {
  showHistory();
  $("historyBox").showModal();
};

// Para la exposición: escribe historyDemo() en la consola del navegador (F12)
// y se agregan 15 partidas de ejemplo para probar el ordenamiento.
function historyDemo(n = 15) {
  const keys = Object.keys(LEVELS);
  const list = loadHistory();
  for (let i = 0; i < n; i++) {
    const lv = keys[Math.floor(Math.random() * keys.length)];
    list.push({
      level: lv,
      score: 600 + Math.floor(Math.random() * 1600),
      seconds: 120 + Math.floor(Math.random() * 900),
      errors: Math.floor(Math.random() * 5),
      hints: 0,
      date: Date.now() - Math.floor(Math.random() * 14 * 86400000),
    });
  }
  try {
    localStorage.setItem(HISTORY, JSON.stringify(list.slice(-HISTORY_MAX)));
  } catch {}
  if ($("historyBox").open) showHistory();
  return list.length + " partidas en el historial";
}

// ========== Pantallas ==========
function show(view) {
  if (view !== "game" && !$("game").hidden) clearSave();
  for (const id of ["home", "levels", "game"]) $(id).hidden = id !== view;
  if (view !== "game") clearInterval(timer);
  if (view === "home") refreshResume();
}

$("start").onclick = () => show("levels");
$("levelsBack").onclick = () => show("home");

// Salir de una partida: pregunta solo si ya hay números puestos
let leaveTo = "levels";
function leaveGame(target) {
  if ($("game").hidden || won()) return show(target);
  leaveTo = target;
  $("confirmBox").showModal();
}
$("back").onclick = () => leaveGame("levels");
$("brand").onclick = () => leaveGame("home");
$("leave").onclick = () => show(leaveTo);

// Botón/gesto "atrás" del navegador o del celular durante una partida
addEventListener("popstate", () => {
  if ($("game").hidden) return;
  if (won()) return show("levels");
  history.pushState({ game: true }, "");
  leaveGame("levels");
});

function startGame(lv) {
  level = lv;
  show("game");
  newGame();
  history.pushState({ game: true }, ""); // para atrapar el botón "atrás"
}
document.querySelectorAll("[data-level]").forEach((b) => {
  b.onclick = () => startGame(b.dataset.level);
});
$("daily").onclick = () => startGame("daily");

$("resume").onclick = () => {
  const g = stored();
  if (!g) return;
  level = g.level;
  dailyKey = g.dailyKey || null;
  puzzle = g.puzzle;
  solution = g.solution;
  board = g.board;
  errors = g.errors;
  hints = g.hints || 0;
  seconds = g.seconds;
  selected = -1;
  show("game");
  history.pushState({ game: true }, "");
  startTimer();
  draw();
};
refreshResume();

$("scores").onclick = () => {
  scoreTab = level; // abre la tabla del último nivel jugado
  showScores();
  $("scoresBox").showModal();
};
$("help").onclick = () => $("helpBox").showModal();

// ========== Tema claro / oscuro ==========
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content =
    theme === "dark" ? "#1e1b4b" : "#4f46e5";
  try {
    localStorage.setItem("theme", theme);
  } catch {}
}

$("themeBtn").onclick = () => {
  setTheme(
    document.documentElement.dataset.theme === "dark" ? "light" : "dark",
  );
};

// Se llama al cambiar el idioma (desde i18n.js) para actualizar el texto dinámico
function refreshTexts() {
  updateChip();
  $("brand").setAttribute("aria-label", t("Inicio"));
  $("themeBtn").setAttribute("aria-label", t("Cambiar tema"));
  $("langBtn").setAttribute("aria-label", t("Cambiar idioma"));
  $("accountBtn").setAttribute("aria-label", t("Cuenta"));
  $("soundBtn").setAttribute("aria-label", t("Sonido"));
  if ($("scoresBox").open) showScores();
  if ($("historyBox").open) showHistory();
}
refreshTexts();

// ========== Cuenta de Google ==========
let wasSignedIn = false;
function signedOutEffect() {
  const btn = $("accountBtn");
  btn.classList.remove("bye");
  void btn.offsetWidth; // reinicia la animación
  btn.classList.add("bye");
  $("toast").textContent = t("Sesión cerrada");
  $("toast").classList.remove("show");
  void $("toast").offsetWidth;
  $("toast").classList.add("show");
}

function refreshAccount() {
  const C = window.Cloud;
  if (wasSignedIn && C && !C.user) signedOutEffect();
  wasSignedIn = !!C?.user;
  const btn = $("accountBtn");
  const img = btn.querySelector("img");
  const photo = C?.user?.photo;
  btn.hidden = !C?.enabled;
  if (photo) img.src = photo;
  img.style.display = photo ? "" : "none";
  btn.querySelector("svg").style.display = photo ? "none" : "";
  if ($("scoresBox").open) showScores();
}
addEventListener("cloud-user", refreshAccount);

$("accountBtn").onclick = () => {
  const u = window.Cloud?.user;
  if (!u) return Cloud.signIn().catch(console.error);
  $("accName").textContent = u.name;
  $("nick").placeholder = u.name.split(" ")[0];
  $("nick").value = getNick();
  $("accountBox").showModal();
};
$("signOut").onclick = () => Cloud.signOut();

const getNick = () => {
  try {
    return localStorage.getItem("nick") || "";
  } catch {
    return "";
  }
};
// Al cerrar el diálogo se guarda el apodo y se actualiza en las tablas de nivel
$("accountBox").addEventListener("close", () => {
  const u = window.Cloud?.user;
  const v = $("nick").value.trim().slice(0, 20);
  if (!u || v === getNick()) return;
  try {
    v ? localStorage.setItem("nick", v) : localStorage.removeItem("nick");
  } catch {}
  Cloud.rename(v || u.name.split(" ")[0], ["easy", "medium", "hard", "extreme", boardKey("daily")]).catch(console.error);
});

// ========== PWA: instalación y uso sin internet ==========
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js");
}

let installEvent;
const installed =
  matchMedia("(display-mode: standalone)").matches || navigator.standalone;
$("install").hidden = !!installed;

addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e;
});
addEventListener("appinstalled", () => ($("install").hidden = true));

$("install").onclick = async () => {
  if (!installEvent) return $("installBox").showModal();
  installEvent.prompt();
  await installEvent.userChoice;
  installEvent = null;
};
