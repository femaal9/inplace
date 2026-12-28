// Worker: stima BPM (attacchi in tre bande + autocorrelazione) e tonalità (picchi dello spettro + profili di Sha'ath).
// Riceve {id, sr, dati: Float32Array mono}, risponde {id, bpm, key}. È una stima: nel pannello si corregge a mano.
// Rifatto il 28/12: pesi e profili scelti misurando su 434 brani con tonalità e BPM noti (GiantSteps + pop).
'use strict'
const NOMI = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const MAGGIORE = [6.6, 2, 3.5, 2.3, 4.6, 4, 2.5, 5.2, 2.4, 3.7, 2.3, 3.4]
const MINORE = [6.5, 2.7, 3.5, 5.4, 2.6, 3.5, 2.5, 5.2, 4, 2.7, 4.3, 3.2]

function preparaFft(n) {
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2)
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = -Math.sin(2 * Math.PI * i / n) }
  return (re, im) => {
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1
      for (; j & b; b >>= 1) j ^= b
      j ^= b
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const meta = len >> 1, passo = n / len
      for (let i = 0; i < n; i += len) for (let k = 0; k < meta; k++) {
        const a = i + k, b = a + meta, c = cos[k * passo], s = sin[k * passo]
        const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti
      }
    }
  }
}

// chiama cb(magnitudini) per ogni finestra (Hann) di n campioni, ogni hop
function spettri(x, n, hop, cb) {
  const fft = preparaFft(n), hann = new Float64Array(n).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n))
  const re = new Float64Array(n), im = new Float64Array(n), mag = new Float64Array(n >> 1)
  for (let s = 0; s + n <= x.length; s += hop) {
    for (let i = 0; i < n; i++) { re[i] = x[s + i] * hann[i]; im[i] = 0 }
    fft(re, im)
    for (let k = 0; k < mag.length; k++) mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k])
    cb(mag)
  }
}

function stimaBpm(x, sr) {
  const hop = 256, fps = sr / hop, bande = [[1, 8], [8, 80], [80, 512]], flussi = [[], [], []]
  let prec = new Float64Array(512), ora = new Float64Array(512), prima = true
  spettri(x, 1024, hop, mag => {
    for (let k = 0; k < 512; k++) ora[k] = Math.log1p(100 * mag[k])
    bande.forEach(([da, a], b) => {
      let s = 0
      if (!prima) for (let k = da; k < a; k++) if (ora[k] > prec[k]) s += ora[k] - prec[k]
      flussi[b].push(s)
    })
    prima = false;
    [prec, ora] = [ora, prec]
  })
  // via la media locale (~1 s): restano gli attacchi; ogni banda (cassa, medi, piatti) conta uguale
  const n = flussi[0].length, w = Math.round(fps / 2), o = new Float64Array(n)
  if (n < fps * 8) return null
  for (const f of flussi) {
    const cum = new Float64Array(n + 1), a = new Float64Array(n)
    for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + f[i]
    let q = 0
    for (let i = 0; i < n; i++) {
      const da = Math.max(0, i - w), fino = Math.min(n, i + w + 1)
      a[i] = Math.max(0, f[i] - (cum[fino] - cum[da]) / (fino - da))
      q += a[i] * a[i]
    }
    q = Math.sqrt(q / n)
    if (q > 0) for (let i = 0; i < n; i++) o[i] += a[i] / q
  }
  const media = o.reduce((a, b) => a + b, 0) / n
  for (let i = 0; i < n; i++) o[i] -= media
  const memo = new Map()
  const ac = l => {
    if (l >= n - 1) return 0
    if (!memo.has(l)) { let s = 0; for (let i = l; i < n; i++) s += o[i] * o[i - l]; memo.set(l, s / (n - l)) }
    return memo.get(l)
  }
  const zero = ac(0)
  if (!(zero > 0)) return null
  const acf = l => { const a = Math.floor(l), f = l - a; return (ac(a) * (1 - f) + ac(a + 1) * f) / zero }
  let migliore = null, top = -Infinity
  for (let b = 60; b <= 200; b += 0.5) {
    const p = 60 * fps / b, A = k => Math.max(-0.2, acf(k * p))
    let s = (A(1) + A(2) + 0.5 * A(3) + A(4)) / 3.5
    s -= 0.15 * (Math.max(0, A(4 / 3)) + Math.max(0, A(2 / 3)))  // scarta i tempi a 2/3 o 3/4 di quello vero (174 letto 116)
    if (s > 0) s *= Math.exp(-0.5 * (Math.log2(b / 130) / 0.9) ** 2)  // ambiguità doppio/metà
    if (s > top) { top = s; migliore = b }
  }
  // rifinitura su distanze lunghe (fino a 32 battute): un errore di mezzo BPM lì si vede
  for (const [battute, largo] of [[8, 0.015], [32, 0.006]]) {
    if (battute * 60 / migliore > n / fps / 2) break
    let meglio = migliore, t = -Infinity
    for (let q = -largo; q <= largo; q += 0.0005) {
      const b = migliore * (1 + q), v = acf(battute * 60 * fps / b) + acf(battute / 2 * 60 * fps / b)
      if (v > t) { t = v; meglio = b }
    }
    migliore = meglio
  }
  return Math.round(migliore)
}

