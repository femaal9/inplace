// Bounces: Inediti online (23/10). Libreria a sinistra (progetti, autori, cartelle),
// pagine progetto / autore / Preferiti come album e playlist, pannello "in riproduzione" a destra, player sotto.
// I dati stanno nel Dropbox di chi la usa: api() e i caricamenti sono in archivio.js, qui c'è solo l'interfaccia.
// Gli autori vengono dai titoli: "TITOLO - Interprete (Autore, Autore)"; "(DEMO V2)" è un'etichetta, non un autore.
// Rotte: #/  #/cerca  #/libreria  #/progetti  #/progetto/ID  #/autore/CHIAVE  #/preferiti  #/cartella/ID
//        #/ascolta/DATI (link d'ascolto condiviso: si apre senza account)
'use strict'
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
// contatto per privacy, cancellazioni e segnalazioni (check legale 10/12): compare nella pagina di chi ascolta e in privacy.html
const CONTATTO = 'info.inplaceapp@gmail.com'
const AUDIO_EXT = /\.(wav|mp3|m4a|aac|flac|ogg|aiff?|aifc|caf)$/i
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const IC = {
  ingranaggio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7.05 3.6A1 1 0 0 0 5.5 4.47v15.06a1 1 0 0 0 1.55.87l12.04-7.53a1 1 0 0 0 0-1.74z"/></svg>',
  pausa: '<svg viewBox="0 0 24 24"><rect x="5.5" y="4" width="4.5" height="16" rx="1"/><rect x="14" y="4" width="4.5" height="16" rx="1"/></svg>',
  prec: '<svg viewBox="0 0 24 24"><path d="M6 4h2v16H6zM19 5v14a1 1 0 0 1-1.5.86L9 12.86a1 1 0 0 1 0-1.72l8.5-7A1 1 0 0 1 19 5z"/></svg>',
  succ: '<svg viewBox="0 0 24 24"><path d="M16 4h2v16h-2zM5 5v14a1 1 0 0 0 1.5.86l8.5-7a1 1 0 0 0 0-1.72l-8.5-7A1 1 0 0 0 5 5z"/></svg>',
  loop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l3 3-3 3"/><path d="M4 12V9a3 3 0 0 1 3-3h13"/><path d="M7 21l-3-3 3-3"/><path d="M20 12v3a3 3 0 0 1-3 3H4"/></svg>',
  casuale: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>',
  piu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  piuCerchio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 8v8M8 12h8"/></svg>',
  scarica: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  cestino: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  commento: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/></svg>',
  ordine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h11M4 18h6"/></svg>',
  maniglia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8h16M4 12h16M4 16h16"/></svg>',
  spillo: '<svg viewBox="0 0 24 24"><path d="M14.6 2.3a1 1 0 0 1 1.4 0l5.7 5.7a1 1 0 0 1-.3 1.6l-3.3 1.5-3 3 .6 4.1a1 1 0 0 1-1.7.9l-3.6-3.6-5.7 5.7a1 1 0 0 1-1.4-1.4l5.7-5.7-3.6-3.6a1 1 0 0 1 .9-1.7l4.1.6 3-3 1.5-3.3a1 1 0 0 1 .2-.3z"/></svg>',
  chiudi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  volume: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  muto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  altro: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  condivisi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-5 5.5-5s4.9 2 5.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.2 14.2c2.3-.2 4 1.5 4.5 4.3"/></svg>',
  casa: '<svg viewBox="0 0 24 24"><path d="M12.5 3.25a1 1 0 0 0-1 0l-7.5 4.4A2 2 0 0 0 3 9.38V20a1 1 0 0 0 1 1h5.5v-6.5h5V21H20a1 1 0 0 0 1-1V9.38a2 2 0 0 0-1-1.73z"/></svg>',
  giu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  indietro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  cerca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>',
  casaTab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.3 12 4l8 6.3V20h-5v-6h-6v6H4z"/></svg>',  // scheda Home (15/12): a contorno come le altre
  libreria: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><rect x="3" y="15" width="18" height="5" rx="1.5"/><path d="M6 12h12" stroke-linecap="round"/></svg>',  // 11/12: l'icona a barre era quella di Spotify
  // Preferiti con la stella (11/12): il cuore "Mi piace" era di Spotify. I nomi restano cuore/cuorePieno
  cuore: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9-4.4-4.1 6-.8z"/></svg>',
  cuorePieno: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9-4.4-4.1 6-.8z"/></svg>',
  orologio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  cartella: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/></svg>',
  pannello: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>',
  matita: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  // disponibile offline (09/11): freccia giù nel tondo
  offline: '<svg viewBox="0 0 24 24"><path d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zm4.7 11.2-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4l2.3 2.3V7a1 1 0 1 1 2 0v6.6l2.3-2.3a1 1 0 0 1 1.4 1.4z"/></svg>',
  offlineVuoto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.6"/><path d="M12 7.2v9M8.2 12.6 12 16.4l3.8-3.8"/></svg>',
  mano: '<svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
}

