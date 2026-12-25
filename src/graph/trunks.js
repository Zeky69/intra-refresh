// Holy Graph : les places du tronc commun, pour chaque version du cursus. Des données, aucun calcul.
// Elles ne sont pas dans la réponse du site : c'est son script qui les écrit. Un anneau par ligne, du centre vers le bord :
// l'angle de départ en degrés, puis les projets à égale distance.
// "a" : un projet ; "a|b" : les deux versions du même, la seconde prend la place si elle seule est faite ;
// { any } : un au choix ; { all } : des modules autour d'un point ; kind : exam ou big.
(() => {
  const G = I42.graph;
  if (!G) return;

  const exam = (n, next) => ({ kind: "exam", slug: next ? `42next-exam-rank-0${n}|exam-rank-0${n}` : `exam-rank-0${n}|42next-exam-rank-0${n}` });
  const modules = (name, ...ids) => ({ all: ids.map((id) => `${name}-module-${id}`) });
  const last = (next) => [50, { kind: "big", slug: "ft_transcendence" }, "42_collaborative_resume", exam(6, next)];

  // Numéro du cursus, puis version.
  const TRUNKS = { 21: {
    "42next": [
      [0, "42cursus-libft"],
      [0, "42cursus-get_next_line", "42cursus-ft_printf", "42next-push_swap|42cursus-push_swap"],
      [
        75, "42next-born2beroot|born2beroot", exam(2, true),
        modules("python", "00", "01", "02", "03", "04"), modules("python", "05-bis", "06-bis", "09", "10"), modules("python", "05", "06", "07", "08"),
        "a-maze-ing",
      ],
      [-65, exam(3, true), "codexion", "fly-in", "call-me-maybe"],
      [150, exam(4, true), "rag-against-the-machine", "pac-man", "netpractice"],
      [-150, exam(5, true), { any: ["agent-smith", "tree_nity"] }, "the-answer-protocol", "inception"],
      last(true),
    ],
    default: [
      [0, "42cursus-libft"],
      [0, "42cursus-get_next_line", "42cursus-ft_printf", "born2beroot|42next-born2beroot"],
      [
        75, { any: ["42cursus-fract-ol", "42cursus-fdf", "so_long"] }, { any: ["minitalk", "pipex"] },
        "42cursus-push_swap|42next-push_swap", "ft_server", exam(2),
      ],
      [-65, "42cursus-philosophers", "42cursus-minishell", exam(3)],
      [150, modules("cpp", "00", "01", "02", "03", "04"), { any: ["minirt", "cub3d"] }, "netpractice", exam(4)],
      [-150, { any: ["webserv", "ft_irc"] }, modules("cpp", "05", "06", "07", "08", "09"), "inception", exam(5)],
      last(false),
    ],
  } };
  const VERSIONS = [["42next", "New common core"], ["default", "Old common core"]];

  Object.assign(G, { TRUNKS, VERSIONS });
})();
