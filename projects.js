/**
 * Elenco dei progetti statici dell'archivio.
 *
 * Per aggiungere un nuovo progetto a mano:
 * 1. Copia il file HTML dentro la cartella "projects/".
 * 2. Aggiungi una nuova voce all'array window.INITIAL_PROJECTS qui sotto.
 *
 * Puoi anche aggiungere progetti direttamente dall'interfaccia con il pulsante
 * "Nuovo progetto" (vengono salvati nel browser) ed esportare il file aggiornato
 * dalla sezione "Aggiungere file HTML a mano" in fondo alla pagina.
 */
window.INITIAL_PROJECTS = [
  {
    id: 'stillness-pomodoro',
    title: 'Stillness',
    description:
      'Timer Pomodoro con fasi di concentrazione e pause, lista attività della sessione, suono di fine ciclo e impostazioni salvate.',
    href: 'projects/calm_pomodoro_timer.html',
    category: 'Produttività',
    accent: '#2D5A43',
    preview: 'pomodoro',
    createdAt: '2026-12-20'
  }

  /* Esempio:
  ,{
    id: 'mio-progetto',
    title: 'Calcolatrice',
    description: 'Calcolatrice essenziale da scrivania con cronologia.',
    href: 'projects/calcolatrice.html',
    category: 'Utility',
    accent: '#1F5F8B',
    createdAt: '2026-12-21'
  }
  */
];
