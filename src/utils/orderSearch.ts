export function matchesOrder(query: string, ...fields: unknown[]): boolean {
  const normalize = (value: unknown) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const text = fields.map(normalize).join(' ');
  return normalize(query).trim().split(/\s+/).every(word => text.includes(word));
}
