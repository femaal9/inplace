import {json, fail, limited, readBody, proprietario, K_RE} from "../_lib.js";

// POST /api/ascolti {k, segreto} → {ascolti: [{v, volte, fino, sec, ultimo}]}: solo per chi ha creato il link (col suo segreto,
// nel corpo e non nell'indirizzo). fino e sec sono somme: la media è fino / volte
export async function onRequestPost({request, env}){
  const db = env.DB, b = await readBody(request, 2000);
  const k = String(b.k || "");
  if(!K_RE.test(k)) return fail("BAD", 400);
  if(await limited(db, request, "ascolti", 600)) return fail("RATE", 429);
  if(!await proprietario(db, k, b.segreto)) return fail("FORBIDDEN", 403);
  const r = await db.prepare("SELECT v, volte, fino, sec, ultimo FROM ascolti WHERE k = ? ORDER BY ultimo DESC").bind(k).all();
  return json({ascolti: r.results || []});
}
