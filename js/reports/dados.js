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
  const limpar = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[^\w]+/g, '_');
  const [ano, mes] = d.am.split('-').map(Number);
  const MESES = ['Janeiro', 'Fevereiro', 'Marco', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  return `Reembolso_${MESES[mes - 1]}_${ano}${d.perfil.nome ? `_${limpar(d.perfil.nome)}` : ''}.${ext}`;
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
