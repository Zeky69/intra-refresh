// Réglages par défaut : un seul endroit pour les pages de l'intra, le popup et le background.
globalThis.I42_DEFAULTS = {
  on: true,
  theme: "dark",
  accent: "auto",
  radius: 14,
  density: "1",
  track: true,
  calendar: true,
  skills: true,
  look: "",
  shade: "",
  tunes: {},
  fx: {}, // effets choisis et leurs détails (effects.js)
  profileStyle: {}, // l'apparence de ton profil, quand elle n'est pas celle de l'intra : { look, shade, theme, accent, radius, density, tunes, fx }
  plain: {}, // les pages gardées telles que l'intra 42 les fait : { clusters: true, … } (genres de page : core/errors.js)
  friendsCard: true,
  seeOthers: true,
  palette: true, // recherche rapide (Cmd+K)
};
