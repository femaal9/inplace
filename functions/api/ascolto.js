import {json, fail, limited, readBody, link, nellaScheda, K_RE} from "../_lib.js";

// POST /api/ascolto {k, v: versione, sec: secondi ascoltati, fino: punto più avanti raggiunto}
// La manda la pagina del link quando chi ascolta finisce un brano (o cambia brano, o chiude). Anonima: nessun nome, nessun id,
// niente salvato sul suo dispositivo. Qui si sommano solo i totali del brano. Arriva come text/plain (niente preflight, va anche in uscita)
export async function onRequestPost({request, env}){
  const db = env.DB, b = await readBody(request, 1000);
  const k = String(b.k || ""), v = Number(b.v), sec = Number(b.sec), fino = Number(b.fino);
  if(!K_RE.test(k) || !Number.isSafeInteger(v) || v < 0 || !(sec >= 0 && sec < 86400) || !(fino >= 0 && fino < 86400)) return fail("BAD", 400);
  if(await limited(db, request, "ascolto", 600)) return fail("RATE", 429);
  if(!await link(db, k)) return fail("NO_LINK", 404);
  // un brano nuovo oltre i 300 del link si conta solo se è davvero nella scheda: gli ascolti inventati non riempiono più il posto
  // di quelli veri (29/12). I brani già contati passano sempre
  const c = await db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(v = ?), 0) AS gia FROM ascolti WHERE k = ?").bind(v, k).first();
  if(!c?.gia && (c?.n || 0) >= 300 && !await nellaScheda(db, k, v)) return fail("FULL", 409);
  if(!c?.gia && (c?.n || 0) >= 2000) return fail("FULL", 409);
  await db.prepare(`INSERT INTO ascolti(k, v, volte, fino, sec, ultimo) VALUES(?, ?, 1, ?, ?, ?)
    ON CONFLICT(k, v) DO UPDATE SET volte = volte + 1, fino = fino + excluded.fino, sec = sec + excluded.sec, ultimo = excluded.ultimo`)
    .bind(k, v, Math.round(fino * 10) / 10, Math.round(sec), Math.floor(Date.now() / 1000)).run();
  return json({ok: true});
}
