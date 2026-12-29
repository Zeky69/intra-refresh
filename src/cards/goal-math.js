// Objectif de logtime : ce qui est fait, ce qui reste, et combien d'heures par jour pour y arriver.
// Aucun accès au document : ce fichier se charge aussi dans Node, pour les tests.
(() => {
  const I42 = (globalThis.I42 ??= {});
  const MINUTE = 6e4;

  // Heure locale partout, et jamais « + 24 h » : un jour de changement d'heure en dure 23 ou 25.
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const after = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  const lengthOf = (date) => (after(date, 1) - date) / MINUTE;
  const sumOf = (list, value) => list.reduce((sum, item) => sum + value(item), 0);

  const EVERY = [0, 1, 2, 3, 4, 5, 6];
  const WEEKDAYS = [0, 1, 2, 3, 4];
  // Le nom d'un jour prévu : « day », « weekday » du lundi au vendredi, sinon « planned day ».
  const kindOf = (on) => (on.length === 7 ? "day" : on.length === 5 && WEEKDAYS.every((day) => on.includes(day)) ? "weekday" : "planned day");

  // Semaine : du lundi au dimanche. Mois : le mois civil.
  function datesOf(period, today) {
    const month = period === "month";
    const first = month ? new Date(today.getFullYear(), today.getMonth(), 1) : after(today, -((today.getDay() + 6) % 7));
    const count = month ? new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate() : 7;
    return Array.from({ length: count }, (_, i) => after(first, i));
  }

  // stats : { "2026-12-25": minutes }. hours : l'objectif. on : les jours où l'on vient, 0 pour lundi à 6 pour dimanche ; tous si la liste est vide.
  // Le temps fait un autre jour compte toujours dans le total : c'est du logtime comme un autre.
  // Rend des minutes, arrondies vers le haut : suivre ce qui est affiché suffit pour y arriver.
  function goalOf(stats, { hours, period = "week", on = [] }, now = Date.now()) {
    const moment = new Date(now);
    const today = new Date(moment.getFullYear(), moment.getMonth(), moment.getDate());
    const goal = Math.round(hours * 60);
    const chosen = on.length ? on : EVERY;
    const days = datesOf(period, today).map((date) => ({
      date,
      minutes: Math.max(0, Number(stats?.[keyOf(date)]) || 0),
      counted: chosen.includes((date.getDay() + 6) % 7),
      today: date.getTime() === today.getTime(),
      next: date > today,
    }));
    const present = days.find((d) => d.today);
    const following = days.filter((d) => d.next && d.counted);
    const done = sumOf(days, (d) => d.minutes);
    const left = Math.max(0, goal - done);
    const reached = left === 0;
    const daysLeft = following.length + (present.counted ? 1 : 0); // aujourd'hui compris
    const over = !reached && daysLeft === 0;

    // La part d'aujourd'hui se calcule sur ce qui restait ce matin, sinon chaque heure faite la ferait baisser.
    const share = daysLeft ? (left + (present.counted ? present.minutes : 0)) / daysLeft : 0;
    const untilMidnight = (after(today, 1) - moment) / MINUTE;
    const todayLeft = present.counted ? Math.min(Math.max(0, share - present.minutes), left, untilMidnight) : 0;
    const pace = following.length ? (left - todayLeft) / following.length : 0; // pour chacun des jours suivants
    const room = (present.counted ? untilMidnight : 0) + sumOf(following, (d) => lengthOf(d.date));
    const impossible = !reached && !over && (left > room || pace > 1440);

    // Avance ou retard : la journée en cours ne met en retard qu'une fois finie.
    const planned = sumOf(days, (d) => (d.counted ? 1 : 0));
    const past = sumOf(days, (d) => (d.counted && !d.next && !d.today ? 1 : 0));
    const [morning, evening] = [past, past + (present.counted ? 1 : 0)].map((n) => (goal * n) / planned);
    const lead = Math.round(done < morning ? done - morning : Math.max(0, done - evening));

    return {
      period, kind: kindOf(chosen), goal, done, left, reached, over, impossible, daysLeft, lead, days,
      today: present.minutes,
      counted: present.counted,
      todayLeft: Math.ceil(todayLeft),
      nextDays: following.length,
      nextDate: following[0]?.date ?? null,
      pace: Math.ceil(pace),
      perDay: Math.ceil(following.length ? pace : left),
    };
  }

  // ---------- Textes ----------
  // « 3h20 », « 14h », « 45 min ».
  function span(minutes) {
    const n = Math.round(minutes);
    if (n > 0 && n < 60) return `${n}\u00a0min`;
    return `${Math.floor(n / 60)}h${n % 60 ? String(n % 60).padStart(2, "0") : ""}`;
  }
  const dayName = (date) => date.toLocaleDateString("en-GB", { weekday: "long" });

  // L'essentiel (value, unit), puis ce qui reste (rest), puis aujourd'hui (now).
  function goalWords(g) {
    const progress = `${span(g.done)} of ${span(g.goal)}`;
    const name = g.period === "month" ? "month" : "week";
    const days = `${g.daysLeft} day${g.daysLeft === 1 ? "" : "s"}`;
    if (g.reached) {
      const extra = g.done - g.goal;
      return { value: span(g.done), unit: "done", rest: extra ? `${span(extra)} over ${span(g.goal)}` : progress, now: "Goal reached" };
    }
    if (g.over) return { value: span(g.left), unit: "short", rest: progress, now: `No ${g.kind} left` };
    if (g.impossible) return { value: span(g.left), unit: "left", rest: progress, now: "Not enough time left" };
    if (!g.nextDays) return { value: span(g.todayLeft), unit: "today", rest: progress, now: `Last ${g.kind} of the ${name}` };

    const tomorrow = g.nextDate.getTime() === g.days.find((d) => d.next)?.date.getTime();
    const once = g.nextDays === 1 && !g.todayLeft;
    let now = "Done for today";
    if (g.todayLeft) now = g.today ? `${span(g.todayLeft)} more today` : `${span(g.todayLeft)} to do today`;
    else if (!g.counted) now = `Off until ${tomorrow ? "tomorrow" : dayName(g.nextDate)}`;
    return {
      value: span(g.perDay),
      unit: once ? (tomorrow ? "tomorrow" : `on ${dayName(g.nextDate)}`) : "a day",
      // Journée finie : elle ne fait plus partie des jours qui restent.
      rest: g.todayLeft || !g.counted ? `${span(g.left)} left, ${days}` : `${span(g.left)} left, ${g.nextDays} more day${g.nextDays === 1 ? "" : "s"}`,
      now,
    };
  }
  // Un nom et une valeur : ["Behind", "1h40"].
  const leadWords = (g) => (g.lead ? [g.lead > 0 ? "Ahead" : "Behind", span(Math.abs(g.lead))] : ["Pace", "On time"]);

  I42.goalMath = { EVERY, WEEKDAYS, goalOf, goalWords, leadWords, span };
})();
