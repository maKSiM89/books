export const norm = (s: unknown): string =>
  String(s ?? '')
    .trim()
    .toLowerCase();

export const num = (v: unknown): number => {
  const n = parseFloat(
    String(v)
      .replace(',', '.')
      .replace(/[^\d.]/g, ''),
  );
  return isNaN(n) ? 0 : n;
};
