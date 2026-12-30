// Un texte écrit par la personne, mis en forme avec quelques signes :
//   **gras**   *italique*   ~~barré~~   ==surligné==   [mot](https://adresse)   « # Titre »   « ## Petit titre »   « - liste »
// Le texte reste un simple texte : c'est lui qui est enregistré et partagé. Il devient des éléments ici, jamais du HTML.
(() => {
  const I42 = globalThis.I42;
  // Chaque signe est collé aux mots qu'il entoure : « 5 * 3 * 2 » ou « a == b » restent tels quels.
  const MARKS = [
    ["strong", /\*\*(?!\s|\*\*)(.+?)(?<=\S)\*\*(?!\*)/],
    ["mark", /==(?=[^\s=])(.+?)(?<=[^\s=])==(?!=)/],
    ["s", /~~(?=[^\s~])(.+?)(?<=[^\s~])~~(?!~)/],
    ["em", /(?<![\p{L}\p{N}*])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![\p{L}\p{N}*])/u],
    ["a", /\[([^[\]\n]+)\]\((https?:\/\/[^\s()]+)\)/i],
  ];
  function address(text) {
    try { const url = new URL(text); return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : ""; } catch { return ""; }
  }
  // Une ligne : des morceaux de texte, et des [signe, contenu, adresse].
  function inline(text) {
    let first = null;
    for (const [tag, shape] of MARKS) {
      const found = shape.exec(text);
      if (found && (!first || found.index < first.found.index)) first = { tag, found };
    }
    if (!first) return text ? [text] : [];
    const { tag, found } = first, [all, inside, link] = found;
    const url = tag === "a" ? address(link) : "";
    const piece = tag === "a" && !url ? all : [tag, tag === "a" ? [inside] : inline(inside), ...(url ? [url] : [])];
    return [...(found.index ? [text.slice(0, found.index)] : []), piece, ...inline(text.slice(found.index + all.length))];
  }
  // Le texte entier : des blocs { kind: "text" | "title" | "small" | "list", lines }.
  function parse(text) {
    const blocks = [];
    for (const line of String(text).split("\n")) {
      const [, sign = "", rest = line] = line.match(/^(##?|[-*•])\s+(\S.*)$/) ?? [];
      const kind = { "#": "title", "##": "small", "-": "list", "*": "list", "•": "list" }[sign] ?? "text";
      const last = blocks.at(-1);
      if (last?.kind === kind && (kind === "text" || kind === "list")) last.lines.push(inline(rest)); else blocks.push({ kind, lines: [inline(rest)] });
    }
    return blocks;
  }
  function draw(text) {
    const { h, link } = I42.kit;
    const node = (piece) => {
      if (typeof piece === "string") return document.createTextNode(piece);
      const [tag, inside, url] = piece, content = inside.map(node);
      return url ? link(url, "", content) : h(tag, "", content);
    };
    const line = (pieces) => pieces.map(node);
    return parse(text).map(({ kind, lines }, i, all) => {
      if (kind === "list") return h("ul", "", lines.map((one) => h("li", "", line(one))));
      if (kind !== "text") return h("strong", `v-line ${kind}`, line(lines[0]));
      // La ligne vide entre un titre et la suite est déjà rendue par l'espace qui les sépare.
      const kept = lines.slice(i && !lines[0].length ? 1 : 0, i < all.length - 1 && lines.length > 1 && !lines.at(-1).length ? -1 : undefined);
      return kept.length ? h("p", "", kept.flatMap((one, k) => (k ? [document.createTextNode("\n"), ...line(one)] : line(one)))) : null;
    }).filter(Boolean);
  }
  I42.rich = { parse, draw };
})();
