# WebInsolito — sorgenti di produzione

`current/` contiene i 95 file della produzione Studio documenti del 13/12/2026. `previous/` contiene gli 86 file della produzione Laboratorio digitale precedente. Gli archivi in `backups/` sono stati estratti e verificati confrontando SHA-256 dei file. Per compilare: entrare nella cartella della versione, eseguire `npm install --no-audit --no-fund` e `npm run build`; output `public/`. Richiede accesso ai pacchetti npm durante la compilazione. La versione corrente usa test Chromium e blocco di pubblicazione se uno dei 12 controlli non passa. Nessuna modifica al ramo main o alle altre applicazioni.

Produzione: https://webinsolito.vercel.app/
