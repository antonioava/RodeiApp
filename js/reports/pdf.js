// PDF do relatório mensal (modelo aprovado), com jsPDF + jspdf-autotable em /vendor (funciona offline).
import { carregarScript, nomeArquivo } from './dados.js';
import { paraBR, hojeISO, inicioMes, fimMes, nomeMes } from '../lib/datas.js';

const VERDE = [13, 90, 70];
const TEXTO = [20, 32, 27];
const SUAVE = [107, 116, 111];
const CINZA = [244, 243, 239];
const BORDA = [231, 228, 220];
const n = (v, c = 0) => (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const brl = (v) => `R$ ${n(v, 2)}`;

let logo = null;
async function carregarLogo() {
  if (logo) return logo;
  try {
    const blob = await (await fetch('assets/icons/icon-192.png')).blob();
    logo = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  } catch { logo = ''; }
  return logo;
}

export async function gerarPdf(d) {
  await carregarScript('vendor/jspdf.umd.min.js');
  await carregarScript('vendor/jspdf.plugin.autotable.min.js');
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const L = doc.internal.pageSize.getWidth();
  const M = 12;
  const p = d.perfil;
  const r = d.resumo;
  const mes = nomeMes(d.am).replace(/^./, (c) => c.toUpperCase());
  const comb = (d.abastecimentos[0]?.combustivel || 'gasolina').toLowerCase();

  // Cabeçalho
  const img = await carregarLogo();
  if (img) doc.addImage(img, 'PNG', M, 10, 13, 13);
  doc.setTextColor(...TEXTO); doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
  doc.text(p.tituloRelatorio || 'Controle de Quilometragem', M + 17, 16.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...SUAVE);
  doc.text(`Combustível e estacionamento · ${mes}`, M + 17, 21.5);
  doc.text('Período', L - M, 13.5, { align: 'right' });
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...TEXTO);
  doc.text(`${paraBR(inicioMes(d.am))} a ${paraBR(fimMes(d.am))}`, L - M, 19, { align: 'right' });

  // Identificação (4 colunas)
  let y = 29;
  const W = L - 2 * M;
  doc.setDrawColor(...BORDA); doc.setLineWidth(0.3);
  doc.roundedRect(M, y, W, 14, 2.5, 2.5, 'S');
  const carro = [p.carro?.modelo, p.carro?.placa].filter(Boolean).join(' · ') || '—';
  const info = [['COLABORADORA', p.nome || '—'], ['VEÍCULO', carro], ['CONSUMO MÉDIO', `${n(d.consumo, 1)} km/l (${comb})`], ['DATA DE ENTREGA', paraBR(d.entrega)]];
  info.forEach(([k, v], i) => {
    const x = M + (W / 4) * i;
    if (i) doc.line(x, y, x, y + 14);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(...SUAVE); doc.text(k, x + 4, y + 5);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(...TEXTO); doc.text(String(v), x + 4, y + 10.5, { maxWidth: W / 4 - 6 });
  });

  // Resumo (5 caixas, a última em verde)
  y += 18;
  const caixas = [['KM A TRABALHO', `${n(r.kmTrabalho)} km`], ['VIAGENS', String(r.viagens)], ['COMBUSTÍVEL', brl(r.combustivel)], ['ESTACIONAMENTO', brl(r.estacionamento)], ['TOTAL A REEMBOLSAR', brl(r.total)]];
  const gap = 3;
  const larg = [1, 1, 1, 1, 1.32];
  const unid = (W - gap * 4) / larg.reduce((a, b) => a + b, 0);
  let x = M;
  caixas.forEach(([k, v], i) => {
    const w = unid * larg[i];
    const ultimo = i === caixas.length - 1;
    doc.setFillColor(...(ultimo ? VERDE : CINZA));
    doc.roundedRect(x, y, w, 16, 2.5, 2.5, 'F');
    doc.setTextColor(...(ultimo ? [210, 232, 222] : SUAVE)); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.text(k, x + 3.5, y + 5.5);
    doc.setTextColor(...(ultimo ? [255, 255, 255] : TEXTO)); doc.setFont('helvetica', 'bold'); doc.setFontSize(ultimo ? 14 : 12); doc.text(v, x + 3.5, y + 12.5);
    x += w + gap;
  });

  // Viagens
  const base = {
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: { top: 1.6, bottom: 1.6, left: 2, right: 2 }, textColor: TEXTO, lineColor: BORDA },
    headStyles: { fillColor: VERDE, textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    margin: { left: M, right: M },
    didParseCell: (c) => { if (c.section === 'body') c.cell.styles.lineWidth = { bottom: 0.2 }; },
  };
  doc.autoTable({
    ...base,
    startY: y + 21,
    head: [['DATA', 'SAÍDA', 'DESTINO', 'KM INICIAL', 'KM FINAL', 'KM', 'R$/LITRO', 'COMBUST.', 'ESTAC.', 'TOTAL']],
    body: d.viagens.map((v) => [
      paraBR(v.data).slice(0, 5), v.de, v.para, n(v.kmIni), n(v.kmFim), n(v.km), n(v.precoLitro, 2), n(v.custoComb, 2),
      v.estacionamento ? n(v.estacionamento, 2) : '–', n((v.custoComb || 0) + (v.estacionamento || 0), 2),
    ]),
    showFoot: 'lastPage',
    foot: [['TOTAL', '', '', '', '', n(r.kmTrabalho), '', n(r.combustivel, 2), n(r.estacionamento, 2), n(r.total, 2)]],
    footStyles: { fillColor: [236, 234, 228], textColor: TEXTO, fontStyle: 'bold' },
    columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right', fontStyle: 'bold' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right', fontStyle: 'bold' } },
    didParseCell: (c) => {
      if (c.section === 'body') c.cell.styles.lineWidth = { bottom: 0.2 };
      if (c.section === 'head' && c.column.index >= 3) c.cell.styles.halign = 'right';
      if (c.section === 'foot' && c.column.index >= 3) c.cell.styles.halign = 'right';
      if (c.section === 'foot' && c.column.index === 9) c.cell.styles.textColor = VERDE;
    },
  });

  // Abastecimentos
  let yA = doc.lastAutoTable.finalY + 9;
  if (yA > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); yA = 18; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...TEXTO);
  doc.text('Abastecimentos do mês', M, yA);
  doc.autoTable({
    ...base,
    startY: yA + 3,
    head: [['DATA', 'KM PAINEL', 'LITROS', 'R$/LITRO', 'VALOR']],
    body: d.abastecimentos.length
      ? d.abastecimentos.map((a) => [paraBR(a.data).slice(0, 5), n(a.kmPainel), n(a.litros, 2), n(a.precoLitro, 2), n(a.valor, 2)])
      : [['Nenhum abastecimento neste mês', '', '', '', '']],
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
    didParseCell: (c) => {
      if (c.section === 'body') c.cell.styles.lineWidth = { bottom: 0.2 };
      if (c.section === 'head' && c.column.index >= 1) c.cell.styles.halign = 'right';
    },
  });

  // Rodapé (sem número de página)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...SUAVE);
  doc.text(`Gerado pelo app Rodei em ${paraBR(hojeISO())}`, M, doc.internal.pageSize.getHeight() - 10);

  const blob = doc.output('blob');
  return new File([blob], nomeArquivo(d, 'pdf'), { type: 'application/pdf' });
}
