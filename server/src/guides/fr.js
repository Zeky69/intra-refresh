// Les guides en français. Le format est expliqué dans index.js.
export default {
  title: "Guides de l'intra 42",
  intro: "Les réponses courtes aux questions qui reviennent sur l'intra, les clusters et le cursus.",
  more: "Les autres guides",
  updated: "Mis à jour le",
  unofficial: "Site d'un étudiant, sans lien officiel avec l'école 42. L'intra officiel est sur intra.42.fr.",
  getTitle: "Essaie 42 Intra Refresh",
  getText: "Extension gratuite et open source pour Chrome, Brave, Edge, Opera et Firefox. Elle s'installe en une minute.",
  list: [
    {
      id: "intra", slug: "intra-42", name: "Intra 42 : adresses et connexion",
      title: "Intra 42 : connexion, adresses utiles et profil v3",
      desc: "Se connecter à l'intra 42, retrouver un mot de passe perdu et aller droit au profil, aux clusters, aux projets ou au Holy Graph.",
      h1: "L'intra 42, page par page",
      lead: "L'intra est le site interne des étudiants de l'école 42 : projets, évaluations, logtime, événements et clusters. Voici où trouver chaque chose.",
      parts: [
        ["Se connecter à l'intra 42", `<p>L'adresse officielle est <a href="https://intra.42.fr">intra.42.fr</a>. Il faut un compte 42 : le login est celui que ton campus t'a donné.</p>
<p>Mot de passe perdu ? La seule page à utiliser est celle de 42 : <a href="https://signin.intra.42.fr/users/password/new">signin.intra.42.fr</a>. Ne tape jamais ton mot de passe 42 sur un site dont l'adresse ne finit pas par <code>.intra.42.fr</code>.</p>`],
        ["Les adresses à garder en favoris", `<div class="table"><table>
<thead><tr><th>Page</th><th>À quoi elle sert</th></tr></thead><tbody>
<tr><td><a href="https://profile.intra.42.fr">profile.intra.42.fr</a></td><td>Accueil et profil : niveau, logtime, agenda, évaluations</td></tr>
<tr><td><a href="https://profile.intra.42.fr/slots">profile.intra.42.fr/slots</a></td><td>Tes créneaux de correction</td></tr>
<tr><td><a href="https://projects.intra.42.fr/projects/list">projects.intra.42.fr/projects/list</a></td><td>La liste des projets</td></tr>
<tr><td><a href="https://projects.intra.42.fr/projects/graph">projects.intra.42.fr/projects/graph</a></td><td>Le <a href="@graph">Holy Graph</a></td></tr>
<tr><td><a href="https://meta.intra.42.fr/clusters">meta.intra.42.fr/clusters</a></td><td>La <a href="@clusters">carte des clusters</a></td></tr>
<tr><td><a href="https://elearning.intra.42.fr">elearning.intra.42.fr</a></td><td>Les vidéos de cours</td></tr>
<tr><td><a href="https://shop.intra.42.fr">shop.intra.42.fr</a></td><td>La boutique, payée en points wallet</td></tr>
<tr><td><a href="https://companies.intra.42.fr">companies.intra.42.fr</a></td><td>Les offres de stage et d'emploi</td></tr>
<tr><td><a href="https://profile-v3.intra.42.fr">profile-v3.intra.42.fr</a></td><td>Le <a href="@v3">nouveau profil, dit v3</a></td></tr>
</tbody></table></div>`],
        ["Ancien profil ou profil v3", `<p>Deux versions du profil existent en ce moment. L'ancienne est sur <code>profile.intra.42.fr</code>, la nouvelle sur <code>profile-v3.intra.42.fr</code>. Si ton profil a changé d'un coup, ton compte est passé en v3 : <a href="@v3">voici ce que ça change et comment choisir</a>.</p>`],
        ["Rendre l'intra plus agréable", `<p>L'intra n'a pas de vrai réglage d'apparence. Des extensions de navigateur s'en chargent : thème sombre, cartes à déplacer, carte des clusters plus lisible. <a href="@home">42 Intra Refresh</a> en est une, et le <a href="@extensions">comparatif des extensions</a> présente aussi les autres.</p>`],
      ],
    },
    {
      id: "extensions", slug: "extensions-intra-42", name: "Les extensions pour l'intra 42",
      title: "Extensions pour l'intra 42 : laquelle choisir ?",
      desc: "42 Intra Refresh, Improved Intra 42, Better Intra : ce que fait chaque extension Chrome et Firefox de l'école 42, et laquelle prendre selon ton besoin.",
      h1: "Quelle extension pour l'intra 42 ?",
      lead: "Plusieurs étudiants ont créé des extensions pour améliorer l'intra. Elles sont gratuites et ne font pas toutes la même chose.",
      parts: [
        ["Le comparatif", `<p>Pour être clair : ce site est celui de 42 Intra Refresh. Les autres extensions sont décrites d'après leurs pages publiques, lues le 31 décembre 2026.</p>
<div class="table"><table>
<thead><tr><th>Extension</th><th>Son point fort</th><th>Navigateurs</th></tr></thead><tbody>
<tr><td><a href="@home">42 Intra Refresh</a></td><td>L'apparence et la personnalisation : {n} styles, cartes à déplacer, profil décoré, clusters et Holy Graph redessinés. Ancien profil et v3.</td><td>Chrome, Brave, Edge, Opera, Firefox</td></tr>
<tr><td><a href="https://github.com/FreekBes/improved_intra">Improved Intra 42</a></td><td>La plus connue : thème sombre, couleurs, bannière de profil, étoiles des projets « outstanding », logtime cumulé par semaine et par mois.</td><td>Chrome, Firefox (depuis GitHub)</td></tr>
<tr><td><a href="https://github.com/nicopasla/better-intra">Better Intra</a></td><td>Pensée pour le profil v3 : calendrier de logtime, carte des clusters, raccourcis, notifications d'évaluation. Certaines fonctions sont réservées à la Belgique.</td><td>Chrome, Firefox</td></tr>
</tbody></table></div>`],
        ["Laquelle prendre ?", `<ul>
<li><b>Tu veux changer l'allure de l'intra et composer ta page :</b> 42 Intra Refresh.</li>
<li><b>Tu veux un thème sombre simple, sur l'ancien intra :</b> Improved Intra 42 fait ça depuis des années.</li>
<li><b>Tu es sur la v3 et tu veux surtout des outils :</b> regarde Better Intra, surtout si ton campus est en Belgique.</li>
<li><b>Tu veux seulement une feuille de style :</b> des thèmes CSS pour l'extension Stylus existent aussi sur GitHub.</li>
</ul>`],
        ["Peut-on en installer plusieurs ?", `<p>42 Intra Refresh tient compte d'Improved Intra 42 et peut tourner à côté. Deux extensions qui changent les couleurs de la même page finissent quand même par se gêner : garde un seul thème actif. Si une page s'affiche mal, désactive-les une par une pour trouver laquelle est en cause.</p>`],
        ["Avant d'installer une extension", `<p>Une extension pour l'intra peut lire les pages de l'intra que tu ouvres. Prends trois minutes pour vérifier :</p>
<ul><li>que son code est public ;</li><li>qu'elle ne demande l'accès qu'aux sites dont elle a besoin ;</li><li>ce qu'elle garde sur toi, et comment l'effacer.</li></ul>
<p>Pour 42 Intra Refresh, le code est <a href="https://github.com/Zeky69/intra-refresh">sur GitHub</a> et ce qui est conservé est détaillé dans <a href="/fr#privacy">la partie vie privée</a>.</p>`],
      ],
    },
    {
      id: "themes", slug: "theme-intra-42", name: "Thèmes et mode sombre",
      title: "Thème intra 42 : mode sombre et {n} styles gratuits",
      desc: "Mettre l'intra 42 en mode sombre ou changer tout son style : {n} thèmes gratuits pour Chrome et Firefox, en images, avec les étapes d'installation.",
      h1: "Un thème pour l'intra 42",
      lead: "L'intra n'a pas de mode sombre intégré. Avec une extension, un clic suffit pour l'assombrir ou changer complètement son allure.",
      parts: [
        ["Mettre l'intra 42 en mode sombre", `<ol>
<li>Installe 42 Intra Refresh depuis le <a href="@home">site</a> : Chrome, Brave, Edge, Opera ou Firefox.</li>
<li>Recharge l'intra. Le style de départ est déjà sombre.</li>
<li>Clique sur l'icône de l'extension pour choisir un autre style ou une autre couleur.</li>
</ol><p>Chaque style se règle : fond, cartes, polices, arrondis, barres de progression. La couleur suit ta coalition, ou celle que tu préfères.</p>`],
        ["Quelques thèmes en images", `<p>Les mêmes informations, à la même place, avec une autre allure.</p>`, "looks"],
        ["Les {n} styles", `<p>Des plus calmes (Ligne, Graphite, Papier) aux plus dessinés (Manga, Anime, Kitsune, Sakura, Oni), en passant par les styles clairs comme Porcelaine ou Suisse.</p>`, "names"],
        ["Un style pour ton profil seulement", `<p>Ton profil peut porter un autre style que le reste de l'intra, avec une bannière, un cadre pour ta photo et des autocollants. Les autres le voient s'ils ont l'extension, sauf si tu coupes le partage. Un style se partage aussi par un simple lien.</p>`],
      ],
    },
    {
      id: "v3", slug: "intra-42-v3", name: "Le profil v3",
      title: "Intra 42 v3 : l'activer, la quitter, la personnaliser",
      desc: "Le profil v3 de l'intra 42 : son adresse, comment passer de l'ancien profil au nouveau, comment revenir en arrière et comment le personnaliser.",
      h1: "L'intra 42 v3",
      lead: "La v3 est la nouvelle version du profil de l'intra. Elle a sa propre adresse et chacun peut encore y entrer ou en sortir.",
      parts: [
        ["Où est le profil v3 ?", `<p>Sur <a href="https://profile-v3.intra.42.fr">profile-v3.intra.42.fr</a>. Une fois ton compte passé en v3, l'ancien accueil et les anciens profils t'y renvoient tout seuls. Les projets, le Holy Graph et les clusters gardent leurs adresses habituelles.</p>`],
        ["Activer ou quitter la v3", `<ol>
<li>Ouvre <a href="https://profile.intra.42.fr/v3_early_access">profile.intra.42.fr/v3_early_access</a> en étant connecté.</li>
<li>La page dit quelle version tu utilises et propose de passer à l'autre.</li>
<li>Attends quelques minutes : le changement n'est pas toujours immédiat.</li>
</ol><p>Le profil v3 est en accès anticipé. 42 peut changer cette page ou retirer l'ancien profil quand il le décide.</p>`],
        ["Mon extension ne marche plus sur la v3", `<p>C'est normal pour une extension écrite pour l'ancien profil : les pages de la v3 sont construites autrement. 42 Intra Refresh prend en charge les deux depuis la version 2.15, avec les mêmes styles, les mêmes cartes et la même disposition. Vérifie d'abord que ton extension est à jour, puis recharge la page.</p>`],
        ["Personnaliser le profil v3", `<p>Avec <a href="@home">42 Intra Refresh</a>, le bouton « Customize » de la barre du haut permet de déplacer, redimensionner ou masquer les cartes de la v3. Un <a href="@themes">thème</a> choisi sur l'ancien profil reste le même sur le nouveau.</p>`],
      ],
    },
    {
      id: "logtime", slug: "logtime-42", name: "Le logtime",
      title: "Logtime 42 : voir ses heures par semaine et par mois",
      desc: "Où voir son logtime à 42, ce qu'il compte, et comment suivre un objectif d'heures par semaine ou par mois sans faire le calcul soi-même.",
      h1: "Suivre son logtime à 42",
      lead: "Le logtime est le temps passé connecté sur les postes du campus. L'intra le montre jour par jour ; les totaux demandent un peu d'aide.",
      parts: [
        ["Ce que compte le logtime", `<p>L'intra additionne la durée de tes sessions sur les ordinateurs des clusters. Le travail sur ton portable n'y entre en général pas. Certains campus comptent aussi la présence dans le bâtiment, avec le badge : ce sont les règles de ton campus qui font foi, surtout si une bourse ou une alternance dépend de tes heures.</p>`],
        ["Où voir ses heures", `<p>Sur ton profil, le calendrier du logtime colore chaque jour selon le temps passé ; survole un jour pour lire sa durée. Le profil d'une autre personne montre le sien de la même façon.</p>`],
        ["Avoir le total par semaine", `<p>Avec <a href="@home">42 Intra Refresh</a>, la carte Logtime écrit les heures dans les cases et peut ajouter le total de chaque semaine. Tu choisis ce qui s'affiche dans « Customize ».</p>`],
        ["Se fixer un objectif", `<p>La carte « Logtime goal » prend un nombre d'heures par semaine ou par mois et les jours où tu viens. Elle dit ce qu'il reste à faire par jour.</p>
<p>Le calcul à la main : heures restantes ÷ jours de présence restants. Pour 35 h par semaine avec 14 h déjà faites et 3 jours devant toi, il reste 21 h, soit 7 h par jour.</p>`],
      ],
    },
    {
      id: "graph", slug: "holy-graph-42", name: "Le Holy Graph",
      title: "Holy Graph 42 : nouveau et ancien tronc commun",
      desc: "Le Holy Graph de l'école 42 expliqué : les projets du nouveau tronc commun et de l'ancien, anneau par anneau, de Libft à ft_transcendence.",
      h1: "Le Holy Graph de 42",
      lead: "Le Holy Graph est la carte des projets du cursus. On part du centre avec Libft et on avance d'un anneau à l'autre jusqu'à ft_transcendence.",
      parts: [
        ["Comment le lire", `<p>Chaque anneau est une étape du tronc commun : il faut finir ses projets et son examen pour ouvrir le suivant. Autour du tronc commun se trouvent les branches de spécialisation. Le graphe officiel est sur <a href="https://projects.intra.42.fr/projects/graph">projects.intra.42.fr/projects/graph</a>.</p>`, "graph"],
        ["Le nouveau tronc commun", `<p>Python remplace le C++, et plusieurs projets touchent à l'intelligence artificielle.</p>
<div class="table"><table><thead><tr><th>Anneau</th><th>Projets</th></tr></thead><tbody>
<tr><td>0</td><td>Libft</td></tr>
<tr><td>1</td><td>get_next_line, ft_printf, push_swap</td></tr>
<tr><td>2</td><td>Born2beroot, modules Python 00 à 10, A-Maze-ing, Exam Rank 02</td></tr>
<tr><td>3</td><td>Codexion, Fly-in, Call Me Maybe, Exam Rank 03</td></tr>
<tr><td>4</td><td>RAG against the machine, Pac-Man, NetPractice, Exam Rank 04</td></tr>
<tr><td>5</td><td>Agent Smith ou Tree_nity, The Answer Protocol, Inception, Exam Rank 05</td></tr>
<tr><td>6</td><td>ft_transcendence, Exam Rank 06</td></tr>
</tbody></table></div>`],
        ["L'ancien tronc commun", `<div class="table"><table><thead><tr><th>Anneau</th><th>Projets</th></tr></thead><tbody>
<tr><td>0</td><td>Libft</td></tr>
<tr><td>1</td><td>get_next_line, ft_printf, Born2beroot</td></tr>
<tr><td>2</td><td>push_swap, minitalk ou pipex, un projet graphique au choix (so_long, FdF ou fract-ol), Exam Rank 02</td></tr>
<tr><td>3</td><td>Philosophers, minishell, Exam Rank 03</td></tr>
<tr><td>4</td><td>Modules C++ 00 à 04, miniRT ou cub3D, NetPractice, Exam Rank 04</td></tr>
<tr><td>5</td><td>Modules C++ 05 à 09, webserv ou ft_irc, Inception, Exam Rank 05</td></tr>
<tr><td>6</td><td>ft_transcendence, Exam Rank 06</td></tr>
</tbody></table></div><p>Les deux listes suivent le graphe de l'intra fin décembre 2026. 42 peut les faire évoluer : en cas de doute, l'intra a raison.</p>`],
        ["Un Holy Graph plus lisible", `<p><a href="@home">42 Intra Refresh</a> redessine le graphe sans changer sa forme : les projets ne se touchent plus, leur nom reste affiché à tous les zooms, et on retrouve un projet avec la recherche ou les filtres. Il suit ta version du cursus.</p>`],
      ],
    },
    {
      id: "clusters", slug: "clusters-42", name: "Les clusters",
      title: "Clusters 42 : trouver une place libre ou un ami",
      desc: "La carte des clusters de l'école 42 : son adresse, comment lire un nom de poste, trouver une place libre et voir où sont tes amis.",
      h1: "Les clusters de 42",
      lead: "Un cluster est une grande salle d'ordinateurs. L'intra a une carte en direct qui montre qui est assis où, et ce qui est libre.",
      parts: [
        ["Voir la carte des clusters", `<p>Elle est sur <a href="https://meta.intra.42.fr/clusters">meta.intra.42.fr/clusters</a>, une fois connecté. Chaque onglet est une salle ou un étage. Quelques campus ont leur propre carte, sur un autre site : ton équipe pédagogique te donnera l'adresse.</p>`, "clusters"],
        ["Lire le nom d'un poste", `<p>Un poste s'écrit souvent comme <code>k1r2p3</code> : la salle (<code>k1</code>), la rangée (<code>r2</code>), puis la place dans la rangée (<code>p3</code>). La première lettre change d'un campus à l'autre.</p>`],
        ["Trouver quelqu'un", `<p>Ouvre son profil sur l'intra : si la personne est connectée, son poste est écrit en haut, sinon la page indique « Unavailable ».</p>`],
        ["Une carte plus lisible", `<p>Avec <a href="@home">42 Intra Refresh</a>, la carte donne le nombre de places libres, permet de zoomer et de choisir un autre campus. Une carte « amis » sur ton accueil dit aussi qui est en ligne, et à quel poste.</p>`],
      ],
    },
  ],
};
