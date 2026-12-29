// Bounces: tutto sta nel Dropbox di chi usa l'app, nella cartella Applicazioni/<app> che Dropbox crea al primo collegamento
// (l'app vede solo quella). Audio in /<Progetto>/<Brano>/V1.wav, dati (titoli, versioni, BPM, note, commenti) in
// /.bounces/libreria.json. Nessun server: accesso OAuth PKCE nel browser, il refresh token resta nel dispositivo.
// Questo file fa le veci del server di Inediti (stesse rotte /api/...), così app.js è quasi lo stesso.
'use strict'
const DROPBOX_CHIAVE = 'n4cc976oiv2lwlt'
const LIBRERIA = '/.bounces/libreria.json'
const RITORNO = location.origin + location.pathname
// i link d'ascolto puntano sempre al sito (15/12, per l'app iOS): dentro l'app l'indirizzo è capacitor://localhost e chi riceve
// il link non saprebbe aprirlo. Sul sito, in locale per le prove, resta l'indirizzo della pagina
const SITO = 'https://femaal9.github.io/inplace/'
const BASE_LINK = /^https?:$/.test(location.protocol) ? RITORNO : SITO
// dentro l'app per iPhone (15/12): Dropbox si collega col foglio di sistema e torna con lo schema degli SDK Dropbox (InPlaceApp.swift)
const IN_APP = /InPlaceApp\//.test(navigator.userAgent) && !!window.webkit?.messageHandlers?.inplace
const RITORNO_DBX = IN_APP ? 'db-n4cc976oiv2lwlt://2/token' : RITORNO
const allApp = m => { try { window.webkit.messageHandlers.inplace.postMessage(m) } catch {} }
// server dei commenti di chi ascolta da un link (Cloudflare, 20/11). Vuoto = commenti degli artisti spenti
const COMMENTI_API = 'https://bounces-3qh.pages.dev/api/'
// link corti (19/12): stesso codice e stesso database del server dei commenti, all'indirizzo dei link (server/carica.sh)
const CORTI_API = 'https://inplaceapp.pages.dev/api/'

const memo = {
  get: k => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} },
}
function b64url(buf) {
  const b = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
// Dropbox vuole l'argomento nell'intestazione HTTP: niente caratteri fuori ASCII (accenti dei titoli)
const argomento = o => JSON.stringify(o).replace(/[\u007f-￿]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))
const cacheLink = new Map(), attesaLink = new Set()

async function errore(r) {
  const t = await r.text()
  let j
  try { j = JSON.parse(t) } catch { j = { error_summary: t } }
  const e = new Error(j.error_summary || r.statusText)
  e.dbx = j
  e.stato = r.status
  return e
}

const Dbx = {
  token: null, scade: 0,
  collegato: () => !!memo.get('bounces-refresh'),

  async entra() {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)))
    sessionStorage.setItem('bounces-verifier', verifier)
    const sfida = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))
    const url = 'https://www.dropbox.com/oauth2/authorize?' + new URLSearchParams({
      client_id: DROPBOX_CHIAVE, response_type: 'code', code_challenge: sfida, code_challenge_method: 'S256',
      token_access_type: 'offline', redirect_uri: RITORNO_DBX,
    })
    if (IN_APP) allApp({ tipo: 'dropbox', url })
    else location.href = url
  },

  // al rientro da Dropbox l'indirizzo ha ?code=...: si scambia col token e si pulisce l'indirizzo
  async ritorno() {
    const q = new URLSearchParams(location.search)
    if (!q.has('code') && !q.has('error')) return false
    history.replaceState(null, '', RITORNO + location.hash)
    if (q.has('error')) throw new Error('Collegamento a Dropbox annullato')
    const r = await fetch('https://api.dropboxapi.com/oauth2/token', {
      method: 'POST',
      body: new URLSearchParams({ code: q.get('code'), grant_type: 'authorization_code', client_id: DROPBOX_CHIAVE,
        code_verifier: sessionStorage.getItem('bounces-verifier') || '', redirect_uri: RITORNO_DBX }),
    })
    const j = await r.json()
    if (!r.ok) throw new Error(j.error_description || 'Collegamento a Dropbox non riuscito')
    memo.set('bounces-refresh', j.refresh_token)
    this.token = j.access_token
    this.scade = Date.now() + (j.expires_in - 60) * 1000
    return true
  },

  async esci() {
    try { await Promise.race([this.rpc('auth/token/revoke'), new Promise(ok => setTimeout(ok, 5000))]) } catch {}
    memo.set('bounces-refresh', null)
    memo.set('bounces-nome', null)
    this.token = null
  },

  async tokenValido() {
    if (this.token && Date.now() < this.scade) return this.token
    const refresh = memo.get('bounces-refresh')
    if (!refresh) throw new Error('Non sei collegato a Dropbox')
    const r = await fetch('https://api.dropboxapi.com/oauth2/token', {
      method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh, client_id: DROPBOX_CHIAVE }),
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) {
      if (r.status === 400 || r.status === 401) memo.set('bounces-refresh', null)
      throw Object.assign(new Error('Accesso a Dropbox scaduto: ricollegalo'), { stato: r.status })
    }
    this.token = j.access_token
    this.scade = Date.now() + (j.expires_in - 60) * 1000
    return this.token
  },

  async rpc(ep, args) {
    const r = await fetch('https://api.dropboxapi.com/2/' + ep, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + await this.tokenValido(), 'Content-Type': 'application/json' },
      body: args === undefined ? 'null' : JSON.stringify(args),
    })
    if (!r.ok) throw await errore(r)
    return r.json()
  },

  async contenuto(ep, args, corpo) {
    const h = { Authorization: 'Bearer ' + await this.tokenValido(), 'Dropbox-API-Arg': argomento(args) }
    if (corpo !== undefined) h['Content-Type'] = 'application/octet-stream'
    const r = await fetch('https://content.dropboxapi.com/2/' + ep, { method: 'POST', headers: h, body: corpo })
    if (!r.ok) throw await errore(r)
    return r
  },

  // a pezzi da 8 MB: niente limiti di dimensione e la barra di avanzamento si muove
  async carica(path, blob, { modo = 'add', rev = null, autorename = true, progresso } = {}) {
    const PEZZO = 8 * 1024 * 1024
    const commit = { path, mode: modo === 'update' ? { '.tag': 'update', update: rev } : modo, autorename, mute: true }
    if (blob.size <= PEZZO) {
      const r = await this.contenuto('files/upload', commit, blob)
      progresso && progresso(1)
      return r.json()
    }
    const s = await (await this.contenuto('files/upload_session/start', { close: false }, blob.slice(0, PEZZO))).json()
    let off = PEZZO
    progresso && progresso(off / blob.size)
    while (blob.size - off > PEZZO) {
      await this.contenuto('files/upload_session/append_v2', { cursor: { session_id: s.session_id, offset: off }, close: false }, blob.slice(off, off + PEZZO))
      off += PEZZO
      progresso && progresso(off / blob.size)
    }
    const r = await this.contenuto('files/upload_session/finish', { cursor: { session_id: s.session_id, offset: off }, commit }, blob.slice(off))
    progresso && progresso(1)
    return r.json()
  },

  scarica(path) { return this.contenuto('files/download', { path }) },

  // link temporaneo (4 ore) per <audio> e copertine
  async link(path) {
    const c = cacheLink.get(path)
    if (c && c.scade > Date.now()) return c.url
    const j = await this.rpc('files/get_temporary_link', { path })
    cacheLink.set(path, { url: j.link, scade: Date.now() + 3.5 * 3600e3 })
    return j.link
  },
  // link scaduto o rifiutato da Dropbox: al prossimo giro se ne chiede uno nuovo
  scordaLink(path) { cacheLink.delete(path) },
  // per disegnare subito: se il link non c'è ancora lo chiede e richiama poi()
  linkSubito(path, poi) {
    const c = cacheLink.get(path)
    if (c && c.scade > Date.now()) return c.url
    if (!attesaLink.has(path)) {
      attesaLink.add(path)
      this.link(path).then(() => poi && poi(), () => {}).finally(() => attesaLink.delete(path))
    }
    return null
  },

  async sposta(da, a) {
    return (await this.rpc('files/move_v2', { from_path: da, to_path: a, autorename: true })).metadata
  },
  // niente cestino: quello che si elimina dall'app è eliminato
  async elimina(path) {
    try { await this.eliminaCerto(path) } catch (e) { console.warn('elimina', path, e) }
  },
  // come elimina, ma se non riesce lo dice (già sparito = riuscito)
  async eliminaCerto(path) {
    if (!path) return
    try { await this.rpc('files/delete_v2', { path }) } catch (e) { if (e.stato !== 409 || !/not_found/.test(e.message)) throw e }
  },

  // link pubblico (chi ce l'ha ascolta): {url} è quello di Dropbox (serve per revocarlo), {diretto} va dritto al file
  async linkPubblico(path) {
    let url
    try { url = (await this.rpc('sharing/create_shared_link_with_settings', { path })).url }
    catch (e) {
      if (e.dbx?.error?.['.tag'] !== 'shared_link_already_exists') throw e
      url = e.dbx.error.shared_link_already_exists?.metadata?.url
        || (await this.rpc('sharing/list_shared_links', { path, direct_only: true })).links[0]?.url
      if (!url) throw e
    }
    return { url, diretto: diretto(url) }
  },
  async revoca(url) {
    if (!url) return
    // 29/12, sicurezza: se la revoca non riesce si deve sapere (prima l'errore si perdeva e il link restava attivo)
    for (let i = 0; ; i++) {
      try { await this.rpc('sharing/revoke_shared_link', { url }); return }
      catch (e) {
        if (/^shared_link_not_found/.test(e.dbx?.error?.['.tag'] || e.message)) return  // già spento
        if (i >= 2 || !(e.stato === 429 || e.stato >= 500)) throw e
        await new Promise(ok => setTimeout(ok, Math.min(10, e.dbx?.error?.retry_after || i + 1) * 1000))
      }
    }
  },

  account() { return this.rpc('users/get_current_account') },
  spazio() { return this.rpc('users/get_space_usage') },
}

