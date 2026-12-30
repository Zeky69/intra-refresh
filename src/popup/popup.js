// La fenêtre de l'extension. La langue passe en premier : les textes sont posés avant tout le reste.
import "../core/errors.js"; // en premier : il note les erreurs des fichiers suivants
import "./language.js";
import "./tabs.js";
import "./account.js";
import "./mark.js";
import "./open.js";
import "./updates.js";
import { buildAppearance, showWorn } from "./appearance.js";
import { buildGive } from "./give.js";
import { buildImport } from "./import.js";
import { buildMove } from "./move.js";
import { buildPages } from "./pages.js";
import { buildPlain } from "./plain.js";
import "./report.js";
import { buildSections } from "./sections.js";
import { draw, load } from "./settings.js";

load(() => {
  buildAppearance();
  buildSections();
  buildPages();
  buildPlain();
  buildGive();
  buildImport();
  buildMove();
  draw();
  showWorn();
});
