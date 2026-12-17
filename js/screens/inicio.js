import { emConstrucao } from './esqueleto.js';

// Início: valor a receber no mês (destaque), km a trabalho, nº de viagens,
// troféu de dias registrados na semana, aviso da data de entrega e últimas viagens.
// Usa: viagensDoMes, ultimasViagens (data/db.js); resumoMes (lib/calc.js); semanaDe, dataEntrega (lib/datas.js).
export default function inicio(view, ctx) {
  emConstrucao(view, `Olá${ctx.perfil?.nome ? `, ${ctx.perfil.nome}` : ''}!`, 3, [
    'Quanto você tem para receber no mês, em destaque',
    'Km a trabalho e número de viagens',
    'Troféu de dias registrados na semana',
    'Aviso da data de entrega',
    'Últimas viagens',
  ]);
}
