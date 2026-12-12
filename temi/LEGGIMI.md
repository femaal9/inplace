# Temi di In Place

Un tema è un file di testo che finisce con `.inplace-tema` e contiene JSON.

- **Caricarlo:** Impostazioni → Tema → Carica tema…
- **Dove vale:** solo sul dispositivo dove lo carichi.
- **Tornare all'aspetto normale:** Impostazioni → Tema → Originale. Se non trovi più le Impostazioni, apri `https://femaal9.github.io/inplace/#/originale`.
- **Parti fisse (13/12):** un tema cambia colori, font e forme, ma non i comandi. Restano sempre al loro posto la barra in alto con la ricerca, la riga con filtri, lente e ingranaggio, le schede in basso (Progetti · Condivisi), i menu a comparsa e le finestre come le Impostazioni. Le regole del CSS libero che nominano questi elementi vengono ignorate, e così quelle che cambiano lo scheletro della pagina su `html`, `body` e `*`. I colori del tema valgono anche lì.

Tutti i campi sono facoltativi, tranne `"inplace-tema": 1`. Quelli che mancano restano come in In Place.

```json
{
  "inplace-tema": 1,
  "nome": "Il mio tema",
  "colori": {
    "sfondo": "#000000",
    "superficie": "#121212",
    "carta": "#181818",
    "hover": "#1f1f1f",
    "hover2": "#2a2a2a",
    "campo": "#242424",
    "testo": "#ffffff",
    "tenue": "#b3b3b3",
    "spento": "#6f6f6f",
    "linee": "#262626",
    "accento": "#5ec8ff"
  },
  "font": {
    "titoli": "Space Grotesk",
    "testo": "sistema",
    "pesoTitoli": 700,
    "dimensione": 14
  },
  "fontIncorporati": [
    { "nome": "Il Mio Font", "file": "data:font/woff2;base64,...", "peso": "400 700", "stile": "normal" }
  ],
  "disposizione": {
    "libreria": "sinistra",
    "player": "basso",
    "progetti": "lista",
    "densita": "comoda",
    "superficie": "unica",
    "tasti": "squadrati",
    "copertina": "piccola",
    "play": "accento",
    "home": "progetti"
  },
  "css": ".tr { border-radius: 0; }"
}
```

## Colori

Ogni colore si scrive come `#rgb` oppure `#rrggbb`.

I temi possono essere chiari o scuri. L'unico controllo è sul contrasto: tra `testo` e `superficie` serve almeno 4,5:1, altrimenti il tema viene rifiutato.

| Campo | Cosa colora |
|---|---|
| `sfondo` | Il fondo dietro ai pannelli. |
| `superficie` | I pannelli principali. |
| `carta`, `hover`, `hover2`, `campo` | Schede, passaggio del mouse, campi di testo. |
| `testo`, `tenue`, `spento` | Il testo principale, quello secondario e quello spento. |
| `linee` | Le linee sottili di separazione. |
| `accento` | Tasti, brano in ascolto e waveform. Il testo sopra diventa nero o bianco da solo. In Impostazioni → Colore puoi sempre cambiarlo. |

## Font

- `titoli` e `testo` possono essere `sistema`, `Space Grotesk`, il nome di un font installato sul dispositivo, oppure il nome di un font incorporato. Nei nomi vanno solo lettere, numeri, spazi e trattini.
- `pesoTitoli` va da 300 a 900.
- `dimensione` è la grandezza del testo, da 12 a 18 px.

Un font incorporato si mette dentro il file stesso, in `fontIncorporati`: al massimo 6 font.

- `file` è il font scritto come `data:font/woff2;base64,...`. Vanno bene anche woff, ttf e otf.
- `peso` è un numero (`400`) oppure un intervallo (`"400 700"`).
- `stile` è `normal` oppure `italic`.

Per trasformare un font in testo base64, sul Mac: `base64 -i MioFont.woff2 | pbcopy`.

Il file del tema può pesare al massimo 3 MB.

## Disposizione

| Campo | Valori |
|---|---|
| `libreria` | `sinistra` o `destra`. Vale solo da computer. |
| `player` | `basso` o `alto`. Vale solo da computer. |
| `progetti` | `lista` o `griglia`. |
| `densita` | `comoda` o `compatta`. |
| `home` | `progetti` (la home di In Place: la lista dei progetti) o `classica` (saluto, scorciatoie e card). |
| `superficie` | `unica` (una superficie divisa da linee sottili) o `riquadri` (pannelli arrotondati sullo sfondo). |
| `tasti` | `squadrati` o `tondi`. |
| `copertina` | `piccola` o `grande`: la copertina in cima a progetto e autore. |
| `play` | `accento` o `testo`: il colore del tasto play del player. |

## CSS libero

`css` è un foglio di stile che si applica sopra a quello di In Place, quindi si può cambiare tutto. Può essere lungo al massimo 100.000 caratteri.

- **Niente da fuori:** non può caricare file da altri siti, cioè né immagini né font esterni. Li blocca l'app. I font vanno incorporati.
- **Aggiornamenti:** con gli aggiornamenti di In Place i nomi delle classi possono cambiare, e un tema col CSS libero può rompersi. Le scelte di `disposizione` invece restano valide.

## Regole

- Un file che non rispetta il formato viene rifiutato senza cambiare niente.
- Non mettere nel tema loghi, nomi o elementi grafici di marchi altrui.
