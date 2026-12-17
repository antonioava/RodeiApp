// Monta os dados do relatório de um mês (usado na tela, no PDF e na planilha).
import api, { perfil } from '../data/api.js';
import { resumoMes, consumoMedio } from '../lib/calc.js';
import { dataEntrega } from '../lib/datas.js';

export async function dadosRelatorio(uid, am) {
  const p = perfil();
  const [viagens, abastecimentos, recentes] = await Promise.all([
    api.viagensDoMes(uid, am), api.abastecimentosDoMes(uid, am), api.ultimosAbastecimentos(uid, 10),
  ]);
  return {
    perfil: p,
    am,
    viagens,
    abastecimentos,
    resumo: resumoMes(viagens),
    consumo: consumoMedio(abastecimentos.length >= 2 ? abastecimentos : recentes) ?? p.kmlPadrao,
    entrega: dataEntrega(am, p.diaEntrega || 5),
  };
}

export const nomeArquivo = (d, ext) => {
  const nome = (d.perfil.nome || 'rodei').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').toLowerCase();
  return `relatorio-km-${d.am}-${nome}.${ext}`;
};

/** Carrega um script clássico (bibliotecas em /vendor) uma única vez. */
const carregados = new Map();
export function carregarScript(src) {
  if (!carregados.has(src)) {
    carregados.set(src, new Promise((ok, erro) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => erro(new Error(`Não foi possível carregar ${src}`));
      document.head.append(s);
    }));
  }
  return carregados.get(src);
}
