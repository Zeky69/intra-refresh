// Un petit monde entièrement inventé : personnes, projets, présences. Rien ne vient d'un vrai compte.
// Toutes les dates partent d'aujourd'hui, pour que les tests restent valables n'importe quel jour.
export const MOI = { login: "mlunaire", nom: "Mina Lunaire", couleur: "rgb(94, 129, 172)", coalition: "Les Boussoles", campus: "Port-Brume" };
export const AUTRE = { login: "ocomete", nom: "Oscar Comete", couleur: "rgb(163, 110, 60)", coalition: "Les Lanternes", campus: "Port-Brume" };
export const PERSONNES = [MOI, AUTRE];
export const CAMPUS = "9901"; // aucun campus ne porte ce numéro

const MINUTE = 6e4;
const deux = (n) => String(n).padStart(2, "0");
export const jour = (decalage = 0) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + decalage); };
export const cle = (date) => `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
export const francaise = (date) => `${deux(date.getDate())}/${deux(date.getMonth() + 1)}/${date.getFullYear()}`;
// Forme des dates longues de l'intra : « 2031-05-04 09:00:00 +0000 ».
export const longue = (date) => `${date.toISOString().slice(0, 19).replace("T", " ")} +0000`;
export const ilYa = (minutes) => new Date(Date.now() - minutes * MINUTE).toISOString();

export const ECHEANCE = 24; // jours avant la fin du milestone
export const ARRIVEE = 200; // jours avant la fin du tronc commun

// ---------- Présences ----------
// Qui est connecté, et où. Les places existent sur le plan de clusters().
export const CONNECTES = [
  { login: "abruine", host: "z1r1p2", begin_at: ilYa(135) },
  { login: "pgalet", host: "z1r2p3", begin_at: ilYa(42) },
  { login: "sfougere", host: "z2r1p1", begin_at: ilYa(8) },
].map((p) => ({ ...p, end_at: null, cdn_uri: null, campus_id: Number(CAMPUS) }));
// Les personnes que la barre de recherche du site peut trouver. « photo » : une image du faux intra.
export const ANNUAIRE = [
  { login: "marivage", nom: "Marius Rivage", photo: true },
  { login: "mcorail", nom: "Marine Corail", photo: true },
  { login: "tmarelle", nom: "Théo Marelle" },
  { login: "lbrisant", nom: "Loïs Brisant", photo: true },
  { login: "abruine", nom: "Agathe Bruine" },
  MOI,
];
export const AMIS = ["abruine", "vtalus", "yfalaise"]; // une personne là, une partie hier, une absente depuis longtemps

const vide = { [cle(jour())]: "00:00:00" };
export function presences(login) {
  if (login === "vtalus") return { ...vide, [cle(jour(-1))]: "04:10:00" };
  if (login === "yfalaise") return { ...vide, [cle(jour(-12))]: "02:00:00" };
  // Cinq mois de présence régulière : un jour sur trois sans rien.
  const jours = {};
  for (let n = 0; n < 150; n++) if (n % 3) jours[cle(jour(-n))] = `${deux(2 + (n % 7))}:${deux((n * 13) % 60)}:00`;
  return jours;
}

export const SKILLS = [["Cartography", 7, 25], ["Tide reading", 4, 60], ["Knots", 2, 5], ["Lamp keeping", 9, 80]].map(([name, lvl, percent], id) => ({ id, name, lvl, percent }));

// ---------- Projets ----------
// Les noms sont inventés. Les adresses du tronc commun sont celles que src/graph/trunks.js place sur ses anneaux : sans elles, rien à vérifier.
const projet = (id, name, slug, state, plus = {}) => ({
  id, project_id: 7000 + id, name, slug, state, final_mark: null, kind: "project", x: 0, y: 0, by: [],
  difficulty: 400 + id * 10, duration: "about 50 hours", rules: "", description: "An invented project.", ...plus,
});
export function projets() {
  const fait = (note) => ({ final_mark: note });
  const loin = projet(40, "Glass Kite", "fx-glass-kite", "available", { x: 3000, y: 1300 });
  return [
    projet(1, "Paper Boat", "42cursus-libft", "done", fait(112)),
    projet(2, "River Reader", "42cursus-get_next_line", "done", fait(100)),
    projet(3, "Echo Hall", "42cursus-ft_printf", "done", fait(104)),
    projet(4, "Pebble Sort", "42next-push_swap", "in_progress"),
    projet(5, "Winter Garden", "42next-born2beroot", "available"),
    projet(6, "Night Watch One", "42next-exam-rank-02", "unavailable", { kind: "exam", rules: "You must have validated Pebble Sort." }),
    projet(7, "Hedge Labyrinth", "a-maze-ing", "unavailable"),
    projet(8, "Moth Swarm", "codexion", "unavailable"),
    projet(9, "Wind Loom", "fly-in", "unavailable"),
    // Seulement dans l'ancien cursus.
    projet(20, "Snow Crystal", "42cursus-fract-ol", "unavailable"),
    projet(21, "Dinner Table", "42cursus-philosophers", "unavailable"),
    projet(22, "Sea Shell", "42cursus-minishell", "unavailable"),
    projet(23, "Cave Lantern", "cub3d", "unavailable"),
    // Autour du tronc commun.
    loin,
    projet(41, "Copper Orchard", "fx-copper-orchard", "fail", { ...fait(30), x: 3260, y: 1180, by: [{ parent_id: loin.project_id, points: [[3000, 1300], [3260, 1180]] }] }),
    projet(42, "Été en Forêt", "fx-ete-en-foret", "unavailable", { x: 4700, y: 3000, kind: "piscine" }),
  ];
}
// Les mêmes projets chez une autre personne : elle n'en a fini aucun.
export const projetsAutre = () => projets().map((p) => ({ ...p, state: p.slug === "42cursus-libft" ? "in_progress" : "unavailable", final_mark: null }));
// Taille des équipes ; un projet absent d'ici est à 2 ou 3.
export const EQUIPES = { "42cursus-libft": null, "a-maze-ing": [2, 2] };
export const COULOIR = [projet(60, "Sand Castle", "fx-sand-castle", "done", { final_mark: 90, x: 2600, y: 2700 }), projet(61, "Tin Whistle", "fx-tin-whistle", "done", { final_mark: 75, x: 2750, y: 2700 })];

export const STATS = {
  success: { true: 60, false: 20, none: 5 },
  average_team_lifespan: { true: 21, false: 34, none: 9 },
  final_mark_by_campus: [{ name: "Port-Brume", data: [[0, 20], [100, 50], [125, 30]] }, { name: "Val-Cendre", data: [[80, 60], [110, 40]] }],
  flags: [{ name: "Ok", y: 70 }, { name: "Outstanding project", y: 20 }, { name: "Empty work", y: 10 }],
};

// ---------- Style partagé par une autre personne ----------
export const PARTAGE = {
  items: [{ id: "banner", x: 0, y: 0, w: 24, h: 24 }, { id: "about-fx1", x: 0, y: 24, w: 12, h: 16, o: { text: "Gardien du phare" } }, { id: "marks", x: 12, y: 24, w: 12, h: 30 }],
  skin: { look: "suisse", shade: "", theme: "dark", accent: "#d1579b", radius: 14, density: "1" },
};
