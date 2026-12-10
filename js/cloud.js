// Login con Google (Supabase Auth) + tabla mundial (Supabase Postgres).
// Si Supabase no está configurado o no hay internet, el juego sigue con la tabla local.
import { supabaseConfig } from "./supabase-config.js";

const SDK = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/+esm";
const Cloud = {
  enabled: !String(supabaseConfig.url).startsWith("TU_") && !String(supabaseConfig.anonKey).startsWith("TU_"),
  ready: false,
  user: null,
};
window.Cloud = Cloud;
const metaName = (u) => u.user_metadata?.full_name || u.user_metadata?.name || "Jugador";
const nameOf = (u) => {
  let nick = "";
  try { nick = localStorage.getItem("nick") || ""; } catch {}
  return (nick || metaName(u).split(" ")[0]).slice(0, 20);
};
const emit = () => dispatchEvent(new CustomEvent("cloud-user"));
const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

if (Cloud.enabled) {
  try {
    const { createClient } = await import(SDK);
    const sb = createClient(supabaseConfig.url, supabaseConfig.anonKey);

    let current = null; // usuario de Supabase con sesión iniciada
    sb.auth.onAuthStateChange((_event, session) => {
      current = session?.user ?? null;
      Cloud.user = current && {
        uid: current.id,
        name: metaName(current),
        photo: current.user_metadata?.avatar_url || current.user_metadata?.picture || null,
      };
      emit();
    });

    // Google lleva al jugador a su pantalla de acceso y lo devuelve aquí con la sesión iniciada
    Cloud.signIn = async () => {
      check(await sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: location.origin + location.pathname },
      }));
    };
    Cloud.signOut = async () => {
      const { error } = await sb.auth.signOut();
      if (error) throw error;
    };

    // Una tabla por nivel (board = "easy", "medium"...) y una por día para el reto diario
    // (board = "daily-AAAA-MM-DD"). Cada jugador tiene una sola entrada por tabla: su mejor
    // partida, que solo se reemplaza si la nueva puntuación es mayor.
    // Las escrituras pasan por funciones SQL (supabase/schema.sql) que validan todo en el servidor.

    // Anota la hora de inicio con el reloj del servidor. La función submit_score exige que haya
    // pasado un tiempo mínimo desde esta marca para aceptar la puntuación.
    Cloud.start = async (mode) => {
      if (current) check(await sb.rpc("start_game", { p_mode: mode }));
    };

    Cloud.submit = async ({ board, mode, seconds, errors, hints, score }) => {
      if (!current) return false;
      return check(await sb.rpc("submit_score", {
        p_board: board,
        p_mode: mode,
        p_seconds: seconds,
        p_errors: errors,
        p_hints: hints,
        p_score: score,
        p_name: nameOf(current),
      }));
    };

    const FIELDS = "user_id, name, score, mode, seconds, errors, hints";
    const toEntry = ({ user_id, ...rest }) => ({ uid: user_id, ...rest });

    Cloud.top = async (board) => {
      const rows = check(
          await sb.from("ranking").select(FIELDS).eq("board", board).order("score", { ascending: false }).limit(10),
      );
      return rows.map(toEntry);
    };

    // Tu entrada y tu posición (para cuando no estás en el top 10)
    Cloud.me = async (board) => {
      if (!current) return null;
      const row = check(
          await sb.from("ranking").select(FIELDS).eq("board", board).eq("user_id", current.id).maybeSingle(),
      );
      if (!row) return null;
      const { count, error } = await sb
          .from("ranking")
          .select("user_id", { count: "exact", head: true })
          .eq("board", board)
          .gt("score", row.score);
      if (error) throw error;
      return { ...toEntry(row), rank: count + 1 };
    };

    // Cambia el apodo en las tablas indicadas (si no hay entrada ahí, se ignora)
    Cloud.rename = async (name, boards) => {
      if (current) check(await sb.rpc("rename_player", { p_name: name, p_boards: boards }));
    };

    Cloud.ready = true;
  } catch (e) {
    console.warn("Supabase no disponible:", e);
    Cloud.enabled = false;
  }
}
emit();