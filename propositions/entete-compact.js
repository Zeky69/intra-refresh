// Va avec entete-compact.css (non chargé). À appeler dans scan(), avant renderTrack().
  // Deadline du milestone et ETA dans l'en-tête : date lisible et temps restant, sur tous les profils.
  const goalDate = (kind) => document.querySelector(`#milestones-tab .${kind} .end-goal`)?.textContent;
  function renderGoals() {
    for (const box of document.querySelectorAll("#goals-container .container-end-goal")) {
      const raw = box.querySelector(".end-goal")?.textContent.trim() ?? "";
      const old = box.querySelector(".i42-goal");
      if (old?.dataset.raw === raw) continue;
      old?.remove();
      const date = parseDate(raw);
      if (date === null) continue; // texte inattendu : l'original reste
      const left = Math.round((date - today()) / DAY);
      const node = el("div", `i42-goal${left < 0 ? " late" : ""}`, [
        el("strong", "", showDate(date)), el("span", "", left < 0 ? `${plural(-left, "day")} late` : left === 0 ? "today" : `${plural(left, "day")} left`),
      ]);
      node.dataset.raw = raw;
      box.append(node);
    }
    for (const place of document.querySelectorAll(".profile-banner .user-poste-infos")) place.classList.toggle("i42-none", place.textContent.trim() === "-");
  }

