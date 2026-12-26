// Les tables copiées sur Supabase : leurs colonnes, puis celles qui font la clé. L'ordre compte : les comptes d'abord.
export const TABLES = {
  users: [["id", "login", "rev"], ["id"]],
  sessions: [["hash", "user", "seen"], ["hash"]],
  saved: [["user", "key", "value", "rev"], ["user", "key"]],
  profiles: [["user", "body", "rev"], ["user"]],
  pictures: [["user", "kind", "id"], ["user", "kind"]],
  restored: [["user", "base", "floor", "best"], ["user"]],
  returned: [["user", "key", "known"], ["user", "key"]],
  counts: [["name", "n"], ["name"]],
};