// --- formati ---
const due = n => String(n).padStart(2, '0')
function tempo(s) {
  s = Math.max(0, Math.floor(s || 0))
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60
  return h ? `${h}:${due(m)}:${due(s % 60)}` : `${m}:${due(s % 60)}`
}
const minuti = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.max(1, Math.round(s / 60))} min`
// colonna "Aggiunto" dei brani: il giorno preciso, non "3 sett. fa" (12/12, Matteo)
const giornoPreciso = t => t ? new Date(t * 1000).toLocaleDateString(Lingua.locale, { day: 'numeric', month: 'short', year: 'numeric' }) : ''
function quando(t) {
  if (!t) return ''
  const d = new Date(t * 1000), oggi = new Date(), giorni = Math.round((new Date(oggi.toDateString()) - new Date(d.toDateString())) / 864e5)
  if (giorni === 0) return 'oggi'
  if (giorni === 1) return 'ieri'
  if (giorni < 7) return `${giorni} giorni fa`
  if (giorni < 28) return `${Math.floor(giorni / 7)} sett. fa`
  return d.toLocaleDateString(Lingua.locale, { day: 'numeric', month: 'short', year: d.getFullYear() === oggi.getFullYear() ? undefined : 'numeric' })
}
const nBrani = n => n === 1 ? '1 brano' : `${n} brani`
// sotto il nome di un progetto (15/12, Matteo: per CIL si leggeva "Cil" e non il numero): i brani sempre, l'artista solo se dice qualcosa in più del titolo
const sottoProgetto = p => [p.artista && norm(p.artista) !== norm(p.titolo) && p.artista, nBrani(p.n_brani)].filter(Boolean).join(' · ')
const bpmDi = v => v && (v.bpm || v.bpm_auto)
const keyDi = v => v && (v.tonalita || v.tonalita_auto) || ''
// "92 BPM · Am": per chi ascolta dal link, sotto il titolo (da telefono le colonne BPM e Tonalità non ci sono) e nel player
const bpmKey = v => [bpmDi(v) && Math.round(bpmDi(v)) + ' BPM', keyDi(v)].filter(Boolean).join(' · ')

// colori: quello di base di ogni sfumatura (per gli header), quello medio delle copertine vere calcolato al volo
const COLORI = { 1: '#c4417f', 2: '#0b6fd8', 3: '#d99a12', 4: '#159e73', 5: '#e0867d', 6: '#6a62c0', 7: '#e0405c', 8: '#3a8394', 9: '#3b4c72', 10: '#c066d6' }
const coloriCover = new Map()
function coloreDi(p) {
  if (!p) return '#535353'
  if (p.cover) {
    const chiave = `${p.cover}:${p.modificato}`, url = urlCover(p)
    if (coloriCover.has(chiave)) return coloriCover.get(chiave)
    if (!url) return '#535353'
    coloriCover.set(chiave, '#535353')
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const cv = document.createElement('canvas'), g = cv.getContext('2d')
        cv.width = cv.height = 8
        g.drawImage(img, 0, 0, 8, 8)
        const d = g.getImageData(0, 0, 8, 8).data
        let r = 0, gg = 0, b = 0
        for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2] }
        coloriCover.set(chiave, `rgb(${r / 64 | 0}, ${gg / 64 | 0}, ${b / 64 | 0})`)
        ridisegnaPresto()
      } catch {}  // se Dropbox non permette di leggere i pixel resta il grigio
    }
    img.src = url
    return '#535353'
  }
  return COLORI[p.sfondo] || COLORI[1]
}
function coloreTesto(s) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return COLORI[h % 10 + 1]
}
// copertine: link temporaneo di Dropbox (arriva un attimo dopo: intanto grigio), nei link d'ascolto un link pubblico
// copertine (12/12, Matteo: "spesso sono tagliate"): non più la foto originale da Dropbox (MB, arrivava a pezzi), ma la
// miniatura che fa Dropbox: piccola per le righe, grande per testata e player. Si mostra solo quando è arrivata tutta
// e resta nel dispositivo (Cache Storage): alla riapertura c'è subito. Se Dropbox non sa farla, si torna alla foto.
const Mini = {
  url: new Map(), attesa: new Set(), no: new Set(),
  // subito quello che c'è (21/12, Matteo: "le voglio istantanee"): la misura giusta, la stessa foto di prima dell'ultima
  // modifica al progetto, o l'altra misura; quella precisa arriva da sola appena pronta
  pronta: new Map(), quando_: new Map(),  // cover|misura → url più recente (la copertina cambiata tiene lo stesso nome)
  chiave: (p, grande) => `${p.cover}|${p.modificato}|${grande ? 'g' : 'p'}`,
  richiesta: k => new Request(location.origin + location.pathname.replace(/[^/]*$/, '') + '__mini/' + encodeURIComponent(k)),
  segna(k, blob) {
    const u = URL.createObjectURL(blob), m = k.match(/^(.*)\|([^|]*)\|([gp])$/)
    this.url.set(k, u)
    if (m) { const c = m[1] + '|' + m[3]; if (!(this.quando_.get(c) > +m[2])) { this.pronta.set(c, u); this.quando_.set(c, +m[2]) } }
    return u
  },
  // all'apertura: tutte le foto salvate sul dispositivo in memoria, prima di disegnare
  async prepara() {
    try {
      const c = await caches.open('inplace-mini')
      await Promise.all((await c.keys()).map(async x => {
        const k = decodeURIComponent(x.url.split('__mini/')[1] || '')
        if (k && !this.url.has(k)) this.segna(k, await (await c.match(x)).blob())
      }))
    } catch {}
  },
  // copertina appena scelta: si usa quella, senza aspettare che Dropbox faccia la miniatura
  async nuova(p, blob) {
    this.no.delete(p.cover)
    if (Off.cover.has(p.cover)) {  // progetto offline: la copia sul dispositivo era quella vecchia
      Off.cover.set(p.cover, URL.createObjectURL(blob))
      try { await conCache(c => c.put(BASE_OFF + 'c/' + encodeURIComponent(p.cover), new Response(blob, { headers: { 'Content-Type': 'image/jpeg' } }))) } catch {}
    }
    for (const grande of [false, true]) {
      const k = this.chiave(p, grande)
      this.segna(k, blob)
      try { await (await caches.open('inplace-mini')).put(this.richiesta(k), new Response(blob, { headers: { 'Content-Type': 'image/jpeg' } })) } catch {}
    }
  },
  // poi, con calma, quelle che mancano: così aprendo un progetto la foto grande c'è già
  async anticipa(progetti) {
    for (const p of progetti) for (const grande of [false, true]) {
      const k = this.chiave(p, grande)
      if (!p.cover || p.coverUrl || Archivio.senzaRete || this.url.has(k) || this.attesa.has(k) || this.no.has(p.cover)) continue
      this.attesa.add(k)
      await this.carica(p, grande, k).finally(() => this.attesa.delete(k))
    }
  },
  get(p, grande) {
    const k = this.chiave(p, grande)
    if (this.url.has(k)) return this.url.get(k)
    if (!this.no.has(p.cover) && !this.attesa.has(k)) { this.attesa.add(k); this.carica(p, grande, k).finally(() => this.attesa.delete(k)) }
    return this.pronta.get(p.cover + '|' + (grande ? 'g' : 'p')) || this.pronta.get(p.cover + '|' + (grande ? 'p' : 'g')) || (this.no.has(p.cover) ? undefined : null)
  },
  async carica(p, grande, k) {
    const chiave = this.richiesta(k)
    let blob = null
    try { const c = await caches.open('inplace-mini'), x = await c.match(chiave); if (x) blob = await x.blob() } catch {}
    if (!blob && !Archivio.senzaRete && Dbx.collegato()) {
      try {
        const r = await Dbx.contenuto('files/get_thumbnail_v2', { resource: { '.tag': 'path', path: p.cover }, format: 'jpeg', size: grande ? 'w960h640' : 'w256h256', mode: 'bestfit' })
        blob = await r.blob()
        try { const c = await caches.open('inplace-mini'); await c.put(chiave, new Response(blob, { headers: { 'Content-Type': 'image/jpeg' } }))
          for (const v of await c.keys()) { const d = decodeURIComponent(v.url); if (d.includes('__mini/' + p.cover + '|') && d.endsWith('|' + (grande ? 'g' : 'p')) && v.url !== chiave.url) c.delete(v) } } catch {}
      } catch { this.no.add(p.cover); return ridisegnaPresto() }
    }
    if (!blob) return
    const tmp = URL.createObjectURL(blob)
    try { const i = new Image(); i.src = tmp; await i.decode() } catch {}
    URL.revokeObjectURL(tmp)
    this.segna(k, blob)
    ridisegnaPresto()
  },
}
const urlCover = (p, grande = false) => {
  if (!p || !p.cover) return null
  if (p.coverUrl) return FotoCondivise.get(p.coverUrl)
  if (Off.cover.has(p.cover)) return (!Archivio.senzaRete && Mini.get(p, grande)) || Off.cover.get(p.cover)  // con la rete vince la foto aggiornata
  const m = Mini.get(p, grande)
  if (m !== undefined) return m
  return Archivio.senzaRete ? null : Dbx.linkSubito(p.cover, ridisegnaPresto)
}
const cssUrl = u => esc(String(u).replace(/['"()\\\s]/g, x => '%' + x.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')))
const coverStile = (p, grande = false) => { const u = urlCover(p, grande); return u ? `style="background-image:url('${cssUrl(u)}')"` : '' }
const coverClasse = p => p && p.cover ? 'cover' : `cover sf-${Math.min(10, Math.max(1, parseInt(p && p.sfondo) || 1))}`
const coverHtml = (p, extra = '', grande = /sc-cover|pn-cover/.test(extra)) => `<div class="${coverClasse(p)} ${extra}" ${coverStile(p, grande)}></div>`
// copertina di un progetto condiviso da un altro produttore: la sua foto (link Dropbox, controllato) o la sfumatura
// copertine dei progetti condivisi (15/12 notte, Matteo: "le foto dei condivisi non si ricaricassero ogni volta"):
// la prima volta si scaricano e si tengono sul telefono (Cache Storage); poi si mostrano da lì, subito, senza rete.
// Una volta al giorno si ricontrolla in sottofondo se l'autore ha cambiato la foto
const FotoCondivise = {
  CACHE: 'inplace-foto-condivise', url: new Map(), inCorso: new Set(), controllate: new Set(),
  // l'indirizzo da usare: la copia sul telefono se è pronta, se no il link (e intanto parte il salvataggio)
  get(u) { if (!u) return null; if (this.url.has(u)) return this.url.get(u); this.carica(u); return u },
  async carica(u, ridisegna = true) {
    if (this.inCorso.has(u) || !('caches' in window)) return
    this.inCorso.add(u)
    try {
      const c = await caches.open(this.CACHE)
      const r = await c.match(u)
      if (r) this.metti(u, await r.blob(), ridisegna)
      // se l'autore ha cambiato foto: si ricontrolla al massimo una volta al giorno
      const visto = JSON.parse(memo.get('inplace-foto-controllate') || '{}')
      if (this.controllate.has(u) || (r && Date.now() - (visto[u] || 0) < 864e5)) return
      this.controllate.add(u)
      visto[u] = Date.now()
      memo.set('inplace-foto-controllate', JSON.stringify(Object.fromEntries(Object.entries(visto).sort((a, b) => b[1] - a[1]).slice(0, 300))))
      const nuova = await fetch(u, { cache: 'no-store' })
      if (!nuova.ok) return
      const b = await nuova.clone().blob()
      if (!b.size || b.size > 8e6) return  // solo foto vere, non troppo grandi
      await c.put(u, nuova)
      if (this.dim.get(u) !== b.size) this.metti(u, b, ridisegna)  // nuova, o l'autore l'ha cambiata
    } catch {} finally { this.inCorso.delete(u) }
  },
  dim: new Map(),
  metti(u, b, ridisegna) {
    const prima = this.url.get(u)
    this.url.set(u, URL.createObjectURL(b)); this.dim.set(u, b.size)
    if (prima && prima.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(prima), 5000)
    if (ridisegna) ridisegnaPresto()
  },
  // all'avvio: tutte quelle dei condivisi pronte in memoria prima di disegnare (dal telefono ci vogliono pochi ms)
  async prepara(lista) { await Promise.all(lista.filter(Boolean).map(u => this.carica(u, false).catch(() => {}))) },
}
const coverCondiviso = c => { const u = FotoCondivise.get(soloDropbox(c.cover)), t = c.autore ? ' tonda' : ''; return u ? `<div class="cover${t}" style="background-image:url('${cssUrl(u)}')"></div>` : `<div class="cover${t} sf-${Math.min(10, Math.max(1, parseInt(c.sfondo) || 1))}"></div>` }
const iniziali = nome => nome.split(/\s+/).map(x => x[0]).join('').slice(0, 2)
// con la foto dell'autore se c'è (25/10), altrimenti le iniziali sul suo colore
const urlFotoAutore = a => { const p = S.lib && S.lib.foto_autori && S.lib.foto_autori[a.chiave]; return p && !Archivio.senzaRete ? Dbx.linkSubito(p, ridisegnaPresto) : null }
const avatarHtml = (a, extra = '') => {
  const u = urlFotoAutore(a)
  return `<div class="avatar ${u ? 'foto' : ''} ${extra}" style="background-color:${coloreTesto(a.chiave)}${u ? `;background-image:url('${cssUrl(u)}')` : ''}">${u ? '' : esc(iniziali(a.nome))}${extra ? '<span class="cambia">Scegli foto</span>' : ''}</div>`
}

// --- titoli: nome, interprete, etichetta (DEMO V2...) e autori ---
const ETICHETTA = /^(demo|mix|master|v\s?\d|rough|cut|bozza|provino|strum|instr|edit|rmx|remix|live|acustic|acoustic|rev|alt|radio|ref)\b/i
// autori sempre in ordine alfabetico, sotto il titolo e nel titolo salvato (25/10, Matteo)
const perNome = (a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' })
function scomponi(titolo) {
  let t = String(titolo || '').trim(), tag = '', autori = [], interprete = ''
  const m = t.match(/\s*\(([^()]*)\)\s*$/)
  if (m) {
    const dentro = m[1].trim()
    if (ETICHETTA.test(dentro)) tag = dentro
    else autori = dentro.split(/\s*,\s*|\s+-\s+|\s*&\s*/).map(a => a.replace(/^([A-Za-z]\.\s*)+/, '').trim()).filter(Boolean).sort(perNome)
    t = t.slice(0, m.index).trim()
  }
  const d = t.match(/^(.*?)\s+-\s*(.*)$/)
  if (d) { t = d[1].trim(); interprete = d[2].trim() }
  // autori scritti prima dell'artista, "TITOLO (Rossi, Bianchi) - Artista": anche qui fuori dal titolo (15/12)
  const m2 = !autori.length && t.match(/\s*\(([^()]*)\)\s*$/)
  if (m2 && !ETICHETTA.test(m2[1].trim())) { autori = m2[1].split(/\s*,\s*|\s*&\s*/).map(a => a.trim()).filter(Boolean).sort(perNome); t = t.slice(0, m2.index).trim() }
  return { nome: (t || String(titolo || '')).toLocaleUpperCase('it'), interprete, tag, autori }  // titoli sempre in maiuscolo
}
// 26/10, Matteo: nome artista sotto il titolo del brano sempre in MAIUSCOLO, solo a schermo (i dati restano come sono)
const maiu = s => String(s || '').toLocaleUpperCase('it')
// sotto il titolo (15/12, Matteo): l'artista sempre in MAIUSCOLO, poi un pallino, poi gli autori separati da virgole
const artistaAutori = (art, autori = []) => [maiu(art), autori.filter(Boolean).join(', ')].filter(Boolean).join(' · ')
const maiuscoleIniziali = s => s.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase())

// --- stato ---
const S = {
  lib: null, perId: new Map(), perBrano: new Map(), info: new Map(), autori: [], perAutore: new Map(),
  schermo: false,    // telefono: player a schermo intero aperto
  pann: null,        // {bid, prog}: brano aperto nel pannello a destra, col dettaglio del suo progetto
  scelta: null,      // riga selezionata
  coda: [], i: -1, contesto: null, dett: null, loop: false, casuale: false,
  filtro: 'progetti', sporco: false,
}
let premuto = false

function avviso(testo, errore = false) {
  const el = document.createElement('div')
  el.className = 'avviso' + (errore ? ' errore' : '')
  el.textContent = testo
  $('#avvisi').append(el)
  setTimeout(() => el.remove(), errore ? 5000 : 2600)
}
const sbaglio = e => { console.error(e); avviso(e.message || String(e), true) }

// --- dati ---
async function caricaLib() {
  S.lib = S.ospite ? S.ospite.lib : await api('GET', '/api/libreria')
  const veri = !S.ospite && Imp.get('doppioni', 'versioni') === 'brani' ? separaVersioni(S.lib) : new Map()
  S.perId = new Map(S.lib.progetti.map(p => [p.id, p]))
  setTimeout(() => Adattivo.preparaTutti(), 300)  // colori Adattivo pronti in anticipo
  S.perBrano = new Map([...veri, ...S.lib.brani.map(b => [b.id, b])])
  S.info = new Map([...veri.values()].map(b => [b.id, scomponi(b.titolo)]))
  const autori = new Map()
  for (const b of S.lib.brani) {
    const x = scomponi(b.titolo)
    if (b.vero) x.nome += ' · ' + b.etichetta  // riga di una versione ("Brano a parte"): il nome dice quale
    S.info.set(b.id, x)
    for (const a of x.autori) {
      const k = norm(a)
      if (!k) continue
      if (!autori.has(k)) autori.set(k, { chiave: k, forme: {}, brani: [] })
      const e = autori.get(k)
      e.forme[a] = (e.forme[a] || 0) + 1
      e.brani.push(b)
      e.scrive = true
    }
    // credits (15/12): anche produttori, musicisti e ingegneri hanno la loro pagina coi brani in cui ci sono
    if (!S.ospite) for (const c of creditiDi(b, x)) {
      const k = norm(c.n)
      if (!k || x.autori.some(a => norm(a) === k)) continue
      if (!autori.has(k)) autori.set(k, { chiave: k, forme: {}, brani: [] })
      const e = autori.get(k)
      e.forme[c.n] = (e.forme[c.n] || 0) + 1
      if (!e.brani.includes(b)) e.brani.push(b)
      e.ruoli = new Set([...(e.ruoli || []), ...c.r])
    }
  }
  for (const e of autori.values()) {
    // "RONDINE" e "Rondine" sono la stessa persona: vince la forma scritta normale; le sigle corte (GRND) restano maiuscole
    const forme = Object.keys(e.forme).sort((a, b) => e.forme[b] - e.forme[a])
    e.nome = forme.find(f => f !== f.toUpperCase()) || (forme[0].length <= 4 ? forme[0] : maiuscoleIniziali(forme[0]))
    e.progetti = new Set(e.brani.map(b => b.progetto_id)).size
    e.brani.sort(alfabetico)
  }
  S.autori = [...autori.values()].filter(e => e.scrive).sort((a, b) => b.brani.length - a.brani.length || a.nome.localeCompare(b.nome))
  S.perAutore = autori
}
// "Brano a parte" anche per i brani che ci sono già (21/12, Matteo: un utente lo sceglie ma le versioni restano sotto
// un titolo). Solo un modo di vedere, su questo dispositivo: ogni versione di un brano con più versioni diventa una riga,
// con id = -id della versione e vero = id del brano. Su Dropbox e nei dati non cambia niente: api() riporta tutto al
// brano vero (o alla versione, se si elimina una riga). Tornando a "Nuova versione" le righe si riuniscono.
function separaVersioni(lib) {
  const l = Archivio.lib, veri = new Map()
  if (!l) return veri
  const ncom = new Map()
  for (const m of l.commenti) ncom.set(m.versione_id, (ncom.get(m.versione_id) || 0) + 1)
  const righe = []
  for (const b of lib.brani) {
    const vs = (b.nver || 0) > 1 ? l.versioni.filter(v => v.brano_id === b.id).sort((x, y) => (x.creato || 0) - (y.creato || 0) || x.id - y.id) : []
    if (vs.length < 2) { righe.push(b); continue }
    veri.set(b.id, b)
    vs.forEach((v, i) => righe.push({ ...b, id: -v.id, vero: b.id, versione_id: v.id, etichetta: v.etichetta, stato: v.stato || null,
      bpm: v.bpm, bpm_auto: v.bpm_auto, tonalita: v.tonalita, tonalita_auto: v.tonalita_auto, durata: v.durata, audio: v.path ? 1 : 0,
      nver: 1, ncom: ncom.get(v.id) || 0, aggiornato: v.creato || b.aggiornato, ordine: b.ordine + i / 1000 }))
  }
  lib.brani = righe
  for (const p of lib.progetti) p.n_brani = righe.filter(b => b.progetto_id === p.id).length
  return veri
}
// il brano vero di una riga (le righe delle versioni hanno id negativo)
const branoVero = id => S.perBrano.get(id)?.vero || id
const alfabetico = (a, b) => S.info.get(a.id).nome.localeCompare(S.info.get(b.id).nome, 'it', { sensitivity: 'base', numeric: true }) || a.id - b.id
const braniDi = pid => S.lib.brani.filter(b => b.progetto_id === pid)
  .sort(confrontoBrani(modoOrdine(S.perId.get(pid)), b => b.aggiornato || b.creato || 0, alfabetico))
// "Ordina per" dei brani (15/12, Matteo): nei progetti si salva col progetto; nella pagina di un autore vale per il dispositivo
const ORDINI_BRANI = { personale: 'Personalizzato', alfabetico: 'Alfabetico', recenti: 'Più recenti', vecchi: 'Più vecchi', ascoltati: 'Più ascoltati' }
// chi ascolta: niente "Più ascoltati" (sono numeri del produttore); "Più recenti/vecchi" solo se la scheda ha le date (schede nuove)
const ORDINI_OSPITE = brani => ({ personale: 'Ordine di chi l’ha condiviso', alfabetico: 'Alfabetico',
  ...(brani.some(b => b.aggiornato) ? { recenti: 'Più recenti', vecchi: 'Più vecchi' } : {}) })
const modoAutori = () => { const m = memo.get('inplace-ordine-autori'); return m === 'aggiornati' ? 'recenti' : ORDINI_BRANI[m] ? m : 'alfabetico' }
const ordinaAutore = brani => brani.slice().sort(confrontoBrani(modoAutori(), b => b.aggiornato || b.creato || 0, alfabetico))
const tastoOrdine = (modo, az, nomi = ORDINI_BRANI) => (modo = modo === 'aggiornati' ? 'recenti' : modo, `<button class="lib-ordine ordine-brani" data-az="${az}" title="Ordina i brani per">${esc(nomi[modo] || nomi.alfabetico)}${IC.ordine}</button>`)
const preferiti = () => S.lib.brani.filter(b => b.preferito).sort((a, b) => (b.preferito_il || 0) - (a.preferito_il || 0))
// ordine della libreria (25/10, Matteo): ultimi ascoltati, alfabetico o personalizzato. I fissati restano sempre in cima
const ORDINI = { ascoltati: 'Ultimi ascoltati', alfabetico: 'Alfabetico', personale: 'Personalizzato' }
const perOrdine = {
  ascoltati: (a, b) => (b.ascoltato || 0) - (a.ascoltato || 0) || b.modificato - a.modificato,
  alfabetico: (a, b) => a.titolo.localeCompare(b.titolo, 'it', { sensitivity: 'base', numeric: true }),
  // i progetti nuovi (ancora senza posizione) vanno in cima, finché non li sposti
  personale: (a, b) => (a.posizione ?? -1) - (b.posizione ?? -1) || b.modificato - a.modificato,
}
const progettiOrdinati = () => S.lib.progetti.slice().sort((a, b) => (b.fissato - a.fissato) || (perOrdine[S.lib.ordine] || perOrdine.ascoltati)(a, b))

// la lista di brani di un contesto di ascolto ("progetto:3", "autore:rondine", "preferiti")
function braniContesto(ctx) {
  const [tipo, arg] = ctx.split(/:(.*)/)
  if (tipo === 'progetto') return braniDi(+arg)
  if (tipo === 'autore') return ordinaAutore((S.perAutore.get(arg) || { brani: [] }).brani)  // nell'ordine scelto (15/12)
  if (tipo === 'preferiti') return preferiti()
  if (tipo === 'recenti') return braniRecenti()
  if (tipo === 'top') return braniTop()
  if (tipo === 'link') return (S.ascoltiLink || []).map(a => S.perBrano.get(a.brano_id)).filter(Boolean).slice(0, 8)
  return []
}

// si può ascoltare: ha l'audio e, senza rete, è scaricato sul dispositivo
const suonabile = b => b.audio && (S.ospite || !Archivio.senzaRete || Off.ha(b.versione_id))

function campoAttivo() {
  const a = document.activeElement
  return a && a.matches('input:not([type=checkbox]), textarea, select') && a.closest('#principale, #pannello')
}

async function ricarica() {
  try {
    await caricaLib()
    if (S.pann) {
      if (!S.perBrano.has(S.pann.bid)) S.pann = null
      else S.pann.prog = await api('GET', `/api/progetti/${S.perBrano.get(S.pann.bid).progetto_id}`)
    }
    const c = S.coda[S.i]
    if (c) S.dett = await api('GET', `/api/versioni/${c.vid}`).catch(() => S.dett)
  } catch (e) { return sbaglio(e) }
  ridisegna()
}

// né mentre si scrive né a tasto premuto (il clic finirebbe su un elemento appena sostituito)
function ridisegna() {
  if (!S.lib) return
  if (campoAttivo() || premuto) { S.sporco = true; return }
  S.sporco = false
  document.body.classList.toggle('senza-rete', !S.ospite && Archivio.senzaRete)
  const main = $('#principale'), su = main.scrollTop
  disegnaPagina()
  main.scrollTop = su
  disegnaLibreria()
  pannello()
  disegnaPlayer()
  barraTelefono()
}
let attesaDisegno = 0
function ridisegnaPresto() { cancelAnimationFrame(attesaDisegno); attesaDisegno = requestAnimationFrame(ridisegna) }
document.addEventListener('focusout', () => setTimeout(() => S.sporco && ridisegna(), 0))
document.addEventListener('pointerdown', () => { premuto = true }, true)
document.addEventListener('pointerup', () => { premuto = false; setTimeout(() => S.sporco && ridisegna(), 50) }, true)
// su iPhone uno scorrimento finisce con pointercancel, non pointerup: senza questo "premuto" restava acceso e la pagina
// (e il player) non si ridisegnava più fino al tocco dopo (15/12, Matteo: il player non passava al brano successivo)
document.addEventListener('pointercancel', () => { premuto = false; setTimeout(() => S.sporco && ridisegna(), 50) }, true)
document.addEventListener('visibilitychange', () => { premuto = false })
// rilascio perso (tendine, finestre e trascinamenti del Mac se lo tengono): se il puntatore si muove senza tasti, non è premuto
document.addEventListener('pointermove', e => { if (premuto && e.pointerType === 'mouse' && !e.buttons) { premuto = false; if (S.sporco) ridisegna() } }, true)

function rotta() {
  const m = location.hash.match(/^#\/(\w*)\/?(.*)$/) || []
  return { vista: m[1] || '', arg: decodeURIComponent(m[2] || '') }
}

async function mostra() {
  const { vista, arg } = rotta()
  document.body.classList.toggle('ospite', vista === 'ascolta')
  document.body.classList.toggle('ospite-collegato', vista === 'ascolta' && Dbx.collegato())  // QA 12/12: schede in basso anche qui
  if (vista === 'ascolta') {
    Tutorial.togli()  // link aperto mentre c'era il tutorial: prima il link
    // link d'ascolto: niente account, la "libreria" è il progetto condiviso
    if (!S.ospite || S.ospite.chiave !== arg) {
      let d
      try { d = JSON.parse(await decomprimi(arg)) } catch { S.ospite = null; return benvenuto('Questo link d’ascolto non è valido o è incompleto.') }
      // link nuovi: dentro c'è solo l'indirizzo della scheda su Dropbox, che si legge ogni volta (sempre aggiornata)
      let scheda = d
      if (d.m) {
        if (!soloDropbox(d.m)) { S.ospite = null; return benvenuto('Questo link d’ascolto non è valido o è incompleto.') }
        try { scheda = await leggiScheda(d.m) }
        catch (e) {  // senza rete diceva "non più attivo" (QA 18/12): fetch fallito = sei offline, non link spento
          S.ospite = null
          return benvenuto(!navigator.onLine || e instanceof TypeError ? 'Sei offline: per aprire questo link d’ascolto serve la connessione.' : 'Questo link d’ascolto non è più attivo: chiedi un link nuovo a chi te l’ha mandato.')
        }
      }
      S.ospite = { chiave: arg, scheda: d.m || null, lib: libOspite(scheda, d.m || arg), k: null, commenti: null }
      S.lib = null; S.coda = []; S.i = -1; S.pann = null
      commentiOspite()
      if (Dbx.collegato() || Ascolto.attivo()) setTimeout(() => aggiungiCondiviso('auto'), 0)  // dopo il primo disegno della pagina
    }
  } else {
    if (S.ospite) { S.ospite = null; S.lib = null; A.pause(); S.coda = []; S.i = -1 }
    // tutorial solo al primo avvio vero: chi usa già l'app non lo vede (28/12)
    if (Dbx.collegato() || Ascolto.attivo()) Tutorial.segna()
    if (!Dbx.collegato()) {
      if (Ascolto.attivo()) return pagAscoltatore()
      benvenuto()
      if (!Tutorial.visto()) Tutorial.apri()
      return
    }
    mostraAccount()
  }
  document.body.classList.remove('fuori')
  try { if (!S.lib) await caricaLib() } catch (e) { return sbaglio(e) }
  if (vista !== 'cerca' && $('#cerca').value && document.activeElement !== $('#cerca')) $('#cerca').value = ''
  ridisegna()
  $('#principale').scrollTop = 0
}
window.addEventListener('hashchange', mostra)
// lingua cambiata sul posto (lingua.js): si ridisegna la pagina per date e numeri nella lingua nuova
window.addEventListener('lingua', () => { if (S.lib) ridisegna() })

function benvenuto(msg = '') {
  document.body.classList.add('fuori')
  $('#principale').innerHTML = `<div class="benvenuto">
    <div class="logo-grande"><img class="logo-segno" src="icona.svg" alt="">InPlace</div>
    <h1>Tutti i tuoi bounce,<br>al loro posto.</h1>
    <p>Progetti, versioni, commenti al minuto e link d'ascolto per gli artisti. I file restano nel tuo Dropbox,
      in una cartella tutta per InPlace: l'app non vede nient'altro.</p>
    ${msg ? `<p class="muted">${esc(msg)}</p>` : ''}
    ${Lingua.scelta().replace('imp-scelta', 'imp-scelta lingua-benvenuto')}
    <button class="btn pieno grande" data-az="entra">Collega Dropbox</button>
    <div class="solo-ascolto"><button class="btn grande" data-az="solo-ascolto">Entra solo per ascoltare</button>
      <small>Scrivi per altri artisti o ti mandano dei provini? Tieni qui i link d’ascolto che ricevi: niente Dropbox, niente account.</small></div>
    <button class="come-funziona" data-az="tutorial">Come funziona</button></div>`
}

// MODALITÀ SOLO ASCOLTO (15/12, Matteo): per autori e artisti che non producono. Niente Dropbox: si incollano i link
// d'ascolto ricevuti e si ritrovano qui. L'elenco sta solo su questo dispositivo (localStorage), con gli stessi campi dei
// "Condivisi" della libreria (k, titolo, artista, sfondo, n, cover, aggiunto)
const Ascolto = {
  attivo: () => !Dbx.collegato() && memo.get('inplace-ascolto') === '1',
  entra() { memo.set('inplace-ascolto', '1') },
  esci() { memo.set('inplace-ascolto', null) },
  lista() {
    try { const l = JSON.parse(memo.get('inplace-condivisi') || '[]'); return Array.isArray(l) ? l.filter(c => c && typeof c === 'object' && CHIAVE_OK.test(c.k || '')) : [] }
    catch { return [] }
  },
  tolti() { try { const l = JSON.parse(memo.get('inplace-condivisi-tolti') || '[]'); return Array.isArray(l) ? l : [] } catch { return [] } },
  cambia(fn) {
    const o = { condivisi: Ascolto.lista(), condivisi_tolti: Ascolto.tolti() }
    fn(o)
    memo.set('inplace-condivisi', JSON.stringify(o.condivisi.slice(0, 300)))
    memo.set('inplace-condivisi-tolti', JSON.stringify(o.condivisi_tolti.slice(-300)))
  },
}
function pagAscoltatore() {
  document.body.classList.add('fuori')
  $('#indietro').hidden = true
  const lista = Ascolto.lista()
  $('#principale').innerHTML = `<div class="pagina sopra ascoltatore">
    <div class="sezione-t"><h2>I tuoi ascolti</h2><span class="sez-az"><button class="ic tondo-ic" data-az="impostazioni-ascolto" title="Impostazioni">${IC.ingranaggio}</button></span></div>
    <form class="link-condiviso" autocomplete="off"><input class="campo" name="link" type="text" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="Incolla un link d’ascolto" aria-label="Link d’ascolto">
      <button class="btn pieno">Aggiungi</button></form>
    ${lista.length ? `<div class="prog-lista">${lista.map(c => `<a class="prog-riga" href="#/ascolta/${esc(c.k)}">
      ${coverCondiviso(c)}
      <span class="pr-t"><b>${esc(c.titolo || 'Progetto')}</b><small>${esc([c.autore ? 'Autore' : c.artista, c.n ? nBrani(+c.n || 0) : ''].filter(Boolean).join(' · ') || 'Condiviso con te')}</small></span>
      <span class="pr-q">${c.aggiunto ? quando(c.aggiunto) : ''}</span><span></span></a>`).join('')}</div>`
      : `<div class="vuoto"><b>Ancora niente</b>Incolla qui sopra un link d’ascolto che ti hanno mandato, oppure aprilo con InPlace: lo ritrovi qui ogni volta, sempre aggiornato con le versioni nuove.</div>`}
    </div>`  /* lingua, Dropbox ed Esci stanno nell'ingranaggio in alto (15/12 notte, Matteo) */
}

// i dati di un link d'ascolto: {t: titolo, a: artista, s: sfondo, c: cover, b: [[titolo, url, durata, tonalità, bpm], ...]}
// SICUREZZA (10/12): il link può arrivare da chiunque, quindi ogni campo si controlla prima di usarlo.
// Indirizzi solo da Dropbox (dl.dropboxusercontent.com), stati solo dall'elenco, numeri solo numeri, testi solo testo
const soloDropbox = u => typeof u === 'string' && u.length < 2000 && /^https:\/\/dl\.dropboxusercontent\.com\/[^\s"\\<>`]*$/.test(u)
  ? u.replace(/['();]/g, x => '%' + x.charCodeAt(0).toString(16).toUpperCase()) : null  // 29/12, sicurezza: così non può uscire da url('…') e aggiungere stili
const testo = (v, max = 300) => typeof v === 'string' ? v.slice(0, max) : (typeof v === 'number' ? String(v) : '')
const numero = v => { const n = +v; return Number.isFinite(n) && n >= 0 ? n : null }
const STATI_OSPITE = ['DEMO', 'PROD', 'REC', 'PREMIX', 'MIX', 'MASTER']
// ordine dei brani per chi ascolta da un link (15/12, Matteo): ognuno sceglie il suo, sul suo dispositivo, senza toccare
// quello del produttore. Si parte dall'ordine della scheda (quello scelto dal produttore)
const chiaveOrdineOspite = k => 'inplace-ordine-link:' + String(k || '').slice(-120)
function libOspite(d, chiaveOrdine = '') {
  if (!d || typeof d !== 'object') d = {}
  const ora = Date.now() / 1000
  const brani = (Array.isArray(d.b) ? d.b : []).filter(Array.isArray).slice(0, 500).map(([titolo, url, durata, key, bpm, stato, artista, pc, etichetta, vr, ag], i) => {
    const st = typeof stato === 'string' && STATI_OSPITE.includes(stato.toUpperCase()) ? stato : null
    const picchi = typeof pc === 'string' && /^\d{1,400}$/.test(pc) ? [...pc].map(x => +x / 9) : null
    const u = soloDropbox(url)
    return { id: i + 10, progetto_id: 1, titolo: testo(titolo) || 'Senza titolo', artista: testo(artista), ordine: i, creato: ora,
      picchi, preferito: 0, versione_id: i + 1000, etichetta: testo(etichetta, 40), stato: st, bpm: numero(bpm), tonalita: testo(key, 20) || null,
      durata: numero(durata) || 0, audio: u ? 1 : 0, nver: 1, ncom: 0, url: u, vr: Number.isSafeInteger(vr) && vr >= 0 ? vr : null, aggiornato: numero(ag) || 0 }
  })
  const c = soloDropbox(d.c)
  const p = { id: 1, titolo: testo(d.t) || 'Progetto', artista: testo(d.a), nota: '', cover: c ? 'condivisa' : null, coverUrl: c, sfondo: Math.min(10, Math.max(1, parseInt(d.s) || 1)),
    fissato: 0, cartella_id: null, creato: ora, modificato: ora, n_brani: brani.length, senza_audio: 0, scaricabile: !!d.d, autore: d.k === 'a',
    ordine_brani: (m => ORDINI_OSPITE(brani)[m] ? m : 'personale')(memo.get(chiaveOrdineOspite(chiaveOrdine))), chiave_ordine: chiaveOrdine,
    durata: brani.reduce((s, b) => s + (b.durata || 0), 0) }
  if (!p.autore && p.artista) for (const b of brani) b.artista ||= p.artista  // anche nel link d'ascolto l'artista sotto ogni titolo (15/12)
  return { progetti: [p], cartelle: [], brani }
}

let accountMostrato = false
async function mostraAccount() {
  if (accountMostrato) return
  accountMostrato = true
  const b = $('#account')
  let nome = memo.get('bounces-nome')
  if (!nome) {
    try { const a = await Dbx.account(); nome = a.name.display_name; memo.set('bounces-nome', nome) } catch { nome = 'Dropbox' }
  }
  b.hidden = false
  b.textContent = iniziali(nome)
  b.title = nome
  b.style.background = coloreTesto(norm(nome))
}

// --- libreria a sinistra ---
function disegnaLibreria(dove = $('#lib-lista')) {
  const { vista, arg } = rotta()
  const c = S.coda[S.i]
  $$('#lib-chips button').forEach(b => b.classList.toggle('on', b.dataset.filtro === S.filtro))
  let html = ''
  if (S.filtro === 'autori') {
    html = S.autori.map(a => `<a class="voce ${vista === 'autore' && arg === a.chiave ? 'attiva' : ''} ${S.contesto === 'autore:' + a.chiave && c ? 'suona' : ''}" href="#/autore/${encodeURIComponent(a.chiave)}">
      ${avatarHtml(a)}<span class="vt"><b>${esc(a.nome)}</b><small>${nBrani(a.brani.length)}</small></span></a>`).join('')
  } else if (S.filtro === 'condivisi') {
    html = (S.lib.condivisi || []).map(c => `<a class="voce ${vista === 'ascolta' && arg === c.k ? 'attiva' : ''}" href="#/ascolta/${esc(c.k)}">
      ${coverCondiviso(c)}<span class="vt"><b>${esc(c.titolo || 'Progetto')}</b><small>${c.autore ? 'Autore' : 'Condiviso'}${c.artista ? ' · ' + esc(c.artista) : ''}${c.n ? ' · ' + nBrani(+c.n || 0) : ''}</small></span></a>`).join('')
      || '<p class="muted" style="padding:8px">Qui finiscono i progetti che altri produttori ti condividono: apri il loro link d’ascolto con InPlace.</p>'
    html += '<a class="voce" href="#/condivisi"><div class="cover cartella">' + IC.piu + '</div><span class="vt"><b>Aggiungi con un link</b><small>Incolla un link d’ascolto</small></span></a>'
  } else if (S.filtro === 'cartelle') {
    html = S.lib.cartelle.map(f => `<a class="voce ${vista === 'cartella' && +arg === f.id ? 'attiva' : ''}" href="#/cartella/${f.id}">
      <div class="cover cartella">${IC.cartella}</div><span class="vt"><b>${esc(f.titolo)}</b><small>Cartella · ${f.n === 1 ? '1 progetto' : (f.n || 0) + ' progetti'}</small></span></a>`).join('')
      || '<p class="muted" style="padding:8px">Nessuna cartella. Creane una col +.</p>'
  } else {
    const np = preferiti().length, pers = S.lib.ordine === 'personale' && !S.ospite
    html = (S.ospite ? '' : `<button class="lib-ordine" data-az="ordine-lib" title="Ordina per">${esc(ORDINI[S.lib.ordine] || ORDINI.ascoltati)}${IC.ordine}</button>`)
      + `<a class="voce ${vista === 'preferiti' ? 'attiva' : ''} ${S.contesto === 'preferiti' && c ? 'suona' : ''}" href="#/preferiti">
        <div class="cover preferiti">${IC.cuorePieno}</div><span class="vt"><b>Preferiti</b><small>${IC.spillo}${S.ospite ? '' : iconaOffline(preferiti(), Off.scelto('pref'))}Playlist · ${nBrani(np)}</small></span></a>`
      + progettiOrdinati().map(p => `<a class="voce ${vista === 'progetto' && +arg === p.id ? 'attiva' : ''} ${c && c.pid === p.id ? 'suona' : ''} ${p.fissato ? 'fissato' : ''}" href="#/progetto/${p.id}" data-p="${p.id}" ${pers ? 'draggable="false"' : ''}>
        ${coverHtml(p)}<span class="vt"><b>${esc(p.titolo)}</b><small>${p.fissato ? IC.spillo : ''}${S.ospite ? '' : iconaOffline(braniDi(p.id), Off.scelto('p', p.id))}Progetto · ${esc(sottoProgetto(p))}</small></span>
        ${c && c.pid === p.id && !A.paused ? `<span class="suono">${IC.volume}</span>` : ''}
        ${pers && !p.fissato ? `<span class="maniglia" data-az="maniglia" title="Trascina per spostare">${IC.maniglia}</span>` : ''}</a>`).join('')
  }
  dove.innerHTML = html
}

// --- schede e tracklist ---
function card(p) {
  const ctx = 'progetto:' + p.id
  return `<a class="card" href="#/progetto/${p.id}"><div class="cw">${coverHtml(p, '', true)}
    ${braniDi(p.id).some(suonabile) ? `<button class="pv ${suonaCtx(ctx) ? 'suona' : ''}" data-suona="${ctx}">${suonaCtx(ctx) ? IC.pausa : IC.play}</button>` : ''}</div>
    <b>${esc(p.titolo)}</b><small>${esc([norm(p.artista) !== norm(p.titolo) && p.artista, nBrani(p.n_brani)].filter(Boolean).join(' · '))}</small></a>`
}
function cardAutore(a) {
  const ctx = 'autore:' + a.chiave
  return `<a class="card" href="#/autore/${encodeURIComponent(a.chiave)}"><div class="cw">${avatarHtml(a)}
    <button class="pv ${suonaCtx(ctx) ? 'suona' : ''}" data-suona="${esc(ctx)}">${suonaCtx(ctx) ? IC.pausa : IC.play}</button></div>
    <b>${esc(a.nome)}</b><small>${nBrani(a.brani.length)}</small></a>`
}
const suonaCtx = ctx => S.contesto === ctx && S.coda[S.i] && !A.paused

function tracklist(brani, { multi = false, ordinabile = false } = {}) {
  if (!brani.length) return ''
  return `<div class="tl ${multi ? 'multi' : ''} ${ordinabile ? 'ordinabile' : ''}">
    <div class="tl-testa"><span>#</span><span>Titolo</span>${multi ? '<span class="prog">Progetto</span>' : ''}<span class="ver">Versione</span><span class="nasc">BPM</span><span class="nasc">Tonalità</span><span class="nasc2">Aggiunto</span><span></span><span class="dx">${IC.orologio}</span><span></span></div>
    ${brani.map((b, i) => rigaBrano(b, i, multi, ordinabile)).join('')}</div>`
}
// autori di un brano dal menu ⋯ (25/10, Matteo): stanno tra parentesi in fondo al titolo, come sempre,
// così finiscono da soli nella sezione Autori. Si scrivono separati da virgola; sotto, quelli che ci sono già
function autoriBrano(bid) {
  const b = S.perBrano.get(bid), x = S.info.get(bid)
  if (!b || !x) return
  // il titolo senza le parentesi degli autori (un tag tipo "(Remix)" resta)
  const m = b.titolo.match(/\s*\(([^()]*)\)\s*$/)
  const base = m && !ETICHETTA.test(m[1].trim()) ? b.titolo.slice(0, m.index).trim() : b.titolo.trim()
  const fondo = document.createElement('div')
  fondo.className = 'modale-fondo'
  fondo.innerHTML = `<div class="modale">
    <h3>Autori</h3>
    <p>Di <b>${esc(x.nome)}</b>. Separali con una virgola.</p>
    <div class="nuovo-prog"><input placeholder="Es. Matteo Milita, Trilussa" spellcheck="false" value="${esc(x.autori.join(', '))}"></div>
    ${S.autori.length ? `<div class="sottotitolo">Aggiungi uno che c'è già</div>
      <div class="chips autori-noti">${S.autori.map(a => `<button data-autore="${esc(a.nome)}">${esc(a.nome)}</button>`).join('')}</div>` : ''}
    <div class="fondo-modale"><button class="btn" data-annulla>Annulla</button><button class="btn pieno" data-ok>Salva</button></div></div>`
  document.body.append(fondo)
  const campo = $('input', fondo)
  const lista = () => campo.value.split(',').map(a => a.trim()).filter(Boolean)
  const fine = () => fondo.remove()
  const salva = async () => {
    const visti = new Set(), autori = lista().filter(a => !visti.has(norm(a)) && visti.add(norm(a))).sort(perNome)
    const nuovo = autori.length ? `${base} (${autori.join(', ')})` : base
    fine()
    if (nuovo === b.titolo) return
    try { await api('PATCH', `/api/brani/${bid}`, { titolo: nuovo }); avviso(autori.length ? 'Autori salvati' : 'Autori tolti') } catch (e) { sbaglio(e) }
    ricarica()
  }
  fondo.addEventListener('click', e => {
    const a = e.target.closest('[data-autore]')
    if (a) {
      const l = lista()
      if (!l.some(y => norm(y) === norm(a.dataset.autore))) campo.value = [...l, a.dataset.autore].join(', ')
      return campo.focus()
    }
    if (e.target.closest('[data-ok]')) return salva()
    if (e.target.closest('[data-annulla]') || e.target === fondo) fine()
  })
  campo.addEventListener('keydown', e => { if (e.key === 'Enter') salva(); if (e.key === 'Escape') fine() })
  setTimeout(() => { campo.focus(); campo.setSelectionRange(campo.value.length, campo.value.length) }, 50)
}

// numero di versione scritto a mano: "4", "v4", "V 4" → "V4"; il resto resta com'è
const etichettaVersione = t => { const m = t.trim().match(/^v?\s*(\d{1,3})$/i); return m ? 'V' + +m[1] : t.trim() }

// stato della versione (DEMO ... MASTER): tendina colorata, si cambia al volo
const STATI_UI = ['demo', 'prod', 'rec', 'premix', 'mix', 'master']
// la scritta è uno span (centrata ovunque, anche su Safari); sopra c'è la tendina vera, invisibile
const sceltaStato = (vid, stato) => vid ? `<span class="stato" data-s="${stato || ''}"><span>${stato ? stato.toUpperCase() : '—'}</span><select class="stato-sel" data-stato-v="${vid}" title="Stato">
  <option value="">—</option>${STATI_UI.map(s => `<option value="${s}" ${s === stato ? 'selected' : ''}>${s.toUpperCase()}</option>`).join('')}</select></span>` : ''

function rigaBrano(b, i, multi, ordinabile) {
  const x = S.info.get(b.id), p = S.perId.get(b.progetto_id), c = S.coda[S.i]
  const ora = c && c.bid === b.id, suona = ora && !A.paused
  // l'artista c'è sempre, anche nella pagina del suo progetto (15/12, Matteo: "sempre messo in maiuscolo sotto")
  const art = b.artista || x.interprete || (p && !p.autore ? p.artista : '')
  // nella pagina di un autore il suo nome non si ripete su ogni riga (QA 12/12)
  // anche nel link d'ascolto di un autore (15/12): il suo nome è già in alto
  const { vista: v_, arg: a_ } = rotta(), io = v_ === 'autore' ? decodeURIComponent(a_ || '') : S.ospite && p && p.autore ? norm(p.titolo) : null
  const autori = io ? x.autori.filter(a => norm(a) !== io) : x.autori
  const sotto = artistaAutori(art, autori)
  // il link dell'audio si chiede prima del clic: così il play parte subito (e su iPhone parte davvero)
  if (b.audio && !S.ospite && !Archivio.senzaRete && !Off.ha(b.versione_id)) Dbx.linkSubito(percorsoAscolto(b.versione_id))
  const off = !S.ospite && b.audio && Off.ha(b.versione_id), inArrivo = !off && !S.ospite && Off.scarica_.has(b.versione_id)
  return `<div class="tr ${b.audio ? '' : 'muto'} ${suonabile(b) ? '' : 'spento'} ${ora ? 'ora' : ''}" data-b="${b.id}" ${ordinabile ? 'draggable="true"' : ''}>
    <span class="n">${suona ? '<span class="eq"><i></i><i></i><i></i></span>' : `<i>${i + 1}</i>`}${suonabile(b) ? `<button data-az="suona" title="Riproduci">${suona ? IC.pausa : IC.play}</button>` : ''}</span>
    <span class="tit">${multi ? coverHtml(p, 'mini') : ''}<span class="tt"><span class="riga-titolo"><b>${esc(x.nome)}</b>${ora ? `<span class="eq eq-tit ${suona ? '' : 'ferma'}"><i></i><i></i><i></i></span>` : ''}${S.ospite ? '' : `<button class="matita" data-az="rinomina" title="Modifica titolo, artista, autori...">${IC.matita}</button>`}</span><small>${x.tag ? `<em class="tag">${esc(x.tag)}</em>` : ''}${b.audio ? '' : '<em class="senza">SENZA AUDIO</em>'}${off ? `<span class="off-ic" title="Disponibile offline">${IC.offline}</span>` : inArrivo ? `<span class="off-ic arriva" title="Scarico per l’offline">${IC.offline}</span>` : ''}${esc(sotto)}${S.ospite && bpmKey(b) ? `<span class="bk"> · ${esc(bpmKey(b))}</span>` : ''}</small></span></span>
    ${multi ? `<a class="prog" href="#/progetto/${p.id}">${esc(p.titolo)}</a>` : ''}
    <span class="ver">${S.ospite ? (b.stato ? `<em class="stato" data-s="${esc(b.stato)}">${esc(b.stato.toUpperCase())}</em> ` : '') + esc(b.etichetta || '') /* condivisi: stato e poi versione, a destra (12/12) */ : `<input class="campo ver-num" data-etichetta-v="${b.versione_id}" value="${esc(b.etichetta || '')}" spellcheck="false" title="Numero di versione: scrivi 4 o V4"><span class="ver-et">${esc(b.etichetta || '')}</span>${sceltaStato(b.versione_id, b.stato)}`}</span>
    <span class="nasc ${b.bpm ? '' : 'auto'}">${bpmDi(b) ? Math.round(bpmDi(b)) : ''}</span>
    <span class="nasc ${b.tonalita ? '' : 'auto'}">${esc(keyDi(b))}</span>
    <span class="nasc2">${giornoPreciso(b.creato)}</span>
    <button class="cuore ${b.preferito ? 'on' : ''}" data-az="cuore" title="${b.preferito ? 'Togli dai Preferiti' : 'Aggiungi ai Preferiti'}">${b.preferito ? IC.cuorePieno : IC.cuore}</button>
    <span class="dx">${b.ncom ? `<span class="ncom" title="${b.ncom} commenti">${IC.commento}${b.ncom}</span>` : ''}${b.durata ? tempo(b.durata) : ''}</span>
    ${S.ospite ? (p && p.scaricabile && b.url ? `<button class="altro giu" data-az="scarica-o" title="Scarica">${IC.scarica}</button>` : '')
      : `<button class="altro" data-az="apri" title="Versioni, testo e commenti">${IC.altro}</button>`}
  </div>`
}

// --- pagine ---
function disegnaPagina() {
  const { vista, arg } = rotta()
  const pag = S.ospite ? pagAscolta : { '': pagHome, cerca: pagCerca, libreria: pagLibreria, progetti: pagProgetti, progetto: pagProgetto,
    autore: pagAutore, preferiti: pagPreferiti, condivisi: pagCondivisi, cartella: pagCartella }[vista] || pagHome
  adattivoQui()  // prima della pagina: colore e pagina nuovi arrivano insieme
  $('#principale').innerHTML = pag(arg)
  $('#vai-home').classList.toggle('on', vista === '')
  const scheda = ['cerca', 'progetti', 'libreria', 'progetto', 'autore', 'preferiti', 'cartella'].includes(vista) ? 'libreria' : vista === 'ascolta' ? 'condivisi' : vista
  $$('#schede a').forEach(a => a.classList.toggle('on', a.dataset.scheda === scheda))  // 15/12: Home · Progetti · Condivisi
  // si preparano i primi 10 s dei primi brani della pagina (uno alla volta, dal primo)
  const primi = S.ospite ? braniDi(1) : vista === 'progetto' ? braniDi(+arg) : vista === 'preferiti' ? preferiti() : vista === '' ? braniRecenti() : []
  setTimeout(() => primi.filter(suonabile).slice(0, Avvio.PER_PAGINA).forEach(b => Avvio.prepara(b.versione_id)), 300)
}

// home da studio (12/12, Matteo: "ricorda ancora troppo Spotify"): niente scorciatoie e scaffali di copertine.
// In cima cosa è cambiato (ultime versioni, per giorno), sotto i progetti in lista con l'avanzamento degli stati
const ORDINE_STATI = ['master', 'mix', 'premix', 'rec', 'prod', 'demo']
function contaStati(brani) {
  const m = new Map()
  for (const b of brani) if (b.stato) m.set(b.stato, (m.get(b.stato) || 0) + 1)
  return ORDINE_STATI.filter(k => m.has(k)).map(k => [k, m.get(k)])
}
const testoStati = c => c.map(([k, n]) => `${n} ${k}`).join(', ')
function rigaProgetto(p) {
  const bs = braniDi(p.id), c = contaStati(bs), ctx = 'progetto:' + p.id
  // l'artista solo se dice qualcosa in più del titolo (QA 12/12: "LEA GAVINO" sopra "Lea Gavino · …")
  const sotto = [norm(p.artista) !== norm(p.titolo) && p.artista, nBrani(bs.length)].filter(Boolean).join(' · ')
  return `<a class="prog-riga" href="#/progetto/${p.id}">${coverHtml(p)}
    <span class="pr-t"><b>${p.fissato ? `<span class="pr-fis" title="Fissato">${IC.spillo}</span>` : ''}${esc(p.titolo)}</b><small>${esc(sotto)}</small></span>
    <span class="pr-q">${quando(p.modificato)}</span>
    ${bs.some(suonabile) ? `<button class="pv ${suonaCtx(ctx) ? 'suona' : ''}" data-suona="${ctx}" title="Riproduci">${suonaCtx(ctx) ? IC.pausa : IC.play}</button>` : '<span></span>'}</a>`
}
const nuovoProgettoRiga = () => `<a class="prog-riga nuova" href="#" data-az="nuovo-progetto"><div class="cover">${IC.piu}</div><span class="pr-t"><b>Nuovo progetto</b><small>o trascina qui una cartella di bounce</small></span></a>`

// 12/12 (Matteo): via il titolo "Progetti"; lente e ingranaggio sulla riga dei filtri, a destra. La usa anche la home classica
function rigaFiltri() {
  const autori = S.filtro === 'autori'
  const az = `<span class="sez-az"><button class="ic tondo-ic sez-cerca" data-az="cerca-tel" title="Cerca">${IC.cerca}</button><button class="ic tondo-ic" data-az="impostazioni" title="Impostazioni">${IC.ingranaggio}</button></span>`
  return `<div class="filtri-riga"><div class="chips">${[['progetti', 'Progetti'], ['autori', 'Autori']].map(([f, t]) =>
    `<button data-az="filtro" data-arg="${f}" class="${(f === 'autori') === autori ? 'on' : ''}">${t}</button>`).join('')}</div>${az}</div>`
}

// home classica (12/12, Matteo): quella di Bounces, saluto + scorciatoie + card. La sceglie il tema ("home": "classica")
function pagHomeClassica() {
  const h = new Date().getHours(), ciao = h < 5 ? 'Buonanotte' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'
  // stessa riga dei menu della pagina Progetti (13/12, Matteo): filtri, lente e ingranaggio ci sono con qualsiasi tema
  const saluto = `<h1 class="saluto">${ciao}</h1>${rigaFiltri()}`
  const tutti = progettiOrdinati(), recenti = S.lib.progetti.slice(0, 8)
  if (!tutti.length) return `<div class="pagina sopra">${saluto}
    <div class="vuoto"><b>Ancora niente qui</b>Trascina una cartella di bounce per creare il primo progetto:
    i file vanno nel tuo Dropbox, in Applicazioni/Bounces Studio.<br><br>
    <button class="btn pieno" data-az="nuovo-progetto">Nuovo progetto</button></div></div>`
  const fissati = tutti.filter(p => p.fissato)
  const nuovi = S.lib.brani.slice().sort((a, b) => b.creato - a.creato).slice(0, 5)
  return `<div class="sfondo-alto" style="--c:${coloreDi(recenti[0])}"></div>
  <div class="pagina sopra">
    ${saluto}
    <div class="scorciatoie">${recenti.map(p => {
      const ctx = 'progetto:' + p.id
      return `<a class="scorciatoia" href="#/progetto/${p.id}">${coverHtml(p)}<b>${esc(p.titolo)}</b>
        ${braniDi(p.id).some(suonabile) ? `<button class="pv ${suonaCtx(ctx) ? 'suona' : ''}" data-suona="${ctx}">${suonaCtx(ctx) ? IC.pausa : IC.play}</button>` : ''}</a>`
    }).join('')}</div>
    <div class="sezione-t"><h2>Aggiornati di recente</h2><a href="#/progetti">Mostra tutto</a></div>
    <div class="fila"><a class="card nuova" href="#" data-az="nuovo-progetto"><div class="cw"><div class="cover">${IC.piu}</div></div><b>Nuovo progetto</b><small>o trascina qui una cartella di bounce</small></a>${S.lib.progetti.map(card).join('')}</div>
    ${fissati.length ? `<div class="sezione-t"><h2>Fissati</h2></div><div class="fila">${fissati.map(card).join('')}</div>` : ''}
    ${S.autori.length ? `<div class="sezione-t"><h2>I tuoi autori</h2><a href="#/libreria" data-az="filtro" data-arg="autori">Mostra tutto</a></div>
      <div class="fila">${S.autori.map(cardAutore).join('')}</div>` : ''}
    <div class="sezione-t"><h2>Aggiunti di recente</h2></div>
  </div>
  ${tracklist(nuovi, { multi: true })}`
}

// HOME con la casetta (15/12, Matteo): l'app si apre qui. Commenti nuovi degli artisti, ascoltati di recente, più ascoltati.
// Un brano conta come ascoltato dopo 10 s (vedi Conta); i numeri partono dal 15/12
// ascolti e "Ascoltati di recente" sono del brano, non della versione: con "Brano a parte" in Home conta una riga sola,
// quella della versione attiva (21/12)
const unaPerBrano = b => !b.vero || b.versione_id === S.perBrano.get(b.vero)?.versione_id
const braniRecenti = () => S.lib.brani.filter(b => b.ascoltato && unaPerBrano(b)).sort((a, b) => b.ascoltato - a.ascoltato).slice(0, 8)
// "Più ascoltati" (15/12, Matteo: "capire quali demo vengono ascoltate di più, non mi interessa da chi"): i tuoi ascolti + quelli dal link
const dalLink = bid => { bid = branoVero(bid); const a = (S.ascoltiLink || []).find(x => x.brano_id === bid); return a ? a.volte : 0 }
const totAscolti = b => (b.ascolti || 0) + dalLink(b.id)
const braniTop = () => S.lib.brani.filter(b => totAscolti(b) && unaPerBrano(b)).sort((a, b) => totAscolti(b) - totAscolti(a) || (b.ascoltato || 0) - (a.ascoltato || 0)).slice(0, 10)
const nAscolti = n => n === 1 ? '1 ascolto' : `${n} ascolti`
function rigaHome(b, ctx, destra, i = null, sottoHtml = null) {
  const p = S.perId.get(b.progetto_id), x = S.info.get(b.id), c = S.coda[S.i], ora = c && c.bid === b.id, suona = ora && !A.paused
  const sotto = [p && p.titolo, b.etichetta].filter(Boolean).join(' · ')
  return `<div class="h-riga ${ora ? 'ora' : ''} ${suonabile(b) ? '' : 'spento'}" data-az="suona-h" data-arg="${ctx}:${b.id}" role="button" title="Riproduci">
    ${i != null ? `<span class="h-n">${i + 1}</span>` : ''}${coverHtml(p)}
    <span class="h-t"><span class="riga-titolo"><b>${esc(x.nome)}</b>${ora ? `<span class="eq eq-tit ${suona ? '' : 'ferma'}"><i></i><i></i><i></i></span>` : ''}</span>${sottoHtml ?? `<small>${esc(sotto)}</small>`}</span>
    <span class="h-q">${destra}</span></div>`
}
function pagHome() {
  const az = `<span class="sez-az"><button class="ic tondo-ic sez-cerca" data-az="cerca-tel" title="Cerca">${IC.cerca}</button><button class="ic tondo-ic" data-az="impostazioni" title="Impostazioni">${IC.ingranaggio}</button></span>`
  const com = S.lib.commenti_nuovi || [], rec = braniRecenti(), top = braniTop()
  const comHtml = com.length ? `<div class="sezione-t"><h2>Commenti nuovi</h2><button class="link-piccolo" data-az="letti-tutti">Segna come letti</button></div>
    <div class="h-lista">${com.slice(0, 6).map(m => {
      const b = S.perBrano.get(m.brano_id), x = b && S.info.get(b.id)
      if (!b) return ''
      const nome = m.autore || 'Artista'
      return `<div class="h-riga h-com" data-az="commento-h" data-arg="${m.id}" role="button" title="Ascolta da questo punto">
        <div class="avatar" style="background-color:${coloreTesto(norm(nome))}">${esc(iniziali(nome))}</div>
        <span class="h-t"><span class="riga-titolo"><b>${esc(nome)}</b><span class="h-su">su ${esc(x.nome)}${m.etichetta ? ' · ' + esc(m.etichetta) : ''}</span><span class="h-quando">· ${quando(m.creato)}</span></span><small class="h-testo">${esc(m.testo)}</small></span>
        <span class="h-q">${m.secondi != null ? `<em class="h-min" title="Il punto del brano">${tempo(m.secondi)}</em>` : ''}</span></div>`
    }).join('')}</div>` : ''
  // ascolti dai link condivisi (15/12): solo numeri anonimi, per brano
  const dl = (S.ascoltiLink || []).filter(a => S.perBrano.has(a.brano_id)).slice(0, 8)
  const linkHtml = dl.length ? `<div class="sezione-t"><h2>Ascolti dai link</h2></div><div class="h-lista">${dl.map(a => {
    const b = S.perBrano.get(a.brano_id), medio = a.fino / a.volte, pc = a.durata ? Math.min(100, Math.round(a.fino / a.durata * 100)) : null
    const sotto = `<small>In media fino a ${tempo(medio)}${pc != null ? ` · ${pc}%` : ''}</small>${pc != null ? `<span class="h-barra"><i style="width:${pc}%"></i></span>` : ''}`
    return rigaHome(b, 'link', `${nAscolti(a.volte)}<small>${quando(a.ultimo)}</small>`, null, sotto)
  }).join('')}</div>` : ''
  const vuoto = !rec.length && !dl.length ? `<div class="vuoto h-vuoto"><b>Ancora niente qui</b>Ascolta un brano per almeno 10 secondi: qui trovi gli ultimi ascoltati e quante volte hai sentito ogni brano.</div>` : ''
  return `<div class="pagina sopra home">
    <div class="sezione-t h-testa"><h2>Home</h2>${az}</div>
    <button class="zona-auto h-carica" data-az="carica-auto">${IC.piuCerchio}<span><b>Carica bounce</b></span></button>  <!-- anche in Home: è la cosa che si fa di più (15/12 notte, Matteo) -->
    ${comHtml}
    ${linkHtml}
    ${rec.length ? `<div class="sezione-t"><h2>Ascoltati di recente</h2></div><div class="h-lista">${rec.map(b => rigaHome(b, 'recenti', quando(b.ascoltato))).join('')}</div>` : ''}
    ${top.length ? `<div class="sezione-t"><h2>Più ascoltati</h2></div><div class="h-lista">${top.map((b, i) => rigaHome(b, 'top', `${nAscolti(totAscolti(b))}${dalLink(b.id) ? `<small>${dalLink(b.id)} dal link</small>` : ''}`, i)).join('')}</div>` : ''}
    ${vuoto}</div>`
}
// i commenti degli artisti si segnano letti (sul brano aperto o tutti dalla Home)
function segnaLetti(ids) {
  if (!ids.length || S.ospite) return
  const via = new Set(ids)
  S.lib.commenti_nuovi = (S.lib.commenti_nuovi || []).filter(m => !via.has(m.id))
  api('POST', '/api/commenti/letti', { ids }).catch(() => {})
}

function pagProgetti() {
  return `<div class="pagina sopra"><div class="sezione-t"><h2>Tutti i progetti</h2></div>
    <div class="prog-lista">${progettiOrdinati().map(rigaProgetto).join('')}${nuovoProgettoRiga()}</div></div>`
}

function pagLibreria() {
  if (temaAttivo()?.disp.home === 'classica' && S.filtro !== 'autori') return pagHomeClassica()  // 15/12: la classica del tema sta in Progetti
  const tutti = progettiOrdinati(), autori = S.filtro === 'autori'
  const testa = `<div class="sezione-t"><h2>Progetti</h2><span class="sez-az"><button class="ic tondo-ic sez-cerca" data-az="cerca-tel" title="Cerca">${IC.cerca}</button><button class="ic tondo-ic" data-az="impostazioni" title="Impostazioni">${IC.ingranaggio}</button></span></div>`  // il + tolto (12/12): si crea da "Carica bounce" e da "Nuovo progetto" in fondo
  if (!tutti.length) return `<div class="pagina sopra">${testa}
    <div class="vuoto"><b>Ancora niente qui</b>Trascina una cartella di bounce per creare il primo progetto:
    i file vanno nel tuo Dropbox, in Applicazioni/Bounces Studio.<br><br>
    <button class="btn pieno" data-az="nuovo-progetto">Nuovo progetto</button></div></div>`
  let lista
  if (autori) { const tmp = document.createElement('div'); disegnaLibreria(tmp); lista = `<nav>${tmp.innerHTML}</nav>` }
  else {
    const pref = preferiti(), ctx = 'preferiti'
    const rigaPref = pref.length ? `<a class="prog-riga" href="#/preferiti"><div class="cover preferiti">${IC.cuorePieno}</div>
      <span class="pr-t"><b>Preferiti</b><small>${nBrani(pref.length)}</small></span><span class="pr-q"></span>
      ${pref.some(suonabile) ? `<button class="pv ${suonaCtx(ctx) ? 'suona' : ''}" data-suona="${ctx}" title="Riproduci">${suonaCtx(ctx) ? IC.pausa : IC.play}</button>` : '<span></span>'}</a>` : ''
    lista = `<div class="prog-lista">${rigaPref}${tutti.map(rigaProgetto).join('')}${nuovoProgettoRiga()}</div>`
  }
  return `<div class="pagina sopra senza-titolo">
    <button class="zona-auto" data-az="carica-auto">${IC.piuCerchio}<span><b>Carica bounce</b></span></button>  <!-- solo il titolo (15/12 notte, Matteo) -->
    ${rigaFiltri()}
    ${lista}</div>`
}

// Condivisi (12/12): sul telefono è una scheda in basso, al posto dei Preferiti
function pagCondivisi() {
  const lista = S.lib.condivisi || []
  return `<div class="pagina sopra"><div class="sezione-t"><h2>Condivisi</h2></div>
    <form class="link-condiviso" autocomplete="off"><input class="campo" name="link" type="text" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="Incolla un link d’ascolto" aria-label="Link d’ascolto">
      <button class="btn pieno">Aggiungi</button></form>
    ${lista.length ? `<div class="prog-lista">${lista.map(c => `<a class="prog-riga" href="#/ascolta/${esc(c.k)}">
      ${coverCondiviso(c)}
      <span class="pr-t"><b>${esc(c.titolo || 'Progetto')}</b><small>${esc([c.autore ? 'Autore' : c.artista, c.n ? nBrani(+c.n || 0) : ''].filter(Boolean).join(' · ') || 'Condiviso con te')}</small></span>
      <span class="pr-q">${c.aggiunto ? quando(c.aggiunto) : ''}</span><span></span></a>`).join('')}</div>`
      : `<div class="vuoto"><b>Ancora niente</b>Qui finiscono i progetti che altri produttori ti condividono: apri il loro link d’ascolto con InPlace e si aggiungono da soli, oppure incollalo qui sopra.</div>`}</div>`
}

function pagCerca() {
  const testo = $('#cerca').value.trim(), q = norm(testo)
  if (!q) {
    // 12/12 (Matteo): via "Sfoglia tutto" con le tessere colorate (era Spotify): la lista dei progetti c'è già
    return `<div class="pagina sopra"><div class="vuoto cerca-vuoto"><b>Cerca nella tua musica</b>Progetti, brani e autori: scrivi un titolo o un nome.</div></div>`
  }
  const progetti = S.lib.progetti.filter(p => norm(p.titolo + ' ' + p.artista).includes(q))
  const autori = S.autori.filter(a => norm(a.nome).includes(q))
  const brani = S.lib.brani.filter(b => norm(b.titolo + ' ' + (b.artista || '')).includes(q))
  if (!progetti.length && !autori.length && !brani.length) {
    return `<div class="pagina sopra"><div class="vuoto"><b>Nessun risultato per “${esc(testo)}”</b>Controlla l'ortografia o prova un'altra parola.</div></div>`
  }
  const primo = autori.find(a => norm(a.nome) === q) || progetti[0] || autori[0]
  let alto = ''
  if (primo) {
    const eAutore = !!primo.chiave
    const ctx = eAutore ? 'autore:' + primo.chiave : 'progetto:' + primo.id
    alto = `<a class="principale-ris" href="${eAutore ? '#/autore/' + encodeURIComponent(primo.chiave) : '#/progetto/' + primo.id}">
      ${eAutore ? avatarHtml(primo) : coverHtml(primo)}<b>${esc(eAutore ? primo.nome : primo.titolo)}</b>
      <small>${eAutore ? nBrani(primo.brani.length) : esc(sottoProgetto(primo))}<span class="chip">${eAutore ? 'Autore' : 'Progetto'}</span></small>
      <button class="pv" data-suona="${esc(ctx)}">${suonaCtx(ctx) ? IC.pausa : IC.play}</button></a>`
  }
  return `<div class="pagina sopra">
    <div class="risultati-alto">
      ${alto ? `<div><div class="sezione-t"><h2>Risultato principale</h2></div>${alto}</div>` : ''}
      ${brani.length ? `<div><div class="sezione-t"><h2>Brani</h2></div>${tracklist(brani.slice(0, 4), { multi: true })}</div>` : ''}
    </div>
    ${brani.length > 4 ? `<div class="sezione-t"><h2>Tutti i brani</h2></div>${tracklist(brani, { multi: true })}` : ''}
    ${progetti.length ? `<div class="sezione-t"><h2>Progetti</h2></div><div class="fila piccola">${progetti.map(card).join('')}</div>` : ''}
    ${autori.length ? `<div class="sezione-t"><h2>Autori</h2></div><div class="fila persone">${autori.map(cardAutore).join('')}</div>` : ''}
  </div>`
}

function bottonePlay(ctx, brani) {
  if (!brani.some(suonabile)) return ''
  return `<button class="pv grande" data-suona="${esc(ctx)}" title="Riproduci">${suonaCtx(ctx) ? IC.pausa : IC.play}</button>`
}

// offline (09/11): tasto freccia nel tondo accanto al play, verde quando tutto è sul dispositivo
function bottoneOffline(tipo, id, brani) {
  const on = Off.scelto(tipo, id), { tot, fatti } = Off.conta(brani)
  const titolo = !on ? 'Rendi disponibile offline' : fatti < tot ? `Scarico per l’offline: ${fatti} di ${tot}` : 'Disponibile offline: tocca per toglierlo'
  return `<button class="ic offline ${on ? 'on' : ''} ${on && fatti < tot ? 'arriva' : ''}" data-az="offline" data-arg="${tipo}:${id}" title="${titolo}">${on ? IC.offline : IC.offlineVuoto}${on && fatti < tot ? `<small>${fatti}/${tot}</small>` : ''}</button>`
}
// freccina verde nella lista della libreria
function iconaOffline(brani, scelto) {
  if (!scelto) return ''
  const { tot, fatti } = Off.conta(brani)
  return `<span class="off-ic ${fatti < tot ? 'arriva' : ''}">${IC.offline}</span>`
}

function pagProgetto(arg) {
  const p = S.perId.get(+arg)
  if (!p) return '<div class="pagina sopra"><div class="vuoto"><b>Progetto non trovato</b></div></div>'
  const brani = braniDi(p.id), ctx = 'progetto:' + p.id, col = coloreDi(p)
  const durata = brani.reduce((s, b) => s + (b.durata || 0), 0)
  const senza = brani.filter(b => !b.audio).length
  return `<section class="testa" style="--c:${col}">
      <div class="${coverClasse(p)} cambiabile" ${coverStile(p, true)} data-az="cover" title="Cambia copertina (o trascinaci un'immagine)"><span class="cambia">Scegli foto</span></div>
      <div class="info">
        <span class="tipo">Progetto</span>
        <input class="campo titolo-grande" data-progetto="titolo" value="${esc(p.titolo)}" spellcheck="false">
        <div class="meta"><span>${new Date(p.creato * 1000).getFullYear()} • ${nBrani(brani.length)}${durata ? ', ' + minuti(durata) : ''}${senza ? ` • ${senza} senza audio` : ''}${p.condivisione?.url ? ' • <b class="condiviso">Condiviso</b>' : ''}${p.scaricabile ? ' • <b class="condiviso">Scaricabile</b>' : ''}</span></div>
      </div>
    </section>
    <div class="dopo-testa" style="--c:${col}">
      <div class="azioni">
        ${bottonePlay(ctx, brani)}
        ${bottoneOffline('p', p.id, brani)}
        <button class="ic ${p.fissato ? 'on' : ''}" data-az="fissa" title="${p.fissato ? 'Togli dai fissati' : 'Fissa in alto nella libreria'}">${IC.spillo}</button>
        <button class="ic" data-az="aggiungi" title="Aggiungi brani">${IC.piuCerchio}</button>
        <button class="ic" data-az="menu-progetto" title="Altre opzioni">${IC.altro}</button>
        ${brani.length > 1 ? tastoOrdine(modoOrdine(p), 'ordine-brani') : ''}
      </div>
      <textarea class="campo nota-progetto" data-progetto="nota" rows="1" placeholder="Note del progetto">${esc(p.nota)}</textarea>
      ${tracklist(brani, { ordinabile: true })}
      <div class="zona-file" data-az="aggiungi">Trascina qui file audio o una cartella per aggiungere brani. Sopra un brano diventa una nuova versione.</div>
    </div>`
}

function pagAscolta() {
  const p = S.lib.progetti[0], brani = braniDi(p.id), col = coloreDi(p)
  // ingranaggio (lingua) solo per chi apre il link senza account: chi è collegato o in ascolto ha già le sue impostazioni (15/12 notte)
  const gearOspite = !Dbx.collegato() && !Ascolto.attivo()
  // un produttore con InPlace collegato può tenerlo nei suoi "Condivisi" (12/12)
  // chi è in "solo ascolto" (autori, artisti) li tiene sul dispositivo; chi apre un link e basta può iniziare a farlo da qui
  const asc = Ascolto.attivo(), mio = Dbx.collegato() || asc
  const gia = asc ? Ascolto.lista().some(c => c.k === S.ospite.chiave) : mio && Archivio.lib && (Archivio.lib.condivisi || []).some(c => c.k === S.ospite.chiave)
  const barraMio = mio ? `<div class="ospite-mio"><a href="#/" class="btn">${IC.indietro} ${asc ? 'I tuoi ascolti' : 'La tua libreria'}</a></div>` : ''
  const statoMio = !mio ? `<div class="ospite-stato"><button class="link-btn" data-az="salva-ascolto">${IC.piu} Salva in InPlace</button><span>· lo ritrovi qui, senza account</span></div>` : gia
    ? `<div class="ospite-stato">${IC.condivisi}<span>${asc ? 'Nei tuoi ascolti' : 'Nei tuoi Condivisi'}</span> · <button class="link-btn" data-az="togli-condiviso">Togli</button></div>`
    : `<div class="ospite-stato"><button class="link-btn" data-az="aggiungi-condiviso">${IC.piu} ${asc ? 'Aggiungi ai tuoi ascolti' : 'Aggiungi ai Condivisi'}</button></div>`
  return barraMio + `<section class="testa" style="--c:${col}">${coverHtml(p, p.autore ? 'tonda' : '')}
      <div class="info"><span class="tipo">${p.autore ? 'Autore · i tuoi brani' : 'Ascolto condiviso'}</span><h1 class="titolo-grande">${esc(p.titolo)}</h1>
        <div class="meta">${p.artista ? `<b>${esc(p.artista)}</b> • ` : ''}<span>${nBrani(brani.length)}${p.durata ? ', ' + minuti(p.durata) : ''}</span></div>${statoMio}</div>
    </section>
    <div class="dopo-testa" style="--c:${col}">
      ${gearOspite || p.scaricabile || brani.length > 1 ? `<div class="azioni">${gearOspite ? `<button class="ic imp-ascolto" data-az="impostazioni-ascolto" title="Impostazioni">${IC.ingranaggio}</button>` : ''}${p.scaricabile ? `<button class="ic" data-az="scarica-tutti" title="Scarica tutti i brani">${IC.scarica}</button>` : ''}${brani.length > 1 ? tastoOrdine(p.ordine_brani, 'ordine-ospite', ORDINI_OSPITE(brani)) : ''}</div>` : ''}  <!-- via il play grande (12/12, Matteo): si tocca il brano -->
      ${tracklist(brani)}
      <p class="nota-ospite">Brani inediti condivisi con InPlace. ${p.scaricabile ? 'Puoi scaricarli per te' : 'Sono qui per l’ascolto'}: non girare il link e non diffonderli senza il permesso dell’autore. Chi te li ha mandati vede quante volte vengono ascoltati, in forma anonima. <a href="privacy.html" target="_blank" rel="noopener">Privacy e segnalazioni</a></p>
    </div>`
}

function pagAutore(chiave) {
  const a = S.perAutore.get(chiave)
  if (!a) return '<div class="pagina sopra"><div class="vuoto"><b>Autore non trovato</b></div></div>'
  const ctx = 'autore:' + a.chiave, col = coloreTesto(a.chiave)
  const con = new Map()
  for (const b of a.brani) for (const x of S.info.get(b.id).autori) { const k = norm(x); if (k !== a.chiave) con.set(k, (con.get(k) || 0) + 1) }
  const spesso = [...con].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k]) => S.perAutore.get(k)).filter(Boolean)
  const puo = !S.ospite, haFoto = !!urlFotoAutore(a)
  return `<section class="testa" style="--c:${col}">${puo ? `<div class="avatar-cambia" data-az="foto-autore" title="${haFoto ? 'Cambia foto' : 'Metti una foto'}">${avatarHtml(a, 'cambiabile')}</div>` : avatarHtml(a)}
      <div class="info"><span class="tipo">${a.scrive ? 'Autore' : esc(RUOLI.filter(([k]) => a.ruoli?.has(k)).map(([k]) => NOMI_RUOLI[k]).join(' • ') || 'Credits')}</span><h1 class="titolo-grande">${esc(a.nome)}</h1>
        <div class="meta"><span>${nBrani(a.brani.length)} in ${a.progetti === 1 ? '1 progetto' : a.progetti + ' progetti'}${puo && S.lib.autori_condivisi?.[a.chiave]?.url ? ' • <b class="condiviso">Condiviso</b>' : ''}</span>${puo && haFoto ? '<button class="link-piccolo" data-az="togli-foto-autore">Togli foto</button>' : ''}</div></div>
    </section>
    <div class="dopo-testa" style="--c:${col}">
      <div class="azioni">${bottonePlay(ctx, a.brani)}${puo && a.scrive ? `<button class="ic" data-az="menu-autore" title="Altre opzioni">${IC.altro}</button>` : ''}${a.brani.length > 1 ? tastoOrdine(modoAutori() === 'personale' ? 'alfabetico' : modoAutori(), 'ordine-autore') : ''}</div>
      ${tracklist(ordinaAutore(a.brani), { multi: true })}
      ${spesso.length ? `<div class="pagina"><div class="sezione-t"><h2>Scrive spesso con</h2></div><div class="fila persone">${spesso.map(cardAutore).join('')}</div></div>` : ''}
    </div>`
}

