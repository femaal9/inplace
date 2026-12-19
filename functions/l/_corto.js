import {ready, C_RE, schedaDi, soloDropbox} from "../_lib.js";

// il link corto e la sua scheda (titolo, artista, copertina): {a, l, d} o null. La scheda si rilegge al massimo ogni 5 minuti
export async function cerca(env, c){
  if(!env.DB || !C_RE.test(c || "")) return null;
  await ready(env.DB);
  const r = await env.DB.prepare("SELECT a, l FROM corti WHERE c = ?").bind(c).first();
  if(!r) return null;
  let d = {};
  const m = await schedaDi(r.a);
  if(m){
    try{
      const x = await fetch(m, {cf: {cacheTtl: 300, cacheEverything: true}});
      if(x.ok) d = await x.json();
    }catch{}
  }
  return {a: r.a, l: r.l, d: d && typeof d === "object" ? d : {}};
}
export const copertina = d => typeof d.c === "string" && soloDropbox(d.c) ? d.c : null;
