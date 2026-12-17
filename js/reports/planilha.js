// Planilha .xlsx do relatório mensal com SheetJS (em /vendor, funciona offline).
// Abas: Viagens (com fórmulas), Abastecimentos e Resumo.
import { carregarScript, nomeArquivo } from './dados.js';
import { paraBR, hojeISO, inicioMes, fimMes, nomeMes } from '../lib/datas.js';

const MOEDA = '"R$" #,##0.00';
const KM = '#,##0';
const DEC = '#,##0.00';

export async function gerarPlanilha(d) {
  await carregarScript('vendor/xlsx.full.min.js');
  const XLSX = window.XLSX;
  const p = d.perfil;
  const r = d.resumo;
  const wb = XLSX.utils.book_new();
  const fmt = (ws, ref, z) => { if (ws[ref]) ws[ref].z = z; };

  // ---- Viagens ----
  const linhas = [['Data', 'Saída', 'Destino', 'KM inicial', 'KM final', 'KM', 'R$/litro', 'Combustível', 'Estac.', 'Total']];
  d.viagens.forEach((v) => linhas.push([paraBR(v.data), v.de, v.para, v.kmIni, v.kmFim, null, v.precoLitro, v.custoComb, v.estacionamento || null, null]));
  const ws = XLSX.utils.aoa_to_sheet(linhas);
  const ult = linhas.length; // última linha com viagem (1-based)
  for (let i = 2; i <= ult; i++) {
    ws[`F${i}`] = { t: 'n', f: `E${i}-D${i}`, v: d.viagens[i - 2].km, z: KM };
    ws[`J${i}`] = { t: 'n', f: `H${i}+I${i}`, v: Math.round(((d.viagens[i - 2].custoComb || 0) + (d.viagens[i - 2].estacionamento || 0)) * 100) / 100, z: MOEDA };
    ['D', 'E'].forEach((c) => fmt(ws, `${c}${i}`, KM));
    fmt(ws, `G${i}`, DEC);
    ['H', 'I'].forEach((c) => fmt(ws, `${c}${i}`, MOEDA));
  }
  const t = ult + 1;
  XLSX.utils.sheet_add_aoa(ws, [['TOTAL DO MÊS']], { origin: `A${t}` });
  ws[`F${t}`] = { t: 'n', f: `SUM(F2:F${ult})`, v: r.kmTrabalho, z: KM };
  ws[`H${t}`] = { t: 'n', f: `SUM(H2:H${ult})`, v: r.combustivel, z: MOEDA };
  ws[`I${t}`] = { t: 'n', f: `SUM(I2:I${ult})`, v: r.estacionamento, z: MOEDA };
  ws[`J${t}`] = { t: 'n', f: `SUM(J2:J${ult})`, v: r.total, z: MOEDA };
  ws['!ref'] = `A1:J${t}`;
  ws['!cols'] = [12, 22, 22, 11, 11, 7, 9, 13, 10, 12].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws, 'Viagens');

  // ---- Abastecimentos ----
  const ab = [['Data', 'KM painel', 'Combustível', 'Litros', 'R$/litro', 'Valor']];
  d.abastecimentos.forEach((a) => ab.push([paraBR(a.data), a.kmPainel, a.combustivel, a.litros, a.precoLitro, a.valor]));
  const ws2 = XLSX.utils.aoa_to_sheet(ab);
  for (let i = 2; i <= ab.length; i++) { fmt(ws2, `B${i}`, KM); fmt(ws2, `D${i}`, DEC); fmt(ws2, `E${i}`, DEC); fmt(ws2, `F${i}`, MOEDA); }
  ws2['!cols'] = [12, 12, 13, 10, 10, 12].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws2, 'Abastecimentos');

  // ---- Resumo ----
  const res = [
    [p.tituloRelatorio || 'Controle de Quilometragem'],
    [`Combustível e estacionamento · ${nomeMes(d.am)}`],
    [],
    ['Colaboradora', p.nome || ''],
    ['Veículo', [p.carro?.modelo, p.carro?.placa].filter(Boolean).join(' · ')],
    ['Consumo médio (km/l)', Number(d.consumo) || 0],
    ['Período', `${paraBR(inicioMes(d.am))} a ${paraBR(fimMes(d.am))}`],
    ['Data de entrega', paraBR(d.entrega)],
    [],
    ['Km a trabalho', null],
    ['Km pessoal (fora do reembolso)', r.kmPessoal],
    ['Viagens', r.viagens],
    ['Combustível', null],
    ['Estacionamento', null],
    ['Total a reembolsar', null],
    [],
    [`Gerado pelo app Rodei em ${paraBR(hojeISO())}`],
  ];
  const ws3 = XLSX.utils.aoa_to_sheet(res);
  ws3.B10 = { t: 'n', f: `Viagens!F${t}`, v: r.kmTrabalho, z: KM };
  ws3.B13 = { t: 'n', f: `Viagens!H${t}`, v: r.combustivel, z: MOEDA };
  ws3.B14 = { t: 'n', f: `Viagens!I${t}`, v: r.estacionamento, z: MOEDA };
  ws3.B15 = { t: 'n', f: `Viagens!J${t}`, v: r.total, z: MOEDA };
  fmt(ws3, 'B6', '0.0');
  ws3['!cols'] = [{ wch: 30 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, ws3, 'Resumo');

  const dados = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new File([dados], nomeArquivo(d, 'xlsx'), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