function pagPreferiti() {
  const brani = preferiti(), col = '#5038a0'
  return `<section class="testa" style="--c:${col}"><div class="cover preferiti">${IC.cuorePieno}</div>
      <div class="info"><span class="tipo">Playlist</span><h1 class="titolo-grande">Preferiti</h1>
        <div class="meta"><span>${nBrani(brani.length)}</span></div></div>
    </section>
    <div class="dopo-testa" style="--c:${col}">
      <div class="azioni">${bottonePlay('preferiti', brani)}${brani.length ? bottoneOffline('pref', 0, brani) : ''}</div>
      ${brani.length ? tracklist(brani, { multi: true }) : '<div class="vuoto"><b>I tuoi preferiti finiscono qui</b>Premi la stella su un brano.</div>'}
    </div>`
}

function pagCartella(arg) {
  const f = S.lib.cartelle.find(x => x.id === +arg)
  if (!f) return '<div class="pagina sopra"><div class="vuoto"><b>Cartella non trovata</b></div></div>'
  const dentro = progettiOrdinati().filter(p => p.cartella_id === f.id)
  return `<section class="testa" style="--c:#4a4a4a"><div class="cover cartella">${IC.cartella}</div>
      <div class="info"><span class="tipo">Cartella</span>
        <input class="campo titolo-grande" data-cartella="titolo" value="${esc(f.titolo)}" spellcheck="false">
        <div class="meta"><span>${dentro.length === 1 ? '1 progetto' : dentro.length + ' progetti'}</span></div></div>
    </section>
    <div class="dopo-testa" style="--c:#4a4a4a">
      <div class="azioni"><button class="btn pericolo" data-az="elimina-cartella" data-arg="${f.id}">${IC.cestino} Elimina cartella</button></div>
      <div class="pagina">${dentro.length ? `<div class="griglia">${dentro.map(card).join('')}</div>`
        : '<div class="vuoto" style="margin:0"><b>Cartella vuota</b>Apri un progetto e dai “Sposta in” dal menu ⋯</div>'}</div>
    </div>`
}

// --- pannello "in riproduzione" / dettagli del brano ---
async function apriBrano(bid, forza = false) {
  S.schermo = false
  const b = S.perBrano.get(bid), vero = branoVero(bid)
  if (S.pann && S.pann.bid === vero && !forza) { S.pann = null; return ridisegna() }
  if (!b) return
  try {
    S.pann = { bid: vero, prog: await api('GET', `/api/progetti/${b.progetto_id}`) }
    S.scelta = bid
    segnaLetti((S.lib.commenti_nuovi || []).filter(m => m.brano_id === vero).map(m => m.id))
  } catch (e) { return sbaglio(e) }
  ridisegna()
  $('#pannello').scrollTop = 0
  ricalcola(b.versione_id)
}

function pannello() {
  const el = $('#pannello')
  const b = S.pann && S.pann.prog.brani.find(x => x.id === S.pann.bid)
  document.body.classList.toggle('con-pannello', !!b)
  if (!b) { el.hidden = true; return }
  const p = S.perId.get(b.progetto_id) || S.pann.prog, x = scomponi(b.titolo)
  const v = b.versioni.find(y => y.id === b.versione_attiva) || b.versioni[b.versioni.length - 1]
  const c = S.coda[S.i], suonaQuesta = c && c.vid === v.id
  const lb = S.perBrano.get(b.id) || {}
  el.hidden = false
  const su = el.scrollTop
  el.innerHTML = `
    <div class="pn-testa"><a href="#/progetto/${p.id}">${esc(p.titolo)}</a><button class="ic tondo-ic" data-az="chiudi" title="Chiudi">${IC.chiudi}</button></div>
    ${coverHtml(p, 'pn-cover')}
    <canvas id="onda-pn" data-v="${v.id}" title="${v.audio ? 'Clicca per ascoltare da qui' : ''}"></canvas>
    <div class="pn-tempi"><span id="pn-ora">${suonaQuesta ? tempo(A.currentTime) : '0:00'}</span><span>${tempo(v.durata)}</span></div>
    <div class="pn-titolo"><div class="pn-tt"><b class="pn-nome">${esc(x.nome)}</b><span class="pn-art">${esc(maiu(b.artista || x.interprete || p.artista || ''))}</span></div>
      <button class="ic matita-pn" data-az="modifica-brano" title="Modifica titolo, artista, autori...">${IC.matita}</button>
      <button class="ic cuore ${lb.preferito ? 'on' : ''}" data-az="cuore" data-arg="${b.id}">${lb.preferito ? IC.cuorePieno : IC.cuore}</button></div>
    <div class="carta"><h3>Versioni <button class="btn" data-az="nuova-versione">${IC.piu} Nuova</button></h3>
      <div class="versioni">${b.versioni.slice().reverse().map(y => `
        <div class="ver-riga ${c && c.vid === y.id ? 'in-ascolto' : ''}" data-v="${y.id}">
          ${y.audio ? `<button class="ic" data-az="suona-versione" title="Ascolta questa versione">${c && c.vid === y.id && !A.paused ? IC.pausa : IC.play}</button>` : '<span></span>'}
          <span class="ver-nome"><input class="campo" data-etichetta value="${esc(y.etichetta)}" spellcheck="false">${sceltaStato(y.id, y.stato)}</span>
          <span class="muted">${quando(y.creato)}${y.durata ? ' · ' + tempo(y.durata) : ''}${y.commenti.length ? ' · ' + y.commenti.length + ' comm.' : ''}</span>
          ${y.id === v.id ? '<span class="attiva-tag">attiva</span>' : '<button class="link-btn" data-az="rendi-attiva">Rendi attiva</button>'}
          ${y.audio ? `<button class="ic" data-az="scarica" title="Scarica l'originale">${IC.scarica}</button>` : '<button class="link-btn" data-az="collega">Carica audio</button>'}
          ${b.versioni.length > 1 ? `<button class="ic" data-az="elimina-versione" title="Elimina versione">${IC.cestino}</button>` : '<span></span>'}
        </div>`).join('')}</div>
    </div>
    <div class="carta"><h3>Info</h3>
      <div class="pn-meta">
        <label>BPM<input class="campo" data-versione="bpm" inputmode="decimal" value="${v.bpm ?? ''}" placeholder="${v.bpm_auto ? Math.round(v.bpm_auto) + ' (auto)' : '—'}"></label>
        <label>Tonalità<input class="campo" data-versione="tonalita" value="${esc(v.tonalita ?? '')}" placeholder="${esc(v.tonalita_auto ? v.tonalita_auto + ' (auto)' : '—')}"></label>
      </div>
      <button class="btn" data-az="analizza" ${v.audio ? '' : 'disabled'} title="Stima BPM e tonalità dall'audio">Analizza l'audio</button>
    </div>
    <div class="carta"><h3>Commenti · ${esc(v.etichetta)}</h3>
      <div class="commenti">${v.commenti.length ? v.commenti.map(m => `
        <div class="commento" data-c="${m.id}">
          ${m.secondi != null ? `<button class="tempo" data-t="${m.secondi}" title="Vai a questo punto">${tempo(m.secondi)}</button>` : '<span class="tempo senza-t">—</span>'}
          <p>${m.autore ? `<b class="autore-c">${esc(m.autore)}</b> ` : ''}${esc(m.testo)}</p>
          <button class="ic" data-az="elimina-commento" title="Elimina">${IC.chiudi}</button>
          <small>${quando(m.creato)}${m.ospite && m.autore ? ` · <button class="link-btn" data-az="blocca-ospite">Blocca ${esc(m.autore)}</button>` : ''}</small>
        </div>`).join('') : '<p class="muted" style="margin:0 8px 4px">Nessun commento. Mentre ascolti, scrivi qui: resta segnato il minuto.</p>'}</div>
      <form class="nuovo-commento" data-v="${v.id}">
        <label class="chk"><input type="checkbox" name="a_tempo" ${suonaQuesta ? 'checked' : ''} ${v.audio ? '' : 'disabled'}> al minuto <b data-ora-commento>${tempo(suonaQuesta ? A.currentTime : 0)}</b></label>
        <div class="fila-c"><input name="testo" placeholder="Scrivi un commento" autocomplete="off"><button class="btn pieno">Invia</button></div>
      </form>
    </div>
    <div class="carta crediti"><h3>Credits<span class="cr-tasti">${creditiDi(b, x).length ? `<button class="btn" data-az="modifica-brano">${IC.matita} Modifica</button>` : `<button class="btn" data-az="modifica-brano">${IC.piu} Aggiungi</button>`}<button class="btn" data-az="crediti-brano" title="Esporta i credits in PDF, per la distribuzione">PDF</button></span></h3>
      ${(() => { const art = artistaBrano(b, x), cr = creditiDi(b, x)
        // come su Spotify: l'artista una riga sola, "Artista principale • Compositore • Paroliere"
        const suo = art && cr.find(c => norm(c.n) === norm(art)), altri = cr.filter(c => c !== suo)
        return `${art ? `<div class="cr-riga"><b>${esc(art)}</b><small>Artista principale${suo ? ' • ' + esc(ruoliScritti(suo)) : ''}</small></div>` : ''}${altri.map(c => `<div class="cr-riga"><b>${esc(c.n)}</b><small>${esc(ruoliScritti(c))}</small></div>`).join('')}${cr.length ? '' : `<p class="muted cr-vuoto">Autori, produttore, musicisti, missaggio e mastering: tocca Aggiungi</p>`}` })()}
    </div>
    <div class="carta"><h3>Testo</h3>
      <textarea class="campo" data-brano="nota" rows="8" placeholder="Il testo del brano">${esc(b.nota)}</textarea>
    </div>
    <div class="pn-fondo"><button class="btn pericolo" data-az="elimina-brano">${IC.cestino} Elimina brano</button></div>`
  el.scrollTop = su
  S.pannOnda = { vid: v.id, picchi: v.picchi, durata: v.durata, commenti: v.commenti, audio: v.audio, bid: b.id }
  disegnaOndaPannello()
}

// --- player ---
// A è il brano che suona. I wav sono pesanti e Dropbox ci mette un attimo a dare il primo pezzo: per far partire
// il play subito si tengono pronti in anticipo (senza toccare la qualità) il brano sotto il mouse e il prossimo della coda
let A = new Audio()
A.preload = 'auto'
const pronti = new Map()  // vid → <audio> già in caricamento
const MAX_PRONTI = 3
// su iPhone un solo <audio> per sempre: se si cambia elemento, o ce ne sono altri carichi, la schermata di blocco
// perde il brano (non lo vede in play e mostra solo ±10 s). Lì si tiene pronto solo il link del prossimo
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
// iOS fa suonare un <audio> senza tocco solo se è già stato "acceso" da un tocco: lo si fa al primo, così il play
// funziona anche quando il link arriva dopo un attimo, e a schermo bloccato col brano successivo
if (IOS) document.addEventListener('touchend', function sblocca() {
  document.removeEventListener('touchend', sblocca, true)
  if (!A.getAttribute('src')) A.load()
}, true)

