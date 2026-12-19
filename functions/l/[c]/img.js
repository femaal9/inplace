import {cerca, copertina} from "../_corto.js";

// copertina per l'anteprima del link corto (WhatsApp vuole un'immagine vera, non un download di Dropbox)
export async function onRequestGet({params, env}){
  const x = await cerca(env, String(params.c || "")).catch(() => null);
  const u = x && copertina(x.d);
  if(!u) return new Response("", {status: 404});
  const r = await fetch(u, {cf: {cacheTtl: 86400, cacheEverything: true}});
  const tipo = r.headers.get("Content-Type") || "";
  if(!r.ok) return new Response("", {status: 404});
  return new Response(r.body, {headers: {"Content-Type": /^image\//.test(tipo) ? tipo : "image/jpeg", "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff"}});
}
