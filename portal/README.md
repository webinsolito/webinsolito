# WebInsolito — sorgenti di produzione

`current/` contiene i 95 file della produzione Studio documenti con 30 test Chromium superati; `previous/` i 95 file della produzione immediatamente precedente con 25 test. Gli archivi in `backups/` sono verificati tramite estrazione e confronto SHA-256. Per compilare: entrare nella cartella della versione, eseguire `npm install --no-audit --no-fund` e `npm run build`; output `public/`. Richiede accesso ai pacchetti npm durante la compilazione. Ramo main e altre applicazioni invariati.

Produzione: https://webinsolito.vercel.app/
