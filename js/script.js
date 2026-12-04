const $ = id => document.getElementById(id);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const digits = [1,2,3,4,5,6,7,8,9];
let puzzle, solution, board, selected, errors, seconds, timer;

function fits(g, p, n) {
  const r = Math.floor(p / 9), c = p % 9;
  for (let i = 0; i < 9; i++) {
    if (g[r*9+i] === n || g[i*9+c] === n) return false;
    if (g[(r - r%3 + Math.floor(i/3))*9 + c - c%3 + i%3] === n) return false;
  }
  return true;
}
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
function count(g) { // se detiene en 2 soluciones
  const p = g.indexOf(0);
  if (p < 0) return 1;
  let total = 0;
  for (let n = 1; n <= 9 && total < 2; n++) {
    if (!fits(g, p, n)) continue;
    g[p] = n;
    total += count(g);
    g[p] = 0;
  }
  return total;
}
function newGame(holes = 40) {
  solution = Array(81).fill(0);
  fill(solution);
  puzzle = [...solution];
  let removed = 0;
  for (const p of shuffle([...Array(81).keys()])) {
    if (removed === holes) break;
    const old = puzzle[p];
    puzzle[p] = 0;
    if (count(puzzle) === 1) removed++; else puzzle[p] = old;
  }
  board = [...puzzle];
  [...$("board").children].forEach(c => c.classList.remove("pop", "shake"));
  selected = -1; errors = 0; seconds = 0;
  clearInterval(timer);
  timer = setInterval(() => { seconds++; draw(); }, 1000);
  draw();
}
const won = () => board.every((v, i) => v === solution[i]);
function draw() {
  [...$("board").children].forEach((cell, i) => {
    cell.textContent = board[i] || "";
    // classList.toggle conserva las animaciones en curso
    const r = Math.floor(i / 9), c = i % 9, sr = Math.floor(selected / 9), sc = selected % 9;
    const peer = selected >= 0 && (r === sr || c === sc || (Math.floor(r/3) === Math.floor(sr/3) && Math.floor(c/3) === Math.floor(sc/3)));
    cell.classList.toggle("fixed", !!puzzle[i]);
    cell.classList.toggle("wrong", !!board[i] && board[i] !== solution[i]);
    cell.classList.toggle("sel", i === selected);
    cell.classList.toggle("peer", peer);
    cell.classList.toggle("same", selected >= 0 && !!board[selected] && board[i] === board[selected]);
  });
  $("time").textContent = Math.floor(seconds/60) + ":" + String(seconds%60).padStart(2, "0");
  // Desactiva los números que ya están completos
  digits.forEach((n, k) => $("pad").children[k].disabled = board.filter((v, i) => v === n && v === solution[i]).length === 9);
  $("board").classList.toggle("won", won());
  $("errors").textContent = errors;
  $("msg").textContent = won() ? t("¡Ganaste!") : "";
}
function play(n) {
  if ($("home").hidden === false || won() || selected < 0 || board[selected] === solution[selected]) return;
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
  b.onclick = () => { selected = i; draw(); };
  $("board").append(b);
}
for (const n of [...digits, 0]) {
  const b = document.createElement("button");
  b.textContent = n || "⌫";
  b.onclick = () => play(n);
  $("pad").append(b);
}
document.addEventListener("keydown", e => {
  if (/^[1-9]$/.test(e.key)) play(Number(e.key));
  if (e.key === "Backspace" || e.key === "Delete") play(0);
});
$("new").onclick = () => newGame();

// Tabla local: 10 mejores (30 s de penalización por error)
function loadScores() {
  try {
    return JSON.parse(localStorage.getItem("scores")) || [];
  } catch {
    return [];
  }
}
function saveScore() {
  const list = [...loadScores(), seconds + errors * 30].sort((a, b) => a - b).slice(0, 10);
  try {
    localStorage.setItem("scores", JSON.stringify(list));
  } catch {}
}
function show(playing) {
  $("home").hidden = playing;
  document.querySelector("main").hidden = !playing;
}
$("start").onclick = () => {
  show(true);
  newGame();
};
$("back").onclick = () => {
  clearInterval(timer);
  show(false);
};
$("scores").onclick = () => {
  const list = loadScores();
  const text = list.map((s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"));
  $("list").replaceChildren(
    ...(text.length ? text : [t("Aún no hay partidas ganadas")]).map((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      return li;
    }),
  );
  $("scoresBox").showModal();
};
$("help").onclick = () => $("helpBox").showModal();

// PWA: instalación y uso sin internet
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
