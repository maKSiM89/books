/** Повертає +380XXXXXXXXX або null. */
export function normalizePhone(raw: string): string | null {
  let d = String(raw).replace(/\D/g, '');
  if (d.startsWith('0') && d.length === 10) d = '38' + d;
  if (d.startsWith('80') && d.length === 11) d = '3' + d;
  return /^380\d{9}$/.test(d) ? '+' + d : null;
}