// AVVIO RAPIDO (12/12, idea di Matteo: "prevedere la mossa dell'ascoltatore").
// Su iPhone in 4G un WAV aspetta 2-3 s la prima risposta di Dropbox. Allora:
// - aperto un progetto, in sottofondo si scaricano i primi 10 s dei primi brani (e del prossimo in coda), uno alla volta
// - al play quei 10 s suonano subito dalla memoria (Web Audio); intanto il vero <audio> si mette pronto al punto
//   dove finiscono (muto, poi in pausa), e alla fine dei 10 s si passa a lui. Un solo <audio>: la schermata di blocco resta
// - mentre suonano i 10 s, A finge di essere in play (paused/currentTime/play/pause sull'elemento stesso), così
//   barra, tasti e schermata di blocco funzionano senza toccare il resto del codice
// Solo WAV (PCM 16/24/32 bit o float), solo con l'app aperta (col telefono bloccato iOS ferma Web Audio)
const Avvio = {
  SEC: 10, MAX: 12, PER_PAGINA: 8,
  pezzi: new Map(),      // vid → { buf } pronto, oppure { promessa } in arrivo
  coda: [], lavora: false,
  ctx: null, attivo: null,

  contesto() {
    if (this.ctx) return this.ctx
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return null
    // iOS: senza questo Web Audio tace col tasto silenzioso, mentre l'<audio> suona
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {}
    this.ctx = new C()
    return this.ctx
  },
  // da chiamare dentro un tocco: iOS fa partire Web Audio solo così
  sveglia() { const c = this.contesto(); if (c && c.state !== 'running') c.resume().catch(() => {}) },

  pronto(vid) { const p = this.pezzi.get(vid); return p && p.buf ? p.buf : null },

  prepara(vid, subito = false) {
    if (!vid || this.pezzi.has(vid) || Off.ha(vid) || Tmp.pronto(vid) || Archivio.senzaRete) return
    const path = S.ospite ? null : percorsoAscolto(vid)
    const url = S.ospite ? S.lib.brani.find(b => b.versione_id === vid)?.url : null
    if (!/\.wav$/i.test(path || url || '')) return
    if (this.coda.includes(vid)) { if (subito) { this.coda = this.coda.filter(x => x !== vid); this.coda.unshift(vid) } return }
    subito ? this.coda.unshift(vid) : this.coda.push(vid)
    this.giro()
  },
  async giro() {
    if (this.lavora) return
    this.lavora = true
    try {
      while (this.coda.length) {
        const vid = this.coda.shift()
        if (this.pezzi.has(vid)) continue
        try { const buf = await this.scarica(vid); if (buf) this.metti(vid, { buf }) } catch (e) { console.warn('avvio', e) }
      }
    } finally { this.lavora = false }
  },
  metti(vid, x) {
    this.pezzi.set(vid, x)
    while (this.pezzi.size > this.MAX) {
      const vecchio = [...this.pezzi.keys()].find(k => !this.attivo || this.attivo.vid !== k)
      this.pezzi.delete(vecchio)
    }
  },
  // i primi SEC secondi: si legge solo quanto serve, anche se Dropbox mandasse tutto il file
  async scarica(vid) {
    const ctx = this.contesto()
    if (!ctx) return null
    const v = !S.ospite && versione(vid)
    const stima = v && v.dimensione && v.durata ? Math.ceil(v.dimensione / v.durata * this.SEC) : 3.6e6
    const quanti = Math.min(stima + 65536, 6e6)
    let r
    if (S.ospite) {
      r = await fetch(S.lib.brani.find(b => b.versione_id === vid).url, { headers: { Range: `bytes=0-${quanti - 1}` } })
    } else {
      const url = await sorgenteRete(vid)
      try { r = await fetch(url, { headers: { Range: `bytes=0-${quanti - 1}` } }) } catch { r = null }
      if (!r || !r.ok) {  // il link non si legge da qui: si passa dalle API di Dropbox
        const path = percorsoAscolto(vid)
        r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST',
          headers: { Authorization: 'Bearer ' + await Dbx.tokenValido(), 'Dropbox-API-Arg': JSON.stringify({ path }).replace(/[\u007f-￿]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')), Range: `bytes=0-${quanti - 1}` } })
      }
    }
    if (!r.ok || !r.body) return null
    const lettore = r.body.getReader(), pezzi = []
    let n = 0
    while (n < quanti) {
      const { done, value } = await lettore.read()
      if (done) break
      pezzi.push(value); n += value.length
    }
    lettore.cancel().catch(() => {})
    const dati = new Uint8Array(n)
    let o = 0
    for (const p of pezzi) { dati.set(p.subarray(0, Math.min(p.length, n - o)), o); o += p.length; if (o >= n) break }
    return this.leggiWav(dati)
  },
  leggiWav(d) {
    const dv = new DataView(d.buffer, d.byteOffset, d.byteLength), s = (o, l) => String.fromCharCode(...d.subarray(o, o + l))
    if (d.length < 44 || s(0, 4) !== 'RIFF' || s(8, 4) !== 'WAVE') return null
    let o = 12, fmt = null, dati = -1
    while (o + 8 <= d.length) {
      const id = s(o, 4), len = dv.getUint32(o + 4, true)
      if (id === 'fmt ') {
        let tipo = dv.getUint16(o + 8, true)
        if (tipo === 0xFFFE && len >= 26) tipo = dv.getUint16(o + 32, true)
        fmt = { tipo, can: dv.getUint16(o + 10, true), sr: dv.getUint32(o + 12, true), blocco: dv.getUint16(o + 20, true), bit: dv.getUint16(o + 22, true) }
      } else if (id === 'data') { dati = o + 8; break }
      o += 8 + len + (len & 1)
    }
    if (!fmt || dati < 0 || !fmt.can || !fmt.blocco || fmt.sr < 8000 || fmt.sr > 192000) return null
    const { tipo, can, sr, blocco, bit } = fmt
    if (!((tipo === 1 && [16, 24, 32].includes(bit)) || (tipo === 3 && bit === 32))) return null
    const frame = Math.min(Math.floor((d.length - dati) / blocco), Math.floor(sr * this.SEC))
    if (frame < sr) return null  // meno di un secondo: non vale la pena
    const buf = this.ctx.createBuffer(can, frame, sr), bpc = bit / 8
    for (let c = 0; c < can; c++) {
      const out = buf.getChannelData(c)
      for (let i = 0, p = dati + c * bpc; i < frame; i++, p += blocco) {
        out[i] = tipo === 3 ? dv.getFloat32(p, true)
          : bit === 16 ? dv.getInt16(p, true) / 32768
          : bit === 24 ? ((d[p] | (d[p + 1] << 8) | (d[p + 2] << 16)) << 8 >> 8) / 8388608
          : dv.getInt32(p, true) / 2147483648
      }
    }
    return buf
  },

  // --- in ascolto: i primi secondi dalla memoria, poi il vero <audio> ---
  parti(c, url) {
    const buf = this.pronto(c.vid), ctx = this.ctx
    if (!buf || !ctx || !url || document.hidden) return false
    this.ferma()
    const D = buf.duration, el = A, muto = el.muted
    const vero = { cur: Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime'), paused: Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'paused'),
      play: HTMLMediaElement.prototype.play, pause: HTMLMediaElement.prototype.pause }
    const g = ctx.createGain(), sorg = ctx.createBufferSource()
    sorg.buffer = buf; sorg.connect(g); g.connect(ctx.destination)
    const a = { vid: c.vid, el, D, g, sorg, t0: ctx.currentTime, pausa: false, pronto: false, fatto: false, muto, vero, timer: 0 }
    this.attivo = a
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    sorg.start()
    const trascorso = () => Math.min(D, Math.max(0, ctx.currentTime - a.t0))
    // A finge: in play, al punto dei primi secondi
    Object.defineProperty(el, 'paused', { configurable: true, get: () => a.pausa })
    Object.defineProperty(el, 'currentTime', { configurable: true, get: () => trascorso(), set: t => this.salta(t) })
    el.play = () => { if (a.pausa) { a.pausa = false; ctx.resume(); el.dispatchEvent(new Event('play')) } return Promise.resolve() }
    el.pause = () => { if (!a.pausa) { a.pausa = true; ctx.suspend(); el.dispatchEvent(new Event('pause')) } }
    // intanto il vero: muto, si mette al punto D e lì aspetta in pausa
    el.muted = true
    el.src = url
    const alPunto = () => { if (this.attivo === a) vero.cur.set.call(el, D) }
    el.addEventListener('loadedmetadata', alPunto, { once: true })
    vero.play.call(el).catch(() => {})
    const inizio = performance.now()
    const controlla = () => {
      if (this.attivo !== a) return
      // Web Audio non è partito (nessun tocco a sbloccarlo): si suona subito nel modo normale
      if (!a.pausa && ctx.state !== 'running' && performance.now() - inizio > 400) return this.salta(0)
      const t = vero.cur.get.call(el)
      if (!a.pronto && el.readyState >= 3 && Math.abs(t - D) < 0.6 && !vero.paused.get.call(el)) {
        vero.pause.call(el); vero.cur.set.call(el, D); a.pronto = true
      }
      if (a.pronto && !a.pausa && trascorso() >= D - 0.03 && el.readyState >= 3) return this.passa(a)
      a.timer = setTimeout(controlla, 15)
    }
    controlla()
    el.dispatchEvent(new Event('play'))
    return true
  },
  // fine dei primi secondi: suona il vero <audio> da lì, la memoria sfuma in 40 ms
  passa(a) {
    const { el, vero, ctx = this.ctx } = a
    this.libera(a)
    el.muted = a.muto
    vero.play.call(el).catch(() => {})
    try { a.g.gain.setValueAtTime(1, ctx.currentTime); a.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.04); a.sorg.stop(ctx.currentTime + 0.05) } catch {}
  },
  // salto nella barra (o cambio brano) mentre suonano i primi secondi: si torna al <audio> normale
  salta(t) {
    const a = this.attivo
    if (!a) return
    const stavaPausa = a.pausa
    this.ferma()
    a.el.currentTime = t
    if (!stavaPausa) a.el.play().catch(() => {})
  },
  ferma() {
    const a = this.attivo
    if (!a) return
    this.libera(a)
    a.el.muted = a.muto
    try { a.sorg.stop() } catch {}
    if (this.ctx && this.ctx.state === 'suspended' && a.pausa) this.ctx.resume().catch(() => {})
  },
  libera(a) {
    clearTimeout(a.timer)
    if (this.attivo === a) this.attivo = null
    for (const k of ['paused', 'currentTime', 'play', 'pause']) delete a.el[k]
  },
}

function prepara(vid) {
  Avvio.prepara(vid, true)  // i primi 10 s del prossimo, anche su iPhone
  if (!vid || pronti.has(vid) || S.coda[S.i]?.vid === vid) return
  if (IOS) { if (!S.ospite && Archivio.percorso(vid)) sorgente(vid).catch(() => {}); return }
  if (Off.ha(vid)) return  // offline: è già sul disco, niente da preparare
  const crea = url => {
    if (!url || pronti.has(vid)) return
    const el = new Audio()
    el.preload = 'auto'
    el.src = url
    el.load()
    pronti.set(vid, el)
    while (pronti.size > MAX_PRONTI) {
      const [vecchio, x] = pronti.entries().next().value
      x.removeAttribute('src'); x.load()
      pronti.delete(vecchio)
    }
  }
  const subito = sorgenteSubito(vid)
  if (subito) crea(subito)
  else if (!S.ospite && Archivio.percorso(vid)) sorgente(vid).then(crea, () => {})
}

// il player passa a un <audio> già pronto: gli ascoltatori di eventi si spostano con lui
const EVENTI = {}
function usa(el) {
  if (el === A) return
  const vecchio = A
  for (const [nome, f] of Object.entries(EVENTI)) { vecchio.removeEventListener(nome, f); el.addEventListener(nome, f) }
  el.volume = vecchio.volume
  el.muted = vecchio.muted
  vecchio.pause()
  vecchio.removeAttribute('src')
  vecchio.load()
  A = el
}
const quandoPronto = f => A.readyState >= 1 ? f() : A.addEventListener('loadedmetadata', f, { once: true })

function voce(b, v) {
  return { pid: b.progetto_id, bid: b.id, vid: v ? v.id : b.versione_id, etichetta: v ? v.etichetta : b.etichetta, stato: v ? v.stato : b.stato, durata: v ? v.durata : b.durata }
}

function suonaContesto(ctx, bid = null) {
  const lista = braniContesto(ctx).filter(suonabile)
  if (!lista.length) return avviso(Archivio.senzaRete ? 'Senza rete: qui non c’è niente di scaricato' : 'Nessun brano con l’audio qui', true)
  if (!bid && S.contesto === ctx && S.coda[S.i]) return A.paused ? A.play() : A.pause()
  S.contesto = ctx
  S.coda = lista.map(b => voce(b))
  let i = bid ? S.coda.findIndex(x => x.bid === bid) : 0
  if (!bid && S.casuale) i = Math.floor(Math.random() * S.coda.length)
  vai(Math.max(0, i))
  apriPlayer()
}
// premendo play il player si apre da solo (25/10, Matteo): a schermo intero sul telefono, pannello a destra sul PC
function apriPlayer() {
  const c = S.coda[S.i]
  if (!c) return
  if (telefono()) return apriSchermo()
  if (!S.ospite && !(S.pann && S.pann.bid === branoVero(c.bid))) apriBrano(c.bid, true)
}

// un brano da una lista: la coda diventa quella lista
function suonaBrano(bid, vid = null) {
  if (vid && S.perBrano.has(-vid)) { bid = -vid; vid = null }  // "Brano a parte": quella versione ha la sua riga
  const c = S.coda[S.i]
  if (c && c.bid === bid && (!vid || c.vid === vid)) return A.paused ? A.play() : A.pause()
  const { vista, arg } = rotta()
  const b = S.perBrano.get(bid)
  let ctx = vista === 'autore' ? 'autore:' + arg : vista === 'preferiti' ? 'preferiti' : 'progetto:' + b.progetto_id
  if (!braniContesto(ctx).some(x => x.id === bid)) ctx = 'progetto:' + b.progetto_id
  // una versione diversa dall'attiva entra in coda al posto dell'attiva
  const v = vid && vid !== b.versione_id && S.pann && S.pann.prog.brani.find(x => x.id === bid)?.versioni.find(x => x.id === vid)
  S.contesto = ctx
  S.coda = braniContesto(ctx).filter(suonabile).map(x => (v && x.id === bid ? voce(x, v) : voce(x)))
  if (v && !S.coda.some(x => x.bid === bid)) S.coda.push(voce(b, v))
  vai(Math.max(0, S.coda.findIndex(x => x.bid === bid)))
  apriPlayer()
}

async function vai(i) {
  if (i < 0 || i >= S.coda.length) return
  const prima = S.coda[S.i]
  S.i = i
  const c = S.coda[i]
  // il pannello a destra segue il brano in ascolto (15/12, Matteo): se mostrava quello di prima passa al nuovo,
  // ma non mentre scrivi lì dentro (un commento, il testo)
  const inPann = document.activeElement && document.activeElement.closest?.('#pannello') && campoAttivo()
  if (!S.ospite && S.pann && prima && S.pann.bid === branoVero(prima.bid) && branoVero(c.bid) !== S.pann.bid && !inPann) apriBrano(c.bid, true)
  Avvio.sveglia()  // siamo ancora dentro il tocco: iOS lascia partire Web Audio solo così
  Avvio.ferma()
  segnaAscolto(c.pid)
  Conta.nuovo(c)
  ricalcola(c.vid)
  S.dett = null
  // a schermo bloccato si resta sullo stesso <audio>: iOS non fa partire quello nuovo e perde i comandi
  const giaPronto = document.hidden || IOS ? null : pronti.get(c.vid), salto = S.saltaDopo
  S.saltaDopo = null
  const parti = (giaVia = false) => {
    if (!giaVia) A.play().catch(() => {})
    if (salto != null) quandoPronto(() => salta(salto))
    S.dopo = S.casuale && S.coda.length > 1 ? aCaso() : null
    const dopo = S.coda[S.dopo ?? i + 1]
    if (dopo) prepara(dopo.vid)  // il prossimo si carica mentre questo suona
    // sul telefono il prossimo arriva intero in memoria, appena questo è tutto scaricato (così non si rubano banda):
    // dal secondo brano in poi si suona dalla memoria, e i buchi di rete in macchina non si sentono (09/11)
    if (dopo) Tmp.dopo(dopo.vid, sorgenteRete)
  }
  if (giaPronto) {
    pronti.delete(c.vid)
    usa(giaPronto)
    A.currentTime = 0
    parti()
    tempi()
  } else {
    const subito = sorgenteSubito(c.vid)
    // i primi 10 s già in memoria: partono subito, il resto arriva mentre suonano
    const veloce = u => !/^blob:/.test(u) && Avvio.parti(c, u)
    if (subito) { if (veloce(subito)) parti(true); else { A.src = subito; parti() } }
    else {
      ridisegna(); if (S.sporco) disegnaPlayer()
      let u
      try { u = await sorgente(c.vid) } catch (e) { return sbaglio(e) }
      if (S.coda[S.i] !== c) return
      if (veloce(u)) parti(true); else { A.src = u; parti() }
    }
  }
  // il player cambia brano sempre, anche se la pagina aspetta (un campo in uso, un dito sullo schermo)
  ridisegna(); if (S.sporco) disegnaPlayer()
  if (S.ospite) {  // chi ascolta da un link: la waveform viene dalla scheda
    const bo = S.lib.brani.find(x => x.versione_id === c.vid)
    S.dett = bo && bo.picchi ? { id: c.vid, picchi: bo.picchi, commenti: [] } : null
    return disegnaSchermo()
  }
  try { S.dett = await api('GET', `/api/versioni/${c.vid}`) } catch {}
  if (S.coda[S.i] === c) disegnaPunti()
}
// riproduzioni (15/12, Matteo): un brano conta dopo 10 s ascoltati davvero (in play), o intero se è più corto (prima 30 s: "troppi")
// Si conta a secondi d'orologio; se il telefono rallenta i timer a schermo spento, conta comunque la fine del brano
// Chi ascolta da un link (15/12): stessa regola, ma l'ascolto parte verso il server solo quando il brano finisce, cambia
// o la pagina si chiude, con i secondi ascoltati e il punto più avanti raggiunto. Anonimo: niente nome, niente salvato sul dispositivo
const SOGLIA_ASCOLTO = d => d && d < 11 ? d - 1 : 10  // secondi per contare un ascolto, uguale per te e per i link
const Conta = {
  bid: null, sec: 0, fatto: true, fino: 0, dur: 0,
  nuovo(c) { this.chiudi(); this.bid = c.bid; this.sec = 0; this.fino = 0; this.dur = c.durata || 0; this.fatto = false },
  passo() {
    const c = S.coda[S.i]
    if (this.fatto || !c || c.bid !== this.bid || A.paused) return
    this.sec++
    this.fino = Math.max(this.fino, A.currentTime || 0)
    const d = A.duration || c.durata || 0
    if (d) this.dur = d
    if (!S.ospite && this.sec >= SOGLIA_ASCOLTO(d)) this.segna(c.bid)
  },
  // link: l'ascolto conta se è arrivato a 10 s (o quasi alla fine di un brano corto)
  chiudi() {
    const o = S.ospite, b = o && this.bid != null && S.perBrano.get(this.bid)
    if (!b || this.fatto || !o.k || b.vr == null) return
    this.fatto = true
    if (this.sec >= SOGLIA_ASCOLTO(this.dur)) Ospiti.ascolto(o.k, b.vr, this.sec, Math.max(this.fino, Math.min(this.sec, this.dur || this.sec)))
  },
  segna(bid) {
    if (this.fatto || S.ospite || bid !== this.bid) return
    this.fatto = true
    const b = S.perBrano.get(bid)
    if (b) { b.ascolti = (b.ascolti || 0) + 1; b.ascoltato = Date.now() / 1000 }
    api('POST', `/api/brani/${bid}/ascoltato`).catch(() => {})
    if (rotta().vista === '') ridisegna()
  },
}
setInterval(() => Conta.passo(), 1000)
addEventListener('pagehide', () => Conta.chiudi())
// "ultimi ascoltati": il progetto si segna quando parte un suo brano. Se è già il primo e da poco, non si riscrive la libreria
function segnaAscolto(pid) {
  const p = S.perId.get(pid), ora = Date.now() / 1000
  if (S.ospite || !p) return
  const primo = S.lib.progetti.reduce((m, x) => (x.ascoltato || 0) > (m.ascoltato || 0) ? x : m, {})
  if (primo === p && ora - p.ascoltato < 300) return
  p.ascoltato = ora
  api('POST', `/api/progetti/${pid}/ascoltato`).catch(() => {})
}
// da dove si ascolta: il file offline sul dispositivo, se c'è; poi quello già in memoria (telefono);
// se no il link temporaneo di Dropbox (copia leggera o originale), o il link pubblico se è un ascolto condiviso
function sorgenteSubito(vid) {
  const u = Off.url.get(vid) || Tmp.pronto(vid)
  if (u) return u
  if (S.ospite) return S.lib.brani.find(b => b.versione_id === vid)?.url || null
  if (Off.ha(vid) || Archivio.senzaRete) return null
  const path = percorsoAscolto(vid)
  return path ? Dbx.linkSubito(path) : null
}
async function sorgente(vid) {
  if (!S.ospite && Off.ha(vid)) { const u = await Off.urlDi(vid); if (u) return u }
  return Tmp.pronto(vid) || sorgenteRete(vid)
}
async function sorgenteRete(vid) {
  if (S.ospite) return S.lib.brani.find(b => b.versione_id === vid)?.url
  const path = percorsoAscolto(vid)
  if (!path) throw new Error('Questo brano non ha ancora l’audio')
  if (Archivio.senzaRete) throw new Error('Senza rete: questo brano non è scaricato sul dispositivo')
  return Dbx.link(path)
}
// in casuale il prossimo si sceglie appena parte un brano, così ha già il link pronto quando serve
function aCaso() {
  let j
  do j = Math.floor(Math.random() * S.coda.length); while (j === S.i)
  return j
}
function prossimo() {
  if (!S.coda.length) return
  if (S.casuale && S.coda.length > 1) return vai(S.dopo != null && S.dopo !== S.i && S.dopo < S.coda.length ? S.dopo : aCaso())
  if (S.i < S.coda.length - 1) vai(S.i + 1)
}

function disegnaPlayer() {
  const c = S.coda[S.i]
  $('#player').classList.toggle('vuoto-pl', !c)
  $('#pl-play').innerHTML = A.paused ? IC.play : IC.pausa
  $('#pl-loop').classList.toggle('on', S.loop)
  $('#pl-casuale').classList.toggle('on', S.casuale)
  $('#pl-pannello').classList.toggle('on', !!S.pann && !!c && S.pann.bid === branoVero(c.bid))
  if (!c) { document.title = 'InPlace'; S.schermo = false; disegnaSchermo(); return }
  const b = S.perBrano.get(c.bid), p = S.perId.get(c.pid)
  $('#player').style.setProperty('--c', coloreDi(p))
  adattivoQui()
  const x = b ? S.info.get(b.id) : { nome: '', autori: [], interprete: '' }
  const cov = $('#pl-cover')
  cov.className = coverClasse(p)
  const uc = urlCover(p)
  cov.style.backgroundImage = uc ? `url('${uc}')` : ''
  $('#pl-titolo').textContent = x.nome  // solo il titolo (15/12, Matteo): niente parentesi accanto
  $('#pl-titolo').href = `#/progetto/${c.pid}`
  $('#pl-sub').textContent = artistaAutori((b && b.artista) || x.interprete, x.autori) || (p && p.titolo) || ''
  sessione(c, x, $('#pl-sub').textContent, p, uc)
  const cu = $('#pl-cuore')
  cu.classList.toggle('on', !!(b && b.preferito))
  cu.innerHTML = b && b.preferito ? IC.cuorePieno : IC.cuore
  document.title = `${A.paused ? '' : '▶ '}${x.nome} · InPlace`
  disegnaPunti()
  disegnaSchermo()
  tempi()
}

// --- telefono: player a schermo intero ("In riproduzione"), come nelle app ---
function apriSchermo() {
  if (!S.coda[S.i]) return
  S.schermo = true
  chiudiMenu()
  disegnaSchermo()
}
let schermoDisegnato = ''
function disegnaSchermo() {
  const el = $('#schermo'), c = S.coda[S.i]
  const aperto = !!(S.schermo && c && telefono())
  el.hidden = !aperto
  document.body.classList.toggle('schermo-aperto', aperto)
  if (!aperto) { schermoDisegnato = ''; return }
  const b = S.perBrano.get(c.bid), p = S.perId.get(c.pid), x = b ? S.info.get(b.id) : { nome: '', autori: [], interprete: '' }
  const chiave = [c.vid, S.contesto, A.paused, S.casuale, S.loop, b && b.preferito, p && p.modificato, !!urlCover(p, true), S.ospite && S.ospite.commenti && commentiQui().length].join('|')
  if (chiave === schermoDisegnato) return tempiSchermo()  // niente da ridisegnare: solo i tempi
  schermoDisegnato = chiave
  el.style.setProperty('--c', coloreDi(p))
  el.innerHTML = `
    <div class="sc-testa"><button class="ic" data-sc="chiudi" title="Chiudi">${IC.giu}</button>
      <div><small>${S.ospite ? 'In ascolto' : 'In riproduzione da'}</small><b>${esc({ recenti: 'Ascoltati di recente', top: 'Più ascoltati', link: 'Ascolti dai link' }[S.contesto] || (p ? p.titolo : ''))}</b></div>${S.ospite ? '<span class="sc-vuoto"></span>' : `<button class="ic" data-sc="altro" title="Altro">${IC.altro}</button>`}</div>
    ${coverHtml(p, 'sc-cover')}
    <div class="sc-titolo"><div><b>${esc(x.nome)}</b><span>${esc(artistaAutori((b && b.artista) || x.interprete, x.autori) || (p ? p.titolo : ''))}${b && b.nver > 1 && c.etichetta ? ' · ' + esc(c.etichetta) : ''}${S.ospite && b && bpmKey(b) ? ' · ' + esc(bpmKey(b)) : ''}</span></div>
      ${S.ospite ? '' : `<button class="ic cuore ${b && b.preferito ? 'on' : ''}" data-sc="cuore">${b && b.preferito ? IC.cuorePieno : IC.cuore}</button>`}</div>
    <div id="sc-barra"><div class="sc-binario"><div class="sc-pieno"></div></div></div>
    <div class="sc-tempi"><span id="sc-ora">0:00</span><span id="sc-tot">0:00</span></div>
    <div class="sc-tasti">
      <button class="ic ${S.casuale ? 'on' : ''}" data-sc="casuale" title="Casuale">${IC.casuale}</button>
      <button class="ic grande" data-sc="prec" title="Precedente">${IC.prec}</button>
      <button class="sc-play" data-sc="play" title="Play / pausa">${A.paused ? IC.play : IC.pausa}</button>
      <button class="ic grande" data-sc="succ" title="Successivo">${IC.succ}</button>
      <button class="ic ${S.loop ? 'on' : ''}" data-sc="loop" title="Ripeti">${IC.loop}</button>
    </div>
    ${S.ospite ? (S.ospite.commenti ? `<button class="sc-dettagli" data-sc="commenta"><b>${IC.commento} Commenta</b>
      <span>${commentiQui().length ? nCommenti(commentiQui().length) + ' · ' : ''}Resta segnato il punto in cui sei</span></button>` : '') : `<button class="sc-dettagli" data-sc="dettagli"><b>Versioni, testo e commenti</b>
      <span>${esc([c.etichetta, ((b && b.versione_id === c.vid ? b.stato : c.stato) || '').toUpperCase(), b && b.nver > 1 ? b.nver + ' versioni' : ''].filter(Boolean).join(' · ') || 'Apri il brano')}</span></button>`}`
  tempiSchermo()
}
function tempiSchermo() {
  if (!S.schermo || $('#schermo').hidden) return
  const c = S.coda[S.i], d = A.duration || (c && c.durata) || 0
  const o = $('#sc-ora'), t = $('#sc-tot')
  if (o) o.textContent = tempo(A.currentTime)
  if (t) t.textContent = tempo(d)
  const pieno = $('#sc-barra .sc-pieno')
  if (pieno) pieno.style.width = (d ? Math.min(100, A.currentTime / d * 100) : 0) + '%'
}
$('#schermo').addEventListener('click', e => {
  const t = e.target.closest('[data-sc]'), c = S.coda[S.i]
  if (!t || !c) return
  e.stopPropagation()
  const az = t.dataset.sc
  if (az === 'chiudi') { S.schermo = false; return disegnaSchermo() }
  if (az === 'play') return A.paused ? A.play() : A.pause()
  if (az === 'prec') return indietro()
  if (az === 'succ') return prossimo()
  // chiamate dirette: un .click() sui tasti del mini-player verrebbe fermato dal suo ascoltatore "apri schermo" sul telefono
  if (az === 'casuale') return cambiaCasuale()
  if (az === 'loop') return cambiaLoop()
  if (S.ospite && az === 'commenta') { e.stopPropagation(); return finestraCommento() }  // se no il clic arriva al documento e la chiude
  if (S.ospite && ['cuore', 'altro', 'dettagli'].includes(az)) return  // chi ascolta dal link: solo ascolto
  if (az === 'cuore') return cuore(c.bid)
  if (az === 'altro') return menuBrano(0, 0, c.bid)
  if (az === 'dettagli') { S.schermo = false; disegnaSchermo(); return apriBrano(c.bid, true) }
})
// sulla barra del player grande ci si sposta col dito
;(() => {
  let giu = false
  const vai = e => { const cv = $('#sc-barra'), c = S.coda[S.i]; if (!cv || !c) return; const r = cv.getBoundingClientRect(); salta(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (A.duration || c.durata || 0)) }
  $('#schermo').addEventListener('pointerdown', e => { if (!e.target.closest('#sc-barra')) return; giu = true; $('#sc-barra').classList.add('giu'); e.target.setPointerCapture(e.pointerId); vai(e) })
  $('#schermo').addEventListener('pointermove', e => { if (giu) vai(e) })
  $('#schermo').addEventListener('pointerup', () => { giu = false; $('#sc-barra')?.classList.remove('giu') })
})()

// player grande: si chiude tirandolo giù col dito (12/12, Matteo: "come Spotify"), oltre che col tasto in alto.
// Vale solo partendo dall'alto della pagina e con un gesto verticale; la barra del brano e i cursori restano liberi
;(() => {
  const el = $('#schermo')
  let y0 = 0, x0 = 0, t0 = 0, dy = 0, attivo = false, deciso = false
  const rimetti = anima => { el.style.transition = anima ? 'transform .22s ease-out' : ''; el.style.transform = '' }
  el.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || el.scrollTop > 0 || e.target.closest('#sc-barra, input, select, textarea, .menu')) return
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = performance.now(); dy = 0; attivo = true; deciso = false
    el.style.transition = ''
  }, { passive: true })
  el.addEventListener('touchmove', e => {
    if (!attivo) return
    const ddy = e.touches[0].clientY - y0, ddx = e.touches[0].clientX - x0
    if (!deciso) {
      if (Math.abs(ddy) < 8 && Math.abs(ddx) < 8) return
      deciso = true
      if (ddy <= 0 || Math.abs(ddx) > Math.abs(ddy)) { attivo = false; return }  // su o di lato: non è per chiudere
    }
    dy = Math.max(0, ddy)
    el.style.transform = `translateY(${dy}px)`
    if (e.cancelable) e.preventDefault()
  }, { passive: false })
  const fine = () => {
    if (!attivo) return
    attivo = false
    const veloce = dy / Math.max(1, performance.now() - t0) > .6
    if (dy > Math.min(160, innerHeight * .22) || (veloce && dy > 40)) {
      el.style.transition = 'transform .2s ease-in'
      el.style.transform = `translateY(${innerHeight}px)`
      setTimeout(() => { S.schermo = false; disegnaSchermo(); rimetti(false) }, 200)
    } else if (dy) rimetti(true)
  }
  el.addEventListener('touchend', fine)
  el.addEventListener('touchcancel', fine)
})()

function disegnaPunti() {
  const c = S.coda[S.i], d = A.duration || (c && c.durata) || 0
  const cm = S.ospite ? commentiQui().map(m => ({ secondi: m.s, testo: m.n + ': ' + m.t }))
    : S.dett && c && S.dett.id === c.vid ? S.dett.commenti : []
  $('#barra-tempo .punti').innerHTML = d ? cm.filter(m => m.secondi != null)
    .map(m => `<i style="left:${Math.min(100, m.secondi / d * 100)}%" title="${tempo(m.secondi)} · ${esc(m.testo)}"></i>`).join('') : ''
}

function tempi() {
  const c = S.coda[S.i], d = A.duration || (c && c.durata) || 0
  $('#pl-ora').textContent = tempo(A.currentTime)
  $('#pl-tot').textContent = tempo(d)
  const f = d ? A.currentTime / d * 100 : 0
  $('#barra-tempo .riempito').style.width = f + '%'
  $('#barra-tempo').style.setProperty('--p', f + '%')
  const pc = $('[data-ora-commento]')
  if (pc && c && +$('.nuovo-commento').dataset.v === c.vid) pc.textContent = tempo(A.currentTime)
  const po = $('#pn-ora')
  if (po && S.pannOnda && c && S.pannOnda.vid === c.vid) po.textContent = tempo(A.currentTime)
  disegnaOndaPannello()
  tempiSchermo()
}

const colore = nome => getComputedStyle(document.documentElement).getPropertyValue(nome).trim()
const telefono = () => matchMedia('(max-width: 760px)').matches
function disegnaOndaPannello() {
  const o = S.pannOnda
  if (!o) return
  const c = S.coda[S.i], qui = c && c.vid === o.vid
  const dur = (qui && A.duration) || o.durata || 0
  disegnaBarra($('#onda-pn'), dur, qui && dur ? A.currentTime / dur : 0, o.commenti, o.picchi)
}
// barra del pannello: la waveform del brano se c'è (11/12, InPlace: la barra sottile col pallino era di Spotify),
// se no la barra sottile. Già ascoltato nel colore scelto, pallini dei commenti sopra
function disegnaBarra(cv, dur, fatto, commenti = [], picchi = null) {
  if (!cv || !cv.clientWidth) return
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
  const g = cv.getContext('2d')
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  const verde = colore('--verde'), spento = temaAttivo() ? colore('--spento') : 'rgba(255,255,255,.28)', r = 6, y = h - r - 2, x0 = r, lung = w - 2 * r, x = x0 + lung * Math.min(1, Math.max(0, fatto))
  const linea = (da, a, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(da, y - 2, Math.max(0, a - da), 4, 2); g.fill() }
  if (picchi && picchi.length) {
    const alto = h - 12, n = Math.max(20, Math.floor(lung / 4)), passo = lung / n
    for (let i = 0; i < n; i++) {
      const v = picchi[Math.min(picchi.length - 1, Math.floor(i / n * picchi.length))] || 0
      const hh = Math.max(2, v * alto), bx = x0 + i * passo
      g.fillStyle = bx + passo / 2 <= x ? verde : spento
      g.beginPath(); g.roundRect(bx, 10 + (alto - hh) / 2, Math.max(1.5, passo - 1.5), hh, 1); g.fill()
    }
  } else {
    linea(x0, x0 + lung, spento)
    linea(x0, x, verde)
  }
  if (fatto > 0) { g.fillStyle = colore('--testo') || '#fff'; g.beginPath(); g.roundRect(x - 1.5, picchi && picchi.length ? 8 : y - 7, 3, picchi && picchi.length ? h - 10 : 14, 1.5); g.fill() }
  if (!dur) return
  g.fillStyle = verde
  for (const m of commenti || []) {
    if (m.secondi == null) continue
    g.beginPath()
    g.arc(x0 + lung * Math.min(1, m.secondi / dur), 4, 3.5, 0, Math.PI * 2)
    g.fill()
  }
}

function giro() {
  tempi()
  if (!A.paused) requestAnimationFrame(giro)
}
Object.assign(EVENTI, {
  play: () => { comandi(); statoSessione(); ridisegna(); requestAnimationFrame(giro) },
  pause: () => { statoSessione(); ridisegna() },
  timeupdate: () => { if (A.paused) tempi() },
  waiting: () => salvagente(),
  stalled: () => salvagente(),
  loadedmetadata: () => { tempi(); disegnaPunti(); posizioneSessione() },
  seeked: () => posizioneSessione(),
  ended: () => {
    statoSessione()
    const fine = S.coda[S.i]
    if (fine && S.ospite) { Conta.fino = Conta.dur = A.duration || Conta.dur; Conta.chiudi() }
    else if (fine) Conta.segna(fine.bid)
    if (S.loop && fine) Conta.nuovo(fine)  // ogni giro in loop è un ascolto
    if (S.loop) { A.currentTime = 0; A.play(); return }
    if (S.casuale || S.i < S.coda.length - 1) prossimo()
    else ridisegna()
  },
  error: () => {
    Avvio.ferma()
    const c = S.coda[S.i]
    if (!c || !A.getAttribute('src')) return
    if (A.src.startsWith('blob:')) return avviso('Non riesco a riprodurre questo file', true)
    if (S.ospite || Date.now() - (c.riprovato || 0) < 60e3 || !Archivio.percorso(c.vid)) return avviso('Non riesco a riprodurre questo file', true)
    // dopo una pausa lunga il link di Dropbox (4 ore) scade: se ne chiede uno nuovo e si riparte dallo stesso punto
    c.riprovato = Date.now()
    const dove = A.currentTime
    Dbx.scordaLink(percorsoAscolto(c.vid))
    sorgente(c.vid).then(url => {
      if (S.coda[S.i] !== c) return
      A.src = url
      quandoPronto(() => { salta(dove); A.play().catch(() => {}) })
    }, () => avviso('Non riesco a riprodurre questo file', true))
  },
})
for (const [nome, f] of Object.entries(EVENTI)) A.addEventListener(nome, f)

// schermata di blocco e Centro di controllo (25/10, Matteo): titolo, copertina e tasti brano precedente/successivo.
// iOS di suo mette "-15/+15 secondi": per toglierli non basta non dare quei comandi, bisogna darli e poi toglierli
// (Safari li spegne solo se c'erano). E si ridanno a ogni play: quando l'audio parte iOS rilegge i comandi
function comandi() {
  const MS = navigator.mediaSession
  if (!MS) return
  const az = (nome, f) => { try { MS.setActionHandler(nome, f) } catch {} }
  az('play', () => A.play())
  az('pause', () => A.pause())
  az('previoustrack', indietro)
  az('nexttrack', () => prossimo())
  az('seekto', d => salta(d.seekTime))
  for (const nome of ['seekbackward', 'seekforward']) { az(nome, () => {}); az(nome, null) }
}
comandi()
// i dati del brano si danno solo quando cambia: riscriverli a ogni ridisegno fa ripartire la scheda su iOS
let chiaveSessione = ''
function sessione(c, x, sub, p, uc) {
  const MS = navigator.mediaSession
  if (!MS) return
  const chiave = [c.vid, x.nome, sub, uc].join('|')
  if (chiave === chiaveSessione) return statoSessione()
  chiaveSessione = chiave
  try {
    // solo il titolo del brano com'è nel progetto, senza la versione tra parentesi (15/12 notte, Matteo)
    MS.metadata = new MediaMetadata({ title: x.nome, artist: sub, album: p ? p.titolo : 'InPlace',
      artwork: [uc ? { src: uc, sizes: '512x512' } : { src: new URL('icona-512.png', location.href).href, sizes: '512x512', type: 'image/png' }] })
  } catch {}
  statoSessione()
}
// play/pausa vanno detti a iOS subito dagli eventi dell'audio: il ridisegno a volte salta (dito sullo schermo)
function statoSessione() {
  try { navigator.mediaSession.playbackState = A.paused ? 'paused' : 'playing' } catch {}
  posizioneSessione()
}
// la barra della schermata di blocco: durata e punto in cui sei
function posizioneSessione() {
  const d = A.duration
  if (navigator.mediaSession?.setPositionState && d && isFinite(d))
    try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(A.currentTime, d), playbackRate: A.playbackRate || 1 }) } catch {}
}

// passando sopra un brano (o toccandolo) il suo audio inizia a caricarsi: al clic parte subito
let attesaPrepara = 0
document.addEventListener('pointerover', e => {
  const r = e.target.closest?.('.tr, [data-suona]')
  if (!r) return
  clearTimeout(attesaPrepara)
  attesaPrepara = setTimeout(() => {
    if (r.dataset.suona) { const b = braniContesto(r.dataset.suona).find(suonabile); if (b) prepara(b.versione_id) }
    else { const b = S.lib && S.lib.brani.find(x => x.id === +r.dataset.b); if (b && suonabile(b)) prepara(b.versione_id) }
  }, 120)
})
window.addEventListener('resize', disegnaOndaPannello)

function salta(secondi) {
  if (!S.coda[S.i]) return
  A.currentTime = Math.max(0, Math.min((A.duration || 0) - 0.05, secondi))
  if (A.paused) tempi()
}

// slider (tempo e volume): si clicca o si trascina
function slider(el, al) {
  const f = e => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) }
  el.addEventListener('pointerdown', e => { el.classList.add('giu'); el.setPointerCapture(e.pointerId); al(f(e)) })
  el.addEventListener('pointermove', e => { if (el.classList.contains('giu')) al(f(e)) })
  el.addEventListener('pointerup', () => el.classList.remove('giu'))
}
slider($('#barra-tempo'), x => salta(x * (A.duration || S.coda[S.i]?.durata || 0)))
function volume(x) {
  A.volume = x
  A.muted = false
  $('#barra-volume .riempito').style.width = x * 100 + '%'
  $('#barra-volume').style.setProperty('--p', x * 100 + '%')
  $('#pl-muto').innerHTML = x ? IC.volume : IC.muto
  try { localStorage.setItem('inediti-volume', x) } catch {}
}
slider($('#barra-volume'), volume)

// waveform nel pannello: se il brano suona ci si sposta, se no parte da quel punto
;(() => {
  let giu = false
  const frazione = (cv, e) => { const r = cv.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) }
  document.addEventListener('pointerdown', e => {
    const cv = e.target.closest('#onda-pn')
    if (!cv || !S.pannOnda || !S.pannOnda.audio) return
    const o = S.pannOnda, c = S.coda[S.i], x = frazione(cv, e)
    if (c && c.vid === o.vid) { giu = true; cv.setPointerCapture(e.pointerId); salta(x * (A.duration || o.durata)) }
    else {
      S.saltaDopo = x * (o.durata || 0)
      suonaBrano(o.bid, o.vid)
    }
  })
  document.addEventListener('pointermove', e => {
    const cv = e.target.closest('#onda-pn')
    if (giu && cv) return salta(frazione(cv, e) * (A.duration || 0))
    if (!cv || !S.pannOnda) return
    const o = S.pannOnda, d = o.durata || 0, r = cv.getBoundingClientRect()
    const vicino = d && (o.commenti || []).find(m => m.secondi != null && Math.abs(m.secondi / d * r.width - (e.clientX - r.left)) < 6)
    cv.title = vicino ? `${tempo(vicino.secondi)} · ${vicino.testo}` : (o.audio ? 'Clicca per ascoltare da qui' : '')
  })
  document.addEventListener('pointerup', () => { giu = false })
})()

$('#pl-play').addEventListener('click', () => { if (S.coda[S.i]) A.paused ? A.play() : A.pause() })
// indietro va sempre al brano prima (25/10, Matteo: col "ricomincia dopo 3 s" sembrava rotto); dal primo ricomincia
function indietro() { S.i > 0 ? vai(S.i - 1) : salta(0) }
$('#pl-prec').addEventListener('click', indietro)
$('#pl-succ').addEventListener('click', prossimo)
function cambiaLoop() { S.loop = !S.loop; disegnaPlayer() }
function cambiaCasuale() {
  S.casuale = !S.casuale
  S.dopo = S.casuale && S.coda.length > 1 ? aCaso() : null  // il nuovo "prossimo" si prepara subito
  const dopo = S.coda[S.dopo ?? S.i + 1]
  if (dopo) prepara(dopo.vid)
  disegnaPlayer()
}
$('#pl-loop').addEventListener('click', cambiaLoop)
$('#pl-casuale').addEventListener('click', cambiaCasuale)
$('#pl-muto').addEventListener('click', () => {
  A.muted = !A.muted
  $('#pl-muto').innerHTML = A.muted || !A.volume ? IC.muto : IC.volume
  $('#barra-volume .riempito').style.width = (A.muted ? 0 : A.volume * 100) + '%'
})
$('#pl-pannello').addEventListener('click', () => {
  if (S.ospite) return
  const c = S.coda[S.i]
  if (!c) return
  if (S.pann && S.pann.bid === branoVero(c.bid)) { S.pann = null; return ridisegna() }
  apriBrano(c.bid, true)
})
$('#pl-cover').addEventListener('click', () => { const c = S.coda[S.i]; if (c && !telefono()) apriBrano(c.bid, true) })
// sul telefono toccare il mini-player (tranne il play) apre il player a schermo intero
$('#player').addEventListener('click', e => {
  if (!telefono() || e.target.closest('#pl-play')) return
  e.preventDefault()
  e.stopPropagation()
  apriSchermo()
}, true)

// barra in alto sul telefono: freccia Indietro fuori dalle schede principali, ricerca solo nella scheda Cerca
function barraTelefono() {
  const { vista } = rotta()
  // progetto condiviso aperto da chi ha InPlace: la freccia torna ai Condivisi (QA 12/12)
  const radice = ['', 'libreria', 'preferiti', 'condivisi'].includes(vista)  /* cerca: freccia per uscire (QA 12/12) */ || (S.ospite && !(vista === 'ascolta' && (Dbx.collegato() || Ascolto.attivo())))
  $('#indietro').hidden = radice
  document.body.classList.toggle('su-cerca', vista === 'cerca')
}
$('#indietro').addEventListener('click', () => { if (history.length > 1) history.back(); else location.hash = rotta().vista === 'ascolta' && Dbx.collegato() ? '#/condivisi' : '#/' })
$('#pl-cuore').addEventListener('click', () => { if (S.ospite) return; const c = S.coda[S.i]; if (c) cuore(c.bid) })

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('input.campo')) return e.target.blur()
  if (e.target.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.code === 'Space') { e.preventDefault(); $('#pl-play').click() }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.shiftKey ? $('#pl-prec').click() : salta(A.currentTime - 5) }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.shiftKey ? prossimo() : salta(A.currentTime + 5) }
  else if (e.key === 'Escape') { chiudiMenu(); if (S.schermo) { S.schermo = false; disegnaSchermo() } else if (S.pann) { S.pann = null; ridisegna() } }
})

async function cuore(bid) {
  const b = S.perBrano.get(bid)
  if (!b) return
  try {
    await api('PATCH', `/api/brani/${bid}`, { preferito: b.preferito ? 0 : 1 })
    avviso(b.preferito ? 'Tolto dai Preferiti' : 'Aggiunto ai Preferiti')
    await ricarica()
  } catch (e) { sbaglio(e) }
}