// --- nomi delle cartelle: leggibili, come li vedi su Dropbox ---
const pulisci = s => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 100) || 'Senza titolo'
const cartellaProgetto = titolo => '/' + pulisci(titolo)
// "L'ENNESIMA CANZONE - Lea Gavino (Calderoni, Milita)" → cartella "L'ENNESIMA CANZONE"
const cartellaBrano = (titoloProgetto, titoloBrano) =>
  `${cartellaProgetto(titoloProgetto)}/${pulisci(String(titoloBrano || '').replace(/\s*\([^()]*\)\s*$/, '').split(/\s+-\s*/)[0])}`

// --- AIFF → WAV (stessi campioni, nessuna perdita): Chrome non legge gli AIFF, e da Logic escono spesso così ---
function aiffInWav(buf) {
  const d = new DataView(buf)
  const id = o => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3))
  if (d.byteLength < 12 || id(0) !== 'FORM' || !['AIFF', 'AIFC'].includes(id(8))) return null
  let ch, bits, sr, comp = 'NONE', inizio, quanti
  for (let o = 12; o + 8 <= d.byteLength;) {
    const nome = id(o), n = d.getUint32(o + 4)
    if (nome === 'COMM') {
      ch = d.getUint16(o + 8)
      bits = d.getUint16(o + 14)
      const esp = d.getUint16(o + 16) & 0x7fff, alto = d.getUint32(o + 18), basso = d.getUint32(o + 22)
      sr = Math.round((alto * 2 ** 32 + basso) * 2 ** (esp - 16383 - 63))
      if (id(8) === 'AIFC') comp = id(o + 26)
    } else if (nome === 'SSND') {
      const scarto = d.getUint32(o + 8)
      inizio = o + 16 + scarto
      quanti = Math.min(n - 8 - scarto, d.byteLength - inizio)
    }
    o += 8 + n + (n & 1)
  }
  const virgola = /^fl32$/i.test(comp)
  if (!ch || !quanti || !sr || bits < 16 || !['NONE', 'sowt', 'fl32', 'FL32'].includes(comp)) return null
  const byte = bits / 8
  const out = new ArrayBuffer(44 + quanti), w = new DataView(out), b = new Uint8Array(out)
  const scrivi = (o, s) => { for (let i = 0; i < 4; i++) w.setUint8(o + i, s.charCodeAt(i)) }
  scrivi(0, 'RIFF'); w.setUint32(4, 36 + quanti, true); scrivi(8, 'WAVE')
  scrivi(12, 'fmt '); w.setUint32(16, 16, true); w.setUint16(20, virgola ? 3 : 1, true); w.setUint16(22, ch, true)
  w.setUint32(24, sr, true); w.setUint32(28, sr * ch * byte, true); w.setUint16(32, ch * byte, true); w.setUint16(34, bits, true)
  scrivi(36, 'data'); w.setUint32(40, quanti, true)
  const src = new Uint8Array(buf, inizio, quanti)
  if (comp === 'sowt') b.set(src, 44)  // già little-endian
  else for (let i = 0; i + byte <= quanti; i += byte) for (let k = 0; k < byte; k++) b[44 + i + k] = src[i + byte - 1 - k]
  return new Blob([out], { type: 'audio/wav' })
}
async function preparaAudio(file) {
  if (/\.(aiff?|aifc)$/i.test(file.name)) {
    const wav = aiffInWav(await file.arrayBuffer())
    if (wav) return { blob: wav, ext: 'wav' }
  }
  return { blob: file, ext: (file.name.match(/\.([^.]+)$/) || [, 'wav'])[1].toLowerCase() }
}

// --- la libreria: un file JSON su Dropbox ---
let ultimoId = 0
const nuovoId = () => (ultimoId = Math.max(ultimoId + 1, Date.now() * 1000 + Math.floor(Math.random() * 1000)))
const adesso = () => Date.now() / 1000

const Archivio = {
  lib: null, rev: null, pendenti: [], salvando: null, timer: null,
  vuota: () => ({ formato: 1, progetti: [], cartelle: [], brani: [], versioni: [], commenti: [] }),

  // senza rete (o con la rete che non risponde in 10 s, in macchina) si apre la copia salvata su questo dispositivo:
  // si ascoltano i brani scaricati per l'offline, e le modifiche partono quando torna la rete (09/11, Matteo)
  senzaRete: false,
  async apri() {
    try {
      const leggi = (async () => {
        const r = await Dbx.scarica(LIBRERIA)
        const meta = JSON.parse(r.headers.get('Dropbox-API-Result') || '{}')
        return { lib: await r.json(), rev: meta.rev || (await Dbx.rpc('files/get_metadata', { path: LIBRERIA })).rev }
      })()
      let ris = await Promise.race([leggi, new Promise(ok => setTimeout(ok, 10000))])
      if (!ris && !(await Off.libLocale())) ris = await leggi  // nessuna copia: si aspetta la rete
      if (!ris) throw new Error('rete lenta')
      this.lib = ris.lib
      this.rev = ris.rev
      this.senzaRete = false
      Off.salvaLib(this.lib, this.rev)
    } catch (e) {
      if (e.stato === 409 && /not_found/.test(e.message)) { this.lib = this.vuota(); this.rev = null; this.senzaRete = false }
      else {
        if (e.stato) throw e  // errore vero di Dropbox, non di rete
        const copia = await Off.libLocale()
        if (!copia) throw new Error('Senza rete: collegati una volta per avere la libreria anche offline')
        this.lib = copia.lib
        this.rev = copia.rev
        this.senzaRete = true
      }
    }
    const v = this.vuota()
    for (const k of Object.keys(v)) if (!(k in this.lib)) this.lib[k] = v[k]
  },

  // tornata la rete: libreria nuova da Dropbox, e sopra le modifiche fatte offline
  async riconnetti() {
    if (!this.senzaRete || this.salvando) return false
    const ops = this.pendenti.slice()
    try { await this.apri() } catch { return false }
    if (this.senzaRete) return false
    for (const op of ops) op(this.lib)
    if (ops.length) this.salva()
    return true
  },

  // ogni modifica è una funzione sulla libreria: se un altro dispositivo ha salvato nel frattempo, la si riapplica sulla sua versione
  // schede = false per i cambi che chi ascolta da un link non vede (ordine della libreria, ultimi ascolti)
  cambia(op, schede = true) {
    op(this.lib)
    this.pendenti.push(op)
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.salva(), 500)
    if (!schede) return
    // i progetti condivisi aggiornano la loro scheda: chi ha il link sente le versioni nuove senza un link nuovo
    clearTimeout(this.timerSchede)
    this.timerSchede = setTimeout(() => aggiornaSchede().then(pulisciLink), 2500)
  },

  async salva() {
    if (this.salvando) { this.ancora = true; return }
    if (!this.pendenti.length) return
    this.salvando = (async () => {
      for (let tentativo = 0; tentativo < 5; tentativo++) {
        const n = this.pendenti.length
        const corpo = new Blob([JSON.stringify(this.lib)], { type: 'application/json' })
        try {
          const m = await Dbx.carica(LIBRERIA, corpo, this.rev ? { modo: 'update', rev: this.rev, autorename: false } : { modo: 'add', autorename: false })
          this.rev = m.rev
          this.pendenti.splice(0, n)
          Off.salvaLib(this.lib, this.rev)
          return
        } catch (e) {
          // senza rete le modifiche restano in attesa e si riprova ogni 20 s
          if (!e.stato) { this.senzaRete = true; clearTimeout(this.timer); this.timer = setTimeout(() => this.salva(), 20000); return }
          if (e.stato !== 409 || !/conflict/.test(e.message)) throw e
          await this.apri()
          for (const op of this.pendenti) op(this.lib)
        }
      }
      throw new Error('Non riesco a salvare su Dropbox: riprova')
    })()
    try { await this.salvando }
    catch (e) { typeof sbaglio === 'function' ? sbaglio(e) : console.error(e) }
    finally {
      this.salvando = null
      if (this.ancora) { this.ancora = false; this.salva() }
    }
  },

  // tornando sull'app: se un altro dispositivo ha cambiato qualcosa, si ricarica
  async cambiataAltrove() {
    if (this.senzaRete) return this.riconnetti()
    if (!this.lib || this.pendenti.length || this.salvando) return false
    try {
      const m = await Dbx.rpc('files/get_metadata', { path: LIBRERIA })
      if (m.rev === this.rev) return false
    } catch { return false }
    await this.apri()
    return true
  },

  percorso(vid) { return this.lib.versioni.find(v => v.id === vid)?.path || null },
}

// --- le rotte del vecchio server, fatte qui ---
const L = () => Archivio.lib
const trova = (tab, id) => {
  const x = L()[tab].find(r => r.id === id)
  if (!x) throw Object.assign(new Error('Non trovato'), { stato: 404 })
  return x
}
const tocca = (l, pid) => { const p = l.progetti.find(x => x.id === pid); if (p) p.modificato = adesso() }
const vuotoNull = v => (v === '' ? null : v)
function commentiDi(vid) {
  return L().commenti.filter(m => m.versione_id === vid)
    .sort((a, b) => (a.secondi == null) - (b.secondi == null) || (a.secondi || 0) - (b.secondi || 0) || a.creato - b.creato)
}
function contaPer(righe, campo) {
  const m = new Map()
  for (const r of righe) m.set(r[campo], (m.get(r[campo]) || 0) + 1)
  return m
}

