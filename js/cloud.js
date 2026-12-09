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

    // Una entrada por jugador y modo (nivel o reto diario): solo se reemplaza si mejora
    Cloud.submit = async (key, seconds, errors, hints, score) => {
      const u = auth.currentUser;
      if (!u) return false;
      const ref = F.doc(db, "ranking", key, "entries", u.uid);
      const old = await F.getDoc(ref);
      if (old.exists() && old.data().score >= score) return false;
      await F.setDoc(ref, { name: nameOf(u), score, seconds, errors, hints, updatedAt: F.serverTimestamp() });
      return true;
    };

    Cloud.top = async (key) => {
      const q = F.query(F.collection(db, "ranking", key, "entries"), F.orderBy("score", "desc"), F.limit(10));
      return (await F.getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() }));
    };

    // Tu entrada y tu posición (para cuando no estás en el top 10)
    Cloud.me = async (key) => {
      const u = auth.currentUser;
      if (!u) return null;
      const col = F.collection(db, "ranking", key, "entries");
      const snap = await F.getDoc(F.doc(col, u.uid));
      if (!snap.exists()) return null;
      const d = snap.data();
      const n = (await F.getCountFromServer(F.query(col, F.where("score", ">", d.score)))).data().count;
      return { ...d, rank: n + 1 };
    };

    Cloud.rename = async (name) => {
      const u = auth.currentUser;
      if (!u) return;
      await Promise.all(["easy", "medium", "hard", "extreme"].map((l) =>
        F.updateDoc(F.doc(db, "ranking", l, "entries", u.uid), { name }).catch(() => {})));
    };

    Cloud.ready = true;
  } catch (e) {
    console.warn("Firebase no disponible:", e);
    Cloud.enabled = false;
  }
}
emit();