// --- menu a tendina (⋯ del progetto, + della libreria, tasto destro sui brani) ---
function chiudiMenu() { $$('.menu, .foglio-fondo').forEach(m => m.remove()) }
function menu(x, y, voci, contesto = {}) {
  chiudiMenu()
  const m = document.createElement('div')
  m.className = 'menu'
  if (telefono()) {  // sul telefono: foglio dal basso, voci grandi, toccando fuori si chiude e basta
    const fondo = document.createElement('div')
    fondo.className = 'foglio-fondo'
    document.body.append(fondo)
    m.classList.add('foglio')
  }
  m.innerHTML = voci.map(v => v === '-' ? '<hr>' : v.titoletto ? `<div class="titoletto">${esc(v.titoletto)}</div>`
    : `<button data-az="${v.az}" ${v.arg != null ? `data-arg="${esc(v.arg)}"` : ''} class="${v.pericolo ? 'pericolo' : ''} ${v.on ? 'on' : ''}">${esc(v.testo)}</button>`).join('')
  Object.assign(m.dataset, contesto)
  document.body.append(m)
  // foglio che ci sta tutto: niente scorrimento suo, così il dito lo trascina giù da subito (16/12)
  if (m.classList.contains('foglio')) { if (m.scrollHeight <= m.clientHeight + 1) m.style.touchAction = 'none'; return }
  m.style.left = Math.max(8, Math.min(x, innerWidth - m.offsetWidth - 8)) + 'px'
  m.style.top = (y + m.offsetHeight > innerHeight - 8 ? Math.max(8, y - m.offsetHeight) : y) + 'px'
}
function menuProgetto(anchor) {
  const p = S.perId.get(+rotta().arg), r = anchor.getBoundingClientRect()
  menu(r.left, r.bottom + 6, [
    ...(p.condivisione?.url
      ? [{ testo: 'Copia link d’ascolto', az: 'condividi' }, { testo: 'Interrompi condivisione', az: 'revoca', pericolo: true }]
      : [{ testo: 'Condividi link d’ascolto', az: 'condividi' }]),
    // chi ha il link può scaricare i brani: si sceglie progetto per progetto (08/12, Matteo)
    { testo: p.scaricabile ? 'Blocca il download a chi ascolta' : 'Permetti il download a chi ascolta', az: 'scaricabile' },
    '-',
    { testo: 'Aggiungi brani', az: 'aggiungi' },
    { testo: 'Esporta i credits (PDF)', az: 'crediti-progetto' },
    { testo: p.fissato ? 'Togli dai fissati' : 'Fissa nella libreria', az: 'fissa' },
    Off.scelto('p', p.id) ? { testo: 'Togli da offline', az: 'offline', arg: 'p:' + p.id } : { testo: 'Rendi disponibile offline', az: 'offline', arg: 'p:' + p.id },
    '-',
    { testo: 'Scegli copertina', az: 'cover' },
    p.cover ? { testo: 'Togli copertina', az: 'togli-cover' } : { testo: 'Cambia colore', az: 'colore' },
    '-',
    { titoletto: 'Sposta in' },
    ...S.lib.cartelle.map(f => ({ testo: (f.id === p.cartella_id ? '✓ ' : '') + f.titolo, az: 'sposta', arg: f.id })),
    { testo: 'Nuova cartella...', az: 'sposta-nuova' },
    ...(p.cartella_id ? [{ testo: 'Togli dalla cartella', az: 'sposta', arg: '' }] : []),
    '-',
    { testo: 'Elimina progetto', az: 'elimina-progetto', pericolo: true },
  ], { pid: p.id })
}
// autore (15/12, Matteo): il suo link d'ascolto con tutti i brani che ha scritto, da tutti i progetti
function menuAutore(anchor) {
  const k = rotta().arg, r = anchor.getBoundingClientRect(), on = S.lib.autori_condivisi?.[k]?.url
  menu(r.left, r.bottom + 6, on
    ? [{ testo: 'Copia link d’ascolto', az: 'condividi-autore' }, { testo: 'Interrompi condivisione', az: 'revoca-autore', pericolo: true }]
    : [{ testo: 'Condividi link d’ascolto', az: 'condividi-autore' }])
}
async function condividiAutore(k) {
  const a = S.perAutore.get(k)
  if (!a || !a.brani.some(b => b.audio)) return avviso('Nessun brano con l’audio da condividere', true)
  const r = rigaCaricamento('Preparo il link d’ascolto')
  try { finestraLink(await attivaCondivisioneAutore(k, a.nome), 'autore'); await ricarica() } catch (e) { sbaglio(e) }
  r.fine()
}
function menuBrano(x, y, bid) {
  const b = S.perBrano.get(bid)
  menu(x, y, [
    ...(b.audio ? (S.coda[S.i]?.bid === bid ? [] : [{ testo: 'Riproduci', az: 'm-suona' }]) : [{ testo: 'Carica l’audio', az: 'm-collega' }]),
    { testo: 'Modifica...', az: 'm-rinomina' },
    { testo: 'Versioni, testo e commenti', az: 'm-apri' },
    { testo: b.preferito ? 'Togli dai Preferiti' : 'Aggiungi ai Preferiti', az: 'm-cuore' },
    { testo: 'Nuova versione...', az: 'm-versione' },
    ...(rotta().vista !== 'progetto' ? [{ testo: 'Vai al progetto', az: 'm-progetto' }] : []),
    ...(b.audio ? [Off.scelto('b', b.vero || b.id) ? { testo: 'Togli da offline', az: 'offline', arg: 'b:' + (b.vero || b.id) }
      : Off.scelto('p', b.progetto_id) ? null : { testo: 'Rendi disponibile offline', az: 'offline', arg: 'b:' + (b.vero || b.id) }].filter(Boolean) : []),
    ...(b.audio ? [{ testo: 'Scarica il file', az: 'm-scarica' }] : []),
    '-',
    // se il nome del file è stato letto male, il brano si sposta (con le versioni e la cartella su Dropbox)
    { titoletto: 'Sposta in' },
    ...progettiOrdinati().filter(p => p.id !== b.progetto_id).map(p => ({ testo: p.titolo, az: 'm-sposta', arg: p.id })),
    '-',
    { testo: 'Elimina brano', az: 'm-elimina', pericolo: true },
  ], { bid })
}
const OSPITE_PUO = new Set(['suona', 'chiudi-menu', 'entra', 'scarica-o', 'scarica-tutti', 'salva-file', 'aggiungi-condiviso', 'togli-condiviso', 'salva-ascolto', 'solo-ascolto', 'esci-ascolto', 'tutorial', 'ordine-ospite', 'ordina-ospite'])  // aggiungi-condiviso: solo con Dropbox collegato (controllato dentro)
document.addEventListener('contextmenu', e => {
  if (S.ospite) return e.preventDefault()  // niente "Salva audio con nome" dal tasto destro
  const r = e.target.closest('.tr')
  if (!r) return
  e.preventDefault()
  S.scelta = +r.dataset.b
  menuBrano(e.clientX, e.clientY, +r.dataset.b)
})

// --- analisi BPM / tonalità (worker), una alla volta per non riempire la memoria ---
const lavoratore = new Worker('analisi.js')
const attese = new Map()
let nAnalisi = 0, filaAnalisi = Promise.resolve()
lavoratore.onmessage = e => { attese.get(e.data.id)?.(e.data); attese.delete(e.data.id) }

// versione del calcolo in analisi.js: se cresce, i brani analizzati con quello vecchio si ricalcolano da soli
const ANALISI = 2
const inAnalisi = new Set()

// solo: 'stima' = si riscrivono solo BPM e tonalità automatici (durata e waveform restano quelle di prima)
function analizza(prendiDati, vid, solo = '') {
  inAnalisi.add(vid)
  filaAnalisi = filaAnalisi.then(async () => {
    try {
      const ctx = new OfflineAudioContext(1, 1, 22050)  // decodifica già ricampionata a 22 kHz
      const buf = await ctx.decodeAudioData(await prendiDati())
      const mono = new Float32Array(buf.length)
      for (let c = 0; c < buf.numberOfChannels; c++) {
        const d = buf.getChannelData(c)
        for (let i = 0; i < d.length; i++) mono[i] += d[i] / buf.numberOfChannels
      }
      const id = ++nAnalisi
      const r = await new Promise(ok => { attese.set(id, ok); lavoratore.postMessage({ id, sr: buf.sampleRate, dati: mono }, [mono.buffer]) })
      if (r.errore) throw new Error(r.errore)
      // in Bounces anche durata e waveform si calcolano qui (non c'è un server)
      await api('PATCH', `/api/versioni/${vid}`, solo === 'stima'
        ? { ...(r.bpm && { bpm_auto: r.bpm }), ...(r.key && { tonalita_auto: r.key }), analisi: ANALISI }
        : { bpm_auto: r.bpm, tonalita_auto: r.key, picchi: r.picchi, durata: buf.duration, analisi: ANALISI })
      return r
    } catch (e) { console.warn('analisi', vid, e) }
    finally { inAnalisi.delete(vid) }
  })
  return filaAnalisi
}

// Brani analizzati col calcolo vecchio (28/12, Matteo): aprendoli o ascoltandoli si ricalcolano da soli, una volta.
// I valori scritti a mano non si toccano. Il file si riscarica da Dropbox solo dal computer (o da Android in Wi-Fi):
// iPhone e iPad non dicono se sono in Wi-Fi, lì si usa solo l'audio già nel dispositivo (offline o in memoria).
const ricontrollati = new Set()
function daRicalcolare(vid) {
  if (S.ospite || !Dbx.collegato() || ricontrollati.has(vid) || inAnalisi.has(vid)) return null
  const v = versione(vid)
  return v && v.path && (v.analisi || 1) < ANALISI && !(v.bpm && v.tonalita) ? v : null
}
function ricalcola(vid) {
  if (!daRicalcolare(vid)) return
  // qualche secondo dopo: prima parte l'ascolto, e chi scorre veloce non scarica niente
  setTimeout(async () => {
    const v = daRicalcolare(vid), c = S.coda[S.i]
    const inAscolto = c && c.vid === vid, aperto = S.pann && [S.pann.bid, S.scelta].some(id => (S.perBrano.get(id) || {}).versione_id === vid)
    if (!v || !(inAscolto || aperto)) return
    const locale = Off.ha(vid) ? await Off.urlDi(vid) : inAscolto && /^blob:/.test(A.src) ? A.src : null
    const rete = navigator.connection || {}
    const puoScaricare = !Archivio.senzaRete && !rete.saveData && (!MOBILE || rete.type === 'wifi' || document.documentElement.classList.contains('mac-app'))
    if ((!locale && !puoScaricare) || !daRicalcolare(vid)) return
    ricontrollati.add(vid)
    const r = await analizza(() => (locale ? fetch(locale) : Dbx.scarica(v.path)).then(x => x.arrayBuffer()), vid, 'stima')
    if (r) ricarica()
  }, 5000)
}

// --- caricamenti ---
// "Carica bounce" dentro un progetto (16/12, Matteo: da dentro Anastasio la scheda non lo metteva): l'artista del progetto
// vale come quello di una cartella trascinata, cioè solo se il nome del file non dice già un artista noto; lo smistamento resta automatico
const artistaQui = () => { const r = rotta(); return r.vista === 'progetto' ? artistaDi(S.perId.get(+r.arg)) : '' }
function rigaCaricamento(nome) {
  const el = document.createElement('div')
  el.className = 'caricamento'
  el.innerHTML = `<div>${esc(nome)}</div><i><b></b></i>`
  $('#caricamenti').append(el)
  return { avanza: x => { $('b', el).style.width = Math.round(x * 100) + '%' }, fine: () => el.remove() }
}
const ordinaFile = files => files.filter(f => AUDIO_EXT.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, 'it', { numeric: true }))
const chiaveFile = nome => norm(nome.replace(/\.[^.]+$/, '').replace(/_/g, ' '))

// ogni file va al suo posto leggendo il nome ("Dhome - Fuggire da te MASTER V3"): progetto dell'artista, brano, stato, versione.
// pid: dentro un progetto i file restano lì; cartella: nome della cartella trascinata, vale come artista se il file non lo dice
async function caricaBrani(pid, files, cartella = '') {
  files = ordinaFile(files)
  if (!files.length) return avviso('Nessun file audio (wav, aiff, mp3, m4a, flac)', true)
  // scheda del brano prima di caricare (15/12, Matteo): titolo, artista, autori, produttore, versione e stato, da controllare
  const schede = await schedaCaricamento(files, pid, cartella)
  if (!schede) return
  // i file senza artista (e senza cartella che lo dica): si chiede dove metterli, una volta per tutti
  const senza = new Set()
  if (!pid && !cartella) for (const f of files) if (!schede.get(f).artista) senza.add(f)
  let destino = null
  if (senza.size) {
    destino = await scegliDestinazione([...senza])
    if (!destino) files = files.filter(f => !senza.has(f))
    if (!files.length) return
  }
  const dove = new Map()
  for (const f of files) {
    const r = rigaCaricamento(f.name)
    try {
      const ris = await caricaBounce(f, { pid: pid || (senza.has(f) ? destino : null), artistaDefault: cartella, progresso: r.avanza,
        separati: Imp.get('doppioni', 'versioni') === 'brani', scheda: schede.get(f) })
      dove.set(ris.progetto_id, (dove.get(ris.progetto_id) || 0) + 1)
      await ricarica()  // il brano compare subito; durata, waveform, BPM e tonalità arrivano dall'analisi
      analizza(() => ris.blob.arrayBuffer(), ris.versione_id).then(ricarica)
    } catch (e) { sbaglio(e) }
    r.fine()
  }
  if (!dove.size) return
  const n = [...dove.values()].reduce((a, b) => a + b, 0)
  avviso(`${n === 1 ? 'Brano caricato' : n + ' brani caricati'} in ${[...dove.keys()].map(id => S.perId.get(id)?.titolo).join(', ')}`)
  // caricando fuori da un progetto si va dove sono finiti (se è uno solo)
  if (!pid && dove.size === 1) location.hash = `#/progetto/${[...dove.keys()][0]}`
}

// finestrella "Dove lo metto?": un progetto che c'è già, o uno nuovo col nome che scrivi. Restituisce l'id (null = annulla)
// SCHEDA DI CARICAMENTO (15/12, Matteo): prima di caricare, per ogni file, Titolo, Artista, Autori, Produttore, Versione e Stato.
// Si precompila solo quello che il nome dice di sicuro: versione (V3) e stato (MASTER) in fondo, autori tra parentesi,
// artista solo se è già noto (o il progetto in cui si carica, o la cartella trascinata). Il resto vuoto, a mano.
// Restituisce Map(file → {titolo (con gli autori tra parentesi), artista, autori, produttore, versione, stato}) o null se annullata
const STATI_SCHEDA = ['demo', 'prod', 'rec', 'premix', 'mix', 'master']
// CREDITS (15/12, Matteo, "come Spotify"): per ogni brano chi ha fatto cosa. brano.crediti = [{n: nome, r: [ruoli], s: strumento}]
// Gli autori (compositore e/o paroliere) restano anche tra parentesi nel titolo, come sempre: così la sezione Autori,
// i link degli autori e i titoli dei file non cambiano. I produttori restano anche nel campo produttore.
const RUOLI = [['compositore', 'Compositore'], ['paroliere', 'Paroliere'], ['produttore', 'Produttore'],
  ['musicista', 'Musicista'], ['mix', 'Ingegnere di missaggio'], ['master', 'Ingegnere di mastering']]
const NOMI_RUOLI = { compositore: 'Compositore', paroliere: 'Paroliere', produttore: 'Produttore', musicista: 'Musicista',
  mix: 'Ingegnere di missaggio', master: 'Ingegnere di mastering' }
const SCRIVE = r => r.includes('compositore') || r.includes('paroliere')
const ruoliScritti = c => c.r.map(r => r === 'musicista' && c.s ? c.s : NOMI_RUOLI[r]).join(' • ')
const listaNomi = s => String(s || '').split(/\s*,\s*|\s*&\s*/).map(x => x.trim()).filter(Boolean)
// i credits di un brano: quelli salvati, tenuti in linea col titolo (autori) e col campo produttore
// L'artista (16/12, Matteo: "Trigno va aggiunto anche nei crediti per paroliere e altro, oltre che per interprete"): entra da solo
// come compositore e paroliere, senza finire tra parentesi nel titolo; se lo si toglie dalla scheda resta salvato con r: [] e non torna
const artistaBrano = (b, x) => b.artista || x.interprete || (S.perId && artistaDi(S.perId.get(b.progetto_id))) || ''
function creditiDi(b, x = S.info.get(b.id) || scomponi(b.titolo)) {
  const salvati = (Array.isArray(b.crediti) ? b.crediti : []).filter(c => c && c.n && Array.isArray(c.r))
  const cr = salvati.map(c => ({ n: String(c.n), r: c.r.filter(r => NOMI_RUOLI[r]), s: c.s || '' }))
  const art = artistaBrano(b, x).trim(), kArt = norm(art)
  const nelTitolo = new Set(x.autori.map(norm))
  for (const c of cr) if (SCRIVE(c.r) && !nelTitolo.has(norm(c.n)) && norm(c.n) !== kArt) c.r = c.r.filter(r => r !== 'compositore' && r !== 'paroliere')
  if (kArt && !salvati.some(c => norm(c.n) === kArt)) cr.push({ n: art, r: ['compositore', 'paroliere'], s: '' })
  for (const a of x.autori) {
    const c = cr.find(y => norm(y.n) === norm(a))
    if (!c) cr.push({ n: a, r: ['compositore', 'paroliere'], s: '' })
    else if (!SCRIVE(c.r)) c.r.unshift('compositore', 'paroliere')
  }
  if (!cr.some(c => c.r.includes('produttore'))) for (const n of listaNomi(b.produttore)) {
    const c = cr.find(y => norm(y.n) === norm(n))
    if (c) c.r.push('produttore'); else cr.push({ n, r: ['produttore'], s: '' })
  }
  const ordine = c => Math.min(...c.r.map(r => RUOLI.findIndex(([k]) => k === r)))
  return cr.filter(c => c.r.length).map(c => ({ ...c, r: RUOLI.map(([k]) => k).filter(k => c.r.includes(k)) }))
    .sort((a, b) => ordine(a) - ordine(b) || perNome(a.n, b.n))
}
function precompila(f, pid, cartella) {
  const lib = Archivio.lib, p = pid && S.perId.get(pid)
  const noti = [...lib.progetti.flatMap(x => [x.titolo, x.artista]), ...lib.brani.map(b => b.artista)].filter(Boolean)
  const r = leggiNomeFile(f.name, noti)
  const sicuro = r.artistaNoto
  let titolo = sicuro ? r.titolo : r.base, autori = []
  const par = titolo.match(/\s*\(([^()]*)\)\s*$/)
  if (par && !ETICHETTA.test(par[1].trim()) && !/^(feat|ft|with|prod)\b/i.test(par[1].trim())) { autori = listaNomi(par[1]); titolo = titolo.slice(0, par.index).trim() }
  const artista = sicuro ? r.artista : p ? (p.artista || p.titolo) : cartella || ''
  // gli autori tra parentesi sono sicuri come autori; compositore o paroliere non si sa: si segnano tutti e due, si tolgono a mano
  const crediti = autori.filter(n => norm(n) !== norm(artista)).map(n => ({ n, r: ['compositore', 'paroliere'], s: '' }))
  if (artista) crediti.unshift({ n: artista, r: ['compositore', 'paroliere'], s: '' })
  return { titolo, artista, crediti, versione: r.versione || '', stato: r.stato || '' }
}
const versioneScritta = v => { const m = String(v || '').trim().match(/^v?\s*(\d{1,3})$/i); return m ? 'V' + +m[1] : String(v || '').trim().slice(0, 20) }
const rigaCredito = (c = { n: '', r: [], s: '' }) => `<div class="sc-cr">
    <div class="sc-cr-testa"><input class="sc-cr-nome" value="${esc(c.n)}" data-elenco="sc-persone" autocomplete="off" placeholder="Nome" spellcheck="false">
      <button type="button" class="ic sc-cr-via" data-cr-via title="Togli">${IC.chiudi}</button></div>
    <div class="sc-ruoli">${RUOLI.map(([k, t]) => `<button type="button" class="chip-r ${c.r.includes(k) ? 'on' : ''}" data-ruolo="${k}">${t}</button>`).join('')}
      <input class="sc-cr-strum" value="${esc(c.s || '')}" data-elenco="sc-strumenti" autocomplete="off" placeholder="Strumento: chitarra, basso..." spellcheck="false" ${c.r.includes('musicista') ? '' : 'hidden'}></div></div>`
// i campi della scheda (caricamento e matita, 15/12): uguali nei due casi
function campiScheda(d, i, legenda, segnapostoVer = 'V1') {
  return `<fieldset class="sc-file" data-i="${i}">
    ${legenda ? `<legend>${esc(legenda)}</legend>` : ''}
    <label class="sc-largo">Titolo<input name="titolo" value="${esc(d.titolo)}" required spellcheck="false"></label>
    <label>Artista<input name="artista" value="${esc(d.artista)}" data-elenco="sc-artisti" autocomplete="off" spellcheck="false"></label>
    <div class="sc-coppia">
      <label>Versione<input name="versione" value="${esc(d.versione)}" placeholder="${segnapostoVer}" spellcheck="false"></label>
      <label>Stato<select name="stato"><option value="">—</option>${STATI_SCHEDA.map(s => `<option value="${s}" ${d.stato === s ? 'selected' : ''}>${s.toUpperCase()}</option>`).join('')}</select></label>
    </div>
    <div class="sc-largo sc-crediti"><span class="sc-et">Credits</span>
      <div class="sc-cr-lista">${d.crediti.map(rigaCredito).join('')}</div>
      <button type="button" class="btn sc-cr-piu" data-cr-piu>${IC.piu} Aggiungi persona</button></div></fieldset>`
}
function elenchiScheda() {
  const lib = Archivio.lib
  const elenco = (xs, id) => `<datalist id="${id}">${[...new Set(xs.filter(Boolean).map(x => x.trim()))].sort((a, b) => a.localeCompare(b, 'it')).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`
  return elenco([...lib.progetti.map(x => x.artista || x.titolo), ...lib.brani.map(b => b.artista)], 'sc-artisti')
    + elenco([...S.perAutore.values()].map(a => a.nome), 'sc-persone')
    // strumenti come su Spotify: si sceglie o si scrive (anche più d'uno: "Chitarra, Basso")
    + elenco(['Chitarra', 'Chitarra acustica', 'Chitarra elettrica', 'Basso', 'Batteria', 'Percussioni', 'Pianoforte', 'Tastiere', 'Sintetizzatore',
      'Programmazione', 'Archi', 'Violino', 'Violoncello', 'Fiati', 'Tromba', 'Sassofono', 'Cori', 'Voce', ...lib.brani.flatMap(b => (b.crediti || []).map(c => c.s))], 'sc-strumenti')
}
// valori scritti: il titolo riprende gli autori (compositori e parolieri) tra parentesi in fondo, come sempre
function valoriScheda(fs) {
  const v = n => fs.querySelector(`[name="${n}"]`).value.trim()
  const crediti = [], visti = new Map()
  for (const r of $$('.sc-cr', fs)) {
    const n = $('.sc-cr-nome', r).value.trim().replace(/[(),]/g, ' ').replace(/\s+/g, ' ').trim()
    const ruoli = $$('.chip-r.on', r).map(x => x.dataset.ruolo), s = ruoli.includes('musicista') ? $('.sc-cr-strum', r).value.trim() : ''
    if (!n || !ruoli.length) continue
    const gia = visti.get(norm(n))
    if (gia) { for (const x of ruoli) if (!gia.r.includes(x)) gia.r.push(x); if (s && !gia.s) gia.s = s; continue }
    const c = { n, r: ruoli, ...(s ? { s } : {}) }
    visti.set(norm(n), c); crediti.push(c)
  }
  // l'artista tra gli autori resta nei credits ma non tra parentesi; se non ha più righe si segna "tolto" (r: []), se no tornerebbe da solo
  const kArt = norm(v('artista'))
  if (kArt && !visti.has(kArt)) crediti.push({ n: v('artista'), r: [] })
  const autori = crediti.filter(c => SCRIVE(c.r) && norm(c.n) !== kArt).map(c => c.n).sort(perNome).join(', ')
  return { titolo: v('titolo') + (autori ? ` (${autori})` : ''), artista: v('artista'),
    produttore: crediti.filter(c => c.r.includes('produttore')).map(c => c.n).join(', '), crediti,
    versione: v('versione') ? versioneScritta(v('versione')) : null, stato: v('stato') || null }
}
// suggerimenti sotto il campo, fatti da noi (21/12): il menu di sistema (datalist) nell'app per Mac si impallava e toglieva
// la scrittura. Il campo tiene sempre il fuoco. I nomi stanno nei <datalist> della scheda, usati solo come elenco
function suggerimenti(fondo) {
  let campo = null, box = null
  const via = () => { box?.remove(); box = campo = null }
  // strumenti: più d'uno separati da virgola, si completa l'ultimo
  const inizio = c => c.dataset.elenco === 'sc-strumenti' ? c.value.lastIndexOf(',') + 1 : 0
  const scegli = o => {
    const c = campo, i = inizio(c)
    c.value = (i ? c.value.slice(0, i) + ' ' : '') + o.textContent
    via()
    c.dispatchEvent(new Event('input', { bubbles: true })); via()
    c.focus(); c.setSelectionRange(c.value.length, c.value.length)
  }
  const mostra = c => {
    const q = norm(c.value.slice(inizio(c)))
    const voci = !q ? [] : $$('option', document.getElementById(c.dataset.elenco) || fondo.querySelector('datalist')).map(o => o.value)
      .filter(v => norm(v) !== q && (norm(v).startsWith(q) || norm(v).split(' ').some(p => p.startsWith(q))))
      .sort((a, b) => norm(b).startsWith(q) - norm(a).startsWith(q)).slice(0, 6)
    if (!voci.length) return via()
    if (!box) { box = document.createElement('div'); box.className = 'sugg'; fondo.append(box) }
    campo = c
    box.innerHTML = voci.map(v => `<div class="sugg-v">${esc(v)}</div>`).join('')
    const r = c.getBoundingClientRect(), h = box.offsetHeight, sotto = r.bottom + 4 + h < innerHeight
    Object.assign(box.style, { left: r.left + 'px', width: r.width + 'px', top: (sotto ? r.bottom + 4 : Math.max(8, r.top - 4 - h)) + 'px' })
  }
  fondo.addEventListener('input', e => { if (e.target.matches('[data-elenco]')) mostra(e.target); else via() })
  fondo.addEventListener('focusout', via)
  fondo.addEventListener('scroll', via, true)
  fondo.addEventListener('mousedown', e => { if (e.target.closest('.sugg')) e.preventDefault() })  // il campo non perde il fuoco
  fondo.addEventListener('click', e => { const o = e.target.closest('.sugg-v'); if (o) { e.stopImmediatePropagation(); scegli(o) } }, true)
  fondo.addEventListener('keydown', e => {
    if (!box || e.isComposing) return
    const v = $$('.sugg-v', box), i = v.findIndex(x => x.classList.contains('on'))
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      v[i]?.classList.remove('on')
      v[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + v.length) % v.length].classList.add('on')
    } else if (e.key === 'Enter' && i >= 0) scegli(v[i])
    else if (e.key === 'Escape') via()
    else return
    e.preventDefault(); e.stopImmediatePropagation()
  }, true)
}
// apre la scheda; alla conferma risolve con l'elenco dei fieldset, se no con null
function apriScheda(titolo, intro, corpo, bottone) {
  return new Promise(ok => {
    const fondo = document.createElement('div')
    fondo.className = 'modale-fondo'
    fondo.innerHTML = `<form class="modale scheda-carica" autocomplete="off">
      <h3>${titolo}</h3>${intro ? `<p>${intro}</p>` : ''}
      ${corpo}${elenchiScheda()}
      <div class="fondo-modale"><button type="button" class="btn" data-annulla>Annulla</button><button class="btn pieno">${bottone}</button></div></form>`
    document.body.append(fondo)
    const form = $('form', fondo)
    suggerimenti(fondo)
    const fine = v => { fondo.remove(); ok(v) }
    form.addEventListener('submit', e => { e.preventDefault(); fine($$('.sc-file', form)) })
    form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.sc-cr input')) e.preventDefault() })
    // l'artista segue nei credits quello che si scrive nel campo Artista (16/12)
    for (const a of $$('input[name="artista"]', form)) {
      a.dataset.prima = a.value.trim()
      const segui = () => {
        const fs = a.closest('.sc-file'), ora = a.value.trim(), prima = a.dataset.prima
        a.dataset.prima = ora
        const riga = prima && $$('.sc-cr', fs).find(r => norm($('.sc-cr-nome', r).value) === norm(prima))
        if (riga) { if (ora) $('.sc-cr-nome', riga).value = ora; else riga.remove(); return }
        if (ora && !$$('.sc-cr', fs).some(r => norm($('.sc-cr-nome', r).value) === norm(ora)))
          $('.sc-cr-lista', fs).insertAdjacentHTML('afterbegin', rigaCredito({ n: ora, r: ['compositore', 'paroliere'], s: '' }))
      }
      a.addEventListener('input', segui); a.addEventListener('change', segui)  // change: scelta dai suggerimenti, se l'iPhone non manda input
    }
    fondo.addEventListener('click', e => {
      const ch = e.target.closest('.chip-r')
      if (ch) {
        ch.classList.toggle('on')
        if (ch.dataset.ruolo === 'musicista') { const s = $('.sc-cr-strum', ch.closest('.sc-cr')); s.hidden = !ch.classList.contains('on'); if (!s.hidden) s.focus() }
        return
      }
      if (e.target.closest('[data-cr-via]')) return e.target.closest('.sc-cr').remove()
      const piu = e.target.closest('[data-cr-piu]')
      if (piu) { const l = $('.sc-cr-lista', piu.closest('.sc-crediti')); l.insertAdjacentHTML('beforeend', rigaCredito()); return $('.sc-cr:last-child .sc-cr-nome', l).focus() }
      if (e.target.closest('[data-annulla]') || e.target === fondo) fine(null)
    })
    fondo.addEventListener('keydown', e => { if (e.key === 'Escape') fine(null) })
    setTimeout(() => { const t = $('input[name="titolo"]', form); t.focus(); t.select() }, 50)
  })
}
async function schedaCaricamento(files, pid, cartella) {
  const fs = await apriScheda(files.length === 1 ? 'Nuovo brano' : `${files.length} brani nuovi`,
    'Ho compilato solo quello che il nome del file dice di sicuro: il resto scrivilo tu, se ti serve.',
    files.map((f, i) => campiScheda(precompila(f, pid, cartella), i, f.name, pid || files.length > 1 ? 'auto' : 'V1')).join(''),
    files.length === 1 ? 'Carica' : `Carica ${files.length} brani`)
  return fs && new Map(fs.map(x => [files[+x.dataset.i], valoriScheda(x)]))
}
// la matita (15/12, Matteo): la stessa scheda, con quello che il brano ha già; versione e stato sono della versione attiva
async function modificaBrano(bid) {
  const b = S.perBrano.get(bid), x = S.info.get(bid)
  if (!b || !x) return
  const m = b.titolo.match(/\s*\(([^()]*)\)\s*$/)
  const base = m && !ETICHETTA.test(m[1].trim()) ? b.titolo.slice(0, m.index).trim() : b.titolo.trim()
  const d = { titolo: base, artista: b.artista || x.interprete || '', crediti: creditiDi(b, x), versione: b.etichetta || '', stato: b.stato || '' }
  const fs = await apriScheda('Modifica brano', '', campiScheda(d, 0, ''), 'Salva')
  if (!fs) return
  const n = valoriScheda(fs[0])
  if (!n.titolo.trim()) return
  try {
    const db = {}
    if (n.titolo !== b.titolo) db.titolo = n.titolo
    if (n.artista !== (b.artista || '')) db.artista = n.artista
    if (n.produttore !== (b.produttore || '')) db.produttore = n.produttore
    if (JSON.stringify(n.crediti) !== JSON.stringify(b.crediti || null)) db.crediti = n.crediti
    if (Object.keys(db).length) await api('PATCH', `/api/brani/${bid}`, db)
    const dv = {}
    if (b.versione_id && n.versione && n.versione !== b.etichetta) dv.etichetta = n.versione
    if (b.versione_id && (n.stato || null) !== (b.stato || null)) dv.stato = n.stato
    if (Object.keys(dv).length) await api('PATCH', `/api/versioni/${b.versione_id}`, dv)
    if (Object.keys(db).length || Object.keys(dv).length) avviso('Brano aggiornato')
  } catch (e) { sbaglio(e) }
  ricarica()
}

// PDF dei credits (15/12, Matteo: "solo il download di un pdf", niente stampa): il PDF si scrive qui, a mano, senza librerie.
// A4, Helvetica (font standard dei PDF, niente da incorporare), testo in WinAnsi (lettere accentate comprese).
// Un brano dal pannello, o tutti i brani di un progetto dal suo menu ⋯
const LARGHEZZE_HELV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
  1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
  333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584]
