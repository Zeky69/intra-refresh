// Numéros de version : nettoyage et comparaison. Calculs purs, utilisés aussi par le popup.
const VALID_VER = /^\d+(\.\d+){0,3}$/;

export const cleanVersion = (raw) => {
  const version = String(raw ?? "").trim().replace(/^v/i, "").split("-")[0];
  return VALID_VER.test(version) ? version : "";
};

export function newer(latest, current) {
  const a = cleanVersion(latest);
  const b = cleanVersion(current);
  if (!a || !b) return false;
  const [pa, pb] = [a.split(".").map(Number), b.split(".").map(Number)];
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  }
  return false;
}