function vistaLibreria() {
  const l = L(), perV = new Map(l.versioni.map(v => [v.id, v]))
  const nver = contaPer(l.versioni, 'brano_id'), ncom = contaPer(l.commenti, 'versione_id'), ultima = new Map()
  for (const v of l.versioni) ultima.set(v.brano_id, Math.max(ultima.get(v.brano_id) || 0, v.creato || 0))
  const brani = l.brani.map(b => {
    const v = perV.get(b.versione_attiva) || {}
    return { id: b.id, progetto_id: b.progetto_id, titolo: b.titolo, artista: b.artista || '', ordine: b.ordine, creato: b.creato, preferito: b.preferito ? 1 : 0,
      preferito_il: b.preferito_il, versione_id: v.id, etichetta: v.etichetta, stato: v.stato || null, bpm: v.bpm, bpm_auto: v.bpm_auto, tonalita: v.tonalita,
      tonalita_auto: v.tonalita_auto, durata: v.durata, audio: v.path ? 1 : 0, nver: nver.get(b.id) || 0, ncom: ncom.get(v.id) || 0,
      ascolti: b.ascolti || 0, ascoltato: b.ascoltato || 0, aggiornato: ultima.get(b.id) || b.creato || 0, produttore: b.produttore || '', crediti: b.crediti || null }
  }).sort((a, b) => a.progetto_id - b.progetto_id || a.ordine - b.ordine || a.id - b.id)
  const progetti = l.progetti.map(p => {
    const bs = brani.filter(b => b.progetto_id === p.id)
    return { ...p, n_brani: bs.length, durata: bs.reduce((s, b) => s + (b.durata || 0), 0), senza_audio: bs.filter(b => !b.audio).length }
  }).sort((a, b) => b.modificato - a.modificato)
  const cartelle = l.cartelle.map(c => ({ ...c, n: l.progetti.filter(p => p.cartella_id === c.id).length }))
    .sort((a, b) => a.titolo.localeCompare(b.titolo, 'it', { sensitivity: 'base' }))
  // condivisi con me (12/12): link d'ascolto di altri produttori salvati qui; si apre la scheda, sempre aggiornata
  const condivisi = (Array.isArray(l.condivisi) ? l.condivisi : []).filter(c => c && CHIAVE_OK.test(c.k || ''))
  // Home (15/12): i commenti degli artisti (dai link d'ascolto) non ancora letti, degli ultimi 60 giorni
  const perB = new Map(l.brani.map(b => [b.id, b])), limite = adesso() - 60 * 864e2
  const commenti_nuovi = l.commenti.filter(m => m.ospite && !m.letto && (m.creato || 0) > limite).map(m => {
    const v = perV.get(m.versione_id), b = v && perB.get(v.brano_id)
    return b ? { id: m.id, brano_id: b.id, versione_id: m.versione_id, etichetta: v.etichetta, secondi: m.secondi, testo: m.testo, autore: m.autore || '', creato: m.creato } : null
  }).filter(Boolean).sort((a, b) => b.creato - a.creato)
  return { progetti, cartelle, brani, condivisi, commenti_nuovi, foto_autori: { ...(l.foto_autori || {}) },
    autori_condivisi: Object.fromEntries(Object.entries(l.autori_condivisi || {}).map(([k, c]) => [k, { url: !!c.url }])), ordine: l.ordine_libreria || 'ascoltati' }
}

function vistaProgetto(pid) {
  const l = L(), p = trova('progetti', pid)
  const brani = l.brani.filter(b => b.progetto_id === pid).sort(ordinePer(p)).map(b => ({
    ...b,
    versioni: l.versioni.filter(v => v.brano_id === b.id).sort((x, y) => x.creato - y.creato || x.id - y.id)
      .map(v => ({ ...v, audio: !!v.path, commenti: commentiDi(v.id) })),
  }))
  return { ...p, brani }
}

// rinominare un progetto o un brano sposta anche la sua cartella su Dropbox, e i percorsi salvati la seguono
async function rinominaCartella(da, a) {
  if (da.toLowerCase() === a.toLowerCase()) return
  const usata = L().versioni.some(v => v.path && v.path.toLowerCase().startsWith(da.toLowerCase() + '/'))
    || L().progetti.some(p => p.cover && p.cover.toLowerCase().startsWith(da.toLowerCase() + '/'))
  if (!usata) return
  let nuovo
  try { nuovo = (await Dbx.sposta(da, a)).path_display } catch (e) { console.warn('rinomina cartella', e); return }
  const sost = p => p && p.toLowerCase().startsWith(da.toLowerCase() + '/') ? nuovo + p.slice(da.length) : p
  Archivio.cambia(l => {
    for (const v of l.versioni) { const n = sost(v.path); if (n !== v.path) { v.path = n; v.link = null } }  // il link si richiede al prossimo aggiornamento della scheda
    for (const p of l.progetti) p.cover = sost(p.cover)
  })
}

// link pubblici di versioni e copertina del progetto (per spegnerli quando la condivisione finisce)
// 29/12: dalla libreria si tolgono solo i link davvero spenti; se qualcuno non riesce, si prova con gli altri e poi si dà l'errore
async function revocaLinkVersioni(vids) {
  const spenti = new Set()
  let errore = null
  for (const v of L().versioni.filter(x => vids.has(x.id))) for (const url of [v.link_url, v.link_l_url]) if (url) {
    try { await Dbx.revoca(url); spenti.add(url) } catch (e) { errore ||= e; console.warn('revoca', e) }
  }
  if (spenti.size) Archivio.cambia(l => {
    for (const v of l.versioni) {
      if (spenti.has(v.link_url)) v.link = v.link_url = null
      if (spenti.has(v.link_l_url)) v.link_l = v.link_l_url = null
    }
  }, false)
  if (errore) throw errore
}
// eliminato un progetto, su Dropbox restava la sua cartella vuota (29/12, Matteo). Si toglie solo se dentro non c'è nessun file,
// nemmeno nelle sottocartelle: un file messo lì a mano la fa restare. Se qualcosa non riesce la cartella resta, e basta
async function togliCartelleVuote(percorsi) {
  const cartelle = new Set(percorsi.filter(Boolean).map(x => '/' + x.split('/')[1]))
  for (const path of cartelle) {
    if (path.length < 2 || path.toLowerCase() === '/.bounces') continue
    try {
      const r = await Dbx.rpc('files/list_folder', { path, recursive: true })
      if (!r.has_more && Array.isArray(r.entries) && r.entries.every(e => e['.tag'] === 'folder')) await Dbx.eliminaCerto(path)
    } catch (e) { if (!/not_found/.test(e.message)) console.warn('cartella vuota', path, e) }
  }
}
// il file di una versione che si elimina: senza file il link non funziona più, quindi basta che riesca una delle due cose
async function eliminaFile(v) {
  let acceso = false
  for (const url of [v.link_url, v.link_l_url]) if (url) { try { await Dbx.revoca(url) } catch { acceso = true } }
  if (acceso) await Dbx.eliminaCerto(v.path)
  else await Dbx.elimina(v.path)
  await Dbx.elimina(v.leggero)
}

