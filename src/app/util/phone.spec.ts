import { normalizePhone } from './phone';

describe('normalizePhone', () => {
  it('accepts local and international formats', () => {
    expect(normalizePhone('0501234567')).toBe('+380501234567');
    expect(normalizePhone('+380 50 123 45 67')).toBe('+380501234567');
    expect(normalizePhone('80501234567')).toBe('+380501234567');
  });
  it('rejects invalid numbers', () => {
    expect(normalizePhone('12345')).toBeNull();
    expect(normalizePhone('')).toBeNull();
  });
});
