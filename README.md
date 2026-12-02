# Isole casuali

Un generatore di isole che funziona tutto nel browser. Un ubriaco cammina a caso:
dove passa più spesso nasce una montagna, dove non passa mai resta il mare. Poi
l'acqua scava laghi e fiumi, nascono le città e le strade le collegano con la
minima fatica.

![Anteprima del generatore](anteprima.png)

*A random-walk island generator that runs entirely in the browser: walk density
becomes elevation, then lakes, rivers, towns and least-effort roads. The
interface is in Italian.*

## Come nasce un'isola

1. **Passeggiata.** Da mille a qualche milione di passi lunghi 1, ognuno in una
   delle *d* direzioni equispaziate sul cerchio (oppure in qualunque direzione).
2. **Densità.** Si conta quanto tempo la passeggiata passa in ogni pixel di una
   griglia quadrata attorno alla traiettoria.
3. **Rilievo.** La densità, lisciata a sei scale diverse e compressa con una
   radice, diventa la quota. Sopra il livello del mare la quota cresce come il
   quadrato, così le pianure costiere vengono piatte e le montagne ripide.
4. **Coste.** Un rumore frattale vicino al livello del mare rende la costa
   frastagliata (dimensione frattale circa 2 − H); un secondo rumore, più debole,
   aggiunge piccole valli su tutta la terra.
5. **Acqua.** L'algoritmo *priority-flood* trova le conche; ogni pixel versa
   l'acqua nel vicino più in basso. Un fiume nasce solo dove l'area drenata supera
   una soglia *e* si è sopra una quota minima (in collina o in montagna, mai in
   pianura), poi scende senza interruzioni fino al mare. Una conca diventa un lago
   solo se un fiume ci entra; l'acqua esce dal punto di sfioro, quindi ogni lago ha
   anche un emissario.
6. **Città.** Ogni pixel riceve un punteggio: spazio in piano, quota bassa ma non
   troppo, acqua vicina (dolce meglio del mare). Le città si scelgono dal punteggio
   più alto, a distanza minima l'una dall'altra.
7. **Strade.** Il costo di un tratto è il tempo per percorrerlo a piedi secondo la
   funzione di Tobler, con ponti e traghetti più cari. Dijkstra trova i cammini di
   minimo sforzo; uno *spanner* goloso costruisce una strada solo se senza di essa
   il viaggio sarebbe più lungo di *t* volte il percorso diretto.

## Impostazioni

| Impostazione | Che cosa cambia |
|---|---|
| Seme | Lo stesso seme con le stesse impostazioni dà sempre la stessa isola. |
| Passi | Con pochi passi si vedono i segmenti; con molti l'isola diventa più compatta. |
| Direzioni | 4 dà un reticolo (paesaggi "a scacchiera"); con molti passi tutte si somigliano. |
| Mare attorno | Margine tra la traiettoria e il bordo della mappa. |
| Risoluzione | Da 512 a 2048 pixel per lato (1536 all'inizio). A 2048 un'isola richiede qualche secondo. |
| Livello del mare | Più alto: isole più piccole e frammentate. |
| Coste frastagliate, regolarità (H) | Ampiezza e carattere del rumore frattale sulla costa. |
| Piccole valli | Micro-rilievo che rende i fiumi meno rettilinei. |
| Cima più alta, larghezza della mappa | Scala verticale e orizzontale: insieme decidono quanto sono ripidi i pendii. |
| Bacino minimo di un fiume | Area drenata oltre la quale nasce un fiume. |
| Quota minima delle sorgenti | Sotto questa quota non nasce nessun fiume. |
| Città al massimo, distanza minima, esigenza | Quante città, quanto distanti, quanto deve essere buono un posto. |
| Allungamento massimo dei viaggi | Il fattore *t* della rete; la spunta "albero minimo" tiene solo le strade indispensabili. |

Per ingrandire una zona basta trascinare un riquadro sulla mappa (fino a 12 volte;
si può ingrandire di nuovo dentro la zona scelta). La scala grafica si aggiorna;
doppio clic, Esc o il pulsante "Vista intera" riportano alla mappa completa. Per
vedere più dettagli negli ingrandimenti conviene generare l'isola a 2048 pixel.

Le impostazioni diverse da quelle iniziali finiscono nell'indirizzo della pagina
(per esempio `#seme=42&passi=10000&direzioni=4`): "Copia link" permette di
condividere esattamente la stessa isola. "Scarica PNG" salva la vista corrente (intera o
ingrandita) con scala e cartiglio. Il disegno usa almeno tanti pixel quanti ne mostra lo schermo (anche
sugli schermi retina), quindi strade, città e scritte restano nitide.

## Provarlo sul proprio computer

La pagina usa un *web worker* in modulo JavaScript, che i browser non avviano
aprendo `index.html` come file. Serve un piccolo server locale, per esempio:

```bash
cd isole-casuali
python3 -m http.server 8000
```

e poi aprire <http://localhost:8000>.

## Pubblicarlo con GitHub Pages

1. Crea un repository e carica il contenuto di questa cartella (con `index.html`
   nella radice).
2. In *Settings → Pages* scegli *Deploy from a branch*, ramo `main`, cartella
   `/ (root)`.
3. Dopo qualche minuto il sito è su `https://<utente>.github.io/<repository>/`.

Non c'è niente da compilare né da installare.

## File

```
index.html        la pagina
style.css         lo stile
js/isola.js       il generatore: passeggiata, rilievo, coste, acqua, città, strade
js/disegno.js     colori, ombre, strade, città, scala e cartiglio
js/worker.js      esegue il generatore fuori dal thread della pagina
js/app.js         impostazioni, link condivisibili, download
anteprima.png     immagine per questo README
```

Nessuna dipendenza esterna, a parte i caratteri Alegreya e Alegreya Sans caricati
da Google Fonts (senza connessione la pagina usa caratteri di sistema).

## Riferimenti

- R. Barnes, C. Lehman, D. Mulla (2014), *Priority-flood: an optimal
  depression-filling and watershed-labeling algorithm*.
- J. F. O'Callaghan, D. M. Mark (1984), *The extraction of drainage networks from
  digital elevation data* (metodo D8).
- W. Tobler (1993), *Three presentations on geographical analysis and modeling*
  (funzione della velocità a piedi).
- I. Althöfer, G. Das, D. Dobkin, D. Joseph, J. Soares (1993), *On sparse spanners
  of weighted graphs*.
- B. Mandelbrot (1967), *How long is the coast of Britain?*
