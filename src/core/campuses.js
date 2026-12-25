// Les campus qui ont un plan des clusters, et l'adresse d'une place sur ce plan.
(() => {
  const I42 = globalThis.I42;
  const { CLUSTERS } = I42.page;

  // Campus qui ont un plan sur l'intra (numéros publics de l'API 42). Leurs étages et leurs plans sont toujours lus
  // dans leur page /campus/<numéro>/clusters, l'adresse que prévoit aussi le script du site.
  const CAMPUSES = {
    36: "Adelaide", 43: "Abu Dhabi", 14: "Amsterdam", 31: "Angoulême", 65: "Antananarivo", 46: "Barcelona", 71: "Beirut",
    21: "Benguerir", 51: "Berlin", 12: "Brussels (19)", 52: "Florence", 69: "Gyeongsan", 39: "Heilbronn", 13: "Helsinki",
    49: "Istanbul", 16: "Khouribga", 50: "Kocaeli", 47: "Lausanne", 62: "Le Havre", 38: "Lisboa", 57: "London", 68: "Luanda",
    59: "Luxembourg", 9: "Lyon", 22: "Madrid", 37: "Malaga", 48: "Mulhouse", 41: "Nice", 1: "Paris", 60: "Perpignan",
    58: "Porto", 56: "Prague", 25: "Québec", 30: "Rome", 20: "São Paulo", 29: "Seoul", 64: "Singapore", 55: "Tétouan",
    26: "Tokyo", 40: "Urduliz", 53: "Vienna", 67: "Warsaw", 44: "Wolfsburg",
  };

  const plain = (name) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  const idOf = (name) => Object.keys(CAMPUSES).find((id) => plain(CAMPUSES[id]) === plain(name)) ?? "";

  // Adresse d'une place : la carte s'ouvre au bon étage et la montre. Deux campus peuvent avoir une place du même nom :
  // campus : nom de celui où est la personne ; mine : le tien. "" : campus inconnu, on ne montre pas une place au hasard.
  function seatUrl(seat, campus, mine) {
    const hash = `#${encodeURIComponent(seat)}`;
    if (!campus || (mine && plain(campus) === plain(mine))) return CLUSTERS + hash;
    const id = idOf(campus);
    return id ? `${new URL(CLUSTERS).origin}/campus/${id}/clusters${hash}` : "";
  }

  I42.campuses = { CAMPUSES, seatUrl };
})();
