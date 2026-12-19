import {CORTI, SITO, APP_STORE} from "../_lib.js";
import {cerca, copertina} from "./_corto.js";

// inplaceapp.pages.dev/l/CODICE (19/12, Matteo): l'anteprima su WhatsApp dice il nome del progetto (e l'artista, con la
// copertina). Chi ha l'app iPhone/Mac non arriva qui: iOS apre direttamente InPlace (universal link, vedi .well-known).
// Senza app: su un dispositivo Apple si va all'App Store, su Android e Windows si ascolta nel browser.
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const testo = s => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 200);

export async function onRequestGet({params, env}){
  const c = String(params.c || "");
  const x = await cerca(env, c).catch(() => null);
  if(!x) return new Response(pagina({titolo: "InPlace", desc: "Questo link d’ascolto non è più attivo.", img: SITO + "icona-512.png", via: null, en: false}),
    {status: 404, headers: intestazioni(60)});
  const en = x.l === "en", d = x.d, autore = d.k === "a";
  const titolo = testo(d.t) || "InPlace", artista = testo(d.a);
  const ascolta = en ? "Listen on InPlace" : "Ascolta su InPlace";
  const desc = autore ? `${en ? "Songs by" : "Brani di"} ${titolo} · ${ascolta}` : artista ? `${artista.toUpperCase()} · ${ascolta}` : ascolta;
  const img = copertina(d) ? `${CORTI}/l/${c}/img` : SITO + "icona-512.png";
  return new Response(pagina({titolo, desc, img, via: SITO + "?a=" + x.a, en, url: `${CORTI}/l/${c}`}), {headers: intestazioni(60)});
}

const intestazioni = s => ({"Content-Type": "text/html; charset=utf-8", "Cache-Control": `public, max-age=${s}`, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"});

function pagina({titolo, desc, img, via, en, url}){
  const apple = en ? "Get InPlace on the App Store" : "Scarica InPlace dall’App Store", web = en ? "Listen in the browser" : "Ascolta nel browser";
  return `<!doctype html><html lang="${en ? "en" : "it"}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titolo)} · InPlace</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="music.playlist">
<meta property="og:site_name" content="InPlace">
<meta property="og:title" content="${esc(titolo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}">
${url ? `<meta property="og:url" content="${esc(url)}">` : ""}
<meta name="twitter:card" content="summary">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#000000">
<link rel="icon" href="${SITO}icona.svg">
<style>
html,body{margin:0;height:100%;background:#000;color:#fff;font:16px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif}
main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center}
img{width:120px;height:120px;border-radius:12px;object-fit:cover}
h1{font-size:22px;margin:6px 0 0}p{margin:0;color:#aaa}
a{display:inline-block;margin-top:10px;padding:12px 22px;border-radius:999px;background:#fff;color:#000;text-decoration:none;font-weight:600}
</style></head><body><main>
<img src="${esc(img)}" alt="">
<h1>${esc(titolo)}</h1><p>${esc(desc)}</p>
${via ? `<a id="vai" href="${esc(via)}">${esc(web)}</a>` : ""}
</main>
${via ? `<script>
(function(){
  var ua = navigator.userAgent || "";
  var apple = /iPhone|iPad|iPod|Macintosh/.test(ua);
  var dove = apple ? ${JSON.stringify(APP_STORE)} : ${JSON.stringify(via)};
  var a = document.getElementById("vai");
  if (apple) { a.href = dove; a.textContent = ${JSON.stringify(apple)}; }
  location.replace(dove);
})();
</script>` : ""}
</body></html>`;
}
