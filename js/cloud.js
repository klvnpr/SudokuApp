// Login con Google (Firebase Auth) + tabla mundial (Firestore).
// Si Firebase no está configurado o no hay internet, el juego sigue con la tabla local.
import { firebaseConfig } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
const Cloud = { enabled: !String(firebaseConfig.apiKey).startsWith("TU_"), ready: false, user: null };
window.Cloud = Cloud;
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

    // Una entrada por jugador y nivel: solo se reemplaza si mejora su tiempo
    Cloud.submit = async (level, seconds, errors) => {
      const u = auth.currentUser;
      if (!u) return false;
      const ref = F.doc(db, "scores", level, "entries", u.uid);
      const time = seconds + errors * 30;
      const old = await F.getDoc(ref);
      if (old.exists() && old.data().time <= time) return false;
      await F.setDoc(ref, {
        name: (u.displayName || "Jugador").slice(0, 30),
        time, seconds, errors,
        updatedAt: F.serverTimestamp(),
      });
      return true;
    };

    Cloud.top = async (level) => {
      const q = F.query(F.collection(db, "scores", level, "entries"), F.orderBy("time"), F.limit(10));
      return (await F.getDocs(q)).docs.map((d) => ({ uid: d.id, ...d.data() }));
    };

    Cloud.ready = true;
  } catch (e) {
    console.warn("Firebase no disponible:", e);
    Cloud.enabled = false;
  }
}
emit();
