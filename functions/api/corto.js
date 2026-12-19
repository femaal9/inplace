import {json, fail, sha, limited, readBody, proprietario, K_RE, SEGRETO_RE, C_RE, A_RE, schedaDi, codice, CORTI} from "../_lib.js";

// POST /api/corto {k, segreto, a, l} → {c, url}: il produttore chiede il link corto del suo link d'ascolto (sempre lo stesso).
// a deve essere proprio quel link: k = SHA-256 di "bounces:" + la scheda dentro a
export async function onRequestPost({request, env}){
  const db = env.DB, b = await readBody(request, 6000);
  if(await limited(db, request, "corto", 120)) return fail("RATE", 429);
  const k = String(b.k || ""), segreto = String(b.segreto || ""), a = String(b.a || ""), l = b.l === "en" ? "en" : "it";
  if(!K_RE.test(k) || !SEGRETO_RE.test(segreto) || !A_RE.test(a)) return fail("BAD", 400);
  const m = await schedaDi(a);
  if(!m || await sha("bounces:" + m) !== k) return fail("BAD", 400);
  if(!await proprietario(db, k, segreto)) return fail("FORBIDDEN", 403);
  const gia = await db.prepare("SELECT c FROM corti WHERE k = ?").bind(k).first();
  if(gia){
    await db.prepare("UPDATE corti SET a = ?, l = ? WHERE k = ?").bind(a, l, k).run();
    return json({c: gia.c, url: `${CORTI}/l/${gia.c}`});
  }
  for(let i = 0; i < 5; i++){
    const c = codice();
    const r = await db.prepare("INSERT INTO corti(c, k, a, l, creato) VALUES(?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING c")
      .bind(c, k, a, l, Date.now()).first();
    if(r) return json({c, url: `${CORTI}/l/${c}`});
  }
  return fail("SERVER", 500);
}

// GET /api/corto?c=... → {a}: dal link corto ai dati del link (app iPhone, link incollato a mano)
export async function onRequestGet({request, env}){
  const db = env.DB, c = new URL(request.url).searchParams.get("c") || "";
  if(!C_RE.test(c)) return fail("BAD", 400);
  if(await limited(db, request, "leggi", 1200)) return fail("RATE", 429);
  const r = await db.prepare("SELECT a FROM corti WHERE c = ?").bind(c).first();
  return r ? json({a: r.a}) : fail("NO_LINK", 404);
}
