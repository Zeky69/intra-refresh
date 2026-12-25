// « Signaler un problème » : ce qui sera écrit sur GitHub. Calculs purs, testés dans tests/unit/signalement.test.mjs.
const URL_MAX = 7000; // GitHub refuse une adresse trop longue

// « Chrome 143, macOS ». navigator.userAgent ne dit rien de plus précis, et c'est assez.
export function browserOf(agent) {
  const [, name = "", version = ""] = agent.match(/(Firefox|Edg|OPR|Chrome)\/(\d+)/g)?.sort((a, b) => a.startsWith("Chrome") - b.startsWith("Chrome"))[0]
    .match(/(\w+)\/(\d+)/) ?? [];
  const system = [["Windows", /Windows/], ["ChromeOS", /CrOS/], ["Android", /Android/], ["macOS", /Mac OS X/], ["Linux", /Linux/]]
    .find(([, sign]) => sign.test(agent))?.[0];
  return [`${{ Edg: "Edge", OPR: "Opera" }[name] ?? name} ${version}`.trim(), system].filter(Boolean).join(", ");
}

// Une erreur du journal (src/core/errors.js), sur une ligne.
function errorLine({ message = "", place = "", version = "", page = "", at = 0 }, T, scrub) {
  const date = Number.isFinite(at) ? new Date(at).toISOString().slice(0, 16).replace("T", " ") : "";
  return scrub([`${date} UTC`, `v${version}`, T.pages[page] ?? page, place, message].filter(Boolean).join(" · "));
}

// facts : { version, browser, language, look, page, errors }. scrub : retire adresses et logins, une dernière fois.
export function reportOf({ version, browser, language, look, page, errors }, T, scrub) {
  const [names, where] = [T.facts, T.pages[page] ?? T.pages.other];
  const infos = [version, browser, language, look, where].map((value, i) => names[i] + T.colon + value).join("\n");
  const list = (Array.isArray(errors) ? errors : []).slice(0, 5).map((error) => errorLine(error ?? {}, T, scrub));
  return { title: `${T.problem}${T.colon}${where} (v${version})`, infos, errors: list.join("\n") || T.noErrors };
}

// Les champs du formulaire .github/ISSUE_TEMPLATE/probleme.yml. Son étiquette vient de lui : dans l'adresse, GitHub la refuse aux
// personnes qui n'ont pas de droits sur le dépôt.
export function reportUrl(repo, { title, infos, errors }) {
  const lines = errors.split("\n");
  for (;;) {
    const url = `https://github.com/${repo}/issues/new?${new URLSearchParams({ template: "probleme.yml", title, infos, erreurs: lines.join("\n") })}`;
    if (url.length <= URL_MAX || !lines.length) return url;
    lines.pop(); // les plus anciennes d'abord
  }
}
