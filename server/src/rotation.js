// Quelles sauvegardes garder : la dernière de chacun des 7 derniers jours, puis la dernière de chacune des 4 semaines d'avant.
const DAY = 864e5;
export const DAILY = 7;
export const WEEKLY = 4;

const dayOf = (time) => Math.floor(time / DAY);
const weekOf = (time) => Math.floor((dayOf(time) + 3) / 7); // du lundi au dimanche

// times : dates en millisecondes. Rend celles à garder. « Les 7 derniers jours » compte les jours qui ont une sauvegarde.
export function toKeep(times) {
  const sorted = [...times].sort((a, b) => b - a);
  const lastOfEach = (list, group, max) => {
    const found = new Map();
    for (const time of list) if (!found.has(group(time))) found.set(group(time), time);
    return [...found.values()].slice(0, max);
  };
  const daily = lastOfEach(sorted, dayOf, DAILY);
  const older = sorted.filter((time) => dayOf(time) < dayOf(daily.at(-1)));
  return [...daily, ...lastOfEach(older, weekOf, WEEKLY)];
}
