const $ = (id) => document.getElementById(id);
const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// Niveles: cantidad de casillas que se vacían del tablero resuelto
const LEVELS = {
  easy: { name: "Fácil", icon: "sprout", color: "green", holes: 36, base: 1000, par: 600, rate: 1 },
  medium: { name: "Medio", icon: "target", color: "blue", holes: 44, base: 2000, par: 900, rate: 2 },
  hard: { name: "Difícil", icon: "flame", color: "orange", holes: 50, base: 3000, par: 1200, rate: 3 },
  extreme: { name: "Extremo", icon: "bolt", color: "red", holes: 55, base: 5000, par: 1500, rate: 4 },
  daily: { name: "Reto diario", icon: "calendar", color: "purple", holes: 48, base: 3000, par: 1200, rate: 3 },
};

let level = "easy";
let puzzle, solution, board, selected, errors, seconds, timer;
let hints = 0, hist = [], dailyKey = null, acc = 0, startAt = 0, rand = Math.random;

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
  solution = Array(81).fill(0);
  fill(solution);
  puzzle = [...solution];
  let removed = 0;
  for (const p of shuffle([...Array(81).keys()])) {
    if (removed === LEVELS[level].holes) break;
    const old = puzzle[p];
    puzzle[p] = 0;
    if (count(puzzle) === 1) removed++;
    else puzzle[p] = old;
  }
  rand = Math.random;
  board = [...puzzle];
  [...$("board").children].forEach((c) => c.classList.remove("pop", "shake"));
  selected = -1;
  errors = 0;
  hints = 0;
  hist = [];
  seconds = 0;
  startTimer();
  draw();
  saveGame();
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
    localStorage.setItem(SAVE, JSON.stringify({ level, dailyKey, puzzle, solution, board, errors, hints, seconds, hist }));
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
<<<<<<< HEAD
const showSound = () => {
  $("soundIcon").setAttribute("href", soundOn ? "#i-sound" : "#i-mute");
  $("soundBtn").classList.toggle("off", !soundOn);
};
=======
const showSound = () => $("soundIcon").setAttribute("href", soundOn ? "#i-sound" : "#i-mute");
>>>>>>> 38d8e19aa1c3f3fde17dca3a5147a30cf6442124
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
  clearSave();
  [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.18, k * 0.12));
  buzz([60, 40, 60]);
}

$("undo").onclick = () => {
  const h = hist.pop();
  if (!h || $("game").hidden || won()) return;
  board[h.i] = h.v;
  selected = h.i;
  draw();
  saveGame();
};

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
  hist = hist.filter((h) => h.i !== i);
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
  if (n !== board[selected]) {
    hist.push({ i: selected, v: board[selected] });
    if (hist.length > 200) hist.shift();
  }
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

// ========== Puntuación y tabla global ==========
// Puntos = base del nivel + extra por cada segundo bajo el tiempo de referencia - 100 por error
// (los mismos valores están en firestore.rules)
const formatTime = (s) =>
  Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");

const calcScore = () => {
  const l = LEVELS[level];
  return Math.max(0, l.base + Math.max(0, l.par - seconds) * l.rate - errors * 100 - hints * 150);
};

function winText() {
  let s = t("¡Ganaste!") + " " + calcScore().toLocaleString() + " pts";
  if (window.Cloud?.ready && !Cloud.user)
    s += " · " + t("Inicia sesión para guardar tu puntuación");
  return s;
}

// Sin sesión, el mejor resultado queda pendiente y se envía al iniciar sesión
const getPending = () => {
  try {
    return JSON.parse(localStorage.getItem("pending")) || {};
  } catch {
    return {};
  }
};
const setPending = (p) => {
  try {
    localStorage.setItem("pending", JSON.stringify(p));
  } catch {}
};

function saveScore() {
  const key = dailyKey || level;
  const score = calcScore();
  if (window.Cloud?.user) Cloud.submit(key, seconds, errors, hints, score).catch(console.error);
  else if (window.Cloud?.enabled) {
    const p = getPending();
    if (!p[key] || p[key].score < score) p[key] = { seconds, errors, hints, score };
    setPending(p);
  }
}

function flushPending() {
  const p = getPending();
  const keys = Object.keys(p);
  if (!keys.length) return;
  setPending({});
  keys.forEach((k) => Cloud.submit(k, p[k].seconds, p[k].errors, p[k].hints, p[k].score).catch(console.error));
}

let tab = "easy";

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

const keyOf = (which) => (which === "daily" ? "daily-" + today() : which);
const rowText = (e) => e.name + " · " + e.score.toLocaleString() + " pts · " + formatTime(e.seconds);

async function showScores(which) {
  tab = which;
  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.setAttribute("aria-selected", b.dataset.tab === tab);
  });
  const ready = !!window.Cloud?.ready;
  $("noteLogin").hidden = !(ready && !Cloud.user);
  if (!ready) return render([{ text: t("No se pudo cargar la tabla"), empty: true }]);
  render([{ text: t("Cargando…"), empty: true }]);
  try {
    const key = keyOf(which);
    const list = await Cloud.top(key);
    const rows = list.map((e) => ({ text: rowText(e), me: e.uid === Cloud.user?.uid }));
    if (Cloud.user && !list.some((e) => e.uid === Cloud.user.uid)) {
      const me = await Cloud.me(key);
      if (me) rows.push({ text: rowText(me), me: true, n: me.rank });
    }
    if (tab !== which) return;
    render(rows.length ? rows : none());
  } catch (err) {
    console.error(err);
    if (tab === which) render([{ text: t("No se pudo cargar la tabla"), empty: true }]);
  }
}

document.querySelectorAll("[data-tab]").forEach((b) => {
  b.onclick = () => showScores(b.dataset.tab);
});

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
  hist = g.hist || [];
  selected = -1;
  show("game");
  history.pushState({ game: true }, "");
  startTimer();
  draw();
};
refreshResume();

$("scores").onclick = () => {
  showScores(level);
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
  if ($("scoresBox").open) showScores(tab);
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
  if (C?.user) flushPending();
  const btn = $("accountBtn");
  const img = btn.querySelector("img");
  const photo = C?.user?.photo;
  btn.hidden = !C?.enabled;
  if (photo) img.src = photo;
  img.style.display = photo ? "" : "none";
  btn.querySelector("svg").style.display = photo ? "none" : "";
  if ($("scoresBox").open) showScores(tab);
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
  Cloud.rename(v || u.name.split(" ")[0]).catch(console.error);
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
