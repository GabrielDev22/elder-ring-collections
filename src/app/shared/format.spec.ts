import { formatNumber } from './format';

describe('formatNumber', () => {
  it('groups thousands with dots, including four-digit numbers', () => {
    expect(formatNumber(2200)).toBe('2.200');
    expect(formatNumber(25376)).toBe('25.376');
    expect(formatNumber(1000000)).toBe('1.000.000');
  });

  it('keeps small numbers and decimals in Spanish notation', () => {
    expect(formatNumber(120)).toBe('120');
    expect(formatNumber(3.5)).toBe('3,5');
  });

  it('shows a dash for missing values', () => {
    expect(formatNumber(null)).toBe('—');
    expect(formatNumber(undefined)).toBe('—');
    expect(formatNumber(Number.NaN)).toBe('—');
  });
});
