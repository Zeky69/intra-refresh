// Le profil en exemple, à côté de la mini-page à réorganiser : bannière, photo encadrée, niveau, autocollants et trait de crayon.
// Les trois autocollants sont ceux de l'extension (src/deco/stickers-art.js), aux couleurs du site.
const SHEEN = '<linearGradient id="sheen" x1=".15" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient>';
const lit = (d, fill) => `<path d="${d}" style="fill:${fill}"/><path d="${d}" fill="url(#sheen)"/>`;
const cut = (d, width) => `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${width}"/>`;
const line = (d, color, width) => `<path d="${d}" fill="none" style="stroke:${color}" stroke-width="${width}"/>`;

const MUG = "M18 34h46v22q0 18-18 18H36q-18 0-18-18z";
const DUCK = "M16 50q8 5 18 1 5-2 3-8-3-6-2-13a15 15 0 0130-1l11 3q1 9-11 10 0 5 3 9 5 8 1 17-6 14-26 14-28 0-27-32z";
const DISC = "M8 46a38 38 0 0176 0a38 38 0 01-76 0z";
const STICKERS = {
  coffee: cut(`${MUG}M64 41h6q9 0 9 8t-9 8h-7M33 12v12M47 12v12`, 13) + lit(MUG, "var(--n3)") + line("M65 41h5q8 0 8 8t-8 8h-7", "var(--n3)", 5.5) + line("M33 13q5 5 0 11M47 13q5 5 0 11", "#17191b", 3.5) + line("M26 42v13", "rgb(255 255 255 / .45)", 4),
  duck: cut(DUCK, 9) + lit(DUCK, "#f3c93f") + '<path d="M64 29l13 3q1 9-13 9z" fill="#e9853a"/><circle cx="54" cy="27" r="3.4" fill="#17191b"/>' + line("M34 62q9 7 20-1", "rgb(0 0 0 / .28)", 4),
  fortytwo: '<circle cx="46" cy="46" r="43" fill="#fff"/>' + lit(DISC, "var(--n2)") + line("M36 28L22 51h21M37 42v22M51 37q0-9 9.500-9t9.500 9q0 6-19 27h20", "#fff", 6.5),
};
const sticker = (name) => `<svg class="sticker ${name}" viewBox="0 0 92 92">${STICKERS[name]}</svg>`;

// La bannière : la vague du site, avec ses halos.
const WAVE = "M-60 150C70 150 110 52 230 58S380 150 500 128S600 60 680 66";
const banner = `<svg class="banner" viewBox="0 0 560 190" preserveAspectRatio="xMidYMid slice"><defs>${SHEEN}</defs>${[["--n2", 128], ["--n3", 84], ["--pale", 40]].map(([color, width]) => line(WAVE, `var(${color})`, width)).join("")}</svg>`;
// Une silhouette plutôt qu'un visage.
const photo = '<span class="photo"><svg viewBox="0 0 100 100"><circle cx="50" cy="40" r="17"/><path d="M16 100a34 34 0 0168 0z"/></svg></span>';

export const showcase = (label) => `<div class="showcase" role="img" aria-label="${label}">${banner}${photo}`
  + `<div class="who"><strong>Mina Lunaire</strong><span>mlunaire</span><svg class="scribble" viewBox="0 0 220 26">${line("M4 15C40 5 74 6 104 11S166 18 214 6M58 22C96 16 132 17 172 20", "var(--n3)", 5)}</svg></div>`
  + `<div class="level"><b>7.42</b><i></i></div>${Object.keys(STICKERS).map(sticker).join("")}</div>`;
