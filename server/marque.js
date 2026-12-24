// La marque : un seul trait blanc et rond, entouré de trois halos à plat. Le logo, les pictos, les chiffres et les
// séparations du site viennent tous d'ici, comme les visuels du README (scripts/visuels.mjs).

// Le 42 d'un seul trait, dans un carré de 512. REST bouche les deux petits creux que les halos laissent.
export const MARK = "M192 404V108L78 288H206C262 288 262 250 262 200C262 142 296 110 340 110C386 110 414 142 414 182C414 220 394 244 368 274L262 404H424";
export const REST = "M338 186V236L306 268M251 334V342";
// Le même trait qui arrive de la gauche, écrit 42 et repart à droite.
export const SIGNATURE = "M-2600 404H132Q192 404 192 344V108L78 288H206C262 288 262 250 262 200C262 142 296 110 340 110C386 110 414 142 414 182C414 220 394 244 368 274L262 404H3200";
// Le creux entre la barre du 4 et la ligne qui arrive.
export const SEAM = "M98 346H150";

export const ICONS = {
  one: "M190 176L272 112V400",
  two: "M164 192C166 142 204 112 254 112C308 112 344 148 344 192C344 232 322 258 296 288L180 400H352",
  three: "M174 112H342L250 224C312 220 350 260 350 310C350 364 308 400 252 400C206 400 174 380 162 346",
  styles: "M256 112L404 194L256 276L108 194ZM108 306L256 388L404 306",
  board: "M118 124H394V388H118ZM250 124V388M250 236H394",
  clusters: "M112 124H400V308H112ZM256 308V392M172 392H340",
  graph: "M256 122A134 134 0 1 1 255.9 122ZM256 256H256.1M350 160H350.1",
  sync: "M382 214A134 134 0 0 0 138 196M130 298A134 134 0 0 0 374 316M392 124V214H302M120 388V298H210",
  update: "M256 104V300M164 214L256 306L348 214M124 396H388",
  lock: "M138 236H374V396H138ZM186 236V186A70 70 0 0 1 326 186V236",
  projects: "M118 146H222L262 194H394V384H118Z",
  play: "M112 128H400V376H112ZM226 206V298L306 252Z",
};

// Les quatre teintes du logo, de la nuit au turquoise.
export const TONES = ["#062b2e", "#0a4a4c", "#0c7174", "#00a7a6"];
const LAYERS = [[1, 190], [2, 146], [3, 102]];

let count = 0;
const strokes = (d, { rest = "", line = 54, far = [], seam = false } = {}, id = `m${(count = (count + 1) % 1e6)}`) => `<defs><path id="${id}" d="${d}" pathLength="1"/></defs>${far.map((width, i) => `<use href="#${id}" class="far" style="--i:${i}" stroke-width="${width}"/>`).join("")}${LAYERS.map(([tone, width]) => `<use href="#${id}" class="h${tone}" stroke-width="${width}"/>`).join("")}${rest ? `<path class="h3 rest" d="${rest}" stroke-width="70"/>` : ""}${seam ? `<path class="h3 rest" d="${SEAM}" stroke-width="36"/>` : ""}<use href="#${id}" class="line" stroke-width="${line}"/>`;

// Pour le site : les couleurs viennent de site.css (classes h1, h2, h3, line, far), donc de la teinte choisie.
export const mark = (options = {}) => `<svg class="mark" viewBox="0 0 512 512" aria-hidden="true">${strokes(MARK, { rest: REST, ...options })}</svg>`;
export const signature = () => `<svg class="signature" viewBox="0 0 512 512" aria-hidden="true">${strokes(SIGNATURE, { rest: REST, seam: true })}</svg>`;
export const tile = (name) => `<svg class="picto" viewBox="0 0 512 512" aria-hidden="true">${name === "logo" ? strokes(MARK, { rest: REST }) : strokes(ICONS[name], { line: 46 })}</svg>`;

// Pour un fichier SVG seul : couleurs écrites dedans.
export function still(d, { rest = "", line = 46, label = "", id = "t" } = {}) {
  const path = (color, width) => `<use href="#${id}" stroke="${color}" stroke-width="${width}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="96" height="96" role="img" aria-label="${label}"><defs><clipPath id="c"><rect width="512" height="512" rx="84"/></clipPath><path id="${id}" d="${d}"/></defs><g clip-path="url(#c)"><rect width="512" height="512" fill="${TONES[0]}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${LAYERS.map(([tone, width]) => path(TONES[tone], width)).join("")}${rest ? `<path d="${rest}" stroke="${TONES[3]}" stroke-width="70"/>` : ""}${path("#fff", line)}</g></g></svg>\n`;
}

// Séparation entre deux sections : le trait et ses halos suivent la limite, « field » est la couleur qui commence dessous.
const CURVES = [
  "M-80 150C180 150 260 66 560 72S960 160 1220 150S1460 84 1540 72",
  "M-80 72C160 66 240 156 520 152S900 62 1180 72S1440 140 1540 150",
  "M-80 124C120 62 360 58 620 108S1060 172 1300 128S1480 70 1540 72",
];
export const flow = (curve, field = "none") => `<svg class="flow" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true"><path class="fill" style="fill:${field}" d="${CURVES[curve]}V500H-80Z"/>${["h1", "h2", "h3", "line"].map((name) => `<path class="${name}" d="${CURVES[curve]}"/>`).join("")}</svg>`;

// Le haut d'une section découpé le long de la même courbe : ce qui est derrière reste visible jusqu'au trait.
export const lip = (curve) => `<svg class="cut" aria-hidden="true"><clipPath id="lip" clipPathUnits="objectBoundingBox"><path transform="scale(${1 / 1440} ${1 / 220})" d="${CURVES[curve]}V500H-80Z"/></clipPath></svg><div class="lip"></div>${flow(curve)}`;

// Le Holy Graph en illustration : les anneaux du nouveau tronc commun, posés sur des halos.
const RINGS = [
  [0, 0, ["Libft"]],
  [74, -30, ["", "", "push_swap"]],
  [128, 20, ["", "Born2beroot", "", "", "", ""]],
  [182, -65, ["", "Codexion", "", ""]],
  [236, 150, ["", "Pac-Man", "", ""]],
  [290, -150, ["", "", "", "Inception"]],
  [340, 40, ["ft_transcendence", "", ""]],
];
export function graph(label) {
  const spots = RINGS.flatMap(([radius, start, names], ring) => names.map((name, i) => {
    const angle = ((start + (360 * i) / names.length) * Math.PI) / 180;
    return { x: Math.round(360 + radius * Math.cos(angle)), y: Math.round(360 + radius * Math.sin(angle)), name, state: ring < 5 ? "done" : ring === 5 && i === 0 ? "now" : "next" };
  }));
  return `<svg class="graph" viewBox="-10 -10 740 740" role="img" aria-label="${label}">${[...RINGS].reverse().map(([radius], i) => (radius ? `<circle class="ring r${6 - i}" cx="360" cy="360" r="${radius}"/>` : "")).join("")}${spots.map(({ x, y, state }) => `<circle class="dot ${state}" cx="${x}" cy="${y}" r="${x === 360 && y === 360 ? 36 : 15}"/>`).join("")}${spots.filter((s) => s.name).map(({ x, y, name }) => `<text x="${x}" y="${y + (name === "Libft" ? 7 : name === "push_swap" ? -25 : 39)}"${name === "Libft" ? ' class="core"' : ""}>${name}</text>`).join("")}</svg>`;
}
