const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const num = (casas) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

export const reais = (v) => brl.format(v || 0);
export const km = (v) => `${num(0).format(v || 0)} km`;
export const litros = (v) => `${num(2).format(v || 0)} L`;
export const kml = (v) => (v ? `${num(1).format(v)} km/l` : '—');

/** Lê número digitado com vírgula ou ponto ("5,89" ou "5.89"). */
export function lerNumero(texto) {
  if (texto == null || texto === '') return null;
  const t = String(texto).trim();
  // Com vírgula: "1.234,56" (pt-BR). Sem vírgula: "5.89" ou "1234".
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) ? n : null;
}
