const decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/**
 * Spanish number formatting shared by the server and the browser (same output on both sides,
 * so hydration never disagrees). es-ES leaves 4-digit numbers ungrouped; group them too so
 * "2.200" and "25.376" read alike.
 */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (Number.isInteger(value) && Math.abs(value) >= 1000) {
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  return decimal.format(value);
}
