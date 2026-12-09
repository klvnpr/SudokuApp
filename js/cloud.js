// Login con Google (Firebase Auth) + tabla mundial (Firestore).
// Si Firebase no está configurado o no hay internet, el juego sigue con la tabla local.
import { firebaseConfig } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
const Cloud = { enabled: !String(firebaseConfig.apiKey).startsWith("TU_"), ready: false, user: null };
window.Cloud = Cloud;
const nameOf = (u) => {
  let nick = "";
  try { nick = localStorage.getItem("nick") || ""; } catch {}
  return (nick || (u.displayName || "Jugador").split(" ")[0]).slice(0, 20);
};
const emit = () => dispatchEvent(new CustomEvent("cloud-user"));

if (Cloud.enabled) {
  try {
    const [{ initializeApp }, A, F] = await Promise.all([
      import(SDK + "firebase-app.js"),
      import(SDK + "firebase-auth.js"),
      import(SDK + "firebase-firestore.js"),
    ]);
    const app = initializeApp(firebaseConfig);
    const auth = A.getAuth(app);
    const db = F.getFirestore(app);

    A.onAuthStateChanged(auth, (u) => {
      Cloud.user = u && { uid: u.uid, name: u.displayName || "Jugador", photo: u.photoURL };
      emit();
    });

    Cloud.signIn = async () => {
      const provider = new A.GoogleAuthProvider();
      try {
        await A.signInWithPopup(auth, provider);
      } catch (e) {
        if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"].includes(e.code))
          await A.signInWithRedirect(auth, provider);
        else if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e.code)) throw e;
      }
    };
    Cloud.signOut = () => A.signOut(auth);

    // Una tabla por nivel (ranking/{nivel}/entries) y una por día para el reto diario
    // (ranking/daily-AAAA-MM-DD/entries). Cada jugador tiene una sola entrada por tabla:
    // su mejor partida, que solo se reemplaza si la nueva puntuación es mayor.
    const entry = (board, uid) => F.doc(db, "ranking", board, "entries", uid);
    const entries = (board) => F.collection(db, "ranking", board, "entries");
    const start = (uid) => F.doc(db, "starts", uid);

    // Anota la hora de inicio con el reloj del servidor. Las reglas exigen que haya pasado
    // un tiempo mínimo desde esta marca para aceptar la puntuación.
    Cloud.start = async (mode) => {
      const u = auth.currentUser;
      if (u) await F.setDoc(start(u.uid), { startedAt: F.serverTimestamp(), mode });
    };

    Cloud.submit = async ({ board, mode, seconds, errors, hints, score }) => {
      const u = auth.currentUser;
      if (!u) return false;
      const old = await F.getDoc(entry(board, u.uid));
<<<<<<< HEAD
      // Una entrada vieja sin puntuación numérica (de una versión anterior) se puede reemplazar
      if (old.exists() && typeof old.data().score === "number" && old.data().score >= score) return false;
=======
      if (old.exists() && old.data().score >= score) return false;
>>>>>>> cad499ec34e7855f1ce88a19a0622ae1c20dbc7e
      await F.setDoc(entry(board, u.uid), { name: nameOf(u), score, mode, seconds, errors, hints, updatedAt: F.serverTimestamp() });
      return true;
    };

    Cloud.top = async (board) => {
      const q = F.query(entries(board), F.orderBy("score", "desc"), F.limit(10));
<<<<<<< HEAD
      return (await F.getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() })).filter((e) => typeof e.score === "number");
=======
      return (await F.getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() }));
>>>>>>> cad499ec34e7855f1ce88a19a0622ae1c20dbc7e
    };

    // Tu entrada y tu posición (para cuando no estás en el top 10)
    Cloud.me = async (board) => {
      const u = auth.currentUser;
      if (!u) return null;
      const snap = await F.getDoc(entry(board, u.uid));
      if (!snap.exists()) return null;
      const d = snap.data();
<<<<<<< HEAD
      if (typeof d.score !== "number") return null; // entrada vieja sin puntuación: se ignora
=======
>>>>>>> cad499ec34e7855f1ce88a19a0622ae1c20dbc7e
      const n = (await F.getCountFromServer(F.query(entries(board), F.where("score", ">", d.score)))).data().count;
      return { ...d, rank: n + 1 };
    };

    // Cambia el apodo en las tablas indicadas (si no hay entrada ahí, se ignora)
    Cloud.rename = async (name, boards) => {
      const u = auth.currentUser;
      if (!u) return;
      await Promise.all(boards.map((b) => F.updateDoc(entry(b, u.uid), { name }).catch(() => {})));
    };

    Cloud.ready = true;
  } catch (e) {
    console.warn("Firebase no disponible:", e);
    Cloud.enabled = false;
  }
}
emit();
