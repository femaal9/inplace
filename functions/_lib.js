// Bounces, server dei commenti di chi ascolta da un link (Cloudflare Pages Functions + database D1 collegato come DB).
// L'audio e la libreria restano nel Dropbox del produttore: qui ci sono solo i commenti degli artisti (testo, secondo, nome).
// Un link d'ascolto è identificato da k = SHA-256 di "bounces:" + indirizzo della sua scheda su Dropbox (lo sa solo chi ha il link).
// Il produttore registra il link con un suo segreto (solo l'impronta sta qui): serve per cancellare i commenti.

export const ORIGINS = ["https://femaal9.github.io", "http://localhost:8790", "capacitor://localhost"];  // capacitor: l'app iOS (15/12)
export const MAX_TESTO = 1000;
// filtro dei commenti (15/12, regola 1.2 dell'App Store): insulti, odio, minacce. STESSA lista e funzione in app.js (offensivo)
const PAROLE_VIETATE = ['vaffanculo', 'fanculo', 'stronz', 'coglion', 'troia', 'troie', 'puttan', 'zoccol', 'mignott', 'frocio', 'froci.',
  'ricchion', 'negro.', 'negra.', 'terron', 'mongoloid', 'pompin', 'sborr', 'ammazzati', 'ti ammazzo', 'ucciditi', 'suicidati',
  'fuck you', 'fuck off', 'motherfuck', 'cunt', 'whore', 'slut', 'bitch', 'faggot', 'nigg', 'retard', 'kill yourself', 'kys.', 'tranny'];
const RE_VIETATE = new RegExp('(?:^|[^a-z])(?:' + PAROLE_VIETATE.map(p => p.replace(/\.$/, '').split('').map(c => c === ' ' ? '[^a-z]*' : c + '+').join('') + (p.endsWith('.') ? '(?![a-z])' : '')).join('|') + ')');
export const offensivo = s => RE_VIETATE.test(String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[013457@$]/g, c => ({0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's'})[c]));
export const MAX_NOME = 40;
export const MAX_PER_LINK = 3000;
export const MAX_PER_LINK_ORA = 200;  // da tutti insieme: uno solo non può riempire un link in un colpo (29/12)
export const K_RE = /^[0-9a-f]{64}$/;
export const SEGRETO_RE = /^[A-Za-z0-9_-]{20,100}$/;

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS links(k TEXT PRIMARY KEY, owner TEXT NOT NULL, created INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS commenti(id INTEGER PRIMARY KEY AUTOINCREMENT, k TEXT NOT NULL, v INTEGER NOT NULL, s REAL, t TEXT NOT NULL, n TEXT NOT NULL, chiave TEXT NOT NULL, creato INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS commenti_k ON commenti(k, id)",
  "CREATE TABLE IF NOT EXISTS hits(key TEXT PRIMARY KEY, n INTEGER NOT NULL, hour INTEGER NOT NULL)",
  // 29/12: senza indici le pulizie qui sotto leggevano tutte le tabelle a ogni richiesta
  "CREATE INDEX IF NOT EXISTS commenti_creato ON commenti(creato)",
  "CREATE INDEX IF NOT EXISTS hits_hour ON hits(hour)",
  // ascolti dai link (15/12): solo totali anonimi per brano (versione) del link. Niente su chi ascolta, niente sul suo dispositivo
  "CREATE TABLE IF NOT EXISTS ascolti(k TEXT NOT NULL, v INTEGER NOT NULL, volte INTEGER NOT NULL, fino REAL NOT NULL, sec REAL NOT NULL, ultimo INTEGER NOT NULL, PRIMARY KEY(k, v))",
  "CREATE INDEX IF NOT EXISTS ascolti_ultimo ON ascolti(ultimo)",
  // link corti (19/12, Matteo: anteprima con il nome del progetto su WhatsApp, e che apra l'app): c = codice nel link
  // inplaceapp.pages.dev/l/c, a = i dati del link lungo (?a=...), l = lingua del produttore per l'anteprima
  "CREATE TABLE IF NOT EXISTS corti(c TEXT PRIMARY KEY, k TEXT NOT NULL UNIQUE, a TEXT NOT NULL, l TEXT NOT NULL, creato INTEGER NOT NULL)",
];
let schemaReady = null;
export function ready(db){
  if(!schemaReady) schemaReady = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaReady = null; throw e; });
  return schemaReady;
}

