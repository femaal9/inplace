import {cerca, copertina} from "../_corto.js";

// copertina per l'anteprima del link corto (WhatsApp vuole un'immagine vera, non un download di Dropbox)
export async function onRequestGet({params, env}){
  const x = await cerca(env, String(params.c || "")).catch(() => null);
  const u = x && copertina(x.d);
  if(!u) return new Response("", {status: 404});
  const r = await fetch(u, {cf: {cacheTtl: 86400, cacheEverything: true}});
  const tipo = r.headers.get("Content-Type") || "";
  if(!r.ok || Number(r.headers.get("Content-Length") || 0) > 15e6) return new Response("", {status: 404});
  // solo formati foto: un SVG può contenere codice (29/12). Il resto esce come jpeg, quindi al massimo non si vede
  const foto = /^image\/(jpeg|png|webp|gif)\b/i.exec(tipo);
  return new Response(r.body, {headers: {"Content-Type": foto ? foto[0].toLowerCase() : "image/jpeg", "Cache-Control": "public, max-age=86400",
    "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox"}});
}
