// Une demande au fond de l'extension (table TASKS de background/index.js).
export async function ask(message) {
  const answer = await chrome.runtime.sendMessage(message).catch(() => null);
  if (!answer || answer.error) throw new Error(answer?.error ?? "offline");
  return answer.value;
}