const ROTTE = {
  'GET libreria': () => vistaLibreria(),
  // ordine della libreria (25/10, Matteo): 'ascoltati', 'alfabetico' o 'personale' (trascinando). Uguale su Mac e telefono
  'PATCH libreria': (_, d) => Archivio.cambia(l => { if (d.ordine) l.ordine_libreria = d.ordine }, false),
  'POST libreria/ordine': (_, d) => Archivio.cambia(l => {
    d.ids.forEach((id, i) => { const p = l.progetti.find(x => x.id === id); if (p) p.posizione = i })
    l.ordine_libreria = 'personale'
  }, false),
  'POST progetti/:id/ascoltato': n => Archivio.cambia(l => { const p = l.progetti.find(x => x.id === n); if (p) p.ascoltato = adesso() }, false),
  // riproduzioni (15/12, Matteo): un brano conta dopo 10 s ascoltati davvero; numero e ultima volta stanno sul brano
  'POST brani/:id/ascoltato': n => Archivio.cambia(l => {
    const b = l.brani.find(x => x.id === n)
    if (!b) return
    b.ascolti = (b.ascolti || 0) + 1
    b.ascoltato = adesso()
    const p = l.progetti.find(x => x.id === b.progetto_id)
    if (p) p.ascoltato = b.ascoltato
  }, false),
  // commenti degli artisti letti (aprendo il brano o da "Segna come letti" nella Home)
  'POST commenti/letti': (_, d) => Archivio.cambia(l => { const ids = new Set(d.ids || []); for (const m of l.commenti) if (ids.has(m.id)) m.letto = true }, false),

  'POST progetti': (_, d) => {
    const id = nuovoId(), ora = adesso(), sfondo = 1 + Math.floor(Math.random() * 10)
    Archivio.cambia(l => l.progetti.push({ id, titolo: d.titolo || tr('Nuovo progetto'), artista: d.artista || '', nota: '', cover: null,
      sfondo, fissato: 0, cartella_id: d.cartella_id || null, creato: ora, modificato: ora }))
    return { id }
  },
  'GET progetti/:id': n => vistaProgetto(n),
  'PATCH progetti/:id': async (n, d) => {
    const p = trova('progetti', n)
    if (d.titolo && d.titolo.trim() && d.titolo !== p.titolo) await rinominaCartella(cartellaProgetto(p.titolo), cartellaProgetto(d.titolo))
    Archivio.cambia(l => {
      const x = l.progetti.find(y => y.id === n)
      if (!x) return
      for (const k of ['titolo', 'artista', 'nota', 'fissato', 'cartella_id', 'sfondo', 'ordine_manuale', 'ordine_brani', 'scaricabile']) if (k in d) x[k] = d[k]
      x.modificato = adesso()
    })
  },
  'DELETE progetti/:id': async n => {
    const l = L(), p = trova('progetti', n)
    const bids = new Set(l.brani.filter(b => b.progetto_id === n).map(b => b.id))
    const vids = new Set(l.versioni.filter(v => bids.has(v.brano_id)).map(v => v.id))
    const percorsi = l.versioni.filter(v => vids.has(v.id)).map(v => v.path)
    if (p.condivisione) await revocaCondivisione(n)
    for (const v of l.versioni) if (vids.has(v.id)) await eliminaFile(v)
    await Dbx.elimina(p.cover)
    Archivio.cambia(l => {
      l.commenti = l.commenti.filter(m => !vids.has(m.versione_id))
      l.versioni = l.versioni.filter(v => !vids.has(v.id))
      l.brani = l.brani.filter(b => !bids.has(b.id))
      l.progetti = l.progetti.filter(x => x.id !== n)
    })
    await togliCartelleVuote([cartellaProgetto(p.titolo), p.cover, ...percorsi])
  },
  'DELETE progetti/:id/cover': async n => {
    await Dbx.elimina(trova('progetti', n).cover)
    Archivio.cambia(l => { const p = l.progetti.find(x => x.id === n); if (p) { p.cover = null; p.modificato = adesso() } })
  },
  'POST progetti/:id/ordine': (n, d) => {
    const ids = d.ids || []
    Archivio.cambia(l => {
      ids.forEach((bid, i) => { const b = l.brani.find(x => x.id === bid && x.progetto_id === n); if (b) b.ordine = i })
      const p = l.progetti.find(x => x.id === n)
      if (p) { p.ordine_manuale = 1; p.ordine_brani = 'personale' }
      tocca(l, n)
    })
  },

  'PATCH brani/:id': async (n, d) => {
    const b = trova('brani', n), p = trova('progetti', b.progetto_id)
    // rinominare o spostare in un altro progetto ("Sposta in", se il nome è stato letto male) sposta anche la cartella su Dropbox
    const nuovoP = d.progetto_id && d.progetto_id !== b.progetto_id ? trova('progetti', d.progetto_id) : p
    if (d.titolo && d.titolo.trim()) d = { ...d, titolo: maiuscoloTitolo(d.titolo) }
    const nuovoT = d.titolo && d.titolo.trim() ? d.titolo : b.titolo
    if (nuovoP !== p || nuovoT !== b.titolo) await rinominaCartella(cartellaBrano(p.titolo, b.titolo), cartellaBrano(nuovoP.titolo, nuovoT))
    const quando = adesso()
    Archivio.cambia(l => {
      const x = l.brani.find(y => y.id === n)
      if (!x) return
      if ('preferito' in d) { x.preferito = d.preferito ? 1 : 0; x.preferito_il = d.preferito ? quando : null }
      for (const k of ['titolo', 'artista', 'produttore', 'crediti', 'nota', 'versione_attiva']) if (k in d) x[k] = d[k]
      if (nuovoP !== p) {
        // l'artista segue lo spostamento, se era quello del vecchio progetto (o mancava); se l'aveva scritto Matteo, resta
        if (!('artista' in d) && (!x.artista || chiaveNome(x.artista) === chiaveNome(artistaDi(p)))) x.artista = artistaDi(nuovoP)
        tocca(l, x.progetto_id)
        x.progetto_id = nuovoP.id
        x.ordine = Math.max(-1, ...l.brani.filter(y => y.progetto_id === nuovoP.id && y.id !== n).map(y => y.ordine)) + 1
      }
      if (Object.keys(d).some(k => k !== 'preferito')) tocca(l, x.progetto_id)  // il cuore non conta come modifica
    })
  },
  'DELETE brani/:id': async n => {
    const b = trova('brani', n)
    const vs = L().versioni.filter(v => v.brano_id === n)
    const vids = new Set(vs.map(v => v.id))
    for (const v of vs) await eliminaFile(v)
    Archivio.cambia(l => {
      l.commenti = l.commenti.filter(m => !vids.has(m.versione_id))
      l.versioni = l.versioni.filter(v => v.brano_id !== n)
      l.brani = l.brani.filter(x => x.id !== n)
      tocca(l, b.progetto_id)
    })
  },

  'GET versioni/:id': n => { const v = trova('versioni', n); return { id: v.id, picchi: v.picchi, durata: v.durata, commenti: commentiDi(n) } },
  'PATCH versioni/:id': (n, d) => {
    const b = trova('brani', trova('versioni', n).brano_id)
    Archivio.cambia(l => {
      const v = l.versioni.find(x => x.id === n)
      if (!v) return
      for (const k of ['etichetta', 'stato', 'bpm', 'tonalita', 'bpm_auto', 'tonalita_auto', 'picchi', 'durata', 'analisi']) if (k in d) v[k] = vuotoNull(d[k])
      if (['etichetta', 'stato', 'bpm', 'tonalita'].some(k => k in d)) tocca(l, b.progetto_id)
    })
  },
  'DELETE versioni/:id': async n => {
    const v = trova('versioni', n), b = trova('brani', v.brano_id)
    const altre = L().versioni.filter(x => x.brano_id === b.id && x.id !== n).sort((x, y) => y.creato - x.creato)
    if (!altre.length) throw new Error("È l'unica versione: elimina il brano")
    await eliminaFile(v)
    Archivio.cambia(l => {
      l.commenti = l.commenti.filter(m => m.versione_id !== n)
      l.versioni = l.versioni.filter(x => x.id !== n)
      const x = l.brani.find(y => y.id === b.id)
      if (x && x.versione_attiva === n) x.versione_attiva = altre[0].id
      tocca(l, b.progetto_id)
    })
  },
  'POST versioni/:id/commenti': (n, d) => {
    const b = trova('brani', trova('versioni', n).brano_id)
    const testo = (d.testo || '').trim()
    if (!testo) throw new Error('Commento vuoto')
    const id = nuovoId(), creato = adesso()
    Archivio.cambia(l => { l.commenti.push({ id, versione_id: n, secondi: d.secondi ?? null, testo, creato }); tocca(l, b.progetto_id) })
    return { id }
  },
  // blocca chi ha scritto un commento dal link (15/12, regola 1.2 dell'App Store): via tutti i suoi commenti, qui e sul server,
  // e quelli nuovi col suo nome non entrano più
  'POST commenti/:id/blocca': n => {
    const m = L().commenti.find(x => x.id === n)
    if (!m || !m.ospite || !m.autore) return
    const chi = norm(m.autore), suoi = L().commenti.filter(x => x.ospite && norm(x.autore) === chi)
    for (const x of suoi) Ospiti.cancella(x).catch(() => {})
    const ids = new Set(suoi.map(x => x.id))
    Archivio.cambia(l => {
      l.commenti = l.commenti.filter(x => !ids.has(x.id))
      l.ospiti_bloccati = [...new Set([...(l.ospiti_bloccati || []), m.autore])]
    })
  },
  'DELETE commenti/:id': n => {
    const m = L().commenti.find(x => x.id === n)
    if (m && m.ospite) Ospiti.cancella(m).catch(() => {})
    Archivio.cambia(l => { l.commenti = l.commenti.filter(m => m.id !== n) })
  },

  'POST cartelle': (_, d) => {
    const id = nuovoId(), creato = adesso()
    Archivio.cambia(l => l.cartelle.push({ id, titolo: d.titolo || tr('Nuova cartella'), creato }))
    return { id }
  },
  'PATCH cartelle/:id': (n, d) => Archivio.cambia(l => { const c = l.cartelle.find(x => x.id === n); if (c && d.titolo) c.titolo = d.titolo }),
  'DELETE cartelle/:id': n => Archivio.cambia(l => {
    for (const p of l.progetti) if (p.cartella_id === n) p.cartella_id = null
    l.cartelle = l.cartelle.filter(c => c.id !== n)
  }),
}

async function api(metodo, url, dati = {}) {
  if (!Archivio.lib) await Archivio.apri()
  const m = url.match(/^\/api\/(\w+)(?:\/(-?\d+))?(?:\/(\w+))?/) || []
  let tab = m[1], id = m[2] ? +m[2] : null
  // righe delle versioni ("Brano a parte", 21/12): id = -id della versione. Valgono per il brano vero; eliminarne una
  // toglie solo quella versione (se è l'ultima, il brano)
  if (tab === 'brani' && id < 0) {
    const v = trova('versioni', -id)
    if (metodo === 'DELETE' && !m[3] && L().versioni.filter(x => x.brano_id === v.brano_id).length > 1) { tab = 'versioni'; id = v.id }
    else id = v.brano_id
  }
  if (dati && Array.isArray(dati.ids) && dati.ids.some(x => x < 0))
    dati = { ...dati, ids: [...new Set(dati.ids.map(x => x < 0 ? L().versioni.find(v => v.id === -x)?.brano_id : x).filter(Boolean))] }
  const f = ROTTE[`${metodo} ${tab}${id !== null ? '/:id' : ''}${m[3] ? '/' + m[3] : ''}`]
  if (!f) throw new Error('Rotta sconosciuta: ' + metodo + ' ' + url)
  return (await f(id, dati || {})) || { ok: true }
}

// --- caricamenti: il file va dritto nel Dropbox di chi carica ---
async function nuovoBranoDropbox(pid, file, progresso) {
  const p = trova('progetti', pid)
  const { blob, ext } = await preparaAudio(file)
  const titolo = file.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || 'Senza titolo'
  const m = await Dbx.carica(`${cartellaBrano(p.titolo, titolo)}/V1.${ext}`, blob, { progresso })
  const bid = nuovoId(), vid = nuovoId(), ora = adesso()
  Archivio.cambia(l => {
    const ordine = Math.max(-1, ...l.brani.filter(b => b.progetto_id === pid).map(b => b.ordine)) + 1
    l.brani.push({ id: bid, progetto_id: pid, titolo, ordine, versione_attiva: vid, nota: '', creato: ora, preferito: 0, preferito_il: null })
    l.versioni.push({ id: vid, brano_id: bid, etichetta: 'V1', path: m.path_display, nome_file: file.name, dimensione: blob.size, creato: ora })
    tocca(l, pid)
  })
  return { brano_id: bid, versione_id: vid, blob }
}

async function nuovaVersioneDropbox(bid, file, progresso, scheda = null) {
  const b = trova('brani', bid), p = trova('progetti', b.progetto_id)
  const { blob, ext } = await preparaAudio(file)
  const info = scheda || leggiNomeFile(file.name)  // "... MASTER V3": versione e stato dal nome, se ci sono; o dalla scheda di caricamento
  const etichetta = info.versione || 'V' + (L().versioni.filter(v => v.brano_id === bid).length + 1)
  const stato = info.stato
  const m = await Dbx.carica(`${cartellaBrano(p.titolo, b.titolo)}/${nomeVersione(etichetta, stato)}.${ext}`, blob, { progresso })
  const vid = nuovoId(), ora = adesso()
  Archivio.cambia(l => {
    l.versioni.push({ id: vid, brano_id: bid, etichetta, stato, path: m.path_display, nome_file: file.name, dimensione: blob.size, creato: ora })
    const x = l.brani.find(y => y.id === bid)
    if (x) x.versione_attiva = vid
    tocca(l, b.progetto_id)
  })
  return { brano_id: bid, versione_id: vid, blob }
}

