// Planilha .xlsx do relatório mensal com SheetJS (em /vendor, funciona offline).
import { carregarScript, nomeArquivo } from './dados.js';
import { paraBR, hojeISO, inicioMes, fimMes } from '../lib/datas.js';

export async function gerarPlanilha(d) {
  await carregarScript('vendor/xlsx.full.min.js');
  const XLSX = window.XLSX;
  const p = d.perfil;
  const r = d.resumo;
  const wb = XLSX.utils.book_new();

  const resumo = [
    [p.tituloRelatorio || 'Relatório de quilometragem'],
    [],
    ['Nome', p.nome || ''],
    ['Veículo', p.carro?.modelo || ''],
    ['Placa', p.carro?.placa || ''],
    ['Consumo médio (km/l)', Number(d.consumo) || 0],
    ['Período', `${paraBR(inicioMes(d.am))} a ${paraBR(fimMes(d.am))}`],
    ['Data de entrega', paraBR(d.entrega)],
    [],
    ['Total a receber (R$)', r.total],
    ['Combustível (R$)', r.combustivel],
    ['Estacionamento (R$)', r.estacionamento],
    ['Km a trabalho', r.kmTrabalho],
    ['Km pessoal', r.kmPessoal],
    ['Viagens', r.viagens],
    [],
    [`Gerado pelo app Rodei em ${paraBR(hojeISO())}`],
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(resumo);
  ws1['!cols'] = [{ wch: 24 }, { wch: 32 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'Resumo');

  const viagens = [['Data', 'Saída', 'Destino', 'Km inicial', 'Km final', 'Km', 'R$/litro', 'Combustível (R$)', 'Estacionamento (R$)', 'Total (R$)'],
    ...d.viagens.map((v) => [paraBR(v.data), v.de, v.para, v.kmIni, v.kmFim, v.km, v.precoLitro, v.custoComb, v.estacionamento || 0,
      Math.round(((v.custoComb || 0) + (v.estacionamento || 0)) * 100) / 100]),
    ['Total', '', '', '', '', r.kmTrabalho, '', r.combustivel, r.estacionamento, r.total]];
  const ws2 = XLSX.utils.aoa_to_sheet(viagens);
  ws2['!cols'] = [12, 22, 22, 11, 11, 8, 10, 16, 18, 12].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws2, 'Viagens');

  const abast = [['Data', 'Km do painel', 'Combustível', 'Litros', 'R$/litro', 'Valor pago (R$)'],
    ...d.abastecimentos.map((a) => [paraBR(a.data), a.kmPainel, a.combustivel, a.litros, a.precoLitro, a.valor])];
  const ws3 = XLSX.utils.aoa_to_sheet(abast);
  ws3['!cols'] = [12, 14, 14, 10, 10, 16].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws3, 'Abastecimentos');

  const dados = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new File([dados], nomeArquivo(d, 'xlsx'), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
