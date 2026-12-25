// Les trois onglets de la fenêtre : Style, Compte, Réglages. Elle s'ouvre toujours sur Style.
import { $ } from "./dom.js";

const TABS = ["style", "account", "settings"];

export function openTab(name) {
  for (const key of TABS) {
    const on = key === name;
    $(key).hidden = !on;
    $(`tab-${key}`).setAttribute("aria-selected", String(on));
    $(`tab-${key}`).tabIndex = on ? 0 : -1;
  }
}
TABS.forEach((name, i) => {
  $(`tab-${name}`).addEventListener("click", () => openTab(name));
  $(`tab-${name}`).addEventListener("keydown", ({ key }) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[key];
    if (!step) return;
    const next = TABS[(i + step + TABS.length) % TABS.length];
    openTab(next);
    $(`tab-${next}`).focus();
  });
});
openTab(TABS[0]);