export function cors(request){
  const o = request.headers.get("Origin"), h = {"Vary": "Origin"};
  if(o && (ORIGINS.includes(o) || o === new URL(request.url).origin)){
    h["Access-Control-Allow-Origin"] = o;
    h["Access-Control-Allow-Headers"] = "Content-Type";
    h["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}
export const json = (obj, status = 200) => new Response(JSON.stringify(obj), {status, headers: {
  "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"}});
export const fail = (code, status) => json({error: code}, status);

const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
export const sha = async s => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
export function rand(bytes){
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
// testo su una riga o più, senza caratteri di controllo
export const pulisci = (s, max) => String(s ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029]/g, " ").trim().slice(0, max);

export async function readBody(request, maxBytes){
  const len = Number(request.headers.get("Content-Length") || 0);
  if(len > maxBytes) throw fail("TOO_BIG", 413);
  const text = await request.text();
  if(text.length > maxBytes) throw fail("TOO_BIG", 413);
  let b;
  try{ b = text ? JSON.parse(text) : {}; }catch{ throw fail("BAD_JSON", 400); }
  if(!b || typeof b !== "object" || Array.isArray(b)) throw fail("BAD_JSON", 400);
  return b;
}

// il link esiste? (registrato dal produttore)
export const link = (db, k) => db.prepare("SELECT owner FROM links WHERE k = ?").bind(k).first();
// il segreto è quello del produttore che ha registrato il link?
export async function proprietario(db, k, segreto){
  if(!SEGRETO_RE.test(String(segreto || ""))) return false;
  const row = await link(db, k);
  return !!row && row.owner === await sha("owner:" + segreto);
}

// i commenti degli artisti (e i totali degli ascolti) si cancellano da soli dopo 12 mesi (privacy.html)
export const SCADENZA_COMMENTI = 365 * 24 * 3600;

// limite di richieste per rete e per ora; vero = troppe
// IPv6: conta la rete (/64), non il singolo indirizzo, che chi abusa può cambiare a ogni richiesta (29/12)
export function rete(ip){
  if(!ip || !ip.includes(":") || ip.includes(".")) return ip || "?";
  const [a, b] = ip.toLowerCase().split("::"), sx = a ? a.split(":") : [], dx = b ? b.split(":") : [];
  const g = b === undefined ? sx : [...sx, ...Array(Math.max(0, 8 - sx.length - dx.length)).fill("0"), ...dx];
  return g.slice(0, 4).map(x => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
export async function limited(db, request, action, max){
  const hour = Math.floor(Date.now() / 3600000);
  const key = await sha(`${action}:${rete(request.headers.get("CF-Connecting-IP"))}:${hour}`);
  // già oltre il limite: si risponde senza scrivere niente nel database
  const gia = await db.prepare("SELECT n FROM hits WHERE key = ?").bind(key).first();
  if((gia?.n || 0) > max) return true;
  const row = await db.prepare("INSERT INTO hits(key, n, hour) VALUES(?, 1, ?) ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n")
    .bind(key, hour).first();
  // pulizia sempre, non a caso (check legale 10/12): impronte IP più vecchie di un'ora, commenti più vecchi di 12 mesi
  await db.batch([
    db.prepare("DELETE FROM hits WHERE hour < ?").bind(hour - 1),
    db.prepare("DELETE FROM commenti WHERE creato < ?").bind(Math.floor(Date.now() / 1000) - SCADENZA_COMMENTI),
    db.prepare("DELETE FROM ascolti WHERE ultimo < ?").bind(Math.floor(Date.now() / 1000) - SCADENZA_COMMENTI),
  ]);
  return (row?.n || 0) > max;
}

// ---- link corti (19/12) ----
export const CORTI = "https://inplaceapp.pages.dev";
export const SITO = "https://femaal9.github.io/inplace/";
export const APP_STORE = "https://apps.apple.com/app/id6847858006";
export const C_RE = /^[A-Za-z0-9]{7}$/;
export const A_RE = /^[A-Za-z0-9_-]{8,4000}$/;
// a (base64url di deflate-raw di {"m": scheda}) → indirizzo diretto della scheda su Dropbox, o null
export async function schedaDi(a){
  try{
    const bin = Uint8Array.from(atob(a.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const testo = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    const m = String(JSON.parse(testo).m || "");
    return soloDropbox(m) ? m : null;
  }catch{ return null; }
}
export const soloDropbox = u => { try{ const x = new URL(u); return x.protocol === "https:" && x.hostname === "dl.dropboxusercontent.com"; }catch{ return false; } };
// la versione v sta davvero nella scheda del link k? Serve solo quando un link ha già tantissime righe (vedi ascolto.js)
export async function nellaScheda(db, k, v){
  const r = await db.prepare("SELECT a FROM corti WHERE k = ?").bind(k).first(), m = r && await schedaDi(r.a);
  if(!m) return false;
  try{
    const x = await fetch(m, {cf: {cacheTtl: 60, cacheEverything: true}});
    const d = x.ok ? await x.json() : null;
    return !!d && Array.isArray(d.b) && d.b.some(b => Array.isArray(b) && b[9] === v);
  }catch{ return false; }
}
export function codice(){
  const az = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(7));
  return Array.from(b, x => az[x % az.length]).join("");
}