const WINANSI = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 }
// prima si ricompone (NFC): "ò" scritto come o + accento a parte diventava "o?" (15/12, Matteo: Nicolò → Nicolo?)
// quello che WinAnsi non ha diventa la lettera senza accento; i segni rimasti soli spariscono
const winAnsi = s => [...String(s).normalize('NFC')].map(c => { const n = c.codePointAt(0); return n < 128 || (n >= 160 && n < 256) ? c : WINANSI[c] ? String.fromCharCode(WINANSI[c]) : /\p{M}/u.test(c) ? '' : (c.normalize('NFD')[0].codePointAt(0) < 128 ? c.normalize('NFD')[0] : '?') }).join('')
const larghezza = (s, pt, grassetto) => [...winAnsi(s)].reduce((t, c) => { const n = c.charCodeAt(0); return t + (n >= 32 && n <= 126 ? LARGHEZZE_HELV[n - 32] : 556) }, 0) * pt / 1000 * (grassetto ? 1.06 : 1)
const taglia = (s, pt, max, g) => { s = String(s); if (larghezza(s, pt, g) <= max) return s; while (s && larghezza(s + '…', pt, g) > max) s = s.slice(0, -1); return s + '…' }
function pdfCrediti(brani, titolo) {
  const W = 595, H = 842, M = 50, COL = 300, pagine = []
  let ops = [], y = H - M
  const testo = (s, x, yy, pt, g = false, grigio = 0) => ops.push(`${grigio} g BT /${g ? 'F2' : 'F1'} ${pt} Tf ${x.toFixed(1)} ${yy.toFixed(1)} Td (${winAnsi(s).replace(/[\\()]/g, '\\$&')}) Tj ET`)
  const linea = (yy, spessore = 0.5, grigio = 0.88) => ops.push(`${grigio} G ${spessore} w ${M} ${yy.toFixed(1)} m ${W - M} ${yy.toFixed(1)} l S`)
  const nuovaPagina = () => { pagine.push(ops.join('\n')); ops = []; y = H - M }
  const spazio = h => { if (y - h < M) nuovaPagina() }
  const oggi = new Date().toLocaleDateString(Lingua.locale, { day: 'numeric', month: 'long', year: 'numeric' })
  testo('Credits', M, y - 20, 22, true)
  const dopoC = M + larghezza('Credits', 22, true) + 14
  testo(taglia(titolo, 13, W - M - dopoC - 20 - larghezza(oggi, 9), false), dopoC, y - 20, 13)
  testo(oggi, W - M - larghezza(oggi, 9), y - 18, 9, false, 0.45)
  y -= 32; linea(y, 1.5, 0); y -= 26
  for (const b of brani) {
    const x = S.info.get(b.id) || scomponi(b.titolo), cr = creditiDi(b, x), art = b.artista || x.interprete || artistaDi(S.perId.get(b.progetto_id))
    const di = ks => cr.filter(c => c.r.some(r => ks.includes(r))).map(c => [c.n, c.r.filter(r => ks.includes(r)).map(r => r === 'musicista' && c.s ? c.s : tr(NOMI_RUOLI[r])).join(', ')])
    const gruppi = [[tr('INTERPRETI'), [...(art ? [[art, tr('Artista principale')]] : []), ...di(['musicista'])]],
      [tr('SCRITTURA'), di(['compositore', 'paroliere'])], [tr('PRODUZIONE E TECNICA'), di(['produttore', 'mix', 'master'])]].filter(g => g[1].length)
    // un brano non si spezza tra due pagine, se ci sta in una
    const alto = 24 + gruppi.reduce((t, g) => t + 20 + g[1].length * 20, 0) + 28
    spazio(Math.min(alto, H - 2 * M))
    testo(taglia(x.nome, 15, W - 2 * M, true), M, y, 15, true); y -= 16
    if (art) { testo(taglia(art, 10, W - 2 * M), M, y, 10, false, 0.35); y -= 8 }
    for (const [nome, righe] of gruppi) {
      spazio(40)
      y -= 14; testo(nome, M, y, 7.5, true, 0.5); y -= 6
      for (const [n, r] of righe) {
        spazio(20)
        y -= 14
        testo(taglia(n, 10, COL - M - 12, true), M, y, 10, true)
        testo(taglia(r, 10, W - M - COL), COL, y, 10)
        y -= 6; linea(y)
      }
    }
    if (!cr.length && !art) { y -= 14; testo(tr('Nessun credit inserito'), M, y, 10, false, 0.5) }
    y -= 28
  }
  pagine.push(ops.join('\n'))
  // gli oggetti: 1 catalogo, 2 pagine, 3 e 4 font, poi pagina + contenuto per ogni pagina
  const ogg = ['<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pagine.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] /Count ${pagine.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']
  for (let i = 0; i < pagine.length; i++) {
    ogg.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`)
    ogg.push(`<< /Length ${pagine[i].length} >>\nstream\n${pagine[i]}\nendstream`)
  }
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'
  const pos = []
  ogg.forEach((o, i) => { pos.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = out.length
  out += `xref\n0 ${ogg.length + 1}\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}`
  out += `trailer\n<< /Size ${ogg.length + 1} /Root 1 0 R /Info << /Title (${winAnsi('Credits - ' + titolo).replace(/[\\()]/g, '\\$&')}) /Producer (InPlace) >> >>\nstartxref\n${xref}\n%%EOF\n`
  return Uint8Array.from(out, c => c.charCodeAt(0))
}
function scaricaCrediti(brani, titolo) {
  const dati = pdfCrediti(brani, titolo), nome = `Credits - ${titolo}`.replace(/[\\/:*?"<>|]/g, '').trim() + '.pdf'
  if (IN_APP) {  // nell'app: il foglio di iOS per salvarlo su File o mandarlo
    let bin = ''
    for (let i = 0; i < dati.length; i += 0x8000) bin += String.fromCharCode.apply(null, dati.subarray(i, i + 0x8000))
    return allApp({ tipo: 'pdf', nome, dati: btoa(bin) })
  }
  const u = URL.createObjectURL(new Blob([dati], { type: 'application/pdf' }))
  const a = Object.assign(document.createElement('a'), { href: u, download: nome })
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(u), 60e3)
  avviso('PDF dei credits scaricato')
}

function scegliDestinazione(files) {
  return new Promise(ok => {
    const fondo = document.createElement('div')
    fondo.className = 'modale-fondo'
    const progetti = S.lib.progetti.slice().sort((a, b) => a.titolo.localeCompare(b.titolo, 'it', { sensitivity: 'base' }))
    fondo.innerHTML = `<div class="modale">
      <h3>Dove lo metto?</h3>
      <p>${files.length === 1 ? `Nel nome di <b>${esc(files[0].name)}</b> non c'è l'artista.` : `Questi ${files.length} brani non hanno l'artista nel nome:`}</p>
      ${files.length > 1 ? `<ul>${files.slice(0, 5).map(f => `<li>${esc(f.name)}</li>`).join('')}${files.length > 5 ? `<li>e altri ${files.length - 5}</li>` : ''}</ul>` : ''}
      <div class="nuovo-prog"><input placeholder="Nuovo progetto: nome dell'artista" spellcheck="false"><button class="btn pieno" data-nuovo>Crea</button></div>
      ${progetti.length ? `<div class="sottotitolo">Oppure in un progetto che c'è già</div>
        <div class="scelte">${progetti.map(p => `<button class="scelta-prog" data-pid="${p.id}">${coverHtml(p)}<span>${esc(p.titolo)}</span></button>`).join('')}</div>` : ''}
      <div class="fondo-modale"><button class="btn" data-annulla>Annulla</button></div></div>`
    document.body.append(fondo)
    const campo = $('input', fondo)
    const fine = v => { fondo.remove(); ok(v) }
    const crea = async () => {
      const nome = campo.value.trim()
      if (!nome) return campo.focus()
      try { const r = await api('POST', '/api/progetti', { titolo: nome, artista: nome }); await caricaLib(); fine(r.id) } catch (e) { sbaglio(e) }
    }
    fondo.addEventListener('click', e => {
      const b = e.target.closest('[data-pid]')
      if (b) return fine(+b.dataset.pid)
      if (e.target.closest('[data-nuovo]')) return crea()
      if (e.target.closest('[data-annulla]') || e.target === fondo) fine(null)
    })
    campo.addEventListener('keydown', e => { if (e.key === 'Enter') crea(); if (e.key === 'Escape') fine(null) })
    setTimeout(() => campo.focus(), 50)
  })
}

async function caricaVersione(bid, file, collegaA = null) {
  bid = branoVero(bid)  // riga di una versione ("Brano a parte"): il file nuovo va al suo brano
  if (!AUDIO_EXT.test(file.name)) return avviso('Non è un file audio', true)
  const r = rigaCaricamento(file.name)
  try {
    const ris = collegaA ? await collegaAudioDropbox(collegaA, file, r.avanza) : await nuovaVersioneDropbox(bid, file, r.avanza)
    avviso(collegaA ? 'Audio caricato' : 'Nuova versione caricata')
    await ricarica()
    analizza(() => ris.blob.arrayBuffer(), ris.versione_id).then(ricarica)
  } catch (e) { sbaglio(e) }
  r.fine()
}

async function caricaCover(pid, file) {
  if (!file.type.startsWith('image/')) return avviso('Scegli un\u2019immagine (jpg, png, webp)', true)
  let tagliata
  try { tagliata = await ritagliaCover(file) } catch { return avviso('Non riesco ad aprire questa immagine', true) }
  if (!tagliata) return
  try { await copertinaDropbox(pid, new File([tagliata], 'cover.jpg', { type: 'image/jpeg' })); await Mini.nuova(Archivio.lib.progetti.find(x => x.id === pid), tagliata); await ricarica() } catch (e) { sbaglio(e) }
}

// prima di caricare la copertina (25/10, Matteo): la foto si ingrandisce e si sposta dentro il quadrato.
// Trascina per spostare, rotella / due dita / cursore per lo zoom. Esce un jpg quadrato da 1200 px (null = annulla)
function ritagliaCover(file, titolo = 'Sistema la copertina') {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(file), img = new Image()
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('immagine')) }
    img.onload = () => {
      const fondo = document.createElement('div')
      fondo.className = 'modale-fondo'
      fondo.innerHTML = `<div class="modale ritaglio">
        <h3>${titolo}</h3>
        <p>Trascina per spostarla, usa il cursore (o due dita, o la rotella) per ingrandirla.</p>
        <div class="rt-quadro"><img src="${url}" alt="" draggable="false"></div>
        <input class="rt-zoom" type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom">
        <div class="fondo-modale"><button class="btn" data-annulla>Annulla</button><button class="btn pieno" data-ok>Usa questa</button></div></div>`
      document.body.append(fondo)
      const quadro = $('.rt-quadro', fondo), foto = $('img', fondo), cursore = $('.rt-zoom', fondo)
      const W = img.naturalWidth, H = img.naturalHeight
      let z = 1, cx = W / 2, cy = H / 2  // zoom (1 = la foto riempie il quadrato) e punto della foto al centro del quadrato
      const lato = () => quadro.clientWidth
      const base = () => lato() / Math.min(W, H)  // px dello schermo per px della foto, a zoom 1
      const disegna = () => {
        const k = base() * z, mezzo = lato() / 2 / k
        cx = Math.min(W - mezzo, Math.max(mezzo, cx))
        cy = Math.min(H - mezzo, Math.max(mezzo, cy))
        foto.style.width = W * k + 'px'
        foto.style.transform = `translate(${lato() / 2 - cx * k}px, ${lato() / 2 - cy * k}px)`
        cursore.value = z
      }
      const zoom = nuovo => { z = Math.min(4, Math.max(1, nuovo)); disegna() }
      // dito o mouse: uno sposta, due fanno lo zoom
      const tocchi = new Map()
      let inizio = null
      quadro.addEventListener('pointerdown', e => { quadro.setPointerCapture(e.pointerId); tocchi.set(e.pointerId, [e.clientX, e.clientY]); inizio = null })
      quadro.addEventListener('pointermove', e => {
        if (!tocchi.has(e.pointerId)) return
        const prima = tocchi.get(e.pointerId)
        tocchi.set(e.pointerId, [e.clientX, e.clientY])
        if (tocchi.size === 1) {
          const k = base() * z
          cx -= (e.clientX - prima[0]) / k
          cy -= (e.clientY - prima[1]) / k
          return disegna()
        }
        const [a, b] = [...tocchi.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
        if (!inizio) inizio = { d, z }
        else zoom(inizio.z * d / inizio.d)
      })
      const su = e => { tocchi.delete(e.pointerId); inizio = null }
      quadro.addEventListener('pointerup', su)
      quadro.addEventListener('pointercancel', su)
      quadro.addEventListener('wheel', e => { e.preventDefault(); zoom(z * Math.exp(-e.deltaY / 400)) }, { passive: false })
      cursore.addEventListener('input', () => zoom(+cursore.value))
      const fine = v => { fondo.remove(); URL.revokeObjectURL(url); ok(v) }
      fondo.addEventListener('click', e => {
        if (e.target.closest('[data-annulla]') || e.target === fondo) return fine(null)
        if (!e.target.closest('[data-ok]')) return
        const L = 1200, k = base() * z, taglio = lato() / k
        const cv = document.createElement('canvas')
        cv.width = cv.height = L
        const g = cv.getContext('2d')
        g.imageSmoothingQuality = 'high'
        g.drawImage(img, cx - taglio / 2, cy - taglio / 2, taglio, taglio, 0, 0, L, L)
        cv.toBlob(b => fine(b), 'image/jpeg', 0.9)
      })
      requestAnimationFrame(disegna)
    }
    img.src = url
  })
}

// chi ascolta da un link scarica i file (se il progetto lo permette): l'originale, col nome "TITOLO - V2.wav"
async function scaricaOspite(brani) {
  if (!S.ospite || !S.lib.progetti[0].scaricabile) return
  // iPhone: i file si preparano e poi si apre il foglio Condividi di iOS (Salva in File, AirDrop...), 08/12 Matteo.
  // Il foglio va aperto da un tocco: dopo l'attesa del download Safari non lo permette più, quindi serve il tasto "Salva"
  if ((IOS || SCARICA_A_MANO) && navigator.canShare) {
    const file = []
    for (const [i, b] of brani.entries()) {
      const r = rigaCaricamento(`Preparo ${S.info.get(b.id)?.nome || b.titolo}${brani.length > 1 ? ` (${i + 1} di ${brani.length})` : ''}`)
      try { const { blob, nome } = await fileOspite(b); file.push(new File([blob], nome, { type: TIPI_AUDIO[nome.split('.').pop().toLowerCase()] || blob.type || 'audio/wav' })) } catch (e) { sbaglio(e) }
      r.fine()
    }
    if (!file.length) return
    if (!navigator.canShare({ files: file })) return avviso('Questo telefono non riesce a salvare i file da qui', true)
    S.pronti = file
    return finestraSalva(file)
  }
  for (const [i, b] of brani.entries()) {
    const r = rigaCaricamento(`Scarico ${S.info.get(b.id)?.nome || b.titolo}${brani.length > 1 ? ` (${i + 1} di ${brani.length})` : ''}`)
    try {
      const { blob, nome } = await fileOspite(b)
      salvaBlob(blob, nome)
    } catch (e) { sbaglio(e) }
    r.fine()
  }
}

const TIPI_AUDIO = { wav: 'audio/wav', mp3: 'audio/mpeg', aif: 'audio/aiff', aiff: 'audio/aiff', m4a: 'audio/mp4', flac: 'audio/flac' }
async function fileOspite(b) {
  const risp = await fetch(b.url)
  if (!risp.ok) throw new Error('Non riesco a scaricare ' + b.titolo)
  const ext = (decodeURIComponent(new URL(b.url).pathname).match(/\.[a-z0-9]{2,4}$/i) || ['.wav'])[0]
  return { blob: await risp.blob(), nome: `${b.titolo}${b.etichetta ? ' - ' + b.etichetta : ''}${ext}`.replace(/[\/:*?"<>|]/g, '-') }
}
function finestraSalva(file) {
  chiudiMenu()
  const m = document.createElement('div')
  m.className = 'menu finestra'
  if (telefono()) { const fondo = document.createElement('div'); fondo.className = 'foglio-fondo'; document.body.append(fondo) }
  m.innerHTML = `<div class="titoletto">${file.length > 1 ? `${file.length} brani pronti` : 'Brano pronto'}</div>
    <p>${file.length > 1 ? '' : esc(file[0].name) + '<br>'}Tocca Salva e scegli “Salva in File” (o AirDrop, WhatsApp...).</p>
    <div class="fila-c"><button class="btn pieno" data-az="salva-file">Salva</button><button class="btn" data-az="chiudi-menu">Chiudi</button></div>`
  document.body.append(m)
}

// App senza salvataggio dei file (iPhone e Mac fino alla 1.0.1 build 5): il link "download" apriva il file al posto di
// InPlace (21/12). Lì si passa dal foglio Condividi; dalle app nuove (window.inplaceSalva) il file lo salva l'app
let prossimoScarico = 0
const SCARICA_A_MANO = IN_APP && !window.inplaceSalva
function salvaBlob(blob, nome) {
  if (SCARICA_A_MANO) {
    const file = [new File([blob], nome, { type: TIPI_AUDIO[nome.split('.').pop().toLowerCase()] || blob.type || 'application/octet-stream' })]
    if (!navigator.canShare?.({ files: file })) return avviso('Questa versione dell’app non riesce a salvare i file: aggiornala o usa InPlace dal browser', true)
    S.pronti = file
    return finestraSalva(file)
  }
  // uno al secondo: se due partono insieme WebKit ne perde uno
  const ora = Date.now(), quando = Math.max(ora, prossimoScarico)
  prossimoScarico = quando + 1000
  setTimeout(() => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nome })
    document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 60e3)
  }, quando - ora)
}

// scaricare l'originale col suo nome ("TITOLO - V2.wav")
async function scaricaVersione(vid) {
  const v = Archivio.lib.versioni.find(x => x.id === vid), b = v && Archivio.lib.brani.find(x => x.id === v.brano_id)
  if (!v || !v.path) return
  const r = rigaCaricamento('Scarico ' + (b ? S.info.get(b.id)?.nome || b.titolo : ''))
  try {
    const blob = await (await Dbx.scarica(v.path)).blob()
    salvaBlob(blob, `${b ? b.titolo : 'brano'} - ${v.etichetta}${(v.path.match(/\.[^.]+$/) || [''])[0]}`.replace(/[\/:*?"<>|]/g, '-'))
  } catch (e) { sbaglio(e) }
  r.fine()
}

// link d'ascolto di un progetto: sempre lo stesso, segue da solo le versioni nuove (la scheda è in archivio.js)
async function condividi(pid) {
  if (!braniDi(pid).some(b => b.audio)) return avviso('Nessun brano con l’audio da condividere', true)
  const r = rigaCaricamento('Preparo il link d’ascolto')
  try { finestraLink(await attivaCondivisione(pid)); await ricarica() } catch (e) { sbaglio(e) }
  r.fine()
}
// copia negli appunti dentro il clic: nell'app (iPhone e Mac) lo fa il guscio con gli appunti del sistema; nei browser
// execCommand su un campo nascosto, che funziona anche dove navigator.clipboard non scrive davvero
function copiaTesto(testo) {
  if (!testo) return false
  if (IN_APP) { allApp({ tipo: 'copia', testo }) }
  const c = document.createElement('textarea')
  c.value = testo; c.setAttribute('readonly', ''); c.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  document.body.append(c); c.select(); c.setSelectionRange(0, testo.length)
  let ok = false
  try { ok = document.execCommand('copy') } catch {}
  c.remove()
  return ok
}

function finestraLink(link, tipo = 'progetto') {
  chiudiMenu()
  const m = document.createElement('div')
  m.className = 'menu finestra'
  if (telefono()) { const fondo = document.createElement('div'); fondo.className = 'foglio-fondo'; document.body.append(fondo) }
  m.innerHTML = `<div class="titoletto">Link d'ascolto</div>
    <p>${tipo === 'autore'
      ? 'Chi lo apre ascolta tutti i brani di questo autore, da tutti i progetti, con l’artista per cui è ognuno: senza account e senza poterli modificare. Il link resta sempre lo stesso: i brani nuovi col suo nome nel titolo e le versioni nuove arrivano da soli.'
      : 'Chi lo apre ascolta i brani di questo progetto, senza account e senza poterli modificare. Il link resta sempre lo stesso: quando carichi una versione nuova o aggiungi brani, chi lo riapre sente gli aggiornamenti.'}
      Lo spegni dal menu ⋯ → Interrompi condivisione.</p>
    <input readonly value="${esc(link)}">
    <div class="fila-c"><button class="btn pieno" data-az="copia-link">Copia link</button><button class="btn" data-az="chiudi-menu">Chiudi</button></div>`
  document.body.append(m)
  $('input', m).select()
}

// solo in prova sul Mac (localhost): porta dentro progetti, brani, commenti e audio dall'Inediti locale
async function importaInediti() {
  const BASE = 'http://127.0.0.1:8777'
  let lib
  try { lib = await (await fetch(BASE + '/api/libreria')).json() } catch { return avviso('Inediti non risponde: avvialo sul Mac', true) }
  const gia = new Set(Archivio.lib.progetti.map(p => p.origine).filter(Boolean))
  const nuovi = lib.progetti.filter(p => !gia.has('inediti:' + p.id))
  if (!nuovi.length) return avviso('Da Inediti è già tutto qui')
  if (!confirm(`Porto su InPlace ${nuovi.length} progetti da Inediti? L'audio che c'è va nel tuo Dropbox.`)) return
  const ridotti = p => p && p.length ? Array.from({ length: Math.min(400, p.length) }, (_, i) => {
    const k = p.length / Math.min(400, p.length)
    return Math.round(Math.max(...p.slice(Math.floor(i * k), Math.max(Math.floor(i * k) + 1, Math.floor((i + 1) * k)))) * 100) / 100
  }) : null
  const r = rigaCaricamento('Importo da Inediti')
  let fatti = 0
  try {
    for (const [i, pr] of nuovi.entries()) {
      const d = await (await fetch(`${BASE}/api/progetti/${pr.id}`)).json()
      const pid = nuovoId(), brani = [], versioni = [], commenti = []
      const progetto = { id: pid, titolo: d.titolo, artista: d.artista || '', nota: d.nota || '', cover: null, sfondo: d.sfondo || 1,
        fissato: d.fissato ? 1 : 0, cartella_id: null, creato: d.creato, modificato: d.modificato, origine: 'inediti:' + d.id }
      for (const b of d.brani) {
        const bid = nuovoId(), mappa = new Map()
        for (const v of b.versioni) {
          const vid = nuovoId()
          mappa.set(v.id, vid)
          let path = null
          if (v.audio) {
            const nome = v.nome_file || b.titolo + '.wav'
            const { blob, ext } = await preparaAudio(new File([await (await fetch(`${BASE}/scarica/${v.id}`)).blob()], nome))
            path = (await Dbx.carica(`${cartellaBrano(d.titolo, b.titolo)}/${pulisci(v.etichetta || 'V1')}.${ext}`, blob)).path_display
          }
          versioni.push({ id: vid, brano_id: bid, etichetta: v.etichetta || 'V1', path, nome_file: v.nome_file, durata: v.durata, bpm: v.bpm,
            bpm_auto: v.bpm_auto, tonalita: v.tonalita, tonalita_auto: v.tonalita_auto, picchi: ridotti(v.picchi), dimensione: v.dimensione, creato: v.creato })
          for (const m of v.commenti) commenti.push({ id: nuovoId(), versione_id: vid, secondi: m.secondi, testo: m.testo, creato: m.creato })
        }
        brani.push({ id: bid, progetto_id: pid, titolo: b.titolo, ordine: b.ordine, versione_attiva: mappa.get(b.versione_attiva) || versioni[versioni.length - 1]?.id,
          nota: b.nota || '', creato: b.creato, preferito: b.preferito ? 1 : 0, preferito_il: b.preferito_il || null })
      }
      Archivio.cambia(l => {
        if (l.progetti.some(x => x.origine === progetto.origine)) return
        l.progetti.push(progetto); l.brani.push(...brani); l.versioni.push(...versioni); l.commenti.push(...commenti)
      })
      fatti++
      r.avanza((i + 1) / nuovi.length)
    }
  } catch (e) { sbaglio(e) }
  r.fine()
  avviso(`Importati ${fatti} progetti da Inediti`)
  await ricarica()
}

async function nuovoProgetto(dati = {}) {
  const { vista, arg } = rotta()
  if (vista === 'cartella' && !dati.cartella_id) dati.cartella_id = +arg
  const r = await api('POST', '/api/progetti', dati)
  await caricaLib()
  location.hash = `#/progetto/${r.id}`
  setTimeout(() => { const el = $('[data-progetto=titolo]'); if (el && !dati.titolo) { el.focus(); el.select() } }, 80)
  return r.id
}
async function nuovaCartella(pid = null) {
  const r = await api('POST', '/api/cartelle', { titolo: tr('Nuova cartella') })
  if (pid) await api('PATCH', `/api/progetti/${pid}`, { cartella_id: r.id })
  S.filtro = 'cartelle'
  await caricaLib()
  location.hash = `#/cartella/${r.id}`
  setTimeout(() => { const el = $('[data-cartella]'); if (el) { el.focus(); el.select() } }, 80)
}

let dopoScelta = null
function scegliAudio(multipli, cb) {
  const inp = $('#scegli-audio')
  inp.multiple = multipli
  dopoScelta = cb
  inp.value = ''
  inp.click()
}
$('#scegli-audio').addEventListener('change', e => { const f = [...e.target.files]; if (f.length && dopoScelta) dopoScelta(f) })
// foto dell'autore (25/10): stesso ritaglio delle copertine, poi tonda
$('#scegli-foto-autore').addEventListener('change', async e => {
  const f = e.target.files[0], { vista, arg } = rotta()
  if (!f || vista !== 'autore') return
  if (!f.type.startsWith('image/')) return avviso('Scegli un\u2019immagine (jpg, png, webp)', true)
  let tagliata
  try { tagliata = await ritagliaCover(f, 'Sistema la foto') } catch { return avviso('Non riesco ad aprire questa immagine', true) }
  if (!tagliata) return
  try { await fotoAutoreDropbox(arg, new File([tagliata], 'autore.jpg', { type: 'image/jpeg' })); avviso('Foto salvata'); await ricarica() } catch (e) { sbaglio(e) }
})
$('#scegli-cover').addEventListener('change', e => { const f = e.target.files[0], { vista, arg } = rotta(); if (f && vista === 'progetto') caricaCover(+arg, f) })

// --- trascinamento: file dal Finder (progetti, brani, versioni, cover) e righe per riordinare ---
// l'app per Mac riceve la cartella trascinata ma la vede vuota (21/12): si sceglie da una finestra, che la fa leggere
function scegliCartella(nome) {
  return new Promise(ok => {
    const fondo = document.createElement('div')
    fondo.className = 'modale-fondo'
    fondo.innerHTML = `<div class="modale"><h3>Conferma la cartella</h3>
      <p>Il Mac fa leggere a InPlace una cartella solo se la scegli tu: premi il tasto e seleziona <b>${esc(nome)}</b>.</p>
      <input type="file" webkitdirectory hidden>
      <div class="fondo-modale" style="gap:8px"><button type="button" class="btn" data-annulla>Annulla</button><button type="button" class="btn pieno" data-scegli>Scegli cartella</button></div></div>`
    document.body.append(fondo)
    const inp = $('input', fondo), fine = v => { fondo.remove(); ok(v) }
    inp.addEventListener('change', () => fine([...inp.files]))
    fondo.addEventListener('click', e => {
      if (e.target.closest('[data-scegli]')) return inp.click()
      if (e.target.closest('[data-annulla]') || e.target === fondo) fine(null)
    })
  })
}
async function fileDaDrop(dt) {
  const voci = [...dt.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean)
  if (!voci.length) return { files: [...dt.files], cartella: null }
  const files = []
  const leggi = async e => {
    if (e.isFile) files.push(await new Promise((ok, ko) => e.file(ok, ko)))
    else if (e.isDirectory) {
      const r = e.createReader()
      let lotto
      do {
        lotto = await new Promise((ok, ko) => r.readEntries(ok, ko))
        for (const x of lotto) await leggi(x)
      } while (lotto.length)
    }
  }
  for (const e of voci) await leggi(e)
  return { files, cartella: voci.length === 1 && voci[0].isDirectory ? voci[0].name : null }
}

const conFile = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files')
let rigaTrascinata = null

document.addEventListener('dragover', e => {
  if (rigaTrascinata || !conFile(e)) return
  e.preventDefault()
  document.body.classList.add('trascina-file')
  $$('.sopra-file').forEach(r => r.classList.remove('sopra-file'))
  e.target.closest?.('.tr, #lato .voce[href^="#/progetto/"], #zona-auto')?.classList.add('sopra-file')
})
document.addEventListener('dragleave', e => {
  if (!e.relatedTarget) { document.body.classList.remove('trascina-file'); $$('.sopra-file').forEach(r => r.classList.remove('sopra-file')) }
})
document.addEventListener('drop', async e => {
  if (rigaTrascinata || !conFile(e)) return
  e.preventDefault()
  document.body.classList.remove('trascina-file')
  $$('.sopra-file').forEach(r => r.classList.remove('sopra-file'))
  const riga = e.target.closest?.('.tr'), suCover = e.target.closest?.('.testa .cover')
  const voceLib = e.target.closest?.('#lato .voce[href^="#/progetto/"]'), inLibreria = e.target.closest?.('#lato')
  const { vista, arg } = rotta()
  let { files, cartella } = await fileDaDrop(e.dataTransfer)
  if (cartella && !files.length && IN_APP) { files = await scegliCartella(cartella); if (!files) return }
  try {
    // a sinistra: sopra un progetto → in quel progetto; nel resto della libreria (o nel riquadro "Carica bounce") → smistati dal nome
    if (voceLib) return caricaBrani(+voceLib.getAttribute('href').split('/').pop(), files)
    if (inLibreria) return caricaBrani(null, files, cartella || '')
    if (vista === 'progetto' && suCover && files[0] && files[0].type.startsWith('image/')) return caricaCover(+arg, files[0])
    if (riga) {
      const b = S.perBrano.get(+riga.dataset.b), audio = ordinaFile(files)
      if (!audio.length) return avviso('Nessun file audio', true)
      return caricaVersione(b.id, audio[0], b.audio ? null : b.versione_id)
    }
    if (vista === 'progetto') return caricaBrani(+arg, files)
    await caricaBrani(null, files, cartella || '')
  } catch (err) { sbaglio(err) }
})

document.addEventListener('dragstart', e => {
  const r = e.target.closest?.('.tl.ordinabile .tr')
  if (!r) return
  if (document.activeElement && document.activeElement.matches('.tr input')) { e.preventDefault(); return }  // si sta scrivendo la versione
  rigaTrascinata = r
  r.classList.add('trascinata')
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', r.dataset.b)
})
document.addEventListener('dragend', () => {
  rigaTrascinata?.classList.remove('trascinata')
  rigaTrascinata = null
  $$('.linea-sopra, .linea-sotto').forEach(r => r.classList.remove('linea-sopra', 'linea-sotto'))
})
$('#principale').addEventListener('dragover', e => {
  if (!rigaTrascinata) return
  const r = e.target.closest('.tr')
  if (!r || r === rigaTrascinata) return
  e.preventDefault()
  const sotto = e.clientY > r.getBoundingClientRect().top + r.offsetHeight / 2
  $$('.linea-sopra, .linea-sotto').forEach(x => x.classList.remove('linea-sopra', 'linea-sotto'))
  r.classList.add(sotto ? 'linea-sotto' : 'linea-sopra')
})
$('#principale').addEventListener('drop', async e => {
  if (!rigaTrascinata) return
  const r = e.target.closest('.tr')
  e.preventDefault()
  if (!r || r === rigaTrascinata) return
  if (r.classList.contains('linea-sotto')) r.after(rigaTrascinata)
  else r.before(rigaTrascinata)
  const ids = $$('.tl.ordinabile .tr').map(x => +x.dataset.b)
  try { await api('POST', `/api/progetti/${rotta().arg}/ordine`, { ids }); await ricarica() } catch (err) { sbaglio(err) }
})

// ordine personalizzato della libreria: si trascina il progetto dalla maniglia, col mouse o col dito (25/10, Matteo)
;(() => {
  let voce = null, lista = null, y = 0, giro = 0
  const sposta = () => {
    const mobili = $$('.voce[data-p]:not(.fissato)', lista)
    const dopo = mobili.find(x => x !== voce && y < x.getBoundingClientRect().top + x.offsetHeight / 2)
    if (dopo) { if (voce.nextElementSibling !== dopo) dopo.before(voce) }
    else if (mobili.at(-1) !== voce) mobili.at(-1).after(voce)
  }
  // vicino al bordo la lista scorre da sola
  const passo = () => {
    const sc = telefono() ? $('#principale') : $('#lib-lista'), r = sc.getBoundingClientRect()
    if (y < r.top + 56) sc.scrollTop -= 8
    else if (y > r.bottom - 56) sc.scrollTop += 8
    sposta()
    giro = requestAnimationFrame(passo)
  }
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('.maniglia')
    if (!h) return
    e.preventDefault()
    voce = h.closest('.voce')
    lista = voce.parentElement
    y = e.clientY
    voce.classList.add('trascinata')
    h.setPointerCapture(e.pointerId)
    giro = requestAnimationFrame(passo)
  })
  document.addEventListener('pointermove', e => { if (voce) y = e.clientY })
  const fine = () => {
    if (!voce) return
    cancelAnimationFrame(giro)
    voce.classList.remove('trascinata')
    const ids = $$('.voce[data-p]', lista).map(x => +x.dataset.p)
    voce = lista = null
    ids.forEach((id, i) => { const p = S.perId.get(id); if (p) p.posizione = i })
    S.lib.ordine = 'personale'
    api('POST', '/api/libreria/ordine', { ids }).catch(sbaglio)
  }
  document.addEventListener('pointerup', fine)
  document.addEventListener('pointercancel', fine)
})()

// --- clic ---
// su una riga: un clic seleziona, doppio clic suona; sul telefono basta un tocco
document.addEventListener('dblclick', e => {
  const r = e.target.closest('.tr')
  if (!r || e.target.closest('button, a, select, input')) return
  const b = S.perBrano.get(+r.dataset.b)
  if (b.audio) suonaBrano(b.id)
  else scegliAudio(false, f => caricaVersione(b.id, f[0], b.versione_id))
})

document.addEventListener('click', async e => {
  const inMenu = e.target.closest('.menu')
  const t = e.target.closest('[data-az], [data-suona], [data-t], .tr')
  if (!inMenu && $('.menu')) { chiudiMenu(); e.preventDefault(); return }
  if (!t) return
  try {
    if (t.dataset.suona) { e.preventDefault(); e.stopPropagation(); return suonaContesto(t.dataset.suona) }
    if (t.dataset.t !== undefined) {
      const o = S.pannOnda, c = S.coda[S.i]
      if (!c || c.vid !== o.vid) { S.saltaDopo = +t.dataset.t; suonaBrano(o.bid, o.vid) }
      else salta(+t.dataset.t)
      return
    }
    const az = t.dataset.az, arg = t.dataset.arg
    // chi ascolta da un link (l'artista): solo ascolto. Niente stato, versione, pannello, cuore o download (19/11)
    if (S.ospite && az && !OSPITE_PUO.has(az)) return
    const riga = t.closest('.tr'), bRiga = riga && S.perBrano.get(+riga.dataset.b)
    const pb = S.pann && S.pann.prog.brani.find(x => x.id === S.pann.bid)
    const vr = t.closest('.ver-riga'), vid = vr && +vr.dataset.v
    const pid = inMenu ? +inMenu.dataset.pid : +rotta().arg
    const mb = inMenu && inMenu.dataset.bid ? S.perBrano.get(+inMenu.dataset.bid) : null
    const linkInMenu = inMenu && $('input', inMenu)?.value
    if (inMenu) chiudiMenu()
    switch (az) {
      case 'entra': return Dbx.entra()
      case 'tutorial': return Tutorial.apri()
      case 'solo-ascolto': Ascolto.entra(); if (rotta().vista) { location.hash = '#/'; return } return mostra()
      case 'salva-ascolto': Ascolto.entra(); return aggiungiCondiviso()
      case 'esci-ascolto':
        if (Ascolto.lista().length && !confirm('Uscire dalla modalità ascolto? I link salvati su questo dispositivo spariscono.')) return
        Ascolto.cambia(o => { o.condivisi = []; o.condivisi_tolti = [] }); Ascolto.esci(); return mostra()
      // telefono: la ricerca parte dalla lente nella pagina Progetti (12/12: niente più scheda Cerca). Il campo va
      // mostrato e messo a fuoco dentro il tocco, se no iOS non apre la tastiera
      case 'cerca-tel': { document.body.classList.add('su-cerca'); $('#cerca').focus(); location.hash = '#/cerca'; return }
      case 'condividi': return condividi(pid)
      case 'scaricabile': {
        const on = !S.perId.get(pid).scaricabile
        // check legale 10/12: chi ha il link si tiene i WAV originali e li può girare; "Interrompi" non li riprende
        if (on && !confirm('Chi ha il link potrà scaricare i WAV originali e girarli ad altri: interrompere la condivisione non toglie le copie già scaricate.\n\nFallo solo per brani tuoi, o se l’artista o l’etichetta sono d’accordo. Permetti il download?')) return
        await api('PATCH', `/api/progetti/${pid}`, { scaricabile: on ? 1 : 0 })
        avviso(on ? 'Chi ha il link ora può scaricare i brani' : 'Dal link non si scarica più')
        return ricarica()
      }
      case 'salva-file': {  // subito, dentro il tocco: se no iOS rifiuta il foglio Condividi
        const file = S.pronti
        if (!file) return
        try { await navigator.share({ files: file }); S.pronti = null; chiudiMenu() }
        catch (e) { if (e.name !== 'AbortError') sbaglio(e) }
        return
      }
      case 'scarica-o': return bRiga && scaricaOspite([bRiga])
      case 'scarica-tutti': return scaricaOspite($$('.tl .tr').map(r => S.perBrano.get(+r.dataset.b)).filter(b => b && b.url))  // nell'ordine della lista
      case 'alfabetico': await api('PATCH', `/api/progetti/${pid}`, { ordine_manuale: 0, ordine_brani: 'alfabetico' }); avviso('Brani in ordine alfabetico'); return ricarica()
      case 'ordine-brani': case 'ordine-autore': {
        e.preventDefault()
        const r = t.getBoundingClientRect(), prog = az === 'ordine-brani'
        const ora = (m => m === 'aggiornati' ? 'recenti' : m)(prog ? modoOrdine(S.perId.get(pid)) : modoAutori())
        return menu(r.left, r.bottom + 6, [{ titoletto: 'Ordina per' }, ...Object.entries(ORDINI_BRANI).filter(([k]) => prog || k !== 'personale')
          .map(([k, testo]) => ({ testo, az: prog ? 'ordina-brani' : 'ordina-autore', arg: k, on: ora === k }))], prog ? { pid } : {})
      }
      case 'ordina-autore': memo.set('inplace-ordine-autori', arg); return ridisegna()
      case 'ordine-ospite': {
        e.preventDefault()
        const r = t.getBoundingClientRect(), p = S.lib.progetti[0]
        return menu(r.left, r.bottom + 6, [{ titoletto: 'Ordina per' }, ...Object.entries(ORDINI_OSPITE(S.lib.brani)).map(([k, testo]) => ({ testo, az: 'ordina-ospite', arg: k, on: p.ordine_brani === k }))])
      }
      case 'ordina-ospite': {
        const p = S.lib.progetti[0]
        p.ordine_brani = arg
        memo.set(chiaveOrdineOspite(p.chiave_ordine), arg === 'personale' ? null : arg)
        return ridisegna()
      }
      case 'ordina-brani': {
        // Personalizzato la prima volta parte dall'ordine che si stava guardando (come la libreria)
        if (arg === 'personale') { await api('POST', `/api/progetti/${pid}/ordine`, { ids: braniDi(pid).map(b => b.id) }); return ricarica() }
        await api('PATCH', `/api/progetti/${pid}`, { ordine_manuale: 0, ordine_brani: arg })
        return ricarica()
      }
      case 'revoca':
        if (!confirm('Interrompere la condivisione? Il link d’ascolto smette di funzionare per tutti quelli a cui l’hai mandato.')) return
        try { await revocaCondivisione(pid); avviso('Condivisione interrotta') } catch (e) { sbaglio(e) }
        return ricarica()
      case 'copia-link':
        // 21/12, Matteo: nell'app per Mac "Copia link" non metteva niente negli appunti (navigator.clipboard nella
        // WKWebView dice ok ma non scrive). Ora: copia vera dal campo, subito dentro il clic, e nell'app anche dagli appunti
        // del sistema (messaggio "copia"); navigator.clipboard resta per i browser
        if (copiaTesto(linkInMenu)) { avviso('Link copiato'); return }
        try { await navigator.clipboard.writeText(linkInMenu); avviso('Link copiato') }
        catch { finestraLink(linkInMenu); avviso('Selezionalo e copialo a mano (Cmd+C)', true) }
        return
      case 'chiudi-menu': return
      case 'offline': {
        const [tipo, id] = arg.split(':'), on = !Off.scelto(tipo, +id)
        if (!on && tipo !== 'b' && !confirm('Togliere i brani da questo dispositivo? Restano su Dropbox: senza rete però non si sentono più.')) return
        Off.imposta(tipo, +id, on)
        avviso(on ? (Archivio.senzaRete ? 'Lo scarico appena torna la rete' : 'Scarico sul dispositivo: lo senti anche senza rete') : 'Tolto da offline')
        return ridisegna()
      }
      case 'impostazioni': return impostazioni()
      case 'impostazioni-ascolto': return impostazioniAscolto()
      case 'scarica': return scaricaVersione(vid)
      case 'importa': return importaInediti()
      case 'esci':
        if (!confirm('Scollegare Dropbox? I tuoi file restano su Dropbox. Da questo dispositivo si tolgono i brani scaricati e la copia della libreria.')) return
        if (!await scollegaDispositivo()) return
        location.hash = '#/'
        location.reload()
        return
      case undefined:
        if (riga && !e.target.closest('a')) {
          S.scelta = bRiga.id
          if (matchMedia('(max-width: 760px)').matches && bRiga.audio) suonaBrano(bRiga.id)
        }
        return
      case 'suona': return suonaBrano(bRiga.id)
      case 'suona-h': {  // Home: la coda è la lista da cui parti (recenti o più ascoltati)
        const [ctx, id] = arg.split(':'), bid = +id, c = S.coda[S.i]
        if (c && c.bid === bid) return A.paused ? A.play() : A.pause()
        return suonaContesto(ctx, bid)
      }
      case 'commento-h': {  // un commento nuovo: parte il brano da quel minuto, e il commento è letto
        const m = (S.lib.commenti_nuovi || []).find(x => x.id === +arg)
        if (!m) return
        segnaLetti([m.id])
        if (m.secondi != null) S.saltaDopo = m.secondi
        suonaBrano(m.brano_id, m.versione_id)
        return ridisegna()
      }
      case 'letti-tutti': segnaLetti((S.lib.commenti_nuovi || []).map(m => m.id)); return ridisegna()
      case 'apri': return telefono() ? menuBrano(0, 0, bRiga.id) : apriBrano(bRiga.id)  // sul telefono ⋯ apre le azioni dal basso
      case 'cuore': return cuore(arg ? +arg : bRiga.id)
      case 'chiudi': S.pann = null; return ridisegna()
      case 'nuovo-progetto': e.preventDefault(); return nuovoProgetto()
      case 'crea': {
        const r = t.getBoundingClientRect()
        return menu(r.left, r.bottom + 6, [{ testo: 'Carica brani…', az: 'carica-auto' }, '-', { testo: 'Nuovo progetto', az: 'nuovo-progetto' }, { testo: 'Nuova cartella', az: 'nuova-cartella' }])
      }
      case 'nuova-cartella': return nuovaCartella()
      case 'carica-auto': return scegliAudio(true, f => caricaBrani(null, f, artistaQui()))
      case 'filtro': S.filtro = arg; return ridisegna()
      case 'aggiungi-condiviso': return aggiungiCondiviso()
      case 'togli-condiviso': return aggiungiCondiviso('togli')
      case 'ordine-lib': {
        e.preventDefault()
        const r = t.getBoundingClientRect()
        return menu(r.left, r.bottom + 6, [{ titoletto: 'Ordina per' }, ...Object.entries(ORDINI).map(([k, testo]) => ({ testo, az: 'ordina-lib', arg: k, on: (S.lib.ordine || 'ascoltati') === k }))])
      }
      case 'ordina-lib': {
        // la prima volta il personalizzato parte dall'ordine che si stava guardando
        const ids = arg === 'personale' && !S.lib.progetti.some(p => p.posizione != null) && progettiOrdinati().map(p => p.id)
        if (ids) ids.forEach((id, i) => { S.perId.get(id).posizione = i })
        S.lib.ordine = arg
        ridisegna()  // subito; il salvataggio su Dropbox va dopo
        if (arg === 'personale') avviso('Trascina i progetti dalla maniglia a destra')
        return ids ? api('POST', '/api/libreria/ordine', { ids }) : api('PATCH', '/api/libreria', { ordine: arg })
      }
      case 'maniglia': e.preventDefault(); return  // il tocco sulla maniglia non apre il progetto
      case 'menu-progetto': return menuProgetto(t)
      case 'menu-autore': return menuAutore(t)
      case 'condividi-autore': return condividiAutore(rotta().arg)
      case 'revoca-autore':
        if (!confirm('Interrompere la condivisione? Il link d’ascolto dell’autore smette di funzionare per chi ce l’ha.')) return
        try { await revocaCondivisioneAutore(rotta().arg); avviso('Condivisione interrotta') } catch (e) { sbaglio(e) }
        return ricarica()
      case 'aggiungi': return scegliAudio(true, f => caricaBrani(pid, f))
      case 'crediti-progetto': return braniDi(pid).length ? scaricaCrediti(braniDi(pid), S.perId.get(pid).titolo) : avviso('Nessun brano nel progetto', true)
      case 'fissa': await api('PATCH', `/api/progetti/${pid}`, { fissato: S.perId.get(pid).fissato ? 0 : 1 }); return ricarica()
      case 'colore': await api('PATCH', `/api/progetti/${pid}`, { sfondo: (S.perId.get(pid).sfondo % 10) + 1 }); return ricarica()
      case 'cover': $('#scegli-cover').value = ''; return $('#scegli-cover').click()
      case 'togli-cover': await api('DELETE', `/api/progetti/${pid}/cover`); return ricarica()
      case 'foto-autore': $('#scegli-foto-autore').value = ''; return $('#scegli-foto-autore').click()
      case 'togli-foto-autore': try { await togliFotoAutore(rotta().arg); avviso('Foto tolta') } catch (e) { sbaglio(e) } return ricarica()
      case 'sposta': await api('PATCH', `/api/progetti/${pid}`, { cartella_id: arg ? +arg : null }); avviso(arg ? 'Spostato' : 'Tolto dalla cartella'); return ricarica()
      case 'sposta-nuova': return nuovaCartella(pid)
      case 'elimina-progetto': {
        const p = S.perId.get(pid)
        if (!confirm(`Eliminare “${p.titolo}” con tutti i brani? Non si può annullare.`)) return
        await api('DELETE', `/api/progetti/${pid}`)
        if (S.coda[S.i]?.pid === pid) { A.pause(); A.removeAttribute('src'); S.coda = []; S.i = -1 }
        if (S.pann && S.perBrano.get(S.pann.bid)?.progetto_id === pid) S.pann = null
        await caricaLib()
        location.hash = '#/libreria'  // dopo un'eliminazione si torna ai Progetti, non alla Home
        return
      }
      case 'elimina-cartella':
        if (!confirm('Eliminare la cartella? I progetti dentro restano nella libreria.')) return
        await api('DELETE', `/api/cartelle/${arg}`)
        await caricaLib()
        location.hash = '#/libreria'
        return
      // dal pannello
      case 'nuova-versione': return scegliAudio(false, f => caricaVersione(pb.id, f[0]))
      case 'collega': return scegliAudio(false, f => caricaVersione(pb.id, f[0], vid))
      case 'suona-versione': return suonaBrano(pb.id, vid)
      case 'rendi-attiva': await api('PATCH', `/api/brani/${pb.id}`, { versione_attiva: vid }); return ricarica()
      case 'elimina-versione': {
        const v = pb.versioni.find(x => x.id === vid)
        if (!confirm(`Eliminare la versione ${v.etichetta}${v.commenti.length ? ' e i suoi commenti' : ''}? Non si può annullare.`)) return
        await api('DELETE', `/api/versioni/${vid}`)
        return ricarica()
      }
      case 'elimina-brano': return eliminaBrano(pb.id)
      case 'elimina-commento': await api('DELETE', `/api/commenti/${+t.closest('.commento').dataset.c}`); return ricarica()
      case 'blocca-ospite': {
        const n = t.textContent.replace(/^Blocca\s+/, '')
        if (!confirm(`Bloccare ${n}? Spariscono tutti i suoi commenti e quelli nuovi col suo nome non arrivano più.`)) return
        await api('POST', `/api/commenti/${+t.closest('.commento').dataset.c}/blocca`)
        avviso(`${n} bloccato`)
        return ricarica()
      }
      case 'modifica-brano': return modificaBrano(pb.id)
      case 'crediti-brano': return scaricaCrediti([S.perBrano.get(pb.id) || pb], scomponi(pb.titolo).nome)
      case 'analizza': {
        const v = pb.versioni.find(x => x.id === pb.versione_attiva)
        t.disabled = true
        t.textContent = 'Analizzo...'
        const r = await analizza(() => Dbx.scarica(v.path).then(x => x.arrayBuffer()), v.id)
        avviso(r ? [r.bpm && r.bpm + ' BPM', r.key].filter(Boolean).join(' · ') || 'Non sono riuscito a stimarli' : 'Analisi non riuscita', !r)
        return ricarica()
      }
      // dal tasto destro su un brano
      case 'm-suona': return suonaBrano(mb.id)
      case 'm-apri': return apriBrano(mb.id, true)
      case 'm-rinomina': return modificaBrano(mb.id)
      case 'm-autori': return autoriBrano(mb.id)
      case 'rinomina': return modificaBrano(bRiga.id)
      case 'm-cuore': return cuore(mb.id)
      case 'm-versione': return scegliAudio(false, f => caricaVersione(mb.id, f[0]))
      case 'm-collega': return scegliAudio(false, f => caricaVersione(mb.id, f[0], mb.versione_id))
      case 'm-progetto': location.hash = `#/progetto/${mb.progetto_id}`; return
      case 'm-scarica': return scaricaVersione(mb.versione_id)
      case 'm-elimina': return eliminaBrano(mb.id)
      case 'm-sposta': {
        const dest = S.perId.get(+arg)
        await api('PATCH', `/api/brani/${mb.id}`, { progetto_id: +arg })
        avviso(`“${S.info.get(mb.id).nome}” spostato in ${dest.titolo}`)
        return ricarica()
      }
    }
  } catch (err) { sbaglio(err) }
})

