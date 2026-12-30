// Cartes : le contenu écrit par la personne (notes, tâches, minuteur), gardé dans ce navigateur.
(() => {
  const I42 = globalThis.I42;
  const { h, action, empty } = I42.kit;
  const { timerOf } = I42.cardMath;

  // data : une entrée par carte, rangée sous l'identifiant de la carte.
  const kept = { ready: false, data: {}, save() { chrome.storage.local.set({ boardNotes: this.data }); } };
  chrome.storage.local.get({ boardNotes: {} }, ({ boardNotes }) => {
    kept.data = boardNotes;
    kept.ready = true;
    I42.refresh?.();
  });

  // Sur le profil de quelqu'un d'autre : ce que cette personne y montre, à lire seulement. Ce qui est à toi n'y est ni lu ni changé.
  const guest = () => I42.board?.state.guest ?? null;
  const valueOf = (id) => { const from = guest()?.kept ?? kept.data; return Object.hasOwn(from, id) ? from[id] : undefined; };

  // ---------- Notes ----------
  function noteArea(id) {
    const area = h("textarea", "v-note");
    if (guest()) {
      area.readOnly = true;
      area.setAttribute("aria-label", "Note");
      area.value = valueOf(id) ?? "";
      return area;
    }
    area.placeholder = "Write something";
    area.setAttribute("aria-label", "Note");
    area.value = kept.data[id] ?? "";
    let timer;
    area.addEventListener("input", () => {
      kept.data[id] = area.value;
      clearTimeout(timer);
      timer = setTimeout(() => kept.save(), 400);
    });
    area.addEventListener("blur", () => { clearTimeout(timer); kept.save(); });
    return area;
  }

  // ---------- Tâches ----------
  const tasksOf = (id) => (Array.isArray(valueOf(id)) ? valueOf(id) : []);
  function setTasks(id, tasks) {
    kept.data[id] = tasks;
    kept.save();
    I42.refresh?.(true);
  }
  const checkTask = (id, at, done) => setTasks(id, tasksOf(id).map((t) => (t.at === at ? { ...t, done } : t)));
  function taskList(id, tasks) {
    if (!tasks.length) return empty("Nothing to do yet");
    const theirs = Boolean(guest());
    return h("ul", "v-tasks", tasks.map((task) => {
      const box = h("input", "");
      box.type = "checkbox";
      box.checked = task.done;
      box.disabled = theirs;
      box.addEventListener("change", () => checkTask(id, task.at, box.checked));
      const erase = () => setTasks(id, tasksOf(id).filter((t) => t.at !== task.at));
      return h("li", task.done ? "done" : "", [
        h("label", "", [box, h("span", "", task.text)]),
        ...(theirs ? [] : [action("v-x", "×", erase, `Delete ${task.text}`)]),
      ]);
    }));
  }
  function taskForm(id) {
    if (guest()) return "";
    const input = h("input", "");
    Object.assign(input, { type: "text", placeholder: "Add a task", maxLength: 140 });
    input.setAttribute("aria-label", "New task");
    const form = h("form", "v-form", [input, action("", "Add", () => form.requestSubmit())]);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!input.value.trim()) return;
      I42.focusAfter = `[data-i42-card="${id}"] .v-form input`;
      setTasks(id, [...tasksOf(id), { text: input.value.trim(), done: false, at: Date.now() }]);
    });
    return form;
  }

  // ---------- Minuteur ----------
  const timerState = (id, options) => timerOf(valueOf(id), options);
  function timerButtons(id, options) {
    if (guest()) return "";
    const state = timerState(id, options);
    const set = (value) => {
      if (value) kept.data[id] = value;
      else delete kept.data[id];
      kept.save();
      I42.refresh?.(true);
    };
    const toggle = () => {
      const now = timerState(id, options);
      set(now.running ? { left: now.left } : { end: Date.now() + (now.left || now.length) });
    };
    return h("div", "v-buttons", [
      action("main", state.running ? "Pause" : state.left ? "Start" : "Restart", toggle),
      action("", "Reset", () => set(null)),
    ]);
  }

  Object.assign(kept, { guest, valueOf, noteArea, tasksOf, checkTask, taskList, taskForm, timerState, timerButtons });
  I42.kept = kept;
})();
