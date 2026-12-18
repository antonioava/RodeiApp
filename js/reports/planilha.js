// Planilha .xlsx do relatório mensal com SheetJS + estilos (xlsx-js-style, Apache-2.0, em /vendor; funciona offline).
// Abas: Viagens (com fórmulas), Abastecimentos e Resumo.
import { carregarScript, nomeArquivo } from './dados.js';
import { paraBR, hojeISO, inicioMes, fimMes, nomeMes } from '../lib/datas.js';

const MOEDA = '"R$" #,##0.00';
const KM = '#,##0';
const MOEDA_OU_VAZIO = '"R$" #,##0.00;-"R$" #,##0.00;""'; // zero fica em branco
const DEC = '#,##0.00';
const DATA = 'dd/mm/yyyy';
const VERDE = '0D5A46';
const VERDE_CLARO = 'E3EFE9';
const BORDA = { style: 'thin', color: { rgb: 'E7E4DC' } };
const bordas = { top: BORDA, bottom: BORDA, left: BORDA, right: BORDA };

/** Data AAAA-MM-DD como data de verdade no Excel (número de série). */
const serial = (iso) => { const [a, m, d] = iso.split('-').map(Number); return (Date.UTC(a, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000; };

/** Cabeçalho verde, bordas finas, números à direita e linha de total destacada. */
function estilizar(XLSX, ws, { total = 0, destaque = '' } = {}) {
  const faixa = XLSX.utils.decode_range(ws['!ref']);
  for (let R = faixa.s.r; R <= faixa.e.r; R++) {
    for (let C = faixa.s.c; C <= faixa.e.c; C++) {
      const ref = XLSX.utils.encode_cell({ r: R, c: C });
      const cel = ws[ref] || (ws[ref] = { t: 's', v: '' });
      const num = cel.t === 'n';
      const s = { font: { name: 'Calibri', sz: 11, color: { rgb: '14201B' } }, border: bordas, alignment: { vertical: 'center', horizontal: num ? 'right' : 'left' } };
      if (R === 0) { s.fill = { fgColor: { rgb: VERDE } }; s.font = { ...s.font, bold: true, color: { rgb: 'FFFFFF' } }; if (C >= 3) s.alignment.horizontal = 'right'; }
      if (total && R === total - 1) { s.fill = { fgColor: { rgb: VERDE_CLARO } }; s.font = { ...s.font, bold: true }; }
      if (ref === destaque) { s.fill = { fgColor: { rgb: VERDE } }; s.font = { ...s.font, bold: true, color: { rgb: 'FFFFFF' } }; }
      cel.s = s;
    }
  }
  ws['!rows'] = [{ hpt: 22 }];
}

export async function gerarPlanilha(d) {
  await carregarScript('vendor/xlsx-estilo.min.js');
  const XLSX = window.XLSX;
  const p = d.perfil;
  const r = d.resumo;
  const wb = XLSX.utils.book_new();
  const fmt = (ws, ref, z) => { if (ws[ref]) ws[ref].z = z; };

  // ---- Viagens ----
  const linhas = [['Data', 'Saída', 'Destino', 'KM inicial', 'KM final', 'KM', 'R$/litro', 'Combustível', 'Estac.', 'Total']];
  d.viagens.forEach((v) => linhas.push([{ t: 'n', v: serial(v.data), z: DATA }, v.de, v.para, v.kmIni, v.kmFim, null, v.precoLitro, v.custoComb, v.estacionamento || 0, null]));
  const ws = XLSX.utils.aoa_to_sheet(linhas);
  const ult = linhas.length; // última linha com viagem (1-based)
  for (let i = 2; i <= ult; i++) {
    ws[`F${i}`] = { t: 'n', f: `E${i}-D${i}`, v: d.viagens[i - 2].km, z: KM };
    ws[`J${i}`] = { t: 'n', f: `H${i}+I${i}`, v: Math.round(((d.viagens[i - 2].custoComb || 0) + (d.viagens[i - 2].estacionamento || 0)) * 100) / 100, z: MOEDA };
    ['D', 'E'].forEach((c) => fmt(ws, `${c}${i}`, KM));
    fmt(ws, `G${i}`, DEC);
    fmt(ws, `H${i}`, MOEDA);
    fmt(ws, `I${i}`, MOEDA_OU_VAZIO);
  }
  const t = ult + 1;
  XLSX.utils.sheet_add_aoa(ws, [['TOTAL DO MÊS']], { origin: `A${t}` });
  ws[`F${t}`] = { t: 'n', f: `SUM(F2:F${ult})`, v: r.kmTrabalho, z: KM };
  ws[`H${t}`] = { t: 'n', f: `SUM(H2:H${ult})`, v: r.combustivel, z: MOEDA };
  ws[`I${t}`] = { t: 'n', f: `SUM(I2:I${ult})`, v: r.estacionamento, z: MOEDA };
  ws[`J${t}`] = { t: 'n', f: `SUM(J2:J${ult})`, v: r.total, z: MOEDA };
  ws['!ref'] = `A1:J${t}`;
  ws['!cols'] = [12, 22, 22, 11, 11, 7, 9, 13, 10, 12].map((wch) => ({ wch }));
  estilizar(XLSX, ws, { total: t, destaque: `J${t}` });
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws, 'Viagens');

  // ---- Abastecimentos ----
  const ab = [['Data', 'KM painel', 'Combustível', 'Litros', 'R$/litro', 'Valor']];
  d.abastecimentos.forEach((a) => ab.push([{ t: 'n', v: serial(a.data), z: DATA }, a.kmPainel, a.combustivel, a.litros, a.precoLitro, a.valor]));
  const ws2 = XLSX.utils.aoa_to_sheet(ab);
  for (let i = 2; i <= ab.length; i++) { fmt(ws2, `B${i}`, KM); fmt(ws2, `D${i}`, DEC); fmt(ws2, `E${i}`, DEC); fmt(ws2, `F${i}`, MOEDA); }
  ws2['!cols'] = [12, 12, 13, 10, 10, 12].map((wch) => ({ wch }));
  estilizar(XLSX, ws2);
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
  ws3.A1.s = { font: { bold: true, sz: 16, color: { rgb: VERDE } } };
  ws3.A2.s = { font: { color: { rgb: '6B7570' } } };
  for (let i = 4; i <= 15; i++) if (ws3[`A${i}`]) ws3[`A${i}`].s = { font: { color: { rgb: '6B7570' } } };
  ['B4', 'B5', 'B6', 'B7', 'B8', 'B10', 'B11', 'B12', 'B13', 'B14'].forEach((c) => { if (ws3[c]) ws3[c].s = { font: { bold: true }, alignment: { horizontal: 'right' } }; });
  ws3.A15.s = { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: VERDE } } };
  ws3.B15.s = { font: { bold: true, sz: 13, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: VERDE } }, alignment: { horizontal: 'right' } };
  XLSX.utils.book_append_sheet(wb, ws3, 'Resumo');

  const dados = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new File([dados], nomeArquivo(d, 'xlsx'), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
