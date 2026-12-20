# Progetti

Archivio statico dei miei progetti HTML con lista preferiti salvata nel browser e apertura diretta dei file.

## Struttura

- `index.html`: pagina principale con la lista `Preferiti` e il catalogo `Tutti i progetti`.
- `projects.js`: elenco statico dei progetti inclusi nel sito.
- `styles.css`: stili e layout responsive.
- `app.js`: logica per preferiti, ricerca, filtri categoria, aggiunta/modifica/eliminazione di progetti locali ed esportazione di `projects.js`.
- `projects/`: cartella che contiene i file HTML dei singoli progetti (attualmente `calm_pomodoro_timer.html`).

## Come aggiungere un nuovo progetto

1. Copia il file `.html` nella cartella `projects/`.
2. Aggiungi una voce in `projects.js` con `id`, `title`, `description`, `href` (esempio: `projects/nome.html`), `category` e `accent`.
3. Oppure usa il pulsante **Nuovo progetto** nel sito (salva in `localStorage`) e poi esporta il file aggiornato con **Scarica projects.js** o **Copia projects.js** dalla sezione *Aggiungere file HTML a mano*.

## Hosting gratuito

Il sito è composto solo da file statici: funziona direttamente su GitHub Pages (branch `main`, cartella `/ (root)`).
