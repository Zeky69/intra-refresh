// Demandes au serveur 42beauty.
import "../shared/config.js";

export const SERVER = globalThis.I42_SERVER;

export async function ask(method, path, { token, body, wait = 15000 } = {}) {
  const response = await fetch(SERVER + path, {
    method, credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(wait),
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const { error } = await response.json().catch(() => ({}));
    throw Object.assign(new Error(error || `Error ${response.status}`), { status: response.status });
  }
  return response.json();
}