function stimaTonalita(x, sr) {
  // istogramma delle altezze a decimi di semitono, dai soli picchi dello spettro (batteria e rumore restano fuori)
  const n = 8192, BASE = 24, isto = new Float64Array(850), kMax = Math.min(n / 2 - 1, Math.round(4200 * n / sr))
  const cum = new Float64Array(n / 2 + 1)
  spettri(x, n, 4096, mag => {
    let mx = 0, tot = 0
    for (let k = 0; k < n / 2; k++) cum[k + 1] = cum[k] + mag[k]
    for (let k = 10; k < kMax; k++) if (mag[k] > mx) mx = mag[k]
    if (mx < 1e-3) return
    const trovati = []
    for (let k = 10; k < kMax; k++) {
      if (!(mag[k] > mag[k - 1] && mag[k] >= mag[k + 1] && mag[k] > mx * 0.003)) continue
      const w = Math.max(8, k >> 2), da = Math.max(0, k - w), a = Math.min(n / 2, k + w)
      if (mag[k] < 1.5 * (cum[a] - cum[da]) / (a - da)) continue
      const l = Math.log(mag[k - 1] + 1e-9), c = Math.log(mag[k] + 1e-9), r = Math.log(mag[k + 1] + 1e-9)
      const altezza = 69 + 12 * Math.log2((k + 0.5 * (l - r) / (l - 2 * c + r)) * sr / n / 440)
      if (altezza < BASE || altezza > 108) continue
      trovati.push([Math.round((altezza - BASE) * 10), mag[k]])
      tot += mag[k]
    }
    for (const [i, m] of trovati) isto[i] += m / tot  // ogni finestra pesa uguale
  })
  if (!isto.some(v => v > 0)) return null
  // accordatura del brano (non tutti stanno a 440), in decimi di semitono
  let cx = 0, cy = 0
  isto.forEach((v, i) => { cx += v * Math.cos(2 * Math.PI * i / 10); cy += v * Math.sin(2 * Math.PI * i / 10) })
  const accord = Math.atan2(cy, cx) / (2 * Math.PI) * 10
  const croma = (da, a, armoniche) => {
    const c = new Array(12).fill(0)
    isto.forEach((v, i) => {
      const p = BASE + (i - accord) / 10
      if (!v || p < da || p >= a) return
      const q = Math.round(p), peso = v * Math.cos(Math.PI * (p - q)) ** 2
      c[q % 12] += peso
      // terza e quinta armonica: parte dell'energia è della nota che sta sotto
      if (armoniche) { c[(q + 5) % 12] += 0.3 * peso; c[(q + 8) % 12] += 0.15 * peso }
    })
    return c
  }
  const norma = a => {
    const m = a.reduce((s, v) => s + v, 0) / 12, b = a.map(v => v - m), d = Math.hypot(...b) || 1
    return b.map(v => v / d)
  }
  const c = norma(croma(52, 84, true).map(Math.sqrt)), basso = norma(croma(24, 55, false))
  let migliore = null, top = -Infinity
  for (const [profilo, modo, spinta] of [[norma(MAGGIORE), 'major', 0], [norma(MINORE), 'minor', 0.1]]) {
    for (let t = 0; t < 12; t++) {
      let s = spinta + 0.15 * (basso[t] + 0.4 * basso[(t + 7) % 12])  // il basso dice qual è la tonica
      for (let i = 0; i < 12; i++) s += c[(i + t) % 12] * profilo[i]
      if (s > top) { top = s; migliore = `${NOMI[t]} ${modo}` }
    }
  }
  return migliore
}

// waveform: 400 picchi da 0 a 1 (in Bounces non c'è un server che la calcola)
function picchi(x, n = 400) {
  const passo = Math.max(1, Math.floor(x.length / n)), out = []
  let top = 0
  for (let i = 0; i + passo <= x.length && out.length < n; i += passo) {
    let m = 0
    for (let j = i; j < i + passo; j++) { const a = Math.abs(x[j]); if (a > m) m = a }
    out.push(m)
    if (m > top) top = m
  }
  return out.map(v => Math.round(v / (top || 1) * 100) / 100)
}

onmessage = e => {
  const { id, sr, dati } = e.data
  try {
    // al massimo due minuti presi dal centro del brano
    const max = 120 * sr, inizio = Math.max(0, Math.floor((dati.length - max) / 2))
    const x = dati.subarray(inizio, inizio + max)
    postMessage({ id, bpm: stimaBpm(x, sr), key: stimaTonalita(x, sr), picchi: picchi(dati) })
  } catch (err) {
    postMessage({ id, errore: String(err) })
  }
}
