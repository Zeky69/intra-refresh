// Accord demandé par Firefox avant tout envoi, que la personne peut retirer dans ses réglages. Ailleurs, se connecter suffit.
// Le popup s'en sert aussi : ce fichier ne pose donc aucun écouteur.
export const FIREFOX = Boolean(chrome.runtime.getManifest().browser_specific_settings);
export const DATA = ["personallyIdentifyingInfo", "authenticationInfo", "browsingActivity"];

export async function allowed(types = DATA) {
  if (!FIREFOX) return true;
  const { data_collection: given = [] } = await chrome.permissions.getAll();
  return types.every((type) => given.includes(type));
}
