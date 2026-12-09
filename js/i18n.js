// Traducciones: texto en español -> texto en inglés
const EN = {
  "Pon a prueba tu mente": "Challenge your mind",
  "Empezar a jugar": "Start playing",
  Tabla: "Leaderboard",
  "Cómo jugar": "How to play",
  "Instalar app": "Install app",
  "Mejores puntuaciones": "Best scores",
  Cerrar: "Close",
  "Completa el tablero": "Fill the board",
  "Usa los números del 1 al 9.": "Use the numbers 1 to 9.",
  "Sin repetir": "No repeats",
  "Ni en fila, columna o bloque de 3×3.": "Not in a row, column or 3×3 box.",
  "Toca y escribe": "Tap and type",
  "Elige una casilla y luego un número.": "Pick a cell, then a number.",
  "Cuidado con los errores": "Watch out for mistakes",
  "Salen en rojo y restan 100 puntos.": "They turn red and cost 100 points.",
  "¡Gana!": "Win!",
  "Termina rápido para ganar puntos extra.": "Finish fast to earn bonus points.",
  Entendido: "Got it",
  "Abre el menú": "Open the menu",
  "Toca los tres puntos ⋮.": "Tap the three dots ⋮.",
  Instala: "Install",
  "Instalar app o Añadir a pantalla de inicio.":
    "Install app or Add to Home screen.",
  Comparte: "Share",
  "Toca el botón Compartir.": "Tap the Share button.",
  Añade: "Add",
  "Elige Añadir a pantalla de inicio.": "Choose Add to Home Screen.",
  Inicio: "Home",
  "Nuevo juego": "New game",
  "¡Ganaste!": "You win!",
  "Aún no hay partidas ganadas": "No games won yet",
  "Elige el nivel": "Choose a level",
  Fácil: "Easy",
  Medio: "Medium",
  Difícil: "Hard",
  Extremo: "Extreme",
  "Para empezar": "To get started",
  "Un buen reto": "A good challenge",
  "Solo para expertos": "Experts only",
  "Casi sin pistas": "Almost no clues",
  Atrás: "Back",
  "¿Salir de la partida?": "Leave the game?",
  "Perderás tu progreso.": "You will lose your progress.",
  "Seguir jugando": "Keep playing",
  Salir: "Leave",
  "Cambiar tema": "Change theme",
  "Cambiar idioma": "Change language",
  Cuenta: "Account",
<<<<<<< HEAD
  "Sesión cerrada": "Signed out",
  "Las mejores puntuaciones de todos los jugadores.": "Best scores from all players.",
  "Inicia sesión para guardar tu puntuación": "Sign in to save your score",
=======
<<<<<<< HEAD
  "Sesión cerrada": "Signed out",
=======
>>>>>>> 96e8b7ef8b5704e4733bf55e91b4a71d927ace28
  Mundial: "Global",
  "Este dispositivo": "This device",
  "Los mejores tiempos de todos los jugadores.": "Best times from all players.",
>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
  "Inicia sesión con Google para aparecer en la tabla.":
    "Sign in with Google to appear on the leaderboard.",
  "Cargando…": "Loading…",
  "No se pudo cargar la tabla": "Couldn't load the leaderboard",
  "Cerrar sesión": "Sign out",
<<<<<<< HEAD
  "Tus puntuaciones se guardan en la tabla mundial.":
    "Your scores are saved to the global leaderboard.",
=======
  "Tus tiempos se guardan en la tabla mundial.":
    "Your times are saved to the global leaderboard.",
>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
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
  // El botón muestra el idioma al que se cambiará
  document.querySelector("#langBtn b").textContent =
    lang === "es" ? "EN" : "ES";
  // refreshTexts() está en script.js, que se carga después
  if (typeof refreshTexts === "function") refreshTexts();
}

document.getElementById("langBtn").onclick = () =>
  setLanguage(lang === "es" ? "en" : "es");
setLanguage(lang);
