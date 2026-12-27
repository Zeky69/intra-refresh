// L'invitation à se connecter : en grand (« big »), en une ligne (« small ») ou rien (« »). Lu par la fenêtre et par la pastille de l'icône.
const PAUSE = 3 * 24 * 36e5; // « Continuer sans compte » : la grande invitation revient trois jours plus tard

export function joinState(account, later = 0, now = Date.now()) {
  if (account?.token) return "";
  // Connexion expirée : l'onglet Compte s'ouvre déjà dessus.
  return account?.expired || now - later < PAUSE ? "small" : "big";
}
