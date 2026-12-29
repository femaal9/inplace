// LINGUA (15/12, Matteo): InPlace in inglese (di base) o in italiano, si sceglie alla prima apertura e nelle Impostazioni.
// Il codice dell'app resta scritto in italiano: in inglese questo file traduce i testi che arrivano sullo schermo
// (testi, title, placeholder, aria-label, finestre di conferma) con il dizionario qui sotto, scritto a mano frase per frase.
// In italiano non fa niente. Testi composti ("5 brani · 18 min") si traducono a pezzi; i commenti e i testi scritti
// da chi usa l'app non si toccano mai.
// Chi ha già usato l'app (Dropbox collegato o solo ascolto) resta in italiano finché non cambia; chi apre un link
// d'ascolto senza aver mai scelto segue la lingua del telefono.
const Lingua = (() => {
  const CHIAVE = 'inplace-lingua'
  const leggi = k => { try { return localStorage.getItem(k) } catch { return null } }
  const scrivi = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
  let lingua = leggi(CHIAVE)
  if (lingua !== 'it' && lingua !== 'en') {
    const giaUsata = leggi('bounces-refresh') || leggi('inplace-ascolto') === '1'
    if (giaUsata) { lingua = 'it'; scrivi(CHIAVE, 'it') }
    else if (/^#\/ascolta\//.test(location.hash)) lingua = /^it\b/i.test(navigator.language || '') ? 'it' : 'en'
    else lingua = 'en'
    // si salva subito (28/12): se no, collegato Dropbox o entrati per ascoltare, alla riapertura passava da sola in italiano
    scrivi(CHIAVE, lingua)
  }
  let en = lingua === 'en'  // può cambiare senza ricaricare la pagina (15/12 notte)
  document.documentElement.lang = lingua

  const pl = (n, uno, tanti) => +n === 1 ? `1 ${uno}` : `${n} ${tanti}`

  // --- frasi intere (anche pezzi di frase tra due tag) ---
  const D = new Map(Object.entries({
    // barra, menu, schede
    'Home': 'Home', 'Libreria': 'Library', 'Progetti': 'Projects', 'Autori': 'Writers', 'Condivisi': 'Shared', 'Preferiti': 'Favorites',
    'Indietro': 'Back', 'Cerca': 'Search', 'Cerca brani, progetti, autori': 'Search tracks, projects, writers', 'Account': 'Account', 'Crea': 'Create',
    'Carica bounce': 'Upload bounces', 'Trascina qui: li metto io nel progetto giusto': 'Drop them here: I’ll put them in the right project',
    'I file vanno nel progetto dell\'artista, letto dal nome': 'Files go to the artist’s project, read from the file name',
    'Li metto io nel progetto giusto, leggendo il nome': 'I’ll put them in the right project, reading the file name',
    'Impostazioni': 'Settings', 'Scollega Dropbox': 'Disconnect Dropbox', 'Importa da Inediti (Mac)': 'Import from Inediti (Mac)',
    'Carica brani…': 'Upload tracks…', 'Nuovo progetto': 'New project', 'Nuova cartella': 'New folder', 'Nuova cartella...': 'New folder...',
    'Ordina per': 'Sort by', 'Ordina i brani per': 'Sort tracks by', 'Sposta in': 'Move to', 'Altre opzioni': 'More options', 'Altro': 'More',
    'Chiudi': 'Close', 'Annulla': 'Cancel', 'Salva': 'Save', 'Fatto': 'Done', 'Invia': 'Send', 'Aggiungi': 'Add', 'Togli': 'Remove',
    'Elimina': 'Delete', 'Modifica': 'Edit', 'Modifica...': 'Edit...', 'Carica': 'Upload', 'Esci': 'Exit', 'Nuova': 'New',
    'Riproduci': 'Play', 'Scarica': 'Download', 'Mostra tutto': 'Show all', 'Trascina per spostare': 'Drag to move',
    // ordini
    'Personalizzato': 'Custom', 'Alfabetico': 'Alphabetical', 'Più recenti': 'Newest', 'Più vecchi': 'Oldest', 'Più ascoltati': 'Most played',
    'Ultimi ascoltati': 'Recently played', 'Ordine di chi l’ha condiviso': 'Order set by the sender',
    // benvenuto e solo ascolto
    'Tutti i tuoi bounce, al loro posto.': 'All your bounces, in place.',
    'Tutti i tuoi bounce,': 'All your bounces,', 'al loro posto.': 'in place.',
    'Progetti, versioni, commenti al minuto e link d\'ascolto per gli artisti. I file restano nel tuo Dropbox, in una cartella tutta per InPlace: l\'app non vede nient\'altro.':
      'Projects, versions, time-stamped comments and listening links for artists. Your files stay in your Dropbox, in a folder just for InPlace: the app can’t see anything else.',
    'Collega Dropbox': 'Connect Dropbox', 'Entra solo per ascoltare': 'Just listen',
    'Scrivi per altri artisti o ti mandano dei provini? Tieni qui i link d’ascolto che ricevi: niente Dropbox, niente account.':
      'Do you write for other artists, or do people send you demos? Keep the listening links you receive here: no Dropbox, no account.',
    'Questo link d’ascolto non è valido o è incompleto.': 'This listening link isn’t valid or is incomplete.',
    'Questo link d’ascolto non è più attivo: chiedi un link nuovo a chi te l’ha mandato.': 'This listening link is no longer active: ask whoever sent it for a new one.',
    'Sei offline: per aprire questo link d’ascolto serve la connessione.': 'You’re offline: you need a connection to open this listening link.',
    'I tuoi ascolti': 'Your listening links', 'Incolla un link d’ascolto': 'Paste a listening link', 'Link d’ascolto': 'Listening link', 'Link d\'ascolto': 'Listening link',
    'Ancora niente': 'Nothing here yet', 'Ancora niente qui': 'Nothing here yet',
    'Incolla qui sopra un link d’ascolto che ti hanno mandato, oppure aprilo con InPlace: lo ritrovi qui ogni volta, sempre aggiornato con le versioni nuove.':
      'Paste a listening link you received above, or open it with InPlace: you’ll find it here every time, always updated with the new versions.',
    'I link restano su questo dispositivo.': 'Links are saved on this device only.',
    'Produci? Collega Dropbox': 'Producer? Connect Dropbox',
    // tutorial al primo avvio (28/12)
    'Come funziona': 'How it works',
    'Rivedi il tutorial': 'Watch the tutorial again',
    'Salta': 'Skip',
    'Avanti': 'Next',
    'Inizia ad ascoltare': 'Start listening',
    'Cosa ci fai con InPlace?': 'What will you use InPlace for?',
    'Carico i miei brani': 'Uploading my tracks',
    'Produci o scrivi e vuoi bounce e versioni in ordine': 'You produce or write, and want your bounces and versions in order',
    'Ascolto e basta': 'Just listening',
    'Ti mandano provini da sentire e commentare': 'People send you demos to hear and comment on',
    'I file restano tuoi': 'Your files stay yours',
    'InPlace crea una cartella nel tuo Dropbox e vede solo quella. Basta un account gratuito.': 'InPlace creates one folder in your Dropbox and only sees that one. A free account is enough.',
    'Il tuo Dropbox': 'Your Dropbox',
    'Documenti': 'Documents',
    'Foto': 'Photos',
    'non la vede': 'can’t see it',
    'Carica i tuoi bounce': 'Upload your bounces',
    'Premi “Carica bounce” e scegli i file. Se il nome dice artista, titolo e versione, la scheda si compila da sola.': 'Press “Upload bounces” and pick your files. If the name has artist, title and version, the details fill themselves in.',
    'Le versioni stanno insieme': 'Versions stay together',
    'Ogni brano ha un solo titolo, con sotto V1, V2, V3. Quella attiva è quella che sente chi apre il tuo link.': 'Each track has one title, with V1, V2, V3 under it. The active one is what people hear when they open your link.',
    'Commenta al minuto': 'Time-stamped comments',
    'Mentre ascolti, scrivi cosa cambiare: resta segnato il punto. Toccalo e il brano riparte da lì.': 'Write what to change while you listen: the time is saved with it. Tap it and the track plays from there.',
    'Voce un po’ più alta qui': 'Vocals a bit louder here',
    'Manda un link': 'Send a link',
    'Nel progetto premi ⋯ e “Condividi link d’ascolto”. Chi lo apre ascolta e commenta senza account.': 'In a project press ⋯ and “Share listening link”. Whoever opens it can listen and comment, no account needed.',
    'Il ritornello è perfetto': 'The chorus is perfect',
    'Credits pronti': 'Credits, ready to go',
    'Con la matita segni chi ha scritto, suonato, prodotto e mixato. Poi esporti il PDF per la distribuzione.': 'Use the pencil to add who wrote, played, produced and mixed it. Then export the PDF for your distributor.',
    'Anche senza rete': 'Offline too',
    'Nella pagina di un progetto tocca la freccia nel cerchio: i brani si scaricano e li ascolti offline.': 'On a project’s page tap the arrow in the circle: the tracks download and you can play them offline.',
    'Incolla il link': 'Paste the link',
    'Incolla il link d’ascolto che ti hanno mandato: il progetto resta nei tuoi ascolti, su questo dispositivo.': 'Paste the listening link you were sent: the project stays in your listening links, on this device.',
    'Di’ la tua': 'Have your say',
    'Mentre ascolti tocca il fumetto e scrivi. Chi ti ha mandato il link vede il commento e il punto del brano.': 'Tap the speech bubble while you listen and write. Whoever sent the link sees your comment and the moment it refers to.',
    'Sempre l’ultima versione': 'Always the latest version',
    'Il link non cambia mai: quando il brano viene aggiornato, riaprilo e senti la versione nuova.': 'The link never changes: when a track is updated, open it again and you’ll hear the new version.',
    'Tutorial': 'Tutorial',
    // libreria
    'Progetto': 'Project', 'Autore': 'Writer', 'Condiviso con te': 'Shared with you', 'Condiviso': 'Shared', 'Scaricabile': 'Downloadable', 'Cartella': 'Folder',
    'Qui finiscono i progetti che altri produttori ti condividono: apri il loro link d’ascolto con InPlace.':
      'Projects other producers share with you end up here: open their listening link with InPlace.',
    'Qui finiscono i progetti che altri produttori ti condividono: apri il loro link d’ascolto con InPlace e si aggiungono da soli, oppure incollalo qui sopra.':
      'Projects other producers share with you end up here: open their listening link with InPlace and they’re added automatically, or paste it above.',
    'Aggiungi con un link': 'Add with a link', 'Nessuna cartella. Creane una col +.': 'No folders. Create one with +.',
    'Senza titolo': 'Untitled', 'Fissato': 'Pinned', 'Fissati': 'Pinned',
    'Titolo': 'Title', 'Versione': 'Version', 'Tonalità': 'Key', 'Aggiunto': 'Added', 'Stato': 'Status', 'Artista': 'Artist',
    'Modifica titolo, artista, autori...': 'Edit title, artist, writers...', 'SENZA AUDIO': 'NO AUDIO',
    'Disponibile offline': 'Available offline', 'Scarico per l’offline': 'Downloading for offline', 'Rendi disponibile offline': 'Make available offline',
    'Disponibile offline: tocca per toglierlo': 'Available offline: tap to remove',
    'Numero di versione: scrivi 4 o V4': 'Version number: type 4 or V4', 'Versioni, testo e commenti': 'Versions, lyrics and comments',
    'o trascina qui una cartella di bounce': 'or drop a folder of bounces here',
    'Trascina una cartella di bounce per creare il primo progetto: i file vanno nel tuo Dropbox, in Applicazioni/Bounces Studio.':
      'Drop a folder of bounces to create your first project: the files go to your Dropbox, in Apps/Bounces Studio.',
    'Conferma la cartella': 'Confirm the folder', 'Scegli cartella': 'Choose folder',
    'Il Mac fa leggere a InPlace una cartella solo se la scegli tu: premi il tasto e seleziona': 'Your Mac lets InPlace read a folder only if you choose it: press the button and select',
    'Trascina qui file audio o una cartella per aggiungere brani. Sopra un brano diventa una nuova versione.':
      'Drop audio files or a folder here to add tracks. Dropped on a track, it becomes a new version.',
    // home
    'Buonanotte': 'Good night', 'Buongiorno': 'Good morning', 'Buon pomeriggio': 'Good afternoon', 'Buonasera': 'Good evening',
    'Aggiornati di recente': 'Recently updated', 'I tuoi autori': 'Your writers', 'Aggiunti di recente': 'Recently added',
    'Commenti nuovi': 'New comments', 'Segna come letti': 'Mark as read', 'Ascolta da questo punto': 'Listen from this point',
    'Il punto del brano': 'The point in the track', 'Ascolti dai link': 'Plays from links', 'Ascoltati di recente': 'Recently played',
    'Ascolta un brano per almeno 10 secondi: qui trovi gli ultimi ascoltati e quante volte hai sentito ogni brano.':
      'Listen to a track for at least 10 seconds: here you’ll find what you played last and how many times you played each track.',
    'Tutti i progetti': 'All projects', 'Artista principale': 'Main artist',
    // cerca
    'Cerca nella tua musica': 'Search your music', 'Progetti, brani e autori: scrivi un titolo o un nome.': 'Projects, tracks and writers: type a title or a name.',
    'Controlla l\'ortografia o prova un\'altra parola.': 'Check the spelling or try another word.',
    'Risultato principale': 'Top result', 'Brani': 'Tracks', 'Tutti i brani': 'All tracks',
    // progetto
    'Progetto non trovato': 'Project not found', 'Autore non trovato': 'Writer not found', 'Cartella non trovata': 'Folder not found',
    'Cambia copertina (o trascinaci un\'immagine)': 'Change cover (or drop an image on it)', 'Scegli foto': 'Choose photo',
    'Togli dai fissati': 'Unpin', 'Fissa in alto nella libreria': 'Pin to the top of the library', 'Fissa nella libreria': 'Pin in the library',
    'Aggiungi brani': 'Add tracks', 'Note del progetto': 'Project notes',
    'La tua libreria': 'Your library', 'Salva in InPlace': 'Save to InPlace', 'lo ritrovi qui, senza account': 'you’ll find it here, no account needed', '· lo ritrovi qui, senza account': '· you’ll find it here, no account needed',
    'Nei tuoi ascolti': 'In your listening links', 'Nei tuoi Condivisi': 'In your Shared', 'Aggiungi ai tuoi ascolti': 'Add to your listening links',
    'Aggiungi ai Condivisi': 'Add to Shared', 'Autore · i tuoi brani': 'Writer · your tracks', 'Ascolto condiviso': 'Shared with you',
    'Scarica tutti i brani': 'Download all tracks', 'Privacy e segnalazioni': 'Privacy and reports',
    'Cambia foto': 'Change photo', 'Metti una foto': 'Add a photo', 'Togli foto': 'Remove photo', 'Scrive spesso con': 'Often writes with',
    'Playlist': 'Playlist', 'I tuoi preferiti finiscono qui': 'Your favorites end up here', 'Premi la stella su un brano.': 'Tap the star on a track.',
    'Elimina cartella': 'Delete folder', 'Cartella vuota': 'Empty folder', 'Apri un progetto e dai “Sposta in” dal menu ⋯': 'Open a project and choose “Move to” from the ⋯ menu',
    // pannello del brano
    'Clicca per ascoltare da qui': 'Click to listen from here', 'Versioni': 'Versions', 'Ascolta questa versione': 'Listen to this version',
    'attiva': 'active', 'Rendi attiva': 'Make active', 'Scarica l\'originale': 'Download the original', 'Carica audio': 'Upload audio',
    'Elimina versione': 'Delete version', 'Info': 'Info', 'Stima BPM e tonalità dall\'audio': 'Estimate BPM and key from the audio',
    'Analizza l\'audio': 'Analyze audio', 'Commenti': 'Comments', 'Vai a questo punto': 'Go to this point',
    'Nessun commento. Mentre ascolti, scrivi qui: resta segnato il minuto.': 'No comments yet. Write here while you listen: the time is saved with it.',
    'al minuto': 'at', 'Scrivi un commento': 'Write a comment', 'Credits': 'Credits', 'Esporta i credits in PDF, per la distribuzione': 'Export the credits as a PDF, for distribution',
    'Autori, produttore, musicisti, missaggio e mastering: tocca Aggiungi': 'Writers, producer, musicians, mixing and mastering: tap Add',
    'Testo': 'Lyrics', 'Il testo del brano': 'The lyrics of the track', 'Elimina brano': 'Delete track',
    // ruoli e strumenti (credits)
    'Compositore': 'Composer', 'Paroliere': 'Lyricist', 'Produttore': 'Producer', 'Musicista': 'Musician',
    'Ingegnere di missaggio': 'Mixing engineer', 'Ingegnere di mastering': 'Mastering engineer',
    'Chitarra': 'Guitar', 'Chitarra acustica': 'Acoustic guitar', 'Chitarra elettrica': 'Electric guitar', 'Basso': 'Bass', 'Batteria': 'Drums',
    'Percussioni': 'Percussion', 'Pianoforte': 'Piano', 'Tastiere': 'Keyboards', 'Sintetizzatore': 'Synthesizer', 'Programmazione': 'Programming',
    'Archi': 'Strings', 'Violino': 'Violin', 'Violoncello': 'Cello', 'Fiati': 'Horns', 'Tromba': 'Trumpet', 'Sassofono': 'Saxophone',
    'Cori': 'Backing vocals', 'Voce': 'Vocals',
    'INTERPRETI': 'PERFORMERS', 'SCRITTURA': 'WRITING', 'PRODUZIONE E TECNICA': 'PRODUCTION AND ENGINEERING', 'Nessun credit inserito': 'No credits added',
    // scheda di caricamento e modifica
    'Nuovo brano': 'New track', 'Modifica brano': 'Edit track', 'Nome': 'Name', 'Strumento: chitarra, basso...': 'Instrument: guitar, bass...',
    'Aggiungi persona': 'Add person',
    'Ho compilato solo quello che il nome del file dice di sicuro: il resto scrivilo tu, se ti serve.':
      'I only filled in what the file name says for sure: add the rest yourself, if you need it.',
    'Brano aggiornato': 'Track updated', 'Es. Matteo Milita, Trilussa': 'E.g. Matteo Milita, Trilussa', '. Separali con una virgola.': '. Separate them with a comma.',
    'Di': 'By', 'Aggiungi uno che c\'è già': 'Add an existing one', 'Autori salvati': 'Writers saved', 'Autori tolti': 'Writers removed',
    'Dove lo metto?': 'Where should it go?', 'Nel nome di': 'The name of', 'non c\'è l\'artista.': 'doesn’t include the artist.',
    'Nuovo progetto: nome dell\'artista': 'New project: artist name', 'Oppure in un progetto che c\'è già': 'Or in an existing project',
    'Sistema la copertina': 'Adjust the cover', 'Sistema la foto': 'Adjust the photo', 'Zoom': 'Zoom', 'Usa questa': 'Use this',
    'Trascina per spostarla, usa il cursore (o due dita, o la rotella) per ingrandirla.': 'Drag to move it; use the slider (or two fingers, or the scroll wheel) to zoom in.',
    // player
    'In ascolto': 'Now listening', 'In riproduzione da': 'Playing from', 'In riproduzione': 'Now playing', 'Casuale': 'Shuffle',
    'Riproduzione casuale': 'Shuffle', 'Precedente': 'Previous', 'Successivo': 'Next', 'Ripeti': 'Repeat', 'Ripeti il brano': 'Repeat track',
    'Play / pausa': 'Play / pause', 'Play / pausa (spazio)': 'Play / pause (space)', 'Precedente (Maiusc + ←)': 'Previous (Shift + ←)',
    'Successivo (Maiusc + →)': 'Next (Shift + →)', 'Commenta a questo punto del brano': 'Comment at this point in the track', 'Muto': 'Mute',
    'Commenta': 'Comment', 'Resta segnato il punto in cui sei': 'It’s saved at the point you’re at', 'Apri il brano': 'Open the track',
    // menu del progetto e del brano
    'Copia link d’ascolto': 'Copy listening link', 'Interrompi condivisione': 'Stop sharing', 'Condividi link d’ascolto': 'Share listening link',
    'Blocca il download a chi ascolta': 'Block downloads for listeners', 'Permetti il download a chi ascolta': 'Allow downloads for listeners',
    'Esporta i credits (PDF)': 'Export credits (PDF)', 'Togli da offline': 'Remove from offline', 'Scegli copertina': 'Choose cover',
    'Togli copertina': 'Remove cover', 'Cambia colore': 'Change color', 'Togli dalla cartella': 'Remove from folder', 'Elimina progetto': 'Delete project',
    'Carica l’audio': 'Upload the audio', 'Togli dai Preferiti': 'Remove from Favorites', 'Aggiungi ai Preferiti': 'Add to Favorites',
    'Nuova versione...': 'New version...', 'Vai al progetto': 'Go to project', 'Scarica il file': 'Download the file',
    // finestre
    'Chi lo apre ascolta tutti i brani di questo autore, da tutti i progetti, con l’artista per cui è ognuno: senza account e senza poterli modificare. Il link resta sempre lo stesso: i brani nuovi col suo nome nel titolo e le versioni nuove arrivano da soli. Lo spegni dal menu ⋯ → Interrompi condivisione.':
      'Whoever opens it can listen to all of this writer’s tracks, from every project, with the artist each one is for: no account needed, and no way to edit them. The link always stays the same: new tracks with their name in the title and new versions show up automatically. You can turn it off from the ⋯ menu → Stop sharing.',
    'Chi lo apre ascolta i brani di questo progetto, senza account e senza poterli modificare. Il link resta sempre lo stesso: quando carichi una versione nuova o aggiungi brani, chi lo riapre sente gli aggiornamenti. Lo spegni dal menu ⋯ → Interrompi condivisione.':
      'Whoever opens it can listen to the tracks in this project, with no account and no way to edit them. The link always stays the same: when you upload a new version or add tracks, anyone who opens it again hears the updates. You can turn it off from the ⋯ menu → Stop sharing.',
    'Copia link': 'Copy link',
    'Tocca Salva e scegli “Salva in File” (o AirDrop, WhatsApp...).': 'Tap Save and choose “Save to Files” (or AirDrop, WhatsApp...).',
    // impostazioni
    'Lingua': 'Language', 'Download per l\'offline': 'Offline downloads', 'Leggera': 'Light', 'Originale': 'Original',
    'Leggera: MP3 a 320 kbps, circa 7 MB a brano invece di 30. La fa il dispositivo scaricando il brano e resta solo qui: su Dropbox non si aggiunge niente.':
      'Light: 320 kbps MP3, about 7 MB per track instead of 30. Your device makes it while downloading the track and it stays only here: nothing is added to Dropbox.',
    'Brano che c\'è già': 'Track that already exists', 'Nuova versione': 'New version', 'Brano a parte': 'Separate track',
    'Nuova versione: le versioni di un brano stanno sotto un solo titolo e un file con lo stesso titolo si aggiunge a quelle. Brano a parte: ogni versione è una riga a sé nelle liste, anche per i brani che hai già, e un file con lo stesso titolo fa un’altra riga, distinta dal numero di V. Cambia solo come li vedi su questo dispositivo: su Dropbox resta tutto com’è. Trascinare un file sopra un brano fa sempre una nuova versione.':
      'New version: a track’s versions sit under one title, and a file with the same title is added to them. Separate track: every version is its own row in your lists, including tracks you already have, and a file with the same title makes another row, told apart by its V number. This only changes how you see them on this device: nothing changes on Dropbox. Dropping a file on a track always makes a new version.',
    'Calcolo lo spazio…': 'Checking space…', 'Spazio non disponibile': 'Space not available',
    'Sul dispositivo': 'On this device', 'Niente offline': 'Nothing offline', 'Togli tutti i download': 'Remove all downloads',
    'Colore': 'Color', 'Del tema': 'Theme’s', 'Bianco': 'White', 'Giallo': 'Yellow', 'Lilla': 'Lilac', 'Azzurro': 'Light blue', 'Rosa': 'Pink',
    'Rosso': 'Red', 'Blu': 'Blue', 'Turchese': 'Turquoise', 'Adattivo': 'Adaptive',
    'Adattivo: prende il colore della copertina del progetto che apri o di quello che suoni': 'Adaptive: takes the color of the cover of the project you open or of what you’re playing',
    'Adattivo: bianco; prende il colore della copertina del progetto che apri o del brano che suoni (l’ultimo cerchio). Vale per questo dispositivo.':
      'Adaptive: white; it takes the color of the cover of the project you open or of the track you’re playing (the last circle). Applies to this device.',
    'Il colore di tasti, brano in ascolto e waveform. L’ultimo cerchio è Adattivo: prende il colore della copertina del progetto che apri o di quello che suoni. Vale per questo dispositivo.':
      'The color of buttons, the playing track and waveforms. The last circle is Adaptive: it takes the color of the cover of the project you open or of what you’re playing. Applies to this device.',
    'Tema': 'Theme', 'Carica tema…': 'Load theme…',
    'Un file .inplace-tema cambia colori, font e disposizione dell\'app. Vale per questo dispositivo; Originale torna all\'aspetto di InPlace.':
      'An .inplace-tema file changes the app’s colors, fonts and layout. Applies to this device; Original goes back to the InPlace look.',
    'Dropbox': 'Dropbox', 'Supporto, privacy e licenze': 'Support, privacy and licenses', 'Supporto': 'Support', 'Privacy': 'Privacy',
    'Licenze open source': 'Open source licenses',
    // commenti di chi ascolta
    'Cancella il tuo commento': 'Delete your comment', 'Segnala o nascondi': 'Report or hide', 'Segnala': 'Report',
    'Ancora nessun commento su questo brano.': 'No comments on this track yet.', 'Nome o soprannome': 'Name or nickname',
    'Segnalazione commento': 'Comment report',
    // avvisi
    'Senza rete: qui non c’è niente di scaricato': 'Offline: nothing here is downloaded', 'Nessun brano con l’audio qui': 'No tracks with audio here',
    'Questo brano non ha ancora l’audio': 'This track has no audio yet', 'Senza rete: questo brano non è scaricato sul dispositivo': 'Offline: this track isn’t downloaded to this device',
    'Non riesco a riprodurre questo file': 'Can’t play this file', 'Tolto dai Preferiti': 'Removed from Favorites', 'Aggiunto ai Preferiti': 'Added to Favorites',
    'Nessun brano con l’audio da condividere': 'No tracks with audio to share', 'Preparo il link d’ascolto': 'Preparing the listening link',
    'Nessun file audio (wav, aiff, mp3, m4a, flac)': 'No audio files (wav, aiff, mp3, m4a, flac)', 'Nessun file audio': 'No audio files',
    'PDF dei credits scaricato': 'Credits PDF downloaded', 'Non è un file audio': 'Not an audio file', 'Audio caricato': 'Audio uploaded',
    'Nuova versione caricata': 'New version uploaded', 'Scegli un’immagine (jpg, png, webp)': 'Choose an image (jpg, png, webp)',
    'Non riesco ad aprire questa immagine': 'Can’t open this image', 'Foto salvata': 'Photo saved', 'Foto tolta': 'Photo removed',
    'Questa versione dell’app non riesce a salvare i file: aggiornala o usa InPlace dal browser': 'This version of the app can’t save files: update it or use InPlace in the browser',
    'Questo telefono non riesce a salvare i file da qui': 'This phone can’t save files from here', 'Non riesco a scaricare': 'Can’t download',
    'Brano pronto': 'Track ready', 'Inediti non risponde: avvialo sul Mac': 'Inediti isn’t responding: start it on the Mac',
    'Da Inediti è già tutto qui': 'Everything from Inediti is already here', 'Importo da Inediti': 'Importing from Inediti',
    'Chi ha il link ora può scaricare i brani': 'Anyone with the link can now download the tracks', 'Dal link non si scarica più': 'Downloads from the link are now off',
    'Brani in ordine alfabetico': 'Tracks in alphabetical order', 'Condivisione interrotta': 'Sharing stopped', 'Link copiato': 'Link copied',
    'Selezionalo e copialo a mano (Cmd+C)': 'Select it and copy it manually (Cmd+C)', 'Lo scarico appena torna la rete': 'I’ll download it when you’re back online',
    'Scarico sul dispositivo: lo senti anche senza rete': 'Downloading to this device: you can listen offline too', 'Tolto da offline': 'Removed from offline',
    'Trascina i progetti dalla maniglia a destra': 'Drag projects by the handle on the right', 'Nessun brano nel progetto': 'No tracks in this project',
    'Spostato': 'Moved', 'Tolto dalla cartella': 'Removed from folder', 'Analizzo...': 'Analyzing...', 'Non sono riuscito a stimarli': 'Couldn’t estimate them',
    'Analisi non riuscita': 'Analysis failed', 'Questo non sembra un link d’ascolto di InPlace': 'This doesn’t look like an InPlace listening link',
    'Non è un file tema di InPlace': 'Not an InPlace theme file', 'Testo e superficie del tema hanno poco contrasto: non si leggerebbe': 'The theme’s text and background have too little contrast: it wouldn’t be readable',
    'Il CSS del tema è troppo lungo': 'The theme’s CSS is too long', 'File troppo grande per un tema (massimo 3 MB)': 'File too large for a theme (3 MB max)',
    'Il file non si legge: non è un tema di InPlace': 'Can’t read the file: it’s not an InPlace theme', 'Download tolti': 'Downloads removed',
    'Di nuovo online': 'Back online', 'Collega Dropbox per caricare i bounce in InPlace': 'Connect Dropbox to upload bounces to InPlace',
    'Tolto dai tuoi ascolti': 'Removed from your listening links', 'Tolto da Condivisi': 'Removed from Shared', 'Salvato nei tuoi ascolti': 'Saved to your listening links',
    'Aggiunto ai tuoi Condivisi': 'Added to your Shared', '1 link d’ascolto spostato nei Condivisi': '1 listening link moved to Shared',
    'Aggiornato: ci sono novità in questo progetto': 'Updated: there’s something new in this project', 'Dropbox collegato': 'Dropbox connected',
    'Senza rete: suonano i brani scaricati': 'Offline: downloaded tracks will play', 'Nuovo commento': 'New comment',
    'Su questo brano i commenti non sono ancora attivi: chiedi a chi ti ha mandato il link di riaprire InPlace': 'Comments aren’t active on this track yet: ask whoever sent you the link to reopen InPlace',
    'Non sono riuscito a cancellarlo': 'Couldn’t delete it', 'Commento inviato': 'Comment sent', 'Troppi commenti di fila: riprova tra un po’': 'Too many comments in a row: try again in a bit',
    'Commento non inviato: controlla la connessione': 'Comment not sent: check your connection',
    'Accetto le regole dei commenti: niente insulti, odio, minacce o contenuti offensivi. Chi non le rispetta viene bloccato.': 'I accept the comment rules: no insults, hate, threats or offensive content. Anyone who breaks them gets blocked.',
    'Regole': 'Rules', 'Per commentare accetta le regole dei commenti': 'To comment, accept the comment rules',
    'Il commento contiene parole non ammesse: riscrivilo': 'Your comment contains words that aren’t allowed: please rewrite it', 'Spazio finito sul dispositivo': 'No space left on this device',
    'Collegamento a Dropbox annullato': 'Dropbox connection canceled', 'Collegamento a Dropbox non riuscito': 'Couldn’t connect to Dropbox',
    'Non sei collegato a Dropbox': 'You’re not connected to Dropbox', 'Accesso a Dropbox scaduto: ricollegalo': 'Dropbox access expired: connect it again',
    'Senza rete: collegati una volta per avere la libreria anche offline': 'Offline: connect once to have your library offline too',
    'Non riesco a salvare su Dropbox: riprova': 'Can’t save to Dropbox: try again', 'Non trovato': 'Not found', 'È l\'unica versione: elimina il brano': 'It’s the only version: delete the track',
    'Commento vuoto': 'Empty comment', 'Da smistare': 'Unsorted', 'rete lenta': 'slow connection',
    // conferme
    'Uscire dalla modalità ascolto? I link salvati su questo dispositivo spariscono.': 'Leave listening mode? The links saved on this device will disappear.',
    'Chi ha il link potrà scaricare i WAV originali e girarli ad altri: interrompere la condivisione non toglie le copie già scaricate.\n\nFallo solo per brani tuoi, o se l’artista o l’etichetta sono d’accordo. Permetti il download?':
      'Anyone with the link will be able to download the original WAVs and pass them on: stopping sharing doesn’t remove copies already downloaded.\n\nOnly do this for your own tracks, or if the artist or label agrees. Allow downloads?',
    'Interrompere la condivisione? Il link d’ascolto smette di funzionare per tutti quelli a cui l’hai mandato.': 'Stop sharing? The listening link will stop working for everyone you sent it to.',
    'Togliere i brani da questo dispositivo? Restano su Dropbox: senza rete però non si sentono più.': 'Remove the tracks from this device? They stay on Dropbox, but you won’t be able to play them offline.',
    'Scollegare Dropbox? I tuoi file restano su Dropbox. Da questo dispositivo si tolgono i brani scaricati e la copia della libreria.': 'Disconnect Dropbox? Your files stay on Dropbox. Downloaded tracks and the library copy are removed from this device.',
    'Le ultime modifiche non sono ancora salvate su Dropbox. Scollegando adesso si perdono: continuo?': 'Your latest changes aren’t saved to Dropbox yet. Disconnecting now will lose them: continue?',
    'Il link non è ancora spento del tutto: riprovo da solo, tieni aperta l’app con la rete': 'The link isn’t fully off yet: InPlace will keep trying, leave the app open and online',
    'Interrompere la condivisione? Il link d’ascolto dell’autore smette di funzionare per chi ce l’ha.': 'Stop sharing? The writer’s listening link will stop working for anyone who has it.',
    'Eliminare la cartella? I progetti dentro restano nella libreria.': 'Delete the folder? The projects inside stay in your library.',
    'Togliere tutti i brani scaricati da questo dispositivo? Restano su Dropbox.': 'Remove all downloaded tracks from this device? They stay on Dropbox.',
  }))

  // --- frasi con dentro numeri o nomi ---
  const P = [
    [/^(\d+) bran[oi]$/, (_, n) => pl(n, 'track', 'tracks')],
    [/^(\d+) brani nuovi$/, (_, n) => `${n} new tracks`],
    [/^Carica (\d+) brani$/, (_, n) => `Upload ${n} tracks`],
    [/^(\d+) progett[io]$/, (_, n) => pl(n, 'project', 'projects')],
    [/^(\d+) ascolt[io]$/, (_, n) => pl(n, 'play', 'plays')],
    [/^(\d+) comment[io]$/, (_, n) => pl(n, 'comment', 'comments')],
    [/^(\d+) commenti nuovi$/, (_, n) => `${n} new comments`],
    [/^(\d+) version[ei]$/, (_, n) => pl(n, 'version', 'versions')],
    [/^(\d+) comm\.$/, (_, n) => `${n} comm.`],
    [/^(\d+) dal link$/, (_, n) => `${n} from links`],
    [/^(\d+) senza audio$/, (_, n) => `${n} without audio`],
    [/^(\d+) bran[oi] in (\d+) progett[io]$/, (_, a, b) => `${pl(a, 'track', 'tracks')} in ${pl(b, 'project', 'projects')}`],
    [/^(\d+) bran[oi] offline$/, (_, n) => `${pl(n, 'track', 'tracks')} offline`],
    [/^([\d.]+) MB usati$/, (_, n) => `${n} MB used`],
    [/^([\d.,]+ [MGT]B) usati su ([\d.,]+ [MGT]B) · ([\d.,]+ [MGT]B) liberi$/, (_, a, b, c) => `${a} used of ${b} · ${c} free`],
    [/^InPlace occupa ([\d.,]+ [MGT]B)$/, (_, a) => `InPlace uses ${a}`],
    [/^oggi$/, () => 'today'], [/^ieri$/, () => 'yesterday'],
    [/^(\d+) giorni fa$/, (_, n) => `${n} days ago`],
    [/^(\d+) sett\. fa$/, (_, n) => +n === 1 ? '1 week ago' : `${n} weeks ago`],
    [/^In media fino a$/, () => 'On average up to'],
    [/^Scarico per l’offline: (\d+) di (\d+)$/, (_, a, b) => `Downloading for offline: ${a} of ${b}`],
    [/^su (.+)$/, (_, x) => `on ${x}`],
    [/^Blocca (.+)$/, (_, x) => `Block ${x}`],
    [/^Commento a (\d[\d:]*)$/, (_, x) => `Comment at ${x}`],
    [/^Nascondi i commenti di (.+)$/, (_, x) => `Hide comments from ${x}`],
    [/^Non vedi più i commenti di (.+)$/, (_, x) => `You no longer see comments from ${x}`],
    [/^Questi (\d+) brani non hanno l'artista nel nome:$/, (_, n) => `These ${n} tracks don’t have the artist in their name:`],
    [/^e altri (\d+)$/, (_, n) => `and ${n} more`],
    [/^Preparo (.+?) \((\d+) di (\d+)\)$/, (_, x, a, b) => `Preparing ${x} (${a} of ${b})`],
    [/^Scarico (.+?) \((\d+) di (\d+)\)$/, (_, x, a, b) => `Downloading ${x} (${a} of ${b})`],
    [/^Preparo (.+)$/, (_, x) => `Preparing ${x}`],
    [/^Scarico (.+)$/, (_, x) => `Downloading ${x}`],
    [/^Brano caricato in (.+)$/, (_, x) => `Track uploaded to ${x}`],
    [/^(\d+) brani caricati in (.+)$/, (_, n, x) => `${n} tracks uploaded to ${x}`],
    [/^Importati (\d+) progetti da Inediti$/, (_, n) => `Imported ${n} projects from Inediti`],
    [/^(\d+) link d’ascolto spostati nei Condivisi$/, (_, n) => `${n} listening links moved to Shared`],
    [/^Nuovo commento di (.+) su (.+)$/, (_, a, b) => `New comment from ${a} on ${b}`],
    [/^(\d+) commenti nuovi di (.+) su (.+)$/, (_, n, a, b) => `${n} new comments from ${a} on ${b}`],
    [/^Tema “(.+)” attivo$/, (_, x) => `Theme “${x}” on`],
    [/^Nessun risultato per “(.*)”$/, (_, x) => `No results for “${x}”`],
    [/^Collegato come (.+)\. I file restano nel tuo Dropbox, in Applicazioni\/Bounces Studio\.$/, (_, x) => `Connected as ${x}. Your files stay in your Dropbox, in Apps/Bounces Studio.`],
    [/^Collegato\. I file restano nel tuo Dropbox, in Applicazioni\/Bounces Studio\.$/, () => 'Connected. Your files stay in your Dropbox, in Apps/Bounces Studio.'],
    [/^(.*)\. Chi ti ha mandato il link lo vede nel brano, a questo punto preciso\.$/s, (_, x) => `${x}. Whoever sent you the link will see it on the track, at this exact point.`],
    [/^Nome e commento si salvano sul server di InPlace \(Cloudflare, UE\) finché il link è attivo, al massimo 12 mesi\. Puoi cancellarli da qui o scrivendo a (\S+)\.$/,
      (_, x) => `Your name and comment are stored on the InPlace server (Cloudflare, EU) while the link is active, for up to 12 months. You can delete them here or by writing to ${x}.`],
    [/^Brani inediti condivisi con InPlace\. (Puoi scaricarli per te|Sono qui per l’ascolto): non girare il link e non diffonderli senza il permesso dell’autore\. Chi te li ha mandati vede quante volte vengono ascoltati, in forma anonima\.$/,
      (_, x) => `Unreleased tracks shared with InPlace. ${x === 'Puoi scaricarli per te' ? 'You can download them for yourself' : 'They’re here for listening only'}: don’t forward the link or share them without the writer’s permission. Whoever sent them can see how many times they’re played, anonymously.`],
    [/^Porto su InPlace (\d+) progetti da Inediti\? L'audio che c'è va nel tuo Dropbox\.$/, (_, n) => `Bring ${n} projects from Inediti into InPlace? Their audio goes to your Dropbox.`],
    [/^Eliminare “(.+)” con tutti i brani\? Non si può annullare\.$/s, (_, x) => `Delete “${x}” and all its tracks? This can’t be undone.`],
    [/^Eliminare “(.+)” con tutte le versioni\? Non si può annullare\.$/s, (_, x) => `Delete “${x}” and all its versions? This can’t be undone.`],
    [/^Eliminare la versione (.+?) e i suoi commenti\? Non si può annullare\.$/, (_, x) => `Delete version ${x} and its comments? This can’t be undone.`],
    [/^Eliminare la versione (.+)\? Non si può annullare\.$/, (_, x) => `Delete version ${x}? This can’t be undone.`],
    [/^Bloccare (.+)\? Spariscono tutti i suoi commenti e quelli nuovi col suo nome non arrivano più\.$/s,
      (_, x) => `Block ${x}? All their comments disappear and new ones under their name won’t come through anymore.`],
  ]

  function pezzo(s) {
    if (D.has(s)) return D.get(s)
    for (const [re, f] of P) { const m = s.match(re); if (m) return f(...m) }
    return null
  }
  // testi composti: "2026 • 5 brani, 18 min", "Cartella · 3 progetti", "V2 · MIX · 3 versioni"
  const SEP = /(\s*[·•]\s*|,\s+)/
  function traduci(s) {
    if (!en || !s) return s
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)
    let c = m[2]
    if (!c) return s
    let r = pezzo(c)
    // a capo e rientri dentro i template dell'app contano come uno spazio
    if (r == null && /\n/.test(c) && !/\n\n/.test(c)) { c = c.replace(/\s*\n\s*/g, ' '); r = pezzo(c) }
    if (r == null && SEP.test(c)) {
      let cambiato = false
      const parti = c.split(SEP).map((p, i) => { if (i % 2 || !p) return p; const t = pezzo(p); if (t == null) return p; cambiato = true; return t })
      if (cambiato) r = parti.join('')
    }
    return r == null ? s : m[1] + r + m[3]
  }

  // --- sullo schermo ---
  // mai tradotti: i commenti, i testi scritti, il codice
  const SALTA = 'script, style, textarea, .h-testo, .commento p, .co-riga p, [data-no-lingua]'
  const ATTR = ['title', 'placeholder', 'aria-label']
  // il testo italiano di ogni scritta tradotta, per tornare all'italiano senza ricaricare
  const originali = new WeakMap(), attrOriginali = new WeakMap()
  const metti = (x, t) => { if (t !== x.data) { originali.set(x, x.data); x.data = t } }
  function nodo(n) {
    if (!en) return
    if (n.nodeType === 3) {
      const p = n.parentElement
      if (!p || p.closest(SALTA)) return
      metti(n, traduci(n.data))
    } else if (n.nodeType === 1) {
      if (n.closest(SALTA)) { if (n.matches('textarea')) attributi(n); return }
      attributi(n)
      const w = document.createTreeWalker(n, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        // dei campi di testo si traduce il suggerimento (placeholder), mai quello che c'è scritto
        acceptNode: x => x.nodeType === 1 && x.matches(SALTA) ? (x.matches('textarea') && attributi(x), NodeFilter.FILTER_REJECT) : NodeFilter.FILTER_ACCEPT })
      let x
      while ((x = w.nextNode())) {
        if (x.nodeType === 3) metti(x, traduci(x.data))
        else attributi(x)
      }
    }
  }
  function attributi(el) {
    if (!en) return
    for (const a of ATTR) { const v = el.getAttribute(a); if (v) { const t = traduci(v); if (t !== v) { const o = attrOriginali.get(el) || {}; o[a] = v; attrOriginali.set(el, o); el.setAttribute(a, t) } } }
    // strumenti proposti nei credits: si scrivono nella lingua di chi li sceglie
    if (el.tagName === 'OPTION' && el.parentElement?.id === 'sc-strumenti') { const v = el.value, t = traduci(v); if (t !== v) el.value = t }
  }
  let osserva = null
  function parti() {
    nodo(document.documentElement)
    if (osserva) return
    osserva = new MutationObserver(ms => {
        if (!en) return
        for (const m of ms) {
          if (m.type === 'childList') m.addedNodes.forEach(nodo)
          else if (m.type === 'characterData') nodo(m.target)
          else if (m.type === 'attributes') attributi(m.target)
        }
      })
    osserva.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR })
  }
  // di nuovo in italiano: si rimettono i testi originali
  function torna() {
    const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
    for (let x; (x = w.nextNode());) {
      if (x.nodeType === 3) { if (originali.has(x)) { const o = originali.get(x); originali.delete(x); x.data = o } }
      else { const o = attrOriginali.get(x); if (o) { attrOriginali.delete(x); for (const a in o) x.setAttribute(a, o[a]) } }
    }
  }
  if (en) parti()
  const conferma = window.confirm.bind(window)
  window.confirm = m => conferma(traduci(String(m)))

  // --- scelta della lingua: bottoni con data-lingua (prima schermata, Impostazioni, I tuoi ascolti, pagina di un link) ---
  function imposta(l) {
    if (l === lingua) return
    scrivi(CHIAVE, l)
    // cambia sul posto, senza ricaricare (15/12 notte, Matteo: "leggeri glitch" col ricaricamento): i testi si sostituiscono,
    // l'app ridisegna la pagina (date, numeri) e i tasti della scelta passano all'altra lingua
    lingua = l; en = l === 'en'
    document.documentElement.lang = l
    if (en) parti(); else torna()
    document.querySelectorAll('[data-lingua]').forEach(b => b.classList.toggle('on', b.dataset.lingua === l))
    nativa()
    window.dispatchEvent(new Event('lingua'))
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-lingua]')
    if (!b) return
    e.preventDefault(); e.stopPropagation()
    imposta(b.dataset.lingua)
  }, true)
  // la parte nativa dell'app iOS (schermata senza rete, finestre di conferma) usa la stessa lingua
  const nativa = () => { try { window.webkit?.messageHandlers?.inplace?.postMessage({ tipo: 'lingua', lingua }) } catch {} }
  nativa()

  const scelta = () => `<div class="imp-scelta" data-no-lingua><button data-lingua="en" class="${en ? 'on' : ''}">English</button><button data-lingua="it" class="${en ? '' : 'on'}">Italiano</button></div>`
  return { get lingua() { return lingua }, get en() { return en }, t: traduci, get locale() { return en ? 'en-US' : 'it-IT' }, scelta }
})()
const tr = Lingua.t