// --- caricamento automatico dal nome del file (24/10): "Dhome - Fuggire da te MASTER V3.wav" →
// progetto Dhome (creato se manca), brano "Fuggire da te" (nuova versione se esiste già), stato MASTER, versione V3 ---
const STATI = ['demo', 'prod', 'rec', 'premix', 'mix', 'master']
const chiaveNome = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
// "L'ENNESIMA CANZONE - Lea Gavino (Calderoni, Milita)" e "Fuggire da te" → la parte che identifica il brano
const titoloBase = t => String(t || '').replace(/\s*\([^()]*\)\s*$/, '').split(/\s+[-–]\s*/)[0].trim()
// 24/10, Matteo: titoli sempre in MAIUSCOLO. Solo il titolo: "Fuggire da te (Milita, Rondine)" → "FUGGIRE DA TE (Milita, Rondine)"
function maiuscoloTitolo(t) {
  const m = String(t || '').trim().match(/^(.*?)(\s+[-–]\s.*?)?(\s*\([^()]*\))?$/)
  return m ? m[1].toLocaleUpperCase('it') + (m[2] || '') + (m[3] || '') : String(t || '').toLocaleUpperCase('it')
}
// brani in ordine alfabetico (24/10, Matteo), ovunque: progetto, autore, link d'ascolto
const perTitolo = (a, b) => titoloBase(a.titolo).localeCompare(titoloBase(b.titolo), 'it', { sensitivity: 'base', numeric: true }) || a.id - b.id
// ordine dei brani di un progetto (15/12, Matteo: menu a tendina "Ordina per"): p.ordine_brani. Trascinando si passa a 'personale'.
// I progetti di prima hanno solo ordine_manuale (1 = personale, se no alfabetico). Vale anche per la scheda del link d'ascolto
const modoOrdine = p => p && p.ordine_brani || (p && p.ordine_manuale ? 'personale' : 'alfabetico')
// agg(b): quando è arrivata la sua ultima versione; alfa: il confronto per titolo (in app.js quello sul nome già scomposto)
function confrontoBrani(modo, agg, alfa = perTitolo) {
  const t = (x, y) => alfa(x, y)
  return {
    personale: (a, b) => a.ordine - b.ordine || a.id - b.id,
    // recenti/vecchi (15/12, Matteo): conta l'ultima versione caricata, non quando è nato il brano. 'aggiornati' (vecchio nome) = recenti
    recenti: (a, b) => agg(b) - agg(a) || b.id - a.id,
    aggiornati: (a, b) => agg(b) - agg(a) || b.id - a.id,
    vecchi: (a, b) => agg(a) - agg(b) || a.id - b.id,
    ascoltati: (a, b) => (b.ascolti || 0) - (a.ascolti || 0) || t(a, b),
  }[modo] || t
}
function ordinePer(p) {
  const ultima = new Map()
  for (const v of L().versioni) ultima.set(v.brano_id, Math.max(ultima.get(v.brano_id) || 0, v.creato || 0))
  return confrontoBrani(modoOrdine(p), b => ultima.get(b.id) || b.creato || 0)
}
const nomeVersione = (etichetta, stato) => pulisci(etichetta + (stato ? ' ' + stato.toUpperCase() : ''))

function leggiNomeFile(nome, artistiNoti = []) {
  let s = nome.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()
  let versione = null, stato = null
  // in fondo, in qualsiasi ordine: "MASTER V3", "V3 MASTER", "mix v2", "(pre-mix)"
  for (let giro = 0; giro < 4; giro++) {
    let m = !versione && s.match(/[\s\-–(]*\bv\.?\s?(\d{1,3})\)?$/i)
    if (m) { versione = 'V' + +m[1]; s = s.slice(0, m.index).trim(); continue }
    m = !stato && s.match(/[\s\-–(]*\b(pre[\s-]?mix|demo|prod|rec|mix|master)\)?$/i)
    if (m) { stato = m[1].toLowerCase().replace(/[\s-]/g, ''); s = s.slice(0, m.index).trim(); continue }
    break
  }
  s = s.replace(/[\s\-–]+$/, '')
  // gli autori tra parentesi in fondo restano col titolo, chiunque sia l'artista: "PAZZA DI ME - Andrei (Milita, Rondine)"
  let autori = ''
  const par = s.match(/\s*(\([^()]*\))$/)
  if (par && s.slice(0, par.index).includes(' - ')) { autori = ' ' + par[1]; s = s.slice(0, par.index).trim() }
  let artista = '', titolo = s, artistaNoto = false
  const base = s + autori  // il nome senza versione e stato, prima di dividere artista e titolo (scheda di caricamento, 15/12)
  const parti = s.split(/\s+[-–]\s+/)
  if (parti.length >= 2) {
    // "Artista - Titolo" o "TITOLO - Artista" (il modo di Matteo, 24/10): decide chi è già noto, poi le maiuscole
    const primo = parti[0], ultimo = parti[parti.length - 1]
    const noto = x => artistiNoti.some(n => chiaveNome(n) === chiaveNome(x))
    const maiuscolo = x => /\p{Lu}/u.test(x) && x === x.toUpperCase()
    const inverso = noto(primo) !== noto(ultimo) ? noto(ultimo) : maiuscolo(parti.slice(0, -1).join(' - ')) && !maiuscolo(ultimo)
    if (inverso) { artista = ultimo; titolo = parti.slice(0, -1).join(' - ') }
    else { artista = primo; titolo = parti.slice(1).join(' - ') }
    artistaNoto = noto(artista)  // sicuro solo se è un artista che c'è già
  }
  return { artista, titolo: (titolo || s || 'Senza titolo') + autori, stato, versione, base, artistaNoto }
}

// l'artista di un progetto: il campo Artista, se no il nome del progetto (sotto il titolo dei brani smistati a mano)
const artistaDi = p => (p && (p.artista || p.titolo)) || ''

// credits (15/12): unisce due elenchi [{n, r, s}] senza perdere niente
function uniscoCrediti(a, b) {
  const out = (Array.isArray(a) ? a : []).map(c => ({ ...c, r: [...c.r] }))
  for (const c of b || []) {
    const x = out.find(y => chiaveNome(y.n) === chiaveNome(c.n))
    if (!x) out.push({ ...c, r: [...c.r] })
    else { for (const r of c.r) if (!x.r.includes(r)) x.r.push(r); if (c.s && !x.s) x.s = c.s }
  }
  return out
}

// pid: si sta caricando dentro un progetto (il file resta lì); artistaDefault: nome della cartella trascinata
// separati (19/11, amico di Matteo): un doppione non diventa una versione ma un brano a parte, distinto dal numero di V
// scheda (15/12): {titolo con gli autori tra parentesi, artista, stato, versione, produttore} scelti nella scheda di caricamento
async function caricaBounce(file, { pid = null, artistaDefault = '', progresso, separati = false, scheda = null } = {}) {
  const l = L()
  const noti = [...l.progetti.flatMap(p => [p.titolo, p.artista]), ...l.brani.map(b => b.artista)].filter(Boolean)
  const info = scheda || leggiNomeFile(file.name, noti)
  const artista = info.artista || (pid ? '' : artistaDefault)
  let p = pid ? trova('progetti', pid)
    : l.progetti.find(x => chiaveNome(x.titolo) === chiaveNome(artista || tr('Da smistare')) || (artista && chiaveNome(x.artista) === chiaveNome(artista)))
  let progettoNuovo = false
  if (!p) {
    const id = nuovoId(), ora = adesso(), titolo = artista || tr('Da smistare'), sfondo = 1 + Math.floor(Math.random() * 10)
    Archivio.cambia(lb => lb.progetti.push({ id, titolo, artista, nota: '', cover: null, sfondo, fissato: 0, cartella_id: null, creato: ora, modificato: ora }))
    p = trova('progetti', id)
    progettoNuovo = true
  }
  const uguali = L().brani.filter(x => x.progetto_id === p.id && chiaveNome(titoloBase(x.titolo)) === chiaveNome(titoloBase(info.titolo)))
  // coi doppioni separati si riusa solo un brano importato senza audio; se no se ne fa uno nuovo
  const vuoto = x => { const a = L().versioni.find(v => v.id === x.versione_attiva); return a && !a.path }
  const b = separati ? uguali.find(vuoto) : uguali[0]
  if (separati && !b && uguali.length && !info.versione) {  // senza V nel nome: il numero dopo l'ultimo doppione
    const n = uguali.map(x => +((L().versioni.find(v => v.id === x.versione_attiva)?.etichetta || '').match(/\d+/) || [1])[0])
    info.versione = 'V' + (Math.max(...n) + 1)
  }
  let ris
  if (b) {
    const attiva = L().versioni.find(v => v.id === b.versione_attiva)
    if (attiva && !attiva.path) {  // brano importato senza audio: il file è il suo
      ris = await collegaAudioDropbox(attiva.id, file, progresso)
      if (info.stato || info.versione) await api('PATCH', `/api/versioni/${attiva.id}`, { ...(info.stato && { stato: info.stato }), ...(info.versione && { etichetta: info.versione }) })
    } else ris = await nuovaVersioneDropbox(b.id, file, progresso, scheda)
    // una versione nuova non cancella i credits che il brano ha già: si aggiungono solo persone e ruoli nuovi
    if (scheda && (scheda.produttore || scheda.crediti?.length)) Archivio.cambia(lb => {
      const x = lb.brani.find(y => y.id === b.id)
      if (!x) return
      if (scheda.produttore && !x.produttore) x.produttore = scheda.produttore
      if (scheda.crediti?.length) x.crediti = uniscoCrediti(x.crediti, scheda.crediti)
    })
  } else {
    const { blob, ext } = await preparaAudio(file)
    const etichetta = info.versione || 'V1', stato = info.stato
    const m = await Dbx.carica(`${cartellaBrano(p.titolo, maiuscoloTitolo(info.titolo))}/${nomeVersione(etichetta, stato)}.${ext}`, blob, { progresso })
    const bid = nuovoId(), vid = nuovoId(), ora = adesso(), pidX = p.id
    Archivio.cambia(lb => {
      const ordine = Math.max(-1, ...lb.brani.filter(x => x.progetto_id === pidX).map(x => x.ordine)) + 1
      lb.brani.push({ id: bid, progetto_id: pidX, titolo: maiuscoloTitolo(info.titolo), artista: info.artista || artistaDi(p), ordine, versione_attiva: vid, nota: '', creato: ora, preferito: 0, preferito_il: null,
        ...(info.produttore ? { produttore: info.produttore } : {}), ...(info.crediti?.length ? { crediti: info.crediti } : {}) })
      lb.versioni.push({ id: vid, brano_id: bid, etichetta, stato, path: m.path_display, nome_file: file.name, dimensione: blob.size, creato: ora })
      tocca(lb, pidX)
    })
    ris = { brano_id: bid, versione_id: vid, blob }
  }
  return { ...ris, progetto_id: p.id, progetto: p.titolo, progettoNuovo, info }
}

