// TUTORIAL al primo avvio (28/12, Matteo: "può risultare difficile"): prima di Dropbox si sceglie cosa ci si fa con InPlace,
// poi una schermata per volta con una demo animata dell'app. Due percorsi: chi carica (7 pagine) e chi ascolta (3).
// Parte da solo una volta sola, e solo a chi non ha né Dropbox collegato né la modalità ascolto (vedi benvenuto() in app.js).
// Si rivede da "Come funziona" nella prima schermata e dalle Impostazioni. I testi sono in italiano: l'inglese è in lingua.js.
// Nomi, brani e commenti delle demo sono inventati.
'use strict'
const Tutorial = (() => {
  const VISTO = 'inplace-tutorial', GIRO = 8000
  const stato = s => `<span class="stato" data-s="${s}">${s.toUpperCase()}</span>`
  const dito = (x, y, t) => `<i class="tu-dito" style="left:${x}px;top:${y}px;--t:${t}s"></i>`
  // a(ritardo): l'elemento entra dopo tot secondi da quando la pagina è in vista
  const a = (t, tipo = '') => `class="tu-a ${tipo}" style="--t:${t}s"`
  const onda = [3, 5, 8, 6, 10, 14, 9, 16, 22, 17, 12, 20, 26, 19, 13, 23, 28, 21, 15, 24, 18, 11, 17, 25, 20, 14, 9, 15, 21, 12, 8, 11, 6, 4]
  const ondaHtml = `<div class="tu-onda">${onda.map((h, i) => `<i class="${i < 14 ? 'fatto' : ''}" style="height:${Math.round(h * 1.7)}px"></i>`).join('')}<b class="tu-a tu-pop" style="--t:1.6s"></b></div>
    <div class="tu-tempi"><span>0:42</span><span>3:18</span></div>`
  const testaBrano = `<div class="tu-brano"><i class="tu-cover"></i><span><b>ONDE</b><small>LUNA PARK</small></span></div>`
  const commento = (nome, testo, t) => `<div class="tu-a tu-carta tu-commento" style="--t:${t}s"><em>0:42</em><span>${nome ? `<b>${nome}</b>` : ''}<span>${testo}</span></span></div>`

  const PAGINE = {
    carica: [
      { t: 'I file restano tuoi', p: 'InPlace crea una cartella nel tuo Dropbox e vede solo quella. Basta un account gratuito.',
        d: () => `<div class="tu-etichetta">Il tuo Dropbox</div>
          <div class="tu-riga spenta">${IC.cartella}<b>Documenti</b><small>non la vede</small></div>
          <div class="tu-riga spenta">${IC.cartella}<b>Foto</b><small>non la vede</small></div>
          <div ${a(.6, 'tu-riga tu-mia')}>${IC.cartella}<b>Bounces Studio</b><small>InPlace</small></div>
          <div ${a(1.3, 'tu-riga tu-dentro')}><i class="tu-cover"></i><b>Luna Park</b></div>
          <div ${a(1.6, 'tu-riga tu-dentro')}><i class="tu-cover due"></i><b>Nord</b></div>` },
      { t: 'Carica i tuoi bounce', p: 'Premi “Carica bounce” e scegli i file. Se il nome dice artista, titolo e versione, la scheda si compila da sola.',
        d: () => `<div class="tu-file">Luna Park - Onde MIX V2.wav</div>
          <div class="tu-campi">
            <div><small>Artista</small><b ${a(.8)}>Luna Park</b></div><div><small>Titolo</small><b ${a(1.2)}>ONDE</b></div>
            <div><small>Versione</small><b ${a(1.6)}>V2</b></div><div><small>Stato</small><span ${a(2)}>${stato('mix')}</span></div></div>
          <div class="tu-tasto">Carica</div>${dito(140, 251, 2.8)}` },
      { t: 'Le versioni stanno insieme', p: 'Ogni brano ha un solo titolo, con sotto V1, V2, V3. Quella attiva è quella che sente chi apre il tuo link.',
        d: () => `${testaBrano}<div class="tu-carta tu-versioni"><div class="tu-carta-t"><b>Versioni</b><span class="tu-chip">${IC.piu}<span>Nuova</span></span></div>
          <div ${a(1.8, 'tu-ver')}><b>V3</b>${stato('master')}<span class="tu-attiva">attiva</span></div>
          <div ${a(1.1, 'tu-ver')}><b>V2</b>${stato('mix')}</div>
          <div ${a(.4, 'tu-ver')}><b>V1</b>${stato('demo')}</div></div>` },
      { t: 'Commenta al minuto', p: 'Mentre ascolti, scrivi cosa cambiare: resta segnato il punto. Toccalo e il brano riparte da lì.',
        d: () => `${testaBrano}${ondaHtml}${commento('', 'Voce un po’ più alta qui', 2.1)}${dito(39, 220, 3.6)}` },
      { t: 'Manda un link', p: 'Nel progetto premi ⋯ e “Condividi link d’ascolto”. Chi lo apre ascolta e commenta senza account.',
        d: () => `<div class="tu-carta tu-menu"><div class="scelta">Condividi link d’ascolto</div><div>Aggiungi brani</div><div>Scegli copertina</div></div>${dito(140, 38, .7)}
          <div ${a(1.6, 'tu-bolla')}><i class="tu-cover"></i><span><b>Luna Park</b><small>inplaceapp.pages.dev</small></span></div>
          ${commento('Giulia', 'Il ritornello è perfetto', 2.8)}` },
      { t: 'Credits pronti', p: 'Con la matita segni chi ha scritto, suonato, prodotto e mixato. Poi esporti il PDF per la distribuzione.',
        d: () => `${testaBrano}<div class="tu-carta tu-crediti"><div class="tu-carta-t"><b>Credits</b><span class="tu-chip">PDF</span></div>
          <div ${a(.5)}><b>Luna Park</b><small>Artista principale</small></div>
          <div ${a(.9)}><b>Marco Riva</b><small>Produttore</small></div>
          <div ${a(1.3)}><b>Sara Conti</b><small>Ingegnere di missaggio</small></div></div>${dito(236, 97, 2.2)}` },
      { t: 'Anche senza rete', p: 'Nella pagina di un progetto tocca la freccia nel cerchio: i brani si scaricano e li ascolti offline.',
        d: () => `<div class="tu-brano"><i class="tu-cover"></i><span><b>Luna Park</b><small>3 brani</small></span></div>
          <div class="tu-azioni"><span class="tu-off">${IC.offlineVuoto}<span ${a(1.4, 'tu-pop')}>${IC.offline}</span></span>${IC.piuCerchio}${IC.altro}<i class="tu-play">${IC.play}</i></div>${dito(27, 98, .9)}
          ${['ONDE', 'FARI', 'NOTTE BLU'].map((n, i) => `<div class="tu-riga tu-traccia"><b>${n}</b><span ${a(1.8 + i * .5, 'tu-pop')}>${IC.offline}</span></div>`).join('')}` },
    ],
    ascolta: [
      { t: 'Incolla il link', p: 'Incolla il link d’ascolto che ti hanno mandato: il progetto resta nei tuoi ascolti, su questo dispositivo.',
        d: () => `<div class="tu-etichetta">I tuoi ascolti</div><div class="tu-incolla"><span ${a(.5)}>inplaceapp.pages.dev/l/…</span><b>Aggiungi</b></div>${dito(234, 68, 1.4)}
          <div ${a(2.1, 'tu-bolla')}><i class="tu-cover"></i><span><b>Luna Park</b><small>3 brani</small></span></div>
          <div class="tu-bolla"><i class="tu-cover due"></i><span><b>Nord</b><small>5 brani</small></span></div>` },
      { t: 'Di’ la tua', p: 'Mentre ascolti tocca il fumetto e scrivi. Chi ti ha mandato il link vede il commento e il punto del brano.',
        d: () => `${testaBrano}${ondaHtml}${commento('Giulia', 'Il ritornello è perfetto', 2.1)}` },
      { t: 'Sempre l’ultima versione', p: 'Il link non cambia mai: quando il brano viene aggiornato, riaprilo e senti la versione nuova.',
        d: () => `<div class="tu-brano"><i class="tu-cover"></i><span><b>Luna Park</b><small>3 brani</small></span></div>
          <div class="tu-riga tu-traccia"><b>ONDE</b><span class="tu-cambia"><span>V2 ${stato('mix')}</span><span ${a(1.4, 'tu-pop')}>V3 ${stato('master')}</span></span></div>
          <div class="tu-riga tu-traccia"><b>FARI</b><span>V1 ${stato('demo')}</span></div>
          <div class="tu-riga tu-traccia"><b>NOTTE BLU</b><span>V4 ${stato('master')}</span></div>` },
    ],
  }

  let el = null, percorso = '', rivedi = false, pag = -1, timer = 0, prima = null
  const q = s => el.querySelector(s)
  const pagine = () => q('.tu-pagine')
  const ultima = () => pag >= PAGINE[percorso].length - 1

  // le animazioni partono con .vivo: togliendolo e rimettendolo ricominciano (niente cloni: lingua.js perderebbe gli originali)
  function anima() {
    if (!el) return
    const sez = [...el.querySelectorAll('.tu-pagina')]
    sez.forEach(s => s.classList.remove('vivo'))
    void el.offsetWidth
    sez[pag]?.classList.add('vivo')
  }
  function aggiorna(n) {
    if (!percorso || n === pag) return
    pag = n
    el.querySelectorAll('.tu-pagina').forEach((s, i) => { s.inert = i !== n })
    el.querySelectorAll('.tu-punti i').forEach((x, i) => x.classList.toggle('on', i === n))
    q('.tu-avanti').textContent = !ultima() ? 'Avanti' : rivedi ? 'Fatto' : percorso === 'carica' ? 'Collega Dropbox' : 'Inizia ad ascoltare'
    q('[data-tu="salta"]').style.visibility = ultima() ? 'hidden' : ''
    q('[data-tu="indietro"]').style.visibility = rivedi && !n ? 'hidden' : ''
    clearInterval(timer)
    anima()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(anima, GIRO)
  }
  function vai(n) {
    const c = pagine()
    c.scrollTo({ left: n * c.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  function scelta() {
    percorso = ''; pag = -1
    clearInterval(timer)
    el.innerHTML = `<div class="tu-alto"><span></span><button data-tu="salta">Salta</button></div>
      <div class="tu-scelta">
        <div class="logo-grande"><img class="logo-segno" src="icona.svg" alt="">InPlace</div>
        <h2>Cosa ci fai con InPlace?</h2>
        <button class="tu-via" data-tu="carica"><i>${IC.piuCerchio}</i><span><b>Carico i miei brani</b><small>Produci o scrivi e vuoi bounce e versioni in ordine</small></span></button>
        <button class="tu-via" data-tu="ascolta"><i>${IC.play}</i><span><b>Ascolto e basta</b><small>Ti mandano provini da sentire e commentare</small></span></button>
        ${Lingua.scelta().replace('imp-scelta', 'imp-scelta tu-lingua')}
      </div>`
  }
  function inizia(quale) {
    percorso = quale; pag = -1
    el.innerHTML = `<div class="tu-alto"><button data-tu="indietro" title="Indietro">${IC.indietro}</button><button data-tu="salta">${rivedi ? 'Chiudi' : 'Salta'}</button></div>
      <div class="tu-pagine">${PAGINE[quale].map(x => `<section class="tu-pagina"><div class="tu-demo" aria-hidden="true">${x.d()}</div><div class="tu-testo"><h2>${x.t}</h2><p>${x.p}</p></div></section>`).join('')}</div>
      <div class="tu-punti" aria-hidden="true">${PAGINE[quale].map(() => '<i></i>').join('')}</div>
      <button class="btn pieno grande tu-avanti">Avanti</button>`
    const c = pagine()
    c.addEventListener('scroll', () => c.clientWidth && aggiorna(Math.round(c.scrollLeft / c.clientWidth)), { passive: true })
    aggiorna(0)
    q('.tu-avanti').focus({ preventScroll: true })
  }

  function apri(quale = '') {
    if (el) return
    rivedi = !!quale
    prima = document.activeElement
    el = document.createElement('div')
    el.id = 'tutorial'
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Come funziona')
    el.addEventListener('click', clic)
    // i gesti dell'app (indietro dal bordo, fogli da trascinare) non devono partire da qui
    for (const t of ['touchstart', 'touchmove', 'touchend']) el.addEventListener(t, e => e.stopPropagation(), { passive: true })
    document.body.append(el)
    for (const x of document.body.children) if (x !== el && !x.inert) { x.inert = true; x.dataset.tuFermo = '1' }
    quale ? inizia(quale) : scelta()
  }
  function togli() {
    if (!el) return
    clearInterval(timer)
    el.remove(); el = null; percorso = ''; pag = -1
    document.querySelectorAll('[data-tu-fermo]').forEach(x => { x.inert = false; delete x.dataset.tuFermo })
    if (prima?.isConnected) prima.focus?.({ preventScroll: true })
  }
  function chiudi() { memo.set(VISTO, '1'); togli() }

  function avanti() {
    if (!ultima()) return vai(pag + 1)
    const quale = percorso, era = rivedi
    chiudi()
    if (era) return
    if (quale === 'carica') Dbx.entra().catch(sbaglio)
    else { Ascolto.entra(); mostra() }
  }
  function indietro() { pag > 0 ? vai(pag - 1) : !rivedi && scelta() }
  function clic(e) {
    if (e.target.closest('.tu-avanti')) return avanti()
    const b = e.target.closest('[data-tu]')?.dataset.tu
    if (b === 'salta') chiudi()
    else if (b === 'indietro') indietro()
    else if (b) inizia(b)
  }
  // tastiera: frecce ed Esc valgono per il tutorial, e i tasti dell'app (spazio = play) restano fermi
  window.addEventListener('keydown', e => {
    if (!el) return
    e.stopPropagation()
    if (e.key === 'Escape') { e.preventDefault(); chiudi() }
    else if (percorso && e.key === 'ArrowRight') { e.preventDefault(); if (!ultima()) vai(pag + 1) }
    else if (percorso && e.key === 'ArrowLeft') { e.preventDefault(); indietro() }
  }, true)
  // finestra allargata o stretta: si resta sulla stessa pagina
  window.addEventListener('resize', () => { if (el && percorso) { const c = pagine(); c.scrollTo({ left: pag * c.clientWidth, behavior: 'instant' }) } })

  return { apri, togli, visto: () => memo.get(VISTO) === '1', segna: () => { if (memo.get(VISTO) !== '1') memo.set(VISTO, '1') } }
})()
