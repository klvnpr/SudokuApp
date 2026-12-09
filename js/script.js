const $ = (id) => document.getElementById(id);
const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// Niveles: cantidad de casillas que se vacían del tablero resuelto
const LEVELS = {
  easy: { name: "Fácil", icon: "sprout", color: "green", holes: 36, base: 1000, par: 600, rate: 1 },
  medium: { name: "Medio", icon: "target", color: "blue", holes: 44, base: 2000, par: 900, rate: 2 },
  hard: { name: "Difícil", icon: "flame", color: "orange", holes: 50, base: 3000, par: 1200, rate: 3 },
  extreme: { name: "Extremo", icon: "bolt", color: "red", holes: 55, base: 5000, par: 1500, rate: 4 },
};

let level = "easy";
let puzzle, solution, board, selected, errors, seconds, timer;

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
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
  board = [...puzzle];
  [...$("board").children].forEach((c) => c.classList.remove("pop", "shake"));
  selected = -1;
  errors = 0;
  seconds = 0;
  clearInterval(timer);
  timer = setInterval(() => {
    seconds++;
    draw();
  }, 1000);
  draw();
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
  if (won()) {
    clearInterval(timer);
    saveScore();
  }
  draw();
  const cell = $("board").children[selected];
  cell.classList.remove("pop", "shake");
  void cell.offsetWidth; // reinicia la animación
  if (n) cell.classList.add(n === solution[selected] ? "pop" : "shake");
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
  return Math.max(0, l.base + Math.max(0, l.par - seconds) * l.rate - errors * 100);
};

function winText() {
  let s = t("¡Ganaste!") + " " + calcScore().toLocaleString() + " pts";
  if (window.Cloud?.ready && !Cloud.user)
    s += " · " + t("Inicia sesión para guardar tu puntuación");
  return s;
}

function saveScore() {
<<<<<<< HEAD
  window.Cloud?.submit?.(level, seconds, errors, calcScore())?.catch(console.error);
=======
  const all = loadScores();
  all[level] = [...(all[level] || []), seconds + errors * 30]
    .sort((a, b) => a - b)
    .slice(0, 10);
  try {
    localStorage.setItem("scores2", JSON.stringify(all));
  } catch {}
  // Si hay sesión de Google, también va a la tabla mundial
  window.Cloud?.submit?.(level, seconds, errors)?.catch(console.error);
>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
}

let tab = "easy";

<<<<<<< HEAD
=======
let source = "global";
const useCloud = () => source === "global" && !!window.Cloud?.ready;

>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
const render = (rows) =>
  $("list").replaceChildren(
    ...rows.map((r) => {
      const li = document.createElement("li");
      li.textContent = r.text;
      if (r.empty) li.className = "empty";
      if (r.me) li.classList.add("me");
      return li;
    }),
  );
const none = () => [{ text: t("Aún no hay partidas ganadas"), empty: true }];

async function showScores(which) {
  tab = which;
<<<<<<< HEAD
  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.setAttribute("aria-selected", b.dataset.tab === tab);
  });
  const ready = !!window.Cloud?.ready;
  $("noteLogin").hidden = !(ready && !Cloud.user);
  if (!ready) return render([{ text: t("No se pudo cargar la tabla"), empty: true }]);
  render([{ text: t("Cargando…"), empty: true }]);
  try {
    const list = await Cloud.top(which);
    if (tab !== which) return;
    render(
      list.length
        ? list.map((e) => ({
            text: e.name + " · " + e.score.toLocaleString() + " pts · " + formatTime(e.seconds),
            me: e.uid === Cloud.user?.uid,
          }))
=======
  const cloud = useCloud();
  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.setAttribute("aria-selected", b.dataset.tab === tab);
  });
  document.querySelectorAll("[data-src]").forEach((b) => {
    b.setAttribute("aria-selected", b.dataset.src === (cloud ? "global" : "local"));
  });
  $("noteGlobal").hidden = !cloud;
  $("noteLocal").hidden = cloud;
  $("noteLogin").hidden = !(cloud && !Cloud.user);
  if (!cloud) {
    const list = loadScores()[tab] || [];
    return render(list.length ? list.map((s) => ({ text: formatTime(s) })) : none());
  }
  render([{ text: t("Cargando…"), empty: true }]);
  try {
    const list = await Cloud.top(which);
    if (tab !== which || !useCloud()) return;
    render(
      list.length
        ? list.map((e) => ({ text: e.name + " · " + formatTime(e.time), me: e.uid === Cloud.user?.uid }))
>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
        : none(),
    );
  } catch (err) {
    console.error(err);
    if (tab === which) render([{ text: t("No se pudo cargar la tabla"), empty: true }]);
  }
}

document.querySelectorAll("[data-src]").forEach((b) => {
  b.onclick = () => {
    source = b.dataset.src;
    showScores(tab);
  };
});

document.querySelectorAll("[data-tab]").forEach((b) => {
  b.onclick = () => showScores(b.dataset.tab);
});

// ========== Pantallas ==========
function show(view) {
  for (const id of ["home", "levels", "game"]) $(id).hidden = id !== view;
  if (view !== "game") clearInterval(timer);
}

$("start").onclick = () => show("levels");
$("levelsBack").onclick = () => show("home");

// Salir de una partida: pregunta solo si ya hay números puestos
let leaveTo = "levels";
function leaveGame(target) {
  const started = board.some((v, i) => v !== puzzle[i]);
  if ($("game").hidden || won() || !started) return show(target);
  leaveTo = target;
  $("confirmBox").showModal();
}
$("back").onclick = () => leaveGame("levels");
$("brand").onclick = () => leaveGame("home");
$("leave").onclick = () => show(leaveTo);

document.querySelectorAll("[data-level]").forEach((b) => {
  b.onclick = () => {
    level = b.dataset.level;
    show("game");
    newGame();
  };
});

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
  if ($("scoresBox").open) showScores(tab);
}
refreshTexts();

// ========== Cuenta de Google ==========
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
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
<<<<<<< HEAD
=======
=======
function refreshAccount() {
  const C = window.Cloud;
>>>>>>> 96e8b7ef8b5704e4733bf55e91b4a71d927ace28
>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
  const btn = $("accountBtn");
  const img = btn.querySelector("img");
  const photo = C?.user?.photo;
  btn.hidden = !C?.enabled;
<<<<<<< HEAD
=======
  $("srcTabs").hidden = !C?.enabled;
>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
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
  $("accountBox").showModal();
};
$("signOut").onclick = () => Cloud.signOut();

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
