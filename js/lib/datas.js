// Datas sempre como texto 'AAAA-MM-DD' no fuso local (evita erros de fuso com Date/UTC).

const pad = (n) => String(n).padStart(2, '0');

export const hojeISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const anoMes = (iso) => iso.slice(0, 7); // 'AAAA-MM'
export const deISO = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
export const paraBR = (iso) => { const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; };

export const inicioMes = (am) => `${am}-01`;
export const fimMes = (am) => { const [a, m] = am.split('-').map(Number); return hojeISO(new Date(a, m, 0)); };
export const somarMeses = (am, n) => { const [a, m] = am.split('-').map(Number); const d = new Date(a, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeMes = (am) => { const [a, m] = am.split('-').map(Number); return `${MESES[m - 1]} de ${a}`; };

/**
 * Data de entrega do relatório do mês `am`.
 * PREMISSA (confirmar): o relatório de um mês é entregue no `diaEntrega` do mês seguinte.
 * Se o dia não existir no mês (ex.: 31 em fevereiro), usa o último dia.
 */
export function dataEntrega(am, diaEntrega) {
  const prox = somarMeses(am, 1);
  const ultimoDia = Number(fimMes(prox).slice(8));
  return `${prox}-${pad(Math.min(diaEntrega, ultimoDia))}`;
}

/** Dias úteis (seg–sex) entre duas datas, sem contar a inicial. Não considera feriados. */
export function diasUteisEntre(isoIni, isoFim) {
  let n = 0;
  const d = deISO(isoIni);
  const fim = deISO(isoFim);
  while (d < fim) {
    d.setDate(d.getDate() + 1);
    const dia = d.getDay();
    if (dia !== 0 && dia !== 6) n++;
  }
  return n;
}

/** Datas (ISO) de segunda a domingo da semana de `iso`, para o "troféu" de dias registrados. */
export function semanaDe(iso) {
  const d = deISO(iso);
  const deslocamento = (d.getDay() + 6) % 7; // segunda = 0
  d.setDate(d.getDate() - deslocamento);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return hojeISO(x); });
}
