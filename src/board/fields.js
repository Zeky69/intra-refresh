// Mode « Customize » : les champs du panneau d'une carte. Chaque type de champ décrit dans les cartes a sa fonction ici.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h } = I42.dom;
  const { state, copy, defOf, optionsOf, button, icon, setOption, elementOf } = B;

  const input = (type, extra) => Object.assign(h("input", ""), { type, ...extra });
  const SWATCHES = [
    ["", "Same as the page"], ["#ffffff", "White"], ["#3b82e0", "Blue"], ["#e0574f", "Red"], ["#e08a2e", "Orange"],
    ["#3fa65a", "Green"], ["#d1579b", "Pink"], ["#8b6fe0", "Purple"],
  ];

  const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  // Où une couleur se pose sur la carte (card.js, card-decor.js) : l'aperçu pendant qu'on glisse écrit au même endroit.
  const VARS = { color: "--i-seed", edgeColor: "--e-own", motifColor: "--m-own" };

  // Chaque fonction reçoit { id, f, o, key, value, set, label } :
  // f : la description du champ ; o : les options de la carte ; key : repère pour garder le focus ;
  // set(valeur, tag, redessiner) enregistre ; label(nœud) crée le nom du champ et le relie.
  const FIELDS = {
    choice: ({ f, o, key, set }) => B.pick(key, f.label, f.options, o[f.key] ?? "", set),

    // Case à cocher. Seul un écart à la valeur de base est enregistré.
    check({ id, f, value, label }) {
      const box = input("checkbox", { checked: Boolean(value) });
      const text = label(box);
      box.addEventListener("change", () => { setOption(id, f.key, box.checked === Boolean(f.base) ? undefined : box.checked); B.drawPanel(); });
      return h("div", "i42-field row", [text, box]);
    },
    // Case cochée d'origine.
    on({ id, f, o, label }) {
      const box = input("checkbox", { checked: o[f.key] !== false });
      const text = label(box);
      box.addEventListener("change", () => { setOption(id, f.key, box.checked ? undefined : false); B.drawPanel(); }); // les aperçus suivent
      return h("div", "i42-field row", [text, box]);
    },

    range({ id, f, key, value, set, label }) {
      const range = input("range", { min: f.min, max: f.max, value });
      const text = label(range);
      // « auto » : revenu à la valeur de base, plus rien n'est enregistré, et la carte reprend sa taille d'origine.
      const say = (next) => (f.auto && next === f.base ? "Layout's own" : `${next} ${f.unit}`);
      const shown = h("span", "", say(Number(value)));
      const push = B.gentle((next) => set(f.auto && next === f.base ? undefined : next, key + id, false));
      range.addEventListener("input", () => { shown.textContent = say(Number(range.value)); push(Number(range.value)); });
      range.addEventListener("change", push.end);
      return h("div", "i42-field", [h("div", "i42-field row", [text, shown]), range]);
    },

    // Jours de la semaine, un bouton chacun. Tous les jours : rien n'est enregistré. Le dernier jour choisi ne s'enlève pas.
    week({ f, o, key, set }) {
      const on = f.read(o);
      const group = h("div", "i42-choice i42-week", WEEK.map((name, day) => {
        const node = button("", name.slice(0, 3), () => {
          const next = on.includes(day) ? on.filter((one) => one !== day) : [...on, day].sort();
          if (next.length) set(next.length === 7 ? undefined : next);
        }, name);
        node.setAttribute("aria-pressed", String(on.includes(day)));
        node.dataset.key = `${key}-${day}`;
        return node;
      }));
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", f.label);
      return h("div", "i42-field", [h("span", "", f.label), group]);
    },

    // Morceaux de la carte à montrer : on enregistre ceux qui sont masqués.
    parts({ f, o, key, set }) {
      const hidden = o.hide ?? [];
      return h("fieldset", "i42-parts", [h("legend", "", f.label), ...f.options.map(([part, text]) => {
        const box = input("checkbox", { checked: !hidden.includes(part) });
        box.dataset.key = `${key}-${part}`;
        box.addEventListener("change", () => set(box.checked ? hidden.filter((p) => p !== part) : [...hidden, part]));
        return h("label", "", [box, h("span", "", text)]);
      })]);
    },

    color({ id, f, o, key, set }) {
      const value = o[f.key] ?? "";
      const show = VARS[f.key] && ((color) => { elementOf({ id })?.style.setProperty(VARS[f.key], color); });
      const one = B.keep(`color ${key}`, f.label, () => h("div", "i42-field", [h("span", "", f.label)]));
      const row = B.dots({ name: key, key, list: SWATCHES, label: "Another colour", value, set, show, slid: (color) => set(color, key + id, false), free: value || "#7c9cf0" });
      B.fill(one.node, [one.node.firstChild, row]);
      return one.node;
    },

    // Raccourcis : une liste de [nom, adresse].
    links({ id, o }) {
      const list = o.links ?? defOf(id).read({}, id).map((pair) => [...pair]);
      const write = (next, redraw, tag) => { setOption(id, "links", next, tag); if (redraw) B.drawPanel(); };
      const line = ([text, url], i) => {
        const patch = (j, v) => {
          const now = copy(optionsOf(state.edit.items.find((item) => item.id === id)).links ?? list);
          now[i][j] = v;
          write(now, false, `link ${i} ${j}`);
        };
        const nameInput = input("text", { value: text, placeholder: "Name", maxLength: 30 });
        const urlInput = input("url", { value: url, placeholder: "https://" });
        nameInput.setAttribute("aria-label", `Name of shortcut ${i + 1}`);
        urlInput.setAttribute("aria-label", `Address of shortcut ${i + 1}`);
        nameInput.addEventListener("input", () => patch(0, nameInput.value));
        urlInput.addEventListener("change", () => {
          if (urlInput.value && !/^https?:\/\//i.test(urlInput.value)) urlInput.value = `https://${urlInput.value}`;
          patch(1, urlInput.value);
        });
        const drop = button("", [icon("close")], () => write(list.filter((_, j) => j !== i), true), `Remove ${text || "shortcut"}`);
        return h("div", "", [nameInput, urlInput, drop]);
      };
      const more = button("i42-wide", "Add a shortcut", () => write([...list, ["", ""]], true));
      return h("div", "i42-field i42-links", [...list.map(line), more]);
    },

    area({ id, f, key, value }) {
      const area = h("textarea", "");
      Object.assign(area, { value, maxLength: f.max, rows: 6, placeholder: f.placeholder });
      area.dataset.key = key;
      area.id = `i42-${key}`;
      const name = h("label", "", f.label);
      name.htmlFor = area.id;
      area.addEventListener("input", () => setOption(id, f.key, area.value.trim() ? area.value : undefined, key + id));
      return h("div", "i42-field", [name, area]);
    },

    // Un texte à mettre en forme : les boutons entourent les mots choisis avec les signes de cards/rich.js.
    rich(at) {
      const { id, f } = at;
      const field = FIELDS.area(at);
      const area = field.querySelector("textarea");
      const count = h("span", "i42-count");
      const tell = () => { count.textContent = `${area.value.length} / ${f.max}`; };
      // Remplace un morceau et garde les mots choisis. Le Ctrl+Z du champ marche encore.
      function put(from, to, text, start, end) {
        if (area.value.length - (to - from) + text.length > f.max) return B.say("The text is too long for that.");
        area.focus();
        area.setSelectionRange(from, to);
        if (!document.execCommand("insertText", false, text)) { area.setRangeText(text, from, to, "end"); area.dispatchEvent(new Event("input")); }
        area.setSelectionRange(start, end);
      }
      function wrap(sign, sample) {
        const { value } = area;
        let [from, to] = [area.selectionStart, area.selectionEnd];
        while (from < to && /\s/.test(value[from])) from++;
        while (to > from && /\s/.test(value[to - 1])) to--;
        const n = sign.length;
        // « * » est aussi la moitié de « ** » : on compte les étoiles qui touchent les mots.
        const run = (step, i) => { let k = 0; while (value[i + k * step] === sign[0]) k++; return k; };
        const around = Math.min(run(-1, from - 1), run(1, to));
        const worn = sign === "*" ? around % 2 === 1 : around >= n;
        if (to > from && worn) return put(from - n, to + n, value.slice(from, to), from - n, to - n);
        if (to === from) return put(from, to, sign + sample + sign, from + n, from + n + sample.length);
        const lines = value.slice(from, to).split("\n").map((line) => { const [, a, b, c] = line.match(/^(\s*(?:(?:##?|[-*•])\s+)?)(.*?)(\s*)$/); return b ? a + sign + b + sign + c : line; });
        const text = lines.join("\n");
        put(from, to, text, lines.length > 1 ? from : from + text.indexOf(sign) + n, lines.length > 1 ? from + text.length : from + text.lastIndexOf(sign));
      }
      // Au début de chaque ligne choisie : titre, petit titre, liste. Le même signe partout : il s'enlève.
      function start(sign) {
        const { value } = area;
        const from = value.lastIndexOf("\n", area.selectionStart - 1) + 1;
        const next = value.indexOf("\n", area.selectionEnd), to = next < 0 ? value.length : next;
        const lines = value.slice(from, to).split("\n");
        const worn = lines.every((line) => !line.trim() || line.startsWith(`${sign} `));
        const text = lines.map((line) => (line.trim() || lines.length === 1 ? (worn && line.trim() ? "" : `${sign} `) + line.replace(/^(?:##?|[-*•])\s+/, "") : line)).join("\n");
        put(from, to, text, lines.length > 1 ? from : from + text.length, from + text.length);
      }
      function link() {
        const [from, to] = [area.selectionStart, area.selectionEnd];
        const text = area.value.slice(from, to).trim().replace(/[[\]\n]/g, " ") || "my link";
        const at = from + text.length + 3; // l'adresse est choisie : il n'y a plus qu'à la coller
        put(from, to, `[${text}](https://)`, at, at + 8);
      }
      const tools = [
        ["title", "Title", () => start("#")], ["small", "Small title", () => start("##")], ["bold", "Bold", () => wrap("**", "bold")], ["italic", "Italic", () => wrap("*", "italic")],
        ["strike", "Crossed out", () => wrap("~~", "crossed out")], ["mark", "Highlight", () => wrap("==", "highlighted")], ["list", "List", () => start("-")], ["link", "Link", link],
      ];
      const faces = { title: "H", small: "h", bold: "B", italic: "I", strike: "S", mark: "A", list: [icon("list")], link: [icon("link")] };
      const bar = h("div", "i42-rich", tools.map(([name, label, act]) => {
        const node = button(`r-${name}`, faces[name], act, label);
        node.dataset.key = `rich-${name}`;
        node.addEventListener("pointerdown", (event) => event.preventDefault()); // le clic ne vide pas la sélection du champ
        return node;
      }), { role: "group", "aria-label": "Format the text" });
      area.addEventListener("keydown", (event) => {
        if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
        const act = { b: () => wrap("**", "bold"), i: () => wrap("*", "italic") }[event.key.toLowerCase()];
        if (act) { event.preventDefault(); event.stopPropagation(); act(); }
      });
      area.addEventListener("input", tell);
      tell();
      field.insertBefore(bar, area);
      field.firstChild.after(count);
      field.classList.add("rich");
      return field;
    },

    // Texte, nombre ou date : un champ simple.
    line({ id, f, key, value, label }) {
      const number = f.type === "number";
      const line = input(f.type, {
        value,
        ...(f.placeholder ? { placeholder: f.placeholder } : {}),
        ...(number ? { min: f.min, max: f.max } : {}),
        ...(f.type === "text" ? { maxLength: 60 } : {}),
      });
      const text = label(line);
      line.addEventListener("input", () => {
        const bounded = () => (line.value ? Math.max(f.min, Math.min(f.max, Number(line.value))) : undefined);
        setOption(id, f.key, number ? bounded() : line.value.trimStart(), key + id, f.blank);
        // Le compteur part du jour où la date est choisie : c'est ce qui remplit son anneau.
        if (f.type === "date") setOption(id, "from", new Date().setHours(0, 0, 0, 0), key + id);
      });
      return h("div", `i42-field${number ? " row" : ""}`, [text, line]);
    },
  };

  let count = 0;
  function field(id, f, o) {
    const key = `field-${f.key}`;
    const name = `i42-field-${++count}`;
    const set = (next, tag, redraw = true) => { setOption(id, f.key, next, tag); if (redraw) B.drawPanel(); };
    const label = (node) => {
      node.id = name;
      node.dataset.key = key;
      const text = h("label", "", f.label);
      text.htmlFor = name;
      return text;
    };
    return (FIELDS[f.type] ?? FIELDS.line)({ id, f, o, key, value: o[f.key] ?? f.base ?? "", set, label });
  }

  Object.assign(B, { field });
})();