// audio per una versione che non ce l'ha (brani importati rimasti senza file)
async function collegaAudioDropbox(vid, file, progresso) {
  const v = trova('versioni', vid), b = trova('brani', v.brano_id), p = trova('progetti', b.progetto_id)
  const { blob, ext } = await preparaAudio(file)
  const m = await Dbx.carica(`${cartellaBrano(p.titolo, b.titolo)}/${pulisci(v.etichetta || 'V1')}.${ext}`, blob, { progresso })
  // il file vecchio non si riesce a togliere: si annulla anche quello nuovo, così niente resta a metà
  try { await eliminaFile(v) } catch (e) { await Dbx.elimina(m.path_display); throw e }
  Archivio.cambia(l => {
    const x = l.versioni.find(y => y.id === vid)
    if (x) Object.assign(x, { path: m.path_display, nome_file: file.name, dimensione: blob.size, picchi: null, link: null, link_url: null,
      leggero: null, leggero_dim: null, link_l: null, link_l_url: null })
    tocca(l, b.progetto_id)
  })
  return { versione_id: vid, blob }
}

async function copertinaDropbox(pid, file) {
  const p = trova('progetti', pid)
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[file.type] || 'jpg'
  const m = await Dbx.carica(`${cartellaProgetto(p.titolo)}/cover.${ext}`, file, { modo: 'overwrite', autorename: false })
  if (p.cover && p.cover.toLowerCase() !== m.path_lower) await Dbx.elimina(p.cover)
  cacheLink.delete(m.path_display)
  Archivio.cambia(l => { const x = l.progetti.find(y => y.id === pid); if (x) { x.cover = m.path_display; x.modificato = adesso() } })
}

// foto degli autori (25/10, Matteo): una per autore in /.bounces/autori, chiave = nome normalizzato
async function fotoAutoreDropbox(chiave, file) {
  const m = await Dbx.carica(`/.bounces/autori/${chiave.replace(/[\\/:*?"<>|]/g, '') || 'autore'}.jpg`, file, { modo: 'overwrite', autorename: false })
  cacheLink.delete(m.path_display)
  Archivio.cambia(l => { (l.foto_autori ||= {})[chiave] = m.path_display })
}
async function togliFotoAutore(chiave) {
  const p = (L().foto_autori || {})[chiave]
  if (!p) return
  await Dbx.elimina(p)
  Archivio.cambia(l => { if (l.foto_autori) delete l.foto_autori[chiave] })
}

// copie MP3 su Dropbox (solo la sera del 09/11, poi tolte: Matteo non vuole riempire Dropbox). La prima volta che
// l'app si apre con la rete cancella la cartella /.bounces/ascolto e i campi in libreria.json; si ascoltano solo i WAV
async function togliCopieAscolto() {
  if (memo.get('bounces-ascolto-tolto') || Archivio.senzaRete || !Archivio.lib) return
  try { await Dbx.rpc('files/delete_v2', { path: '/.bounces/ascolto' }) }
  catch (e) { if (e.stato !== 409 || !/not_found/.test(e.message)) return console.warn('togli copie', e) }
  const link = L().versioni.filter(v => v.link_l_url).map(v => v.link_l_url)
  try { for (const u of link) await Dbx.revoca(u) } catch (e) { return console.warn('togli copie', e) }  // si riprova alla prossima apertura
  if (L().versioni.some(v => 'leggero' in v || 'link_l' in v))
    Archivio.cambia(l => { for (const v of l.versioni) for (const k of ['leggero', 'leggero_dim', 'link_l', 'link_l_url']) delete v[k] })
  memo.set('bounces-ascolto-tolto', '1')
}

// --- link d'ascolto sempre aggiornato (24/10) ---
// Condividere un progetto crea una "scheda" in /.bounces/condivisi/<id>.json (titoli + link pubblici alle versioni attive)
// e un link pubblico a quella scheda. Il link d'ascolto contiene solo l'indirizzo della scheda; ogni modifica al progetto
// riscrive la scheda nello stesso file, quindi chi ha il link sente sempre l'ultima versione.
// Dropbox permette di leggere i file pubblici dal browser solo dall'indirizzo diretto (dl.dropboxusercontent.com, verificato 24/10)
const CONDIVISI = '/.bounces/condivisi'
function diretto(url) {
  const u = new URL(url)
  u.hostname = 'dl.dropboxusercontent.com'
  u.searchParams.delete('raw')
  u.searchParams.set('dl', '1')
  return u.href
}
function impronta(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0).toString(36)
}

// le righe della scheda: [titolo, link, durata, tonalità, bpm, stato, artista, picchi, etichetta, id versione]
// artista: per la scheda di un autore (15/12) è l'artista del progetto, così l'autore sa per chi è ogni brano
async function vociScheda(brani, artista = b => b.artista || '') {
  const voci = [], ultima = new Map()
  for (const v of L().versioni) ultima.set(v.brano_id, Math.max(ultima.get(v.brano_id) || 0, v.creato || 0))
  for (const b of brani) {
    const v = L().versioni.find(x => x.id === b.versione_attiva)
    if (!v || !v.path) continue
    if (!v.link) {
      const lk = await Dbx.linkPubblico(v.path)
      Archivio.cambia(lb => { const x = lb.versioni.find(y => y.id === v.id); if (x) { x.link = lk.diretto; x.link_url = lk.url } })
    }
    const vv = L().versioni.find(x => x.id === v.id) || v
    // waveform leggera per chi ascolta: 100 valori da 0 a 9 in una stringa
    const pc = v.picchi && v.picchi.length ? Array.from({ length: 100 }, (_, i) => {
      const da = Math.floor(i * v.picchi.length / 100), a = Math.max(da + 1, Math.floor((i + 1) * v.picchi.length / 100))
      return Math.round(Math.max(...v.picchi.slice(da, a)) * 9)
    }).join('') : ''
    voci.push([b.titolo, vv.link, Math.round(v.durata || 0), v.tonalita || v.tonalita_auto || '', Math.round(v.bpm || v.bpm_auto || 0), v.stato || '', artista(b), pc, v.etichetta || '', v.id, Math.round(ultima.get(b.id) || b.creato || 0)])  // 11°: ultima versione caricata, per "Più recenti" di chi ascolta (15/12). id della versione (10°): i commenti di chi ascolta si agganciano lì (20/11). etichetta (V1, V2...): 19/11, prima chi ascoltava non la vedeva
  }
  return voci
}

async function aggiornaScheda(pid) {
  const l = L(), p = l.progetti.find(x => x.id === pid)
  if (!p || !p.condivisione || p.condivisione.spegnere) return
  const brani = l.brani.filter(b => b.progetto_id === pid).sort(ordinePer(p))
  const voci = await vociScheda(brani)
  if (p.cover && p.cover_di !== p.cover) {
    const lk = await Dbx.linkPubblico(p.cover)
    const di = p.cover
    Archivio.cambia(lb => { const x = lb.progetti.find(y => y.id === pid); if (x) Object.assign(x, { cover_link: lk.diretto, cover_url: lk.url, cover_di: di }) })
  }
  // d: 1 = chi ascolta può scaricare i brani (scelta per progetto, 08/12). Assente se no, così le schede vecchie non cambiano
  const testo = JSON.stringify({ v: 2, t: p.titolo, a: p.artista, s: p.sfondo, c: p.cover ? p.cover_link : null, b: voci, ...(p.scaricabile ? { d: 1 } : {}) })
  const imp = impronta(testo)
  if (imp === p.condivisione.impronta) return
  await Dbx.carica(p.condivisione.path, new Blob([testo], { type: 'application/json' }), { modo: 'overwrite', autorename: false })
  Archivio.cambia(lb => { const x = lb.progetti.find(y => y.id === pid); if (x && x.condivisione) x.condivisione.impronta = imp })
}

let aggiornandoSchede = null
async function aggiornaSchede() {
  if (aggiornandoSchede) return aggiornandoSchede.then(aggiornaSchede)
  aggiornandoSchede = (async () => {
    for (const p of (L() || { progetti: [] }).progetti.filter(x => x.condivisione)) {
      try { await aggiornaScheda(p.id) } catch (e) { console.warn('scheda', p.titolo, e) }
    }
    for (const k of Object.keys((L() || {}).autori_condivisi || {})) {
      try { await aggiornaSchedaAutore(k) } catch (e) { console.warn('scheda autore', k, e) }
    }
  })()
  try { await aggiornandoSchede } finally { aggiornandoSchede = null }
}

// accende la condivisione (se non c'è) e restituisce il link d'ascolto, sempre lo stesso
async function attivaCondivisione(pid) {
  if ((trova('progetti', pid).condivisione || {}).spegnere) await revocaCondivisione(pid)  // prima si finisce di spegnere il link vecchio
  if (!trova('progetti', pid).condivisione) {
    const path = `${CONDIVISI}/${nuovoId()}.json`
    Archivio.cambia(l => { const x = l.progetti.find(y => y.id === pid); if (x && !x.condivisione) x.condivisione = { path, impronta: null } })
  }
  await aggiornaScheda(pid)
  let c = trova('progetti', pid).condivisione
  if (!c.url) {
    const lk = await Dbx.linkPubblico(c.path)
    Archivio.cambia(l => { const x = l.progetti.find(y => y.id === pid); if (x && x.condivisione) Object.assign(x.condivisione, { url: lk.url, diretto: lk.diretto }) })
    c = trova('progetti', pid).condivisione
  }
  // nella ?a=... e non dopo il #: WhatsApp da PC (Web/Desktop) perde la parte dopo il # e l'artista vedeva "Collega Dropbox" (20/11)
  const k = await Ospiti.registra(pid).catch(e => console.warn('commenti', e))
  return linkCorto(rifProgetto(pid), k, await comprimi(JSON.stringify({ m: c.diretto })))
}

