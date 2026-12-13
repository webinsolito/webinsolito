# WebInsolito — sorgenti di produzione

`current/` contiene i 95 file della produzione cumulativa HEIC e PDF avanzati, `previous/` i 95 file della precedente produzione con 30 test. Archivi sorgente in `backups/` verificati tramite estrazione e SHA-256. Per compilare: entrare nella cartella della versione, eseguire `npm install --no-audit --no-fund` e `npm run build`; output `public/`. Richiede accesso ai pacchetti npm durante la compilazione. La produzione corrente impone 34 test Chromium superati. Ramo main e altre applicazioni invariati.

Produzione: https://webinsolito.vercel.app/
