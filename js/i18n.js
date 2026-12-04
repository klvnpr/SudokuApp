// Traducciones: texto en español -> texto en inglés
const EN = {
  "Pon a prueba tu mente": "Challenge your mind",
  "Empezar a jugar": "Start playing",
  "Tabla": "Leaderboard",
  "Cómo jugar": "How to play",
  "Instalar app": "Install app",
  "Mejores tiempos": "Best times",
  "Por ahora, solo los de este dispositivo.": "For now, only from this device.",
  "Cerrar": "Close",
  "Completa el tablero": "Fill the board",
  "Usa los números del 1 al 9.": "Use the numbers 1 to 9.",
  "Sin repetir": "No repeats",
  "Ni en fila, columna o bloque de 3×3.": "Not in a row, column or 3×3 box.",
  "Toca y escribe": "Tap and type",
  "Elige una casilla y luego un número.": "Pick a cell, then a number.",
  "Cuidado con los errores": "Watch out for mistakes",
  "Salen en rojo y suman 30 s en la tabla.": "They turn red and add 30 s on the leaderboard.",
  "¡Gana!": "Win!",
  "Termina rápido para subir en la tabla.": "Finish fast to climb the leaderboard.",
  "Entendido": "Got it",
  "Abre el menú": "Open the menu",
  "Toca los tres puntos ⋮.": "Tap the three dots ⋮.",
  "Instala": "Install",
  "Instalar app o Añadir a pantalla de inicio.": "Install app or Add to Home screen.",
  "Comparte": "Share",
  "Toca el botón Compartir.": "Tap the Share button.",
  "Añade": "Add",
  "Elige Añadir a pantalla de inicio.": "Choose Add to Home Screen.",
  "Inicio": "Home",
  "Nuevo juego": "New game",
  "¡Ganaste!": "You win!",
  "Aún no hay partidas ganadas": "No games won yet",
};

let lang = navigator.language.startsWith("es") ? "es" : "en";
try {
  lang = localStorage.getItem("lang") || lang;
} catch {}

const t = (text) => (lang === "en" && EN[text]) || text;

// Guarda los textos originales de la página para poder volver al español
const texts = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  const key = node.textContent.replace(/\s+/g, " ").trim();
  if (EN[key]) texts.push({ node, key, original: node.textContent });
}

function setLanguage(value) {
  lang = value;
  try {
    localStorage.setItem("lang", lang);
  } catch {}
  document.documentElement.lang = lang;
  for (const { node, key, original } of texts) {
    node.textContent = original.replace(original.trim(), () => t(key));
  }
  document.querySelectorAll("[data-lang]").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.lang === lang);
  });
}

document.querySelectorAll("[data-lang]").forEach((b) => {
  b.onclick = () => setLanguage(b.dataset.lang);
});
setLanguage(lang);
