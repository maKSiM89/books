/** Причина помилки так, як її повідомив сервер (з кодом Firebase, якщо є). */
export function reason(e: unknown): string {
  const { message, code } = (e ?? {}) as { message?: string; code?: string };
  if (!message) return String(e);
  return code && !message.includes(code) ? `${message} (${code})` : message;
}
