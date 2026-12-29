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
    choice({ f, o, key, set }) {
      const group = h("div", `i42-choice${f.options.length > 4 ? " many" : ""}`, f.options.map(([v, text]) => {
        const choice = button("", text, () => set(v));
        choice.setAttribute("aria-pressed", String((o[f.key] ?? "") === v));
        choice.dataset.key = `${key}-${v}`;
        return choice;
      }));
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", f.label);
      return h("div", "i42-field", [h("span", "", f.label), group]);
    },

    // Case à cocher. Seul un écart à la valeur de base est enregistré.
    check({ id, f, value, label }) {
      const box = input("checkbox", { checked: Boolean(value) });
      const text = label(box);
      box.addEventListener("change", () => setOption(id, f.key, box.checked === Boolean(f.base) ? undefined : box.checked));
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
      const shown = h("span", "", `${value} ${f.unit}`);
      const push = B.gentle((next) => set(next, key + id, false));
      range.addEventListener("input", () => { shown.textContent = `${range.value} ${f.unit}`; push(Number(range.value)); });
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
      const swatches = SWATCHES.map(([v, text]) => {
        const dot = button("", "", () => set(v), text);
        dot.setAttribute("aria-pressed", String((o[f.key] ?? "") === v));
        dot.dataset.key = `${key}-${v}`;
        dot.style.setProperty("--c", v || "var(--i-seed)");
        return dot;
      });
      const custom = input("color", { value: o[f.key] || "#7c9cf0" });
      custom.setAttribute("aria-label", "Another colour");
      custom.dataset.key = `${key}-custom`;
      const push = B.gentle((color) => set(color, key + id, false), VARS[f.key] && ((color) => { elementOf({ id })?.style.setProperty(VARS[f.key], color); }));
      custom.addEventListener("input", () => push(custom.value));
      custom.addEventListener("change", () => { push.end(); B.drawPanel(); });
      return h("div", "i42-field", [h("span", "", f.label), h("div", "i42-dots", [...swatches, custom])]);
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
        setOption(id, f.key, number ? bounded() : line.value.trimStart(), key + id);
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