async function eliminaBrano(bid) {
  const b = S.perBrano.get(bid)
  if (!confirm(b.vero ? `Eliminare la versione “${S.info.get(bid).nome}”? Le altre versioni restano. Non si può annullare.`
    : `Eliminare “${S.info.get(bid).nome}” con tutte le versioni? Non si può annullare.`)) return
  await api('DELETE', `/api/brani/${bid}`)
  if (S.pann && S.pann.bid === branoVero(bid) && !b.vero) S.pann = null
  if (S.coda[S.i]?.bid === bid) { A.pause(); S.coda.splice(S.i, 1); S.i = -1 }
  avviso(`“${S.info.get(b.id).nome}” eliminato`)
  await ricarica()
}

// --- campi modificabili (si salvano quando escono dal fuoco) ---
document.addEventListener('change', async e => {
  const el = e.target
  if (S.ospite && !el.closest('#player, #schermo')) return  // chi ascolta dal link non cambia niente
  try {
    if (el.dataset.progetto) {
      const pid = +rotta().arg
      if (el.dataset.progetto === 'titolo' && !el.value.trim()) { el.value = S.perId.get(pid).titolo; return }
      await api('PATCH', `/api/progetti/${pid}`, { [el.dataset.progetto]: el.value })
    } else if (el.dataset.cartella) {
      if (!el.value.trim()) return
      await api('PATCH', `/api/cartelle/${rotta().arg}`, { titolo: el.value.trim() })
    } else if (el.dataset.brano) {
      if (el.dataset.brano === 'titolo' && !el.value.trim()) return
      await api('PATCH', `/api/brani/${S.pann.bid}`, { [el.dataset.brano]: el.value })
    } else if (el.dataset.versione) {
      let val = el.value.trim()
      if (el.dataset.versione === 'bpm') val = val ? parseFloat(val.replace(',', '.')) || null : null
      await api('PATCH', `/api/versioni/${S.pannOnda.vid}`, { [el.dataset.versione]: val || null })
    } else if (el.matches('[data-etichetta], [data-etichetta-v]')) {
      if (!el.value.trim()) return
      const vid = el.dataset.etichettaV ? +el.dataset.etichettaV : +el.closest('.ver-riga').dataset.v
      await api('PATCH', `/api/versioni/${vid}`, { etichetta: etichettaVersione(el.value) })
    } else if (el.dataset.statoV) {
      const w = el.closest('.stato')
      w.dataset.s = el.value
      w.firstElementChild.textContent = el.value ? el.value.toUpperCase() : '—'
      await api('PATCH', `/api/versioni/${+el.dataset.statoV}`, { stato: el.value || null })
      el.blur()
    } else return
    await ricarica()
  } catch (err) { sbaglio(err) }
})

// Condivisi: un link d'ascolto incollato a mano (12/12, Matteo). Si apre come se lo si cliccasse: aperto da chi ha
// Dropbox collegato, il progetto entra da solo nei Condivisi. Vanno bene il link intero (#/ascolta/… o ?a=…) o la sola chiave
function chiaveDaLink(t) {
  t = String(t || '').trim()
  const m = t.match(/#\/ascolta\/([A-Za-z0-9_-]+)/) || t.match(/[?&]a=([A-Za-z0-9_-]+)/) || t.match(/^([A-Za-z0-9_-]+)$/)
  return m && CHIAVE_OK.test(m[1]) ? m[1] : null
}
// link corto (19/12): inplaceapp.pages.dev/l/CODICE → i dati del link, chiesti al server
async function chiaveDaCorto(t) {
  const m = String(t || '').match(/inplaceapp\.pages\.dev\/l\/([A-Za-z0-9]{7})\b/)
  if (!m) return null
  try { const j = await (await fetch(CORTI_API + 'corto?c=' + m[1], { cache: 'no-store' })).json(); return CHIAVE_OK.test(j.a || '') ? j.a : null } catch { return null }
}
document.addEventListener('submit', async e => {
  if (!e.target.matches('.link-condiviso')) return
  e.preventDefault()
  const k = chiaveDaLink(e.target.link.value) || await chiaveDaCorto(e.target.link.value)
  if (!k) return avviso('Questo non sembra un link d’ascolto di InPlace', true)
  e.target.link.blur()
  location.hash = '#/ascolta/' + k
})

document.addEventListener('submit', async e => {
  if (!e.target.matches('.nuovo-commento')) return
  e.preventDefault()
  const f = e.target, testo = f.testo.value.trim()
  if (!testo) return
  const vid = +f.dataset.v, c = S.coda[S.i]
  const secondi = f.a_tempo.checked ? (c && c.vid === vid ? A.currentTime : 0) : null
  try {
    await api('POST', `/api/versioni/${vid}/commenti`, { testo, secondi })
    f.testo.value = ''
    f.testo.blur()
    await ricarica()
  } catch (err) { sbaglio(err) }
})

// --- barra in alto e libreria ---
let attesaRicerca
$('#cerca').addEventListener('input', () => {
  clearTimeout(attesaRicerca)
  attesaRicerca = setTimeout(() => {
    if (rotta().vista !== 'cerca') location.hash = '#/cerca'
    else { disegnaPagina(); $('#principale').scrollTop = 0 }
  }, 120)
})
$('#cerca').addEventListener('focus', () => { if (rotta().vista !== 'cerca') location.hash = '#/cerca' })
$('#lib-chips').addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b) return
  S.filtro = b.dataset.filtro
  disegnaLibreria()
})
$('#lib-piu').addEventListener('click', e => {
  e.stopPropagation()
  const r = e.currentTarget.getBoundingClientRect()
  menu(r.left, r.bottom + 6, [{ testo: 'Carica brani…', az: 'carica-auto' }, '-', { testo: 'Nuovo progetto', az: 'nuovo-progetto' }, { testo: 'Nuova cartella', az: 'nuova-cartella' }])
})

// icone statiche
$('#vai-home').innerHTML = IC.casa
$('#ic-cerca').innerHTML = IC.cerca
$('#ic-libreria').innerHTML = IC.libreria
$('#lib-piu').innerHTML = IC.piu
$('#indietro').innerHTML = IC.indietro
$('#ic-carica').innerHTML = IC.piuCerchio
$('#zona-auto').addEventListener('click', () => scegliAudio(true, f => caricaBrani(null, f, artistaQui())))
$('#pl-casuale').innerHTML = IC.casuale
$('#pl-prec').innerHTML = IC.prec
$('#pl-succ').innerHTML = IC.succ
$('#pl-play').innerHTML = IC.play
$('#pl-loop').innerHTML = IC.loop
$('#pl-pannello').innerHTML = IC.pannello
$('#pl-commenta').innerHTML = IC.commento
$('#pl-commenta').addEventListener('click', e => { e.stopPropagation(); finestraCommento() })
$('#pl-cuore').innerHTML = IC.cuore
// toccando Home, Progetti o Condivisi la scheda del brano si chiude (15/12, Matteo: prima solo con la X)
$$('#schede a').forEach(a => a.addEventListener('click', () => { if (S.pann) { S.pann = null; ridisegna() } }))

// (si sposta con 'translate': sul telefono il CSS dei fogli ha transform: none !important, che bloccava il transform)
// MENU CHE SCENDE COL DITO (16/12, Matteo): sul telefono il foglio del ⋯ (e le finestre dal basso) si chiude anche
// trascinandolo giù, come i fogli di iOS: segue il dito e, lasciato oltre un quarto della sua altezza o con un colpo veloce, esce.
// Se il foglio è scorso in giù prima torna in cima, poi si trascina. Sul Mac (e PC) il menu a tendina si chiude scorrendo la pagina
{
  let m = null, y0 = 0, t0 = 0, dy = 0, giu = null
  document.addEventListener('touchstart', e => {
    m = null
    if (!telefono() || e.touches.length !== 1) return
    const f = e.target.closest('.menu.foglio, .menu.finestra')
    if (!f || f.scrollTop > 0 || e.target.closest('input, textarea, select')) return
    m = f; y0 = e.touches[0].clientY; t0 = performance.now(); dy = 0; giu = null
  }, { passive: true })
  document.addEventListener('touchmove', e => {
    if (!m) return
    const d = e.touches[0].clientY - y0
    if (giu === null) {
      // iOS decide al primo movimento chi lo prende: se non si blocca subito, scorre il foglio e il gesto non parte più (16/12)
      if (d < 0 || m.scrollTop > 0) { m = null; return }
      e.preventDefault()
      if (d < 4) return
      giu = true
      m.style.animation = 'none'; m.style.transition = 'none'
    }
    e.preventDefault()  // niente scorrimento del foglio né della pagina mentre scende
    dy = Math.max(0, d)
    m.style.translate = `0 ${dy}px`
    const fondo = $('.foglio-fondo')
    if (fondo) fondo.style.opacity = String(Math.max(0, 1 - dy / m.offsetHeight))
  }, { passive: false })
  const lascia = () => {
    if (!m || !giu) { m = null; return }
    const f = m, v = dy / Math.max(1, performance.now() - t0), fondo = $('.foglio-fondo')
    m = null
    if (dy > f.offsetHeight / 4 || (v > 0.5 && dy > 30)) {
      f.style.transition = 'translate .18s ease-in'; f.style.translate = `0 ${f.offsetHeight + 20}px`
      if (fondo) { fondo.style.transition = 'opacity .18s ease-in'; fondo.style.opacity = '0' }
      setTimeout(() => { if (f.isConnected) chiudiMenu() }, 180)
    } else {
      f.style.transition = 'translate .2s ease-out'; f.style.translate = '0 0'
      if (fondo) { fondo.style.transition = 'opacity .2s ease-out'; fondo.style.opacity = '' }
    }
  }
  document.addEventListener('touchend', lascia)
  document.addEventListener('touchcancel', lascia)
  // computer: la rotella o il trackpad fuori dal menu lo chiude (dentro, se è lungo, il menu scorre)
  document.addEventListener('wheel', e => {
    if (telefono() || !$('.menu') || e.target.closest('.menu')) return
    if ($('.menu.finestra')) return  // le finestre (link, commenti) si chiudono solo apposta
    chiudiMenu()
  }, { passive: true })
}

// INDIETRO COL DITO (15/12 notte, Matteo): sul telefono, trascinando dal bordo sinistro verso destra la pagina segue il dito;
// lasciata oltre un terzo dello schermo (o con un colpo veloce) si torna indietro come con la freccia, se no torna al suo posto.
// Chiude anche il pannello del brano. Nella pagina, non nell'app iPhone: va anche da Safari e senza aggiornare l'app
{
  let el = null, x0 = 0, y0 = 0, t0 = 0, dx = 0, orizz = null
  const BORDO = 24
  const fine = x => { if (x) { x.style.transition = ''; x.style.transform = ''; x.style.boxShadow = '' } }
  document.addEventListener('touchstart', e => {
    el = null
    if (!telefono() || e.touches.length !== 1 || S.schermo || $('.modale-fondo')) return
    const t = e.touches[0]
    if (t.clientX > BORDO || e.target.closest('#player, #schede, #barra, input, textarea, .menu')) return
    if (!S.pann && $('#indietro').hidden) return  // nelle schede principali non c'è un indietro
    el = S.pann ? $('#pannello') : $('#principale')
    x0 = t.clientX; y0 = t.clientY; t0 = performance.now(); dx = 0; orizz = null
  }, { passive: true })
  document.addEventListener('touchmove', e => {
    if (!el) return
    const t = e.touches[0], mx = t.clientX - x0, my = t.clientY - y0
    if (orizz === null) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return
      orizz = mx > 0 && Math.abs(mx) > Math.abs(my) * 1.2
      if (!orizz) { el = null; return }
    }
    e.preventDefault()
    dx = Math.max(0, mx)
    el.style.transition = 'none'
    el.style.transform = `translateX(${dx}px)`
    el.style.boxShadow = '-12px 0 24px rgba(0, 0, 0, .35)'
  }, { passive: false })
  const lascia = () => {
    if (!el || !orizz) { el = null; return }
    const v = dx / Math.max(1, performance.now() - t0), via = dx > innerWidth / 3 || (v > 0.5 && dx > 40), x = el
    el = null
    x.style.transition = 'transform .2s ease-out'
    if (!via) { x.style.transform = ''; setTimeout(() => fine(x), 220); return }
    x.style.transform = `translateX(${innerWidth}px)`
    setTimeout(() => {
      if (S.pann) { S.pann = null; ridisegna(); return fine(x) }
      // la pagina nuova arriva con hashchange: fino ad allora quella vecchia resta fuori dallo schermo
      let fatto = false
      const pronta = () => { if (fatto) return; fatto = true; requestAnimationFrame(() => fine(x)) }
      window.addEventListener('hashchange', () => setTimeout(pronta, 0), { once: true })
      setTimeout(pronta, 700)
      $('#indietro').click()
    }, 200)
  }
  document.addEventListener('touchend', lascia)
  document.addEventListener('touchcancel', () => { const x = el; el = null; if (x) { x.style.transition = 'transform .2s ease-out'; x.style.transform = ''; setTimeout(() => fine(x), 220) } })
}
const schede = $$('#schede a span')
schede[0].innerHTML = IC.casaTab
schede[1].innerHTML = IC.libreria
schede[2].innerHTML = IC.condivisi
let volIniziale = 1
try { const v = localStorage.getItem('inediti-volume'); if (v !== null) volIniziale = +v } catch {}
volume(volIniziale)

$('#account').addEventListener('click', e => {
  e.stopPropagation()
  const r = e.currentTarget.getBoundingClientRect()
  menu(r.right - 240, r.bottom + 6, [
    { titoletto: memo.get('bounces-nome') || 'Dropbox' },
    { testo: 'Impostazioni', az: 'impostazioni' },
    ...(location.hostname === 'localhost' ? [{ testo: 'Importa da Inediti (Mac)', az: 'importa' }] : []),
    { testo: 'Scollega Dropbox', az: 'esci' },
  ])
})

// colore dell'app (11/12): ognuno sceglie il suo in Impostazioni, per dispositivo. Si parte dal bianco.
// Tavolozza chiusa: tutti si leggono sul nero e col testo nero sopra; niente verde Spotify né arancione
const ACCENTI = [['bianco', 'Bianco', '#F2F2F2'], ['giallo', 'Giallo', '#FFD23F'], ['lilla', 'Lilla', '#B79CFF'], ['azzurro', 'Azzurro', '#5EC8FF'],
  ['rosa', 'Rosa', '#FF6B9A'], ['rosso', 'Rosso', '#FF4D4D'], ['blu', 'Blu', '#6E8BFF'], ['turchese', 'Turchese', '#2EC4B6']]
function applicaColore() {
  const t = temaAttivo(), scelto = Imp.get('colore', 'bianco')
  const c = scelto === 'adattivo' ? Adattivo.colore
    : scelto === 'tema' && t && t.colori.accento ? t.colori.accento : (ACCENTI.find(x => x[0] === scelto) || ACCENTI[0])[2]
  document.documentElement.style.setProperty('--acc', c)
  document.documentElement.style.setProperty('--su-acc', luce(c) > .3 ? '#000' : '#fff')
}

// ADATTIVO (15/12, Matteo): di base bianco; quando parte un brano prende il colore della copertina del suo progetto
// (Cil → giallo). Non la media (verrebbe un marrone): il colore vivo che c'è di più, schiarito quanto serve per leggersi sul nero
const Adattivo = {
  // all'apertura dell'app riparte dal colore che c'era, senza passare dal bianco
  colore: (() => { try { const c = localStorage.getItem('inplace-adattivo-ora'); return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#F2F2F2' } catch { return '#F2F2F2' } })(), chiave: '',
  // colori già calcolati, salvati sul dispositivo (QA 15/12, Matteo: "ci mette tanto"): così aprendo un progetto il colore
  // cambia insieme alla pagina, senza aspettare la copertina. Chiave: la copertina; se il progetto è cambiato si ricalcola dopo
  noti: (() => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem('inplace-adattivo-colori') || '{}'))) } catch { return new Map() } })(),
  inCorso: new Set(),
  salvaNoti() {
    const tutti = [...this.noti].slice(-400)
    try { localStorage.setItem('inplace-adattivo-colori', JSON.stringify(Object.fromEntries(tutti))) } catch {}
  },
  // il colore di un progetto se si sa già (subito), se no null e parte il calcolo
  di(p) {
    if (!p) return '#F2F2F2'
    if (!p.cover) return vivace(COLORI[p.sfondo] || COLORI[1])
    const k = `${p.cover}|${p.modificato}`
    if (this.noti.has(k)) return this.noti.get(k)
    this.calcola(p, k)
    // nell'attesa quello della stessa copertina calcolato prima, se c'è
    const vecchio = [...this.noti.keys()].reverse().find(x => x.startsWith(p.cover + '|'))
    return vecchio ? this.noti.get(vecchio) : null
  },
  async calcola(p, k) {
    if (this.inCorso.has(k)) return
    this.inCorso.add(k)
    try {
      const mk = `${p.cover}|${p.modificato}|p`
      let url = p.coverUrl || Off.cover.get(p.cover) || Mini.url.get(mk)
      if (!url && !Mini.no.has(p.cover)) { await Mini.carica(p, false, mk); url = Mini.url.get(mk) }
      if (!url) url = urlCover(p)
      if (!url) return
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.src = url
      await img.decode()
      let c
      try { c = coloreVivo(img) } catch { c = '#F2F2F2' }
      for (const x of [...this.noti.keys()]) if (x.startsWith(p.cover + '|')) this.noti.delete(x)
      this.noti.set(k, c)
      this.salvaNoti()
      // arrivato in ritardo: si mette solo se sei ancora lì (QA 15/12, Matteo: "si vede il momento in cui cambiano colore"
      // tornando indietro). Se intanto sei passato altrove resta il colore che vedi; dalla volta dopo è già pronto
      if (this.chiave === k && this.ancoraQui()) this.metti(c)
    } catch {} finally { this.inCorso.delete(k) }
  },
  // da dove viene il colore che si aspetta: la pagina di un progetto (vale finché ci resti) o il brano partito (finché suona quello)
  // e solo sulla pagina dove è successo: se intanto sei tornato alla lista o altrove, il colore resta quello che vedi
  // (QA 15/12, Matteo: EOS marrone, CIL giallo, tornando ai Progetti i play ancora marroni e poi gialli)
  ancoraQui() {
    const { vista, arg } = rotta(), c = S.coda[S.i]
    if (location.hash !== this.dove) return false
    return this.da === 'pagina' ? vista === 'progetto' && +arg === this.pid : !!c && c.pid === this.pid
  },
  aggiorna(p, da = 'pagina') {
    if (Imp.get('colore', 'bianco') !== 'adattivo') return
    if (da === 'tenuto') return  // solo ricordato (ritorno, ridisegno): non cambia niente, né subito né quando arriva
    this.pid = p ? p.id : null; this.da = da; this.dove = location.hash
    this.chiave = p && p.cover ? `${p.cover}|${p.modificato}` : ''
    const c = this.di(p)
    // il colore cambia solo quando apri un progetto o parte un brano: se è solo "ricordato" (sei tornato indietro, ridisegno
    // della pagina) resta quello che vedi, anche se intanto è arrivato quello giusto (QA 15/12)
    if (c) this.metti(c)
  },
  // in sottofondo, uno alla volta: i colori di tutti i progetti con la copertina, per averli pronti
  async preparaTutti() {
    if (Imp.get('colore', 'bianco') !== 'adattivo' || !S.lib || S.ospite) return
    // prima i progetti usati di recente, tre alla volta
    const da = S.lib.progetti.filter(p => p.cover && !this.noti.has(`${p.cover}|${p.modificato}`))
      .sort((a, b) => Math.max(b.ascoltato || 0, b.modificato || 0) - Math.max(a.ascoltato || 0, a.modificato || 0))
    const lavora = async () => { for (let p; (p = da.shift());) await this.calcola(p, `${p.cover}|${p.modificato}`) }
    await Promise.all([lavora(), lavora(), lavora()])
  },
  metti(c) { if (c === this.colore) return; this.colore = c; try { localStorage.setItem('inplace-adattivo-ora', c) } catch {} applicaColore(); disegnaOndaPannello() },
}
// quale progetto dà il colore (15/12, Matteo: "il colore resta finché non si apre un altro progetto"): l'ultimo progetto
// aperto o l'ultimo da cui è partito un brano; resta anche tornando in Home e riaprendo l'app. All'inizio bianco
let adattivoSuona = null, adattivoPagina = null
function adattivoQui() {
  if (Imp.get('colore', 'bianco') !== 'adattivo' || S.ospite || !S.perId) return
  const { vista, arg } = rotta(), c = S.coda[S.i]
  let pid = +memo.get('inplace-adattivo') || null, da = 'tenuto'
  // il colore cambia solo in due momenti: parte un brano di un altro progetto, o apri la pagina di un progetto.
  // Tutto il resto (tornare indietro, ridisegni della pagina) tiene il colore che c'è (QA 15/12)
  if (c && c.pid !== adattivoSuona) { adattivoSuona = c.pid; pid = c.pid; da = 'suona' }
  const pagina = vista === 'progetto' ? location.hash : null
  if (pagina && pagina !== adattivoPagina) { pid = +arg; da = 'pagina' }
  else if (vista === 'progetto') pid = +arg
  adattivoPagina = pagina
  if (pid !== (+memo.get('inplace-adattivo') || null)) memo.set('inplace-adattivo', pid ? String(pid) : null)
  Adattivo.aggiorna(pid ? S.perId.get(pid) || null : null, da)
}
const hsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255
  const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
const daHsl = (h, s, l) => {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l)
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))
  return '#' + [f(0), f(8), f(4)].map(x => x.toString(16).padStart(2, '0')).join('')
}
// un colore qualsiasi reso "da accento": saturo e chiaro abbastanza per stare sul nero col testo nero sopra
function vivace(hex) {
  const n = parseInt(hex.slice(1), 16), [h, s, l] = hsl(n >> 16, (n >> 8) & 255, n & 255)
  if (s < 0.15) return '#F2F2F2'
  return daHsl(h, Math.max(0.65, Math.min(s, 0.95)), Math.max(0.58, Math.min(l, 0.72)))
}
// il colore vivo più presente nella foto: 24 spicchi di tinta, pesati per saturazione; se la foto è in bianco e nero, bianco
function coloreVivo(img) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true })
  cv.width = cv.height = 40
  g.drawImage(img, 0, 0, 40, 40)
  const d = g.getImageData(0, 0, 40, 40).data, spicchi = Array.from({ length: 24 }, () => ({ p: 0, r: 0, g: 0, b: 0 }))
  let tot = 0
  for (let i = 0; i < d.length; i += 4) {
    const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2])
    tot++
    if (s < 0.3 || l < 0.18 || l > 0.9) continue
    const w = s * (1 - Math.abs(l - 0.55)), x = spicchi[Math.floor(h / 15) % 24]
    x.p += w; x.r += d[i] * w; x.g += d[i + 1] * w; x.b += d[i + 2] * w
  }
  const top = spicchi.reduce((a, b) => b.p > a.p ? b : a)
  if (top.p < tot * 0.02) return '#F2F2F2'  // quasi niente di colorato
  const hex = '#' + [top.r, top.g, top.b].map(v => Math.round(v / top.p).toString(16).padStart(2, '0')).join('')
  return vivace(hex)
}

// temi (12/12, Matteo): InPlace ha il suo aspetto, ma chi vuole carica un file .inplace-tema (JSON, formato in temi/LEGGIMI.md):
// colori (anche chiari), font (anche incorporati nel file), forme, disposizione e, per chi vuole, CSS libero.
// Resta su questo dispositivo. Il CSS libero non può caricare niente da fuori: lo blocca la CSP della pagina
const TEMA_COLORI = { sfondo: '--nero', superficie: '--riq', carta: '--carta', hover: '--hover', hover2: '--hover2', campo: '--campo', testo: '--testo', tenue: '--tenue', spento: '--spento', linee: '--linea' }
const TEMA_SCELTE = { libreria: ['sinistra', 'destra'], player: ['basso', 'alto'], progetti: ['lista', 'griglia'], densita: ['comoda', 'compatta'],
  superficie: ['unica', 'riquadri'], home: ['progetti', 'classica'], tasti: ['squadrati', 'tondi'], copertina: ['piccola', 'grande'], play: ['accento', 'testo'] }