// link corto (19/12, Matteo): inplaceapp.pages.dev/l/CODICE. Su WhatsApp mostra nome del progetto, artista e copertina;
// apre l'app se c'è (iPhone/Mac), se no App Store sui dispositivi Apple e il sito su Android/Windows. Sempre lo stesso per
// lo stesso link. Se il server non risponde si dà il link lungo di sempre (?a=...), che continua a funzionare
async function linkCorto(r, k, a) {
  const lungo = BASE_LINK + '?a=' + a, c = r.c()
  if (!c || !c.segreto || !c.diretto) return lungo
  try {
    k = k || await Ospiti.chiave(c.diretto)
    const manda = (dove, corpo) => fetch(CORTI_API + dove, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
    // registra il link anche qui (stesso database, si può ripetere): se il server dei commenti non ha risposto, il corto esce lo stesso
    await manda('link', { k, segreto: c.segreto }).catch(() => {})
    const j = await (await manda('corto', { k, segreto: c.segreto, a, l: typeof Lingua !== 'undefined' && Lingua.en ? 'en' : 'it' })).json()
    return /^https:\/\/inplaceapp\.pages\.dev\/l\/[A-Za-z0-9]{7}$/.test(j.url) ? j.url : lungo
  } catch (e) { console.warn('link corto', e); return lungo }
}

// spegne il link d'ascolto: la scheda e i link pubblici dei file smettono di funzionare.
// 29/12, sicurezza: la condivisione si toglie dalla libreria solo quando su Dropbox è tutto spento. Se qualcosa non riesce
// (rete, limiti di Dropbox) resta segnata "spegnere": non si aggiorna più e pulisciLink() riprova da solo, anche alla prossima apertura
const spegnendo = new Map()
function spegni(id, r, tranne, bids, foto, togli) {
  if (!spegnendo.has(id)) spegnendo.set(id, (async () => {
    const c = r.c()
    if (!c) return
    if (!c.spegnere) r.muta(x => { x.spegnere = 1 })
    if (aggiornandoSchede) await aggiornandoSchede.catch(() => {})  // una scheda in scrittura potrebbe creare link nuovi
    let errore = null
    const prova = async f => { try { await f() } catch (e) { errore ||= e; console.warn('spegni', e) } }
    const ora = r.c() || c
    // la scheda: spento il link o cancellato il file, non si legge più; se riesce una delle due cose basta
    const scheda = await Promise.allSettled([Dbx.revoca(ora.url), Dbx.eliminaCerto(ora.path)])
    if (scheda.every(x => x.status === 'rejected')) errore = scheda[0].reason
    const inUso = vidsInUso(tranne), braniQui = bids()  // i brani che sono anche in un altro link restano ascoltabili lì
    await prova(() => revocaLinkVersioni(new Set(L().versioni.filter(v => braniQui.has(v.brano_id) && !inUso.has(v.id)).map(v => v.id))))
    await prova(() => Dbx.revoca(foto()))
    if (errore) { riprovaLink(); throw new Error('Il link non è ancora spento del tutto: riprovo da solo, tieni aperta l’app con la rete') }
    // il link corto, i commenti e gli ascolti sul server: in coda finché il server non conferma
    const k = ora.diretto && ora.segreto ? await Ospiti.chiave(ora.diretto) : null
    Archivio.cambia(l => {
      if (k && !(l.link_spenti ||= []).some(x => x.k === k)) l.link_spenti.push({ k, segreto: ora.segreto })
      togli(l)
    })
    await svuotaLinkSpenti()
  })().finally(() => spegnendo.delete(id)))
  return spegnendo.get(id)
}
async function revocaCondivisione(pid) {
  if (!trova('progetti', pid).condivisione) return
  return spegni('p' + pid, rifProgetto(pid), { pid }, () => new Set(L().brani.filter(b => b.progetto_id === pid).map(b => b.id)),
    () => (L().progetti.find(x => x.id === pid) || {}).cover_url,
    l => { const x = l.progetti.find(y => y.id === pid); if (x) { delete x.condivisione; x.cover_link = x.cover_url = x.cover_di = null } })
}
async function svuotaLinkSpenti() {
  for (const { k, segreto } of [...(L().link_spenti || [])]) {
    try {
      const r = await fetch(CORTI_API + 'link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k, segreto, via: true }) })
      if (!r.ok && r.status !== 403) throw new Error('server ' + r.status)  // 403: quel link sul server non è nostro, niente da togliere
      Ospiti.registrati.delete(k)
      Archivio.cambia(l => { l.link_spenti = (l.link_spenti || []).filter(x => x.k !== k); if (!l.link_spenti.length) delete l.link_spenti }, false)
    } catch (e) { console.warn('link spento sul server', e); riprovaLink() }
  }
}
// finisce gli spegnimenti rimasti a metà e spegne i link dei brani che non stanno più in nessuna condivisione
// (spostati in un altro progetto, o senza più il nome dell'autore)
let timerLink = null, pulendoLink = false, attesaRiprova = 60000  // un minuto, poi sempre più di rado fino a mezz'ora
function riprovaLink() { clearTimeout(timerLink); timerLink = setTimeout(() => { attesaRiprova = Math.min(attesaRiprova * 2, 1800000); pulisciLink() }, attesaRiprova) }
async function pulisciLink() {
  if (pulendoLink || !L()) return
  const daFare = () => L().progetti.some(p => p.condivisione && p.condivisione.spegnere) || Object.values(L().autori_condivisi || {}).some(c => c.spegnere) ||
    (L().link_spenti || []).length || orfani().size
  const orfani = () => { const u = vidsInUso({}); return new Set(L().versioni.filter(v => v.link_url && !u.has(v.id)).map(v => v.id)) }
  if (!daFare()) return
  if (Archivio.senzaRete) return riprovaLink()
  pulendoLink = true
  try {
    // si decide sulla libreria più nuova: un altro dispositivo potrebbe aver appena condiviso quel brano
    if (Archivio.pendenti.length) await Archivio.salva()
    if (Archivio.salvando) await Archivio.salvando.catch(() => {})
    if (Archivio.pendenti.length || Archivio.senzaRete) return riprovaLink()
    if ((await Dbx.rpc('files/get_metadata', { path: LIBRERIA })).rev !== Archivio.rev) {
      await Archivio.apri()
      for (const op of Archivio.pendenti) op(L())  // modifiche fatte mentre si leggeva
    }
    if (Archivio.senzaRete) return riprovaLink()
    for (const p of L().progetti.filter(x => x.condivisione && x.condivisione.spegnere)) await revocaCondivisione(p.id).catch(() => {})
    for (const [k, c] of Object.entries(L().autori_condivisi || {})) if (c.spegnere) await revocaCondivisioneAutore(k).catch(() => {})
    const o = orfani()
    if (o.size) await revocaLinkVersioni(o)
    if ((L().link_spenti || []).length) await svuotaLinkSpenti()
  } catch (e) { console.warn('pulisci link', e); riprovaLink() }
  finally { pulendoLink = false }
}

// --- link d'ascolto di un AUTORE (15/12, Matteo: "mando a Calderoni la sua cartella autore") ---
// Stessa idea dei progetti: una scheda in /.bounces/condivisi/<id>.json con tutti i brani che portano il suo nome
// (letto dal titolo, come la pagina Autori), da tutti i progetti, ciascuno con l'artista per cui è.
// In libreria.json: autori_condivisi = { chiave: { nome, path, impronta, url, diretto, segreto, ultimo_ospite, foto_link, foto_url, foto_di } }
const autoriDi = b => scomponi(b.titolo).autori.map(norm)
const braniAutore = (l, chiave) => l.brani.filter(b => autoriDi(b).includes(chiave)).sort(perTitolo)
const sfondoDi = chiave => { let h = 0; for (const c of chiave) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 1 + h % 10 }
function cambiaAutoreC(chiave, f) { Archivio.cambia(l => { const x = (l.autori_condivisi || {})[chiave]; if (x) f(x) }) }

async function aggiornaSchedaAutore(chiave) {
  const l = L(), c = (l.autori_condivisi || {})[chiave]
  if (!c || c.spegnere) return
  const perP = new Map(l.progetti.map(p => [p.id, p]))
  const voci = await vociScheda(braniAutore(l, chiave), b => { const p = perP.get(b.progetto_id); return b.artista || (p && (p.artista || p.titolo)) || '' })
  const foto = (l.foto_autori || {})[chiave]
  if (foto && c.foto_di !== foto) {
    const lk = await Dbx.linkPubblico(foto)
    cambiaAutoreC(chiave, x => Object.assign(x, { foto_link: lk.diretto, foto_url: lk.url, foto_di: foto }))
  }
  const c2 = L().autori_condivisi[chiave]
  // k: 'a' = scheda di un autore (chi ascolta vede "Autore" e la foto tonda)
  const testo = JSON.stringify({ v: 2, k: 'a', t: c2.nome, a: '', s: sfondoDi(chiave), c: foto ? c2.foto_link : null, b: voci })
  const imp = impronta(testo)
  if (imp === c2.impronta) return
  await Dbx.carica(c2.path, new Blob([testo], { type: 'application/json' }), { modo: 'overwrite', autorename: false })
  cambiaAutoreC(chiave, x => { x.impronta = imp })
}
async function attivaCondivisioneAutore(chiave, nome) {
  if (((L().autori_condivisi || {})[chiave] || {}).spegnere) await revocaCondivisioneAutore(chiave)
  if (!(L().autori_condivisi || {})[chiave]) {
    const path = `${CONDIVISI}/${nuovoId()}.json`
    Archivio.cambia(l => { (l.autori_condivisi ||= {}); if (!l.autori_condivisi[chiave]) l.autori_condivisi[chiave] = { nome, path, impronta: null } })
  } else if (nome && L().autori_condivisi[chiave].nome !== nome) cambiaAutoreC(chiave, x => { x.nome = nome })
  await aggiornaSchedaAutore(chiave)
  let c = L().autori_condivisi[chiave]
  if (!c.url) {
    const lk = await Dbx.linkPubblico(c.path)
    cambiaAutoreC(chiave, x => Object.assign(x, { url: lk.url, diretto: lk.diretto }))
    c = L().autori_condivisi[chiave]
  }
  const k = await Ospiti.registraC(rifAutore(chiave)).catch(e => console.warn('commenti', e))
  return linkCorto(rifAutore(chiave), k, await comprimi(JSON.stringify({ m: c.diretto })))
}
async function revocaCondivisioneAutore(chiave) {
  if (!(L().autori_condivisi || {})[chiave]) return
  return spegni('a' + chiave, rifAutore(chiave), { autore: chiave }, () => new Set(braniAutore(L(), chiave).map(b => b.id)),
    () => ((L().autori_condivisi || {})[chiave] || {}).foto_url, l => { if (l.autori_condivisi) delete l.autori_condivisi[chiave] })
}
// le versioni che restano in un altro link d'ascolto (progetto o autore), tolto quello che si sta spegnendo
function vidsInUso(tranne) {
  const l = L(), bids = new Set()
  for (const p of l.progetti) if (p.condivisione && !p.condivisione.spegnere && p.id !== tranne.pid) for (const b of l.brani) if (b.progetto_id === p.id) bids.add(b.id)
  for (const [k, c] of Object.entries(l.autori_condivisi || {})) if (!c.spegnere && k !== tranne.autore) for (const b of braniAutore(l, k)) bids.add(b.id)
  return new Set(l.versioni.filter(v => bids.has(v.brano_id)).map(v => v.id))
}
// tutte le condivisioni (progetti e autori) per i commenti e gli ascolti degli ospiti: c() la legge sempre fresca
const rifProgetto = pid => ({ nome: (trova('progetti', pid) || {}).titolo, c: () => (L().progetti.find(x => x.id === pid) || {}).condivisione,
  muta: f => Archivio.cambia(l => { const x = l.progetti.find(y => y.id === pid); if (x && x.condivisione) f(x.condivisione) }) })
const rifAutore = k => ({ nome: k, autore: k, c: () => (L().autori_condivisi || {})[k], muta: f => cambiaAutoreC(k, f) })
const tutteCondivisioni = () => !L() ? [] : [...L().progetti.filter(x => x.condivisione && x.condivisione.diretto && !x.condivisione.spegnere).map(p => rifProgetto(p.id)),
  ...Object.entries(L().autori_condivisi || {}).filter(([, c]) => c.diretto && !c.spegnere).map(([k]) => rifAutore(k))]

// --- i dati nell'indirizzo del link d'ascolto viaggiano compressi ---
const CHIAVE_OK = /^[A-Za-z0-9_-]{8,4000}$/  // chiave di un link d'ascolto (base64url)
async function comprimi(testo) {
  const flusso = new Blob([testo]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return b64url(await new Response(flusso).arrayBuffer())
}
async function decomprimi(b) {
  const bin = Uint8Array.from(atob(b.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
  return new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
}

// "Scollega" (29/12, sicurezza): dal dispositivo spariscono anche brani offline, copia della libreria, copertine e colori.
// Restano lingua, tema, impostazioni e quello che è di chi ascolta dai link (elenco, nome, chiavi dei suoi commenti)
async function scollegaDispositivo() {
  const salva = async () => { if (Archivio.salvando) await Archivio.salvando.catch(() => {}); if (Archivio.pendenti.length) await Archivio.salva() }
  if (Archivio.pendenti.length) await Promise.race([salva(), new Promise(ok => setTimeout(ok, 8000))])
  if (Archivio.pendenti.length && !confirm('Le ultime modifiche non sono ancora salvate su Dropbox. Scollegando adesso si perdono: continuo?')) return false
  clearTimeout(Archivio.timer); clearTimeout(Archivio.timerSchede); clearTimeout(timerLink)
  Archivio.pendenti = []
  await Dbx.esci()
  Off.salvaLib = () => {}  // niente nuove copie mentre si pulisce
  Archivio.lib = null
  if ('caches' in window) for (const n of ['bounces-offline', 'inplace-mini', 'inplace-foto-condivise']) await caches.delete(n).catch(() => {})
  for (const k of ['bounces-offline-sel', 'bounces-ascolto-tolto', 'inplace-adattivo', 'inplace-adattivo-ora', 'inplace-adattivo-colori', 'inplace-foto-controllate', 'inplace-ordine-autori']) memo.set(k, null)
  try { sessionStorage.removeItem('bounces-verifier') } catch {}
  return true
}

// --- commenti di chi ascolta da un link (gli artisti), sul server Cloudflare ---
// Il link si riconosce da k = SHA-256 di "bounces:" + indirizzo della scheda. Il produttore lo registra con un suo segreto
// (in libreria.json, condivisione.segreto) che serve per cancellare. All'apertura dell'app i commenti nuovi entrano nella
// libreria come commenti normali, col nome di chi li ha scritti (autore) e il loro id sul server (ospite).
const Ospiti = {
  attivo: () => !!COMMENTI_API,
  async chiave(diretto) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bounces:' + diretto))
    return Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join('')
  },
  async chiama(dove, corpo) {
    const r = await fetch(COMMENTI_API + dove, corpo === undefined ? { cache: 'no-store' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) { const e = new Error(j.error || 'commenti ' + r.status); e.codice = j.error; throw e }
    return j
  },
  registrati: new Set(),
  // dà un segreto alla condivisione (se non c'è) e registra il link sul server (una volta per apertura dell'app)
  registra(pid) { return this.registraC(rifProgetto(pid)) },
  async registraC(r) {
    if (!COMMENTI_API) return null
    let c = r.c()
    if (!c || !c.diretto) return null
    if (!c.segreto) {
      const seg = b64url(crypto.getRandomValues(new Uint8Array(24)))
      r.muta(x => { if (!x.segreto) x.segreto = seg })
      c = r.c()
    }
    const k = await this.chiave(c.diretto)
    if (!this.registrati.has(k)) { await this.chiama('link', { k, segreto: c.segreto }); this.registrati.add(k) }
    return k
  },
  // porta nella libreria i commenti nuovi degli artisti; restituisce [{progetto, nome}] dei nuovi
  async importa() {
    if (!COMMENTI_API || !L()) return []
    const nuovi = []
    for (const r of tutteCondivisioni()) {
      try {
        const k = await this.registraC(r)
        if (!k) continue
        const { commenti } = await this.chiama('commenti?k=' + k)
        const visto = r.c().ultimo_ospite || 0
        const vids = new Set(L().versioni.map(v => v.id))
        const bloccati = new Set((L().ospiti_bloccati || []).map(norm))  // chi il produttore ha bloccato (15/12, regole App Store)
        const da = commenti.filter(m => m.id > visto && vids.has(m.v) && !bloccati.has(norm(m.n)))
        const max = Math.max(visto, ...commenti.map(m => m.id))
        if (max === visto) continue
        // da: da quale link arriva il commento, se è quello di un autore (serve per cancellarlo dal server)
        const voci = da.map(m => ({ id: nuovoId(), versione_id: m.v, secondi: m.s, testo: m.t, autore: m.n, ospite: m.id, creato: m.c, ...(r.autore ? { da: 'a:' + r.autore } : {}) }))
        const progettoDi = (l, vid) => { const v = l.versioni.find(y => y.id === vid), b = v && l.brani.find(y => y.id === v.brano_id); return b && l.progetti.find(y => y.id === b.progetto_id) }
        if (voci.length) Archivio.cambia(l => {
          const gia = new Set(l.commenti.filter(m => m.ospite).map(m => m.ospite))
          for (const v of voci) if (!gia.has(v.ospite) && l.versioni.some(y => y.id === v.versione_id)) { l.commenti.push(v); const p = progettoDi(l, v.versione_id); if (p) tocca(l, p.id) }
        })
        r.muta(x => { x.ultimo_ospite = Math.max(x.ultimo_ospite || 0, max) })
        for (const v of voci) nuovi.push({ progetto: (progettoDi(L(), v.versione_id) || {}).titolo || '', nome: v.autore })
      } catch (e) { console.warn('commenti di', r.nome, e) }
    }
    return nuovi
  },
  // chi ascolta dal link: un ascolto anonimo, a brano finito o lasciato (15/12, Matteo: "solo numeri anonimi").
  // keepalive: parte anche chiudendo la pagina; text/plain: niente richiesta preliminare CORS
  ascolto(k, v, sec, fino) {
    if (!COMMENTI_API || !k || !Number.isSafeInteger(v)) return
    try {
      fetch(COMMENTI_API + 'ascolto', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ k, v, sec: Math.round(sec), fino: Math.round(fino * 10) / 10 }) }).catch(() => {})
    } catch {}
  },
  // il produttore: i totali degli ascolti dei suoi link, per brano: [{brano_id, volte, fino, durata, ultimo}]
  // (fino e durata sono somme su tutti gli ascolti: fino / volte = punto medio, fino / durata = quanto in media)
  async ascolti() {
    if (!COMMENTI_API || !L()) return []
    const perV = new Map(L().versioni.map(v => [v.id, v])), perB = new Map()
    for (const r of tutteCondivisioni()) {
      try {
        const k = await this.registraC(r)
        if (!k) continue
        const { ascolti } = await this.chiama('ascolti', { k, segreto: r.c().segreto })
        for (const a of ascolti || []) {
          const v = perV.get(a.v)
          if (!v) continue
          const t = perB.get(v.brano_id) || { brano_id: v.brano_id, volte: 0, fino: 0, durata: 0, ultimo: 0 }
          t.volte += a.volte; t.fino += a.fino; t.durata += (v.durata || 0) * a.volte; t.ultimo = Math.max(t.ultimo, a.ultimo)
          perB.set(v.brano_id, t)
        }
      } catch (e) { console.warn('ascolti di', r.nome, e) }
    }
    return [...perB.values()].sort((a, b) => b.ultimo - a.ultimo)
  },
  // il produttore cancella un commento di un artista: via anche dal server (così l'artista non lo vede più)
  async cancella(m) {
    if (!COMMENTI_API) return
    const v = L().versioni.find(x => x.id === m.versione_id), b = v && L().brani.find(x => x.id === v.brano_id)
    const p = b && L().progetti.find(x => x.id === b.progetto_id)
    const c = m.da && m.da.startsWith('a:') ? (L().autori_condivisi || {})[m.da.slice(2)] : p && p.condivisione
    if (!c || !c.diretto || !c.segreto) return
    await this.chiama('cancella', { k: await this.chiave(c.diretto), id: m.ospite, segreto: c.segreto })
  },
}