const FONT_SISTEMA = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
function luce(h) {
  if (h.length === 4) h = '#' + [...h.slice(1)].map(c => c + c).join('')
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  return .2126 * r + .7152 * g + .0722 * b
}
const contrasto = (a, b) => { const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m); return (x + .05) / (y + .05) }
// tutto quello che arriva dal file si controlla: colori #rgb/#rrggbb, nomi di font semplici, scelte note, font solo come data:font
function leggiTema(t) {
  if (!t || typeof t !== 'object' || t['inplace-tema'] !== 1) throw new Error('Non è un file tema di InPlace')
  const colore = v => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : null
  const nomeFont = v => typeof v === 'string' && /^[\p{L}\p{N} -]{1,40}$/u.test(v.trim()) ? v.trim() : null
  const ok = { nome: String(t.nome || 'Tema').slice(0, 40), colori: {}, font: {}, disp: {}, incorporati: [] }
  for (const k of [...Object.keys(TEMA_COLORI), 'accento']) { const c = colore(t.colori && t.colori[k]); if (c) ok.colori[k] = c }
  const testo = ok.colori.testo || '#ffffff', fondo = ok.colori.superficie || '#121212'
  if (contrasto(testo, fondo) < 4.5) throw new Error('Testo e superficie del tema hanno poco contrasto: non si leggerebbe')
  // "titoli": { font, peso } è il formato della prima versione: vale ancora
  const f = t.font || {}, vecchi = t.titoli || {}
  const ft = nomeFont(f.titoli || vecchi.font), fx = nomeFont(f.testo)
  if (ft) ok.font.titoli = ft
  if (fx) ok.font.testo = fx
  const peso = f.pesoTitoli ?? vecchi.peso
  if (Number.isFinite(peso)) ok.font.peso = Math.round(Math.min(900, Math.max(300, peso)) / 100) * 100
  if (Number.isFinite(f.dimensione)) ok.font.dimensione = Math.min(18, Math.max(12, Math.round(f.dimensione)))
  for (const x of (Array.isArray(t.fontIncorporati) ? t.fontIncorporati : []).slice(0, 6)) {
    const nome = x && nomeFont(x.nome), file = x && typeof x.file === 'string' ? x.file : ''
    if (!nome || !/^data:(font\/(woff2|woff|ttf|otf)|application\/(font-woff2?|x-font-ttf|octet-stream));base64,[A-Za-z0-9+/]+=*$/.test(file)) continue
    const pesoF = typeof x.peso === 'string' && /^\d{3}( \d{3})?$/.test(x.peso) ? x.peso : Number.isFinite(x.peso) ? String(x.peso) : '400'
    ok.incorporati.push({ nome, file, peso: pesoF, stile: x.stile === 'italic' ? 'italic' : 'normal' })
  }
  const d = t.disposizione || t  // nella prima versione superficie/tasti/copertina/play stavano in cima
  for (const [k, valori] of Object.entries(TEMA_SCELTE)) ok.disp[k] = valori.includes(d[k]) ? d[k] : valori[0]
  if (typeof t.css === 'string' && t.css.trim()) {
    if (t.css.length > 100000) throw new Error('Il CSS del tema è troppo lungo')
    ok.css = t.css
  }
  return ok
}
// parti fisse (12-13/12, Matteo): un tema cambia colori, font e forme, ma non i comandi: barra in alto, ricerca, riga di lente e ingranaggio,
// schede in basso, menu a comparsa e finestre (Impostazioni). Dal CSS del tema si tolgono i selettori che li nominano (anche dentro @media)
// e, da html/body/*, le proprietà che spostano o nascondono la pagina. I colori del tema arrivano lo stesso, con le variabili.
// Vale anche per i temi già salvati sul dispositivo. Se il CSS non si riesce a leggere, il tema resta senza CSS
const TEMA_FISSO = /(#(schede|barra|account|cerca|ic-cerca|indietro|vai-home)|\.(sez-[\w-]+|filtri-riga|barra-(sx|centro|dx)|avatar-account|cerca|indietro|tondo-(ic|scuro)|menu|modale|modale-fondo|fondo-modale|imp|imp-[\w-]+))(?![\w-])|data-(az|scheda|imp|tema|carica-tema)\b/
const TEMA_RADICE = /^(html|body|:root|\*)([.:#[][^\s>+~]*)?$/
const TEMA_STRUTTURA = /^(display|position|inset|top|right|bottom|left|(min-|max-)?(width|height)|margin.*|padding.*|overflow.*|grid.*|(column-|row-)?gap|transform|visibility|opacity|pointer-events|zoom|--(lato|pann|barra|player))$/
function cssSicuro(testo) {
  try {
    const foglio = new CSSStyleSheet()
    foglio.replaceSync(String(testo))
    const pulisci = gruppo => {
      for (let i = gruppo.cssRules.length - 1; i >= 0; i--) {
        const r = gruppo.cssRules[i]
        if (r.selectorText) {
          const tutti = r.selectorText.split(/,(?![^(]*\))/).map(x => x.trim()), liberi = tutti.filter(x => !TEMA_FISSO.test(x))
          if (!liberi.length) { gruppo.deleteRule(i); continue }
          if (liberi.length < tutti.length) r.selectorText = liberi.join(', ')
          if (liberi.some(x => TEMA_RADICE.test(x))) for (const k of [...r.style]) if (TEMA_STRUTTURA.test(k)) r.style.removeProperty(k)
        }
        if (r.cssRules && r.cssRules.length) pulisci(r)
      }
    }
    pulisci(foglio)
    return [...foglio.cssRules].map(r => r.cssText).join('\n')
  } catch { return '' }
}
const temaAttivo = () => { try { const t = JSON.parse(memo.get('inplace-tema')); return t && t.disp ? t : null } catch { return null } }
const fontCaricati = []
function applicaTema() {
  const t = temaAttivo(), st = document.documentElement.style
  for (const [k, v] of Object.entries(TEMA_COLORI)) t && t.colori[k] ? st.setProperty(v, t.colori[k]) : st.removeProperty(v)
  const chiaro = !!t && luce(t.colori.superficie || '#121212') > .4
  st.setProperty('color-scheme', chiaro ? 'light' : 'dark')
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', (t && (t.colori.sfondo || t.colori.superficie)) || '#000000')
  const famiglia = f => /^sistema$/i.test(f) ? FONT_SISTEMA : `"${f}", ${FONT_SISTEMA}`
  const font = (t && t.font) || {}
  font.titoli ? st.setProperty('--font-titoli', famiglia(font.titoli)) : st.removeProperty('--font-titoli')
  font.testo ? st.setProperty('--font-testo', famiglia(font.testo)) : st.removeProperty('--font-testo')
  font.peso ? st.setProperty('--peso-titoli', font.peso) : st.removeProperty('--peso-titoli')
  font.dimensione ? st.setProperty('--dim-testo', font.dimensione + 'px') : st.removeProperty('--dim-testo')
  while (fontCaricati.length) document.fonts.delete(fontCaricati.pop())
  for (const x of (t && t.incorporati) || []) {
    try { const ff = new FontFace(x.nome, `url(${x.file})`, { weight: x.peso, style: x.stile }); document.fonts.add(ff); fontCaricati.push(ff); ff.load().catch(() => {}) } catch {}
  }
  const disp = (t && t.disp) || {}, cl = document.body.classList
  cl.toggle('tema-riquadri', disp.superficie === 'riquadri')
  cl.toggle('tema-tasti-tondi', disp.tasti === 'tondi')
  cl.toggle('tema-copertina-grande', disp.copertina === 'grande')
  cl.toggle('tema-play-testo', disp.play === 'testo')
  cl.toggle('tema-lib-destra', disp.libreria === 'destra')
  cl.toggle('tema-player-alto', disp.player === 'alto')
  cl.toggle('tema-progetti-griglia', disp.progetti === 'griglia')
  cl.toggle('tema-compatta', disp.densita === 'compatta')
  const tab = document.querySelector('#schede a[data-scheda="libreria"]')
  if (tab && tab.lastChild) tab.lastChild.textContent = 'Progetti'  // barra in basso fissa (12/12, Matteo): il tema non cambia più il nome della scheda
  if (typeof disegnaPagina === 'function' && S.lib) disegnaPagina()
  let css = document.getElementById('tema-css')
  if (t && t.css) {
    if (!css) { css = document.createElement('style'); css.id = 'tema-css'; document.head.append(css) }
    css.textContent = cssSicuro(t.css)
  } else if (css) css.remove()
  applicaColore()
}
function usaTema(grezzo) {
  const t = grezzo && leggiTema(grezzo)
  memo.set('inplace-tema', t ? JSON.stringify(t) : null)
  if (t && t.colori.accento) Imp.set('colore', 'tema')
  else if (Imp.get('colore') === 'tema') Imp.set('colore', 'bianco')
  applicaTema()
  if (typeof disegnaOndaPannello === 'function') disegnaOndaPannello()
}
function scegliFileTema() {
  return new Promise(ok => {
    // iPhone (QA 12/12): con accept iOS ingrigisce i file .inplace-tema (estensione che non conosce) e un input
    // staccato dalla pagina a volte non riceve la scelta. Quindi niente accept, input nella pagina; il file si controlla dopo
    const inp = document.createElement('input')
    inp.type = 'file'
    inp.hidden = true
    document.body.append(inp)
    inp.addEventListener('cancel', () => { inp.remove(); ok(false) })
    inp.onchange = async () => {
      inp.remove()
      const f = inp.files[0]
      if (!f) return ok(false)
      try {
        if (f.size > 3e6) throw new Error('File troppo grande per un tema (massimo 3 MB)')
        let j
        try { j = JSON.parse(await f.text()) } catch { throw new Error('Il file non si legge: non è un tema di InPlace') }
        usaTema(j)
        avviso('Tema “' + temaAttivo().nome + '” attivo')
        ok(true)
      } catch (e) { avviso(e.message, true); ok(false) }
    }
    inp.click()
  })
}
// uscita di emergenza (12/12, Matteo ha caricato un tema buggato e non trovava più l'ingranaggio): aprendo
// .../inplace/#/originale (o .../inplace/?originale=1) il tema si toglie da solo, senza passare dalle Impostazioni
if (location.hash === '#/originale' || new URLSearchParams(location.search).has('originale')) {
  memo.set('inplace-tema', null)
  if (Imp.get('colore') === 'tema') Imp.set('colore', 'bianco')
  history.replaceState(null, '', location.pathname + '#/')
}
applicaTema()

// impostazioni (09/11): qualità d'ascolto, offline, spazio. Valgono per questo dispositivo
// impostazioni di chi ascolta e basta (15/12 notte, Matteo: "un piccolo ingranaggio" con lingua, esci, entra con Dropbox).
// Nella pagina di un link d'ascolto solo la lingua (e Dropbox se non sei collegato)
function impostazioniAscolto() {
  const fondo = document.createElement('div'), ascolto = Ascolto.attivo(), collegato = Dbx.collegato()
  fondo.className = 'modale-fondo'
  fondo.innerHTML = `<div class="modale impostazioni">
    <h3>Impostazioni</h3>
    <div class="imp"><b>Lingua</b>${Lingua.scelta()}</div>
    ${collegato ? '' : `<div class="imp"><b>Produci?</b><small>Collega il tuo Dropbox per caricare i tuoi bounce, con progetti, versioni e link d’ascolto.</small>
      <div class="imp-tasti"><button class="btn" data-entra-dbx>Collega Dropbox</button></div></div>`}
    ${ascolto ? `<div class="imp"><b>Modalità ascolto</b><small>I link d’ascolto che aggiungi restano su questo dispositivo.</small>
      <div class="imp-tasti"><button class="btn" data-esci-ascolto>Esci</button></div></div>` : ''}
    ${collegato ? '' : '<div class="imp"><b>Tutorial</b><div class="imp-tasti"><button class="btn" data-tutorial>Rivedi il tutorial</button></div></div>'}
    <div class="imp"><b>Supporto e privacy</b><small><a href="supporto.html" target="_blank" rel="noopener">Supporto</a> · <a href="privacy.html" target="_blank" rel="noopener">Privacy e segnalazioni</a></small></div>
    <div class="fondo-modale"><button class="btn pieno" data-ok>Fatto</button></div></div>`
  document.body.append(fondo)
  fondo.addEventListener('click', e => {
    if (e.target.closest('[data-tutorial]')) { fondo.remove(); return Tutorial.apri('ascolta') }
    if (e.target.closest('[data-entra-dbx]')) { fondo.remove(); return Dbx.entra() }
    if (e.target.closest('[data-esci-ascolto]')) {
      if (Ascolto.lista().length && !confirm('Uscire dalla modalità ascolto? I link salvati su questo dispositivo spariscono.')) return
      fondo.remove(); Ascolto.cambia(o => { o.condivisi = []; o.condivisi_tolti = [] }); Ascolto.esci(); return mostra()
    }
    if (e.target.closest('[data-ok]') || e.target === fondo) fondo.remove()
  })
}
// spazio su Dropbox (17/12, Matteo: "quanto spazio ho disponibile e quanto ho usato"): totale dell'account + quanto occupa InPlace
const dimTesto = n => {
  const u = n >= 2 ** 40 ? [2 ** 40, 'TB'] : n >= 2 ** 30 ? [2 ** 30, 'GB'] : [2 ** 20, 'MB']  // come le conta Dropbox (Basic = 2 GB)
  const v = n / u[0]
  return v.toLocaleString(Lingua.locale, { maximumFractionDigits: v < 10 ? 1 : 0 }) + ' ' + u[1]
}
let spazioDbx = null  // { usato, totale } oppure 'errore'
async function leggiSpazioDbx() {
  try {
    const r = await Dbx.spazio(), a = r.allocation || {}
    // account personale: allocated; team: il limite dell'utente se c'è, altrimenti lo spazio del team
    const totale = a['.tag'] === 'team' ? (a.user_within_team_space_allocated || a.allocated) : a.allocated
    const usato = a['.tag'] === 'team' && !a.user_within_team_space_allocated ? a.used : r.used
    spazioDbx = totale ? { usato, totale } : 'errore'
  } catch (e) { console.warn('spazio', e); spazioDbx = 'errore' }
}
function spazioHtml() {
  if (!spazioDbx) return '<small>Calcolo lo spazio…</small>'
  if (spazioDbx === 'errore') return '<small>Spazio non disponibile</small>'
  const { usato, totale } = spazioDbx
  const mio = (Archivio.lib?.versioni || []).reduce((t, v) => t + (v.dimensione || 0), 0)
  const pc = x => Math.min(100, x / totale * 100).toFixed(2) + '%'
  return `<div class="spazio-dbx" role="img" aria-label="${dimTesto(usato)} / ${dimTesto(totale)}"><i style="width:${pc(usato)}"></i><i class="sp-mio" style="width:${pc(Math.min(mio, usato))}"></i></div>
        <small>${dimTesto(usato)} usati su ${dimTesto(totale)} · ${dimTesto(Math.max(0, totale - usato))} liberi</small>
        ${mio ? `<small class="sp-legenda"><i></i>InPlace occupa ${dimTesto(mio)}</small>` : ''}`
}

async function impostazioni() {
  const fondo = document.createElement('div')
  fondo.className = 'modale-fondo'
  const scelta = (nome, voci, val) => `<div class="imp-scelta">${voci.map(([k, t]) => `<button data-imp="${nome}" data-val="${k}" class="${k === val ? 'on' : ''}">${t}</button>`).join('')}</div>`
  const disegna = async () => {
    const spazio = await Off.spazio(), nOff = Off.file.size
    fondo.innerHTML = `<div class="modale impostazioni">
      <h3>Impostazioni</h3>
      <div class="imp"><b>Lingua</b>${Lingua.scelta()}</div>
      <div class="imp"><b>Download per l'offline</b>
        ${scelta('qualita-offline', [['leggera', 'Leggera'], ['originale', 'Originale']], Imp.get('qualita-offline', 'leggera'))}
        <small>Leggera: MP3 a 320 kbps, circa 7 MB a brano invece di 30. La fa il dispositivo scaricando il brano e resta solo qui: su Dropbox non si aggiunge niente.</small></div>
      <div class="imp"><b>Brano che c'è già</b>
        ${scelta('doppioni', [['versioni', 'Nuova versione'], ['brani', 'Brano a parte']], Imp.get('doppioni', 'versioni'))}
        <small>Nuova versione: le versioni di un brano stanno sotto un solo titolo e un file con lo stesso titolo si aggiunge a quelle. Brano a parte: ogni versione è una riga a sé nelle liste, anche per i brani che hai già, e un file con lo stesso titolo fa un’altra riga, distinta dal numero di V. Cambia solo come li vedi su questo dispositivo: su Dropbox resta tutto com’è. Trascinare un file sopra un brano fa sempre una nuova versione.</small></div>
      <div class="imp"><b>Sul dispositivo</b><small>${nOff ? `${nOff === 1 ? '1 brano' : nOff + ' brani'} offline · ` : 'Niente offline · '}${(spazio / 1e6).toFixed(spazio > 1e9 ? 0 : 1)} MB usati</small>
        ${nOff ? '<button class="btn" data-togli-tutto>Togli tutti i download</button>' : ''}</div>
      <div class="imp"><b>Colore</b>
        <div class="imp-colori">${(temaAttivo()?.colori.accento ? [['tema', 'Del tema', temaAttivo().colori.accento], ...ACCENTI] : ACCENTI).map(([k, t, c]) => `<button data-imp="colore" data-val="${k}" class="${k === Imp.get('colore', 'bianco') ? 'on' : ''}" style="--col:${c}" title="${t}" aria-label="${t}"></button>`).join('')}<button data-imp="colore" data-val="adattivo" class="adattivo ${Imp.get('colore', 'bianco') === 'adattivo' ? 'on' : ''}" style="--col2:${Adattivo.colore !== '#F2F2F2' ? Adattivo.colore : '#FFD23F'}" title="Adattivo: prende il colore della copertina del progetto che apri o di quello che suoni" aria-label="Adattivo"></button></div>
        <small>${Imp.get('colore', 'bianco') === 'adattivo' ? 'Adattivo: bianco; prende il colore della copertina del progetto che apri o del brano che suoni (l’ultimo cerchio).' : 'Il colore di tasti, brano in ascolto e waveform. L’ultimo cerchio è Adattivo: prende il colore della copertina del progetto che apri o di quello che suoni.'} Vale per questo dispositivo.</small></div>
      <div class="imp"><b>Tema</b>
        <div class="imp-scelta imp-temi">
          <button data-tema="" class="${temaAttivo() ? '' : 'on'}">Originale</button>
          ${temaAttivo() ? `<button class="on" data-tema-mio><i style="--col:${temaAttivo().colori.accento || 'var(--acc)'}"></i>${esc(temaAttivo().nome)}</button>` : ''}
          <button data-carica-tema>Carica tema…</button>
        </div>
        <small>Un file .inplace-tema cambia colori, font e disposizione dell'app. Vale per questo dispositivo; Originale torna all'aspetto di InPlace.</small></div>
      <div class="imp"><b>Dropbox</b><small>Collegato${memo.get('bounces-nome') ? ' come ' + esc(memo.get('bounces-nome')) : ''}. I file restano nel tuo Dropbox, in Applicazioni/Bounces Studio.</small>
        ${spazioHtml()}
        <button class="btn" data-esci>Scollega Dropbox</button></div>
      <div class="imp"><b>Tutorial</b><button class="btn" data-tutorial>Rivedi il tutorial</button></div>
      <div class="imp"><b>Supporto, privacy e licenze</b><small><a href="supporto.html" target="_blank" rel="noopener">Supporto</a> · <a href="privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="LICENSES/README.txt" target="_blank" rel="noopener">Licenze open source</a> (lamejs, LGPL-3.0)</small></div>
      <div class="fondo-modale"><button class="btn pieno" data-ok>Fatto</button></div></div>`
  }
  await disegna()
  document.body.append(fondo)
  // lo spazio si chiede a Dropbox ogni volta che si aprono le Impostazioni; intanto c'è "Calcolo lo spazio…"
  if (!Archivio.senzaRete) leggiSpazioDbx().then(() => { if (fondo.isConnected) disegna() })
  else if (!spazioDbx) spazioDbx = 'errore'
  fondo.addEventListener('click', async e => {
    if (e.target.closest('[data-tutorial]')) { fondo.remove(); return Tutorial.apri('carica') }
    const b = e.target.closest('[data-imp]')
    if (b) {
      Imp.set(b.dataset.imp, b.dataset.val)
      if (b.dataset.imp === 'qualita-offline') Off.sincronizza()
      if (b.dataset.imp === 'doppioni') { S.pann = null; await ricarica() }  // le righe delle versioni si separano o si riuniscono subito
      if (b.dataset.imp === 'colore') { Adattivo.chiave = ''; if (Imp.get('colore') === 'adattivo') { adattivoQui(); Adattivo.preparaTutti() } applicaColore(); disegnaOndaPannello() }
      return disegna()
    }
    if (e.target.closest('[data-tema]')) { usaTema(null); return disegna() }
    if (e.target.closest('[data-carica-tema]')) { if (await scegliFileTema()) disegna(); return }
    // sul telefono il menu dell'account non c'è: si scollega da qui (QA 12/12)
    if (e.target.closest('[data-esci]')) {
      if (!confirm('Scollegare Dropbox? I tuoi file restano su Dropbox. Da questo dispositivo si tolgono i brani scaricati e la copia della libreria.')) return
      if (!await scollegaDispositivo()) return; location.hash = '#/'; location.reload(); return
    }
    if (e.target.closest('[data-togli-tutto]')) {
      if (!confirm('Togliere tutti i brani scaricati da questo dispositivo? Restano su Dropbox.')) return
      await Off.togliTutto()
      avviso('Download tolti')
      return disegna()
    }
    if (e.target.closest('[data-ok]') || e.target === fondo) fondo.remove()
  })
}

// tornando sull'app (altra scheda, telefono riaperto): se un altro dispositivo ha cambiato qualcosa, si ricarica
let nascostaDa = 0
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { nascostaDa = Date.now(); return }
  // riaperta dopo tanto: resta dove l'avevi lasciata (15/12 sera, Matteo: "fammela trovare sempre come l'avevo lasciata")
  if (S.ospite) { commentiOspite(); return aggiornaOspite() }
  if (!Dbx.collegato()) return
  if (await Archivio.cambiataAltrove()) { await ricarica(); Off.sincronizza() }
  commentiArtisti()
})

// senza rete: si riprova ogni 30 s e appena il telefono dice che la rete è tornata
async function riprovaRete() {
  if (S.ospite || !Archivio.senzaRete || !Dbx.collegato()) return
  if (await Archivio.riconnetti()) { avviso('Di nuovo online'); await ricarica(); Off.sincronizza() }
}
window.addEventListener('online', riprovaRete)
setInterval(riprovaRete, 30000)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e))

// app per iPhone (15/12): "Apri con InPlace" su un file audio. Arriva a pezzi in base64 (InPlaceApp.swift, passaFile)
// e finisce come "Carica bounce": progetto e brano letti dal nome. Serve Dropbox collegato
const fileInArrivo = new Map()
window.__inplaceFile = (nome, b64, fine) => {
  const pezzi = fileInArrivo.get(nome) || []
  pezzi.push(Uint8Array.from(atob(b64), c => c.charCodeAt(0)))
  fileInArrivo.set(nome, pezzi)
  if (!fine) return
  fileInArrivo.delete(nome)
  if (!Dbx.collegato()) return avviso('Collega Dropbox per caricare i bounce in InPlace', true)
  const est = (nome.match(/\.(\w+)$/) || [])[1] || ''
  const tipo = { wav: 'audio/wav', mp3: 'audio/mpeg', m4a: 'audio/mp4', aif: 'audio/aiff', aiff: 'audio/aiff', flac: 'audio/flac' }[est.toLowerCase()] || 'audio/*'
  caricaBrani(null, [new File(pezzi, nome, { type: tipo })]).catch(sbaglio)
}

// salva il link d'ascolto aperto nei "Condivisi" della propria libreria (su Dropbox, come il resto)
// "Condivisi": i link d'ascolto di altri produttori finiscono nella propria libreria (su Dropbox, come il resto).
// auto (12/12, Matteo): basta aprire il link con InPlace collegato; non i propri progetti, non quelli tolti a mano
async function aggiungiCondiviso(modo = 'aggiungi') {
  const o = S.ospite
  if (!o || !(Dbx.collegato() || Ascolto.attivo()) || !CHIAVE_OK.test(o.chiave)) return
  const p = o.lib.progetti[0]
  const loc = !Dbx.collegato()  // solo ascolto: stessa logica, ma l'elenco sta sul dispositivo
  const Arch = loc ? { lib: { progetti: [], condivisi: Ascolto.lista(), condivisi_tolti: Ascolto.tolti() }, cambia: fn => Ascolto.cambia(fn) } : Archivio
  try {
    if (!loc && !Archivio.lib) await Archivio.apri()
    if (S.ospite !== o) return
    const l0 = Arch.lib, lista = Array.isArray(l0.condivisi) ? l0.condivisi : [], tolti = Array.isArray(l0.condivisi_tolti) ? l0.condivisi_tolti : []
    const c0 = lista.find(c => c.k === o.chiave), dati = { titolo: p.titolo, artista: p.artista, sfondo: p.sfondo, n: o.lib.brani.length, cover: p.coverUrl || null, ...(p.autore ? { autore: 1 } : {}) }
    if (modo === 'auto') {
      if (o.scheda && l0.progetti.some(x => x.condivisione && x.condivisione.diretto === o.scheda)) return  // è un mio progetto
      if (o.scheda && Object.values(l0.autori_condivisi || {}).some(c => c.diretto === o.scheda)) return  // è un mio link d'autore
      if (tolti.includes(o.chiave)) return
      if (c0) {  // c'è già: si aggiornano solo titolo e numero di brani, se sono cambiati
        if (Object.keys(dati).some(k => c0[k] !== dati[k])) Arch.cambia(l => { const c = (l.condivisi || []).find(x => x.k === o.chiave); if (c) Object.assign(c, dati) }, false)
        return
      }
    }
    Arch.cambia(l => {
      l.condivisi = (Array.isArray(l.condivisi) ? l.condivisi : []).filter(c => c.k !== o.chiave)
      l.condivisi_tolti = (Array.isArray(l.condivisi_tolti) ? l.condivisi_tolti : []).filter(k => k !== o.chiave)
      if (modo === 'togli') l.condivisi_tolti.push(o.chiave)
      else l.condivisi.unshift({ k: o.chiave, ...dati, aggiunto: Math.floor(Date.now() / 1000) })
    }, false)
    S.filtro = 'condivisi'
    avviso(modo === 'togli' ? (loc ? 'Tolto dai tuoi ascolti' : 'Tolto da Condivisi') : (loc ? 'Salvato nei tuoi ascolti' : 'Aggiunto ai tuoi Condivisi'))
    disegnaPagina()
  } catch (e) { if (modo !== 'auto') sbaglio(e) }
}
// chi era in "solo ascolto" e poi collega Dropbox: i link salvati sul dispositivo passano nei Condivisi della libreria
function passaAscolti() {
  const loc = Ascolto.lista()
  Ascolto.esci()
  if (!loc.length || !Archivio.lib) return
  Archivio.cambia(l => {
    const ci = Array.isArray(l.condivisi) ? l.condivisi : []
    l.condivisi = [...ci, ...loc.filter(c => !ci.some(x => x.k === c.k))]
  }, false)
  Ascolto.cambia(o => { o.condivisi = []; o.condivisi_tolti = [] })
  avviso(loc.length === 1 ? '1 link d’ascolto spostato nei Condivisi' : `${loc.length} link d’ascolto spostati nei Condivisi`)
}
async function leggiScheda(url) {
  if (!soloDropbox(url)) throw new Error('scheda non da Dropbox')
  const r = await fetch(url, { cache: 'no-store' })
  if (!r.ok) throw new Error('scheda ' + r.status)
  return r.json()
}
// chi ascolta da un link e torna sulla pagina vede subito le versioni nuove (senza fermare quello che sta suonando)
async function aggiornaOspite() {
  if (!S.ospite || !S.ospite.scheda) return
  let scheda
  try { scheda = await leggiScheda(S.ospite.scheda) } catch { return }
  const lib = libOspite(scheda, S.ospite.scheda || S.ospite.chiave)
  const firma = l => JSON.stringify([l.progetti[0].scaricabile, l.brani.map(b => [b.titolo, b.url])])
  if (firma(lib) === firma(S.ospite.lib)) return
  S.ospite.lib = lib
  const c = S.coda[S.i]
  await caricaLib()
  if (c) {  // il brano in ascolto resta in coda col suo indirizzo, la coda si rifà sulla lista nuova
    const url = A.currentSrc
    S.coda = braniDi(1).filter(b => b.audio).map(b => voce(b))
    S.i = Math.max(0, S.coda.findIndex(x => S.perBrano.get(x.bid)?.url === url))
  }
  ridisegna()
  avviso('Aggiornato: ci sono novità in questo progetto')
}
window.addEventListener('beforeunload', e => {
  // senza rete non si chiede: non si salverebbe comunque, e l'app non deve restare bloccata
  if (!Archivio.senzaRete && (Archivio.pendenti.length || Archivio.salvando)) { e.preventDefault(); e.returnValue = '' }
})

// link d'ascolto nuovi: ?a=DATI (vedi attivaCondivisione); dentro l'app si usa sempre #/ascolta/DATI
{ const a = new URLSearchParams(location.search).get('a'); if (a) history.replaceState(null, '', location.origin + location.pathname + '#/ascolta/' + a) }
// InPlace si apre sulla Home (15/12, Matteo), anche da un preferito; i link d'ascolto no. Se invece l'app iPhone la riapre
// dopo che iOS l'ha chiusa da solo (memoria, giorni in sottofondo) arriva con ?riprendi: resta sulla pagina dov'eri.
// Solo chiudendola tu (via dalle app aperte) si riparte dalla Home (15/12 sera)
{
  const q = new URLSearchParams(location.search), riprendi = q.has('riprendi')
  if (riprendi) { q.delete('riprendi'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash) }
  const v = (location.hash.match(/^#\/(\w*)/) || [])[1] || ''
  if (v && v !== 'ascolta' && !riprendi) history.replaceState(null, '', location.pathname + location.search + '#/')
}
;(async () => {
  try { if (await Dbx.ritorno()) avviso('Dropbox collegato') } catch (e) { sbaglio(e) }
  await Off.init()
  // le foto dei condivisi dal telefono, senza aspettare la rete per quelle nuove (al massimo 300 ms)
  await Promise.race([Promise.all([Mini.prepara(), FotoCondivise.prepara(Ascolto.lista().map(c => soloDropbox(c.cover)))]), new Promise(r => setTimeout(r, 300))])
  await mostra()
  allApp({ tipo: 'pronta' })  // l'app per iPhone può passare i file aperti con "Apri con InPlace" 
  if (S.lib && !S.ospite) {
    passaAscolti()
    if (Archivio.senzaRete) avviso('Senza rete: suonano i brani scaricati')
    Off.sincronizza()
    Mini.anticipa(S.lib.progetti.slice().sort((a, b) => (b.modificato || 0) - (a.modificato || 0)))
    togliCopieAscolto()
    aggiornaSchede().then(pulisciLink).then(commentiArtisti)  // i link già mandati prendono subito le novità della scheda (es. la V, 19/11)
  }
})()

// --- commenti degli artisti (chi ascolta da un link), sul server Cloudflare: vedi Ospiti in archivio.js ---
const nCommenti = n => n === 1 ? '1 commento' : n + ' commenti'
// produttore: i commenti nuovi degli artisti entrano nella libreria; avviso con chi ha scritto
async function commentiArtisti() {
  if (S.ospite || !Ospiti.attivo() || Archivio.senzaRete) return
  const nuovi = await Ospiti.importa().catch(() => [])
  // dopo i commenti (il link è già registrato): i totali anonimi degli ascolti dai link, per la Home
  Ospiti.ascolti().then(a => { S.ascoltiLink = a; if (!S.ospite && rotta().vista === '') ridisegna() }, () => {})
  if (!nuovi.length) return
  const nomi = [...new Set(nuovi.map(x => x.nome))], progetti = [...new Set(nuovi.map(x => x.progetto))]
  avviso(`${nuovi.length === 1 ? 'Nuovo commento' : nuovi.length + ' commenti nuovi'} di ${nomi.join(', ')} su ${progetti.join(', ')}`)
  await ricarica()
}

// chi ascolta: i commenti del link (null = commenti non attivi per questo link)
async function commentiOspite() {
  const o = S.ospite
  if (!o || !o.scheda || !Ospiti.attivo()) return
  // un produttore con InPlace collegato commenta col suo nome, senza doverlo scrivere (12/12)
  if (Dbx.collegato() && !memo.get('bounces-nome-ospite') && memo.get('bounces-nome')) memo.set('bounces-nome-ospite', memo.get('bounces-nome'))
  try {
    o.k = o.k || await Ospiti.chiave(o.scheda)
    const { commenti } = await Ospiti.chiama('commenti?k=' + o.k)
    if (S.ospite !== o) return
    o.commenti = commenti
  } catch { if (S.ospite === o) o.commenti = null }
  document.body.classList.toggle('con-commenti', !!o.commenti)
  schermoDisegnato = ''
  disegnaSchermo()
  disegnaPunti()
}
// i commenti della versione che suona
function commentiQui() {
  const c = S.coda[S.i], b = c && S.lib && S.lib.brani.find(x => x.versione_id === c.vid)
  const via = nascosti()
  return S.ospite && S.ospite.commenti && b && b.vr ? S.ospite.commenti.filter(m => m.v === b.vr && !via.has(norm(m.n))) : []
}
// chi ascolta può nascondere i commenti di qualcuno (su questo dispositivo) e segnalarli (15/12, regola 1.2 dell'App Store)
const nascosti = () => { try { return new Set(JSON.parse(memo.get('inplace-nascosti') || '[]')) } catch { return new Set() } }
function segnalaCommento(k) {
  const corpo = `Segnalo questo commento su InPlace.\n\nNome: ${k.n}\nCommento: ${k.t}\nRiferimento: ${(S.ospite && S.ospite.k || '').slice(0, 16)}-${k.id}\n\nMotivo:`
  location.href = `mailto:${CONTATTO}?subject=${encodeURIComponent('Segnalazione commento')}&body=${encodeURIComponent(corpo)}`
}
// filtro dei commenti (15/12, regola 1.2 dell'App Store): insulti, odio, minacce. Non le parolacce da studio ("cazzo che bella").
// STESSA lista e stessa funzione in functions/_lib.js (offensivo): il server rifiuta comunque, qui si avvisa prima di inviare.
// Ogni lettera può ripetersi (fuuuck), 0/1/3/4/5/@/$ valgono come lettere; le voci che finiscono con "." sono parole intere.
const PAROLE_VIETATE = ['vaffanculo', 'fanculo', 'stronz', 'coglion', 'troia', 'troie', 'puttan', 'zoccol', 'mignott', 'frocio', 'froci.',
  'ricchion', 'negro.', 'negra.', 'terron', 'mongoloid', 'pompin', 'sborr', 'ammazzati', 'ti ammazzo', 'ucciditi', 'suicidati',
  'fuck you', 'fuck off', 'motherfuck', 'cunt', 'whore', 'slut', 'bitch', 'faggot', 'nigg', 'retard', 'kill yourself', 'kys.', 'tranny']
const RE_VIETATE = new RegExp('(?:^|[^a-z])(?:' + PAROLE_VIETATE.map(p => p.replace(/\.$/, '').split('').map(c => c === ' ' ? '[^a-z]*' : c + '+').join('') + (p.endsWith('.') ? '(?![a-z])' : '')).join('|') + ')')
const offensivo = s => RE_VIETATE.test(String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[013457@$]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' })[c]))
const miei = { get: () => { try { return JSON.parse(memo.get('bounces-miei-commenti') || '{}') } catch { return {} } },
  set: o => memo.set('bounces-miei-commenti', JSON.stringify(o)) }

// finestra "Commento a 1:23": il secondo è quello in cui si preme Commenta
function finestraCommento() {
  const o = S.ospite, c = S.coda[S.i], b = c && S.lib.brani.find(x => x.versione_id === c.vid)
  if (!o || !o.commenti || !b) return
  if (!b.vr) return avviso('Su questo brano i commenti non sono ancora attivi: chiedi a chi ti ha mandato il link di riaprire InPlace', true)
  const secondi = Math.round(A.currentTime * 10) / 10, nome = memo.get('bounces-nome-ospite') || ''
  const regoleOk = memo.get('inplace-regole') === '1'  // regole accettate una volta su questo dispositivo
  const x = S.info.get(b.id)
  chiudiMenu()
  const m = document.createElement('div')
  m.className = 'menu finestra commenta-ospite'
  if (telefono()) { const fondo = document.createElement('div'); fondo.className = 'foglio-fondo'; document.body.append(fondo) }
  const lista = () => {
    const mm = commentiQui().slice().sort((a, z) => (a.s ?? -1) - (z.s ?? -1)), mie = miei.get()
    return mm.length ? mm.map(k => `<div class="co-riga">
        ${k.s != null ? `<button class="tempo" data-co-salta="${k.s}">${tempo(k.s)}</button>` : '<span class="tempo senza-t">—</span>'}
        <p><b>${esc(k.n)}</b> ${esc(k.t)}</p>
        ${mie[k.id] ? `<button class="ic" data-co-togli="${k.id}" title="Cancella il tuo commento">${IC.chiudi}</button>` : `<button class="ic" data-co-altro="${k.id}" title="Segnala o nascondi">${IC.altro}</button>`}
        ${mie[k.id] ? '' : `<div class="co-azioni" data-co-per="${k.id}" hidden><button class="link-btn" data-co-segnala="${k.id}">Segnala</button> · <button class="link-btn" data-co-nascondi="${k.id}">Nascondi i commenti di ${esc(k.n)}</button></div>`}</div>`).join('')
      : '<p class="muted">Ancora nessun commento su questo brano.</p>'
  }
  m.innerHTML = `<div class="titoletto">Commento a ${tempo(secondi)}</div>
    <p>${esc(x ? x.nome : b.titolo)}${b.etichetta ? ' · ' + esc(b.etichetta) : ''}. Chi ti ha mandato il link lo vede nel brano, a questo punto preciso.</p>
    <p class="muted co-privacy">Nome e commento si salvano sul server di InPlace (Cloudflare, UE) finché il link è attivo, al massimo 12 mesi. Puoi cancellarli da qui o scrivendo a ${esc(CONTATTO)}. <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p>
    <form class="co-form">
      <input name="nome" placeholder="Nome o soprannome" maxlength="40" autocomplete="name" value="${esc(nome)}" ${nome ? 'hidden' : ''}>
      <input name="testo" placeholder="Scrivi un commento" maxlength="1000" autocomplete="off">
      ${regoleOk ? '' : `<label class="co-regole"><input type="checkbox" name="regole"><span><span>Accetto le regole dei commenti: niente insulti, odio, minacce o contenuti offensivi. Chi non le rispetta viene bloccato.</span> <a href="privacy.html#regole" target="_blank" rel="noopener">Regole</a></span></label>`}
      <div class="fila-c"><button class="btn pieno">Invia</button><button type="button" class="btn" data-co-chiudi>Chiudi</button></div>
    </form>
    <div class="co-lista">${lista()}</div>`
  document.body.append(m)
  const f = $('.co-form', m)
  ;(nome ? f.testo : f.nome).focus()
  m.addEventListener('click', async e => {
    const t = e.target
    if (t.closest('[data-co-chiudi]')) return chiudiMenu()
    const sa = t.closest('[data-co-salta]')
    if (sa) return salta(+sa.dataset.coSalta)
    const al = t.closest('[data-co-altro]')
    if (al) { const r = $(`[data-co-per="${al.dataset.coAltro}"]`, m); r.hidden = !r.hidden; return }
    const se = t.closest('[data-co-segnala]'), na = t.closest('[data-co-nascondi]')
    const kk = (se || na) && o.commenti.find(x => x.id === +(se || na).dataset[se ? 'coSegnala' : 'coNascondi'])
    if (se && kk) return segnalaCommento(kk)
    if (na && kk) {
      memo.set('inplace-nascosti', JSON.stringify([...nascosti(), norm(kk.n)]))
      avviso(`Non vedi più i commenti di ${kk.n}`)
      $('.co-lista', m).innerHTML = lista(); schermoDisegnato = ''; disegnaSchermo(); disegnaPunti()
      return
    }
    const to = t.closest('[data-co-togli]')
    if (to) {
      const id = +to.dataset.coTogli, mie = miei.get()
      try {
        await Ospiti.chiama('cancella', { k: o.k, id, chiave: mie[id] })
        delete mie[id]; miei.set(mie)
        o.commenti = o.commenti.filter(k => k.id !== id)
        $('.co-lista', m).innerHTML = lista(); schermoDisegnato = ''; disegnaSchermo(); disegnaPunti()
      } catch { avviso('Non sono riuscito a cancellarlo', true) }
    }
  })
  f.addEventListener('submit', async e => {
    e.preventDefault()
    const n = f.nome.value.trim(), testo = f.testo.value.trim()
    if (!n) { f.nome.hidden = false; return f.nome.focus() }
    if (!testo) return f.testo.focus()
    if (f.regole && !f.regole.checked) return avviso('Per commentare accetta le regole dei commenti', true)
    if (offensivo(n + ' ' + testo)) return avviso('Il commento contiene parole non ammesse: riscrivilo', true)
    const bt = $('button.pieno', f)
    bt.disabled = true
    try {
      const r = await Ospiti.chiama('commenti', { k: o.k, v: b.vr, s: secondi, t: testo, n })
      memo.set('bounces-nome-ospite', n)
      memo.set('inplace-regole', '1')
      const mie = miei.get(); mie[r.id] = r.chiave; miei.set(mie)
      o.commenti.push({ id: r.id, v: b.vr, s: secondi, t: testo, n, c: r.creato })
      chiudiMenu()
      avviso('Commento inviato')
      schermoDisegnato = ''; disegnaSchermo(); disegnaPunti()
    } catch (err) {
      bt.disabled = false
      avviso(err.codice === 'RATE' ? 'Troppi commenti di fila: riprova tra un po’'
        : err.codice === 'PAROLE' ? 'Il commento contiene parole non ammesse: riscrivilo' : 'Commento non inviato: controlla la connessione', true)
    }
  })
}
