// PDF do relatório mensal com jsPDF + jspdf-autotable (em /vendor, funcionam offline).
import { carregarScript, nomeArquivo } from './dados.js';
import { paraBR, hojeISO, inicioMes, fimMes, nomeMes } from '../lib/datas.js';

const VERDE = [13, 90, 70];
const AMBAR = [245, 166, 35];
const brl = (v) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const n = (v, c = 0) => (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });

export async function gerarPdf(d) {
  await carregarScript('vendor/jspdf.umd.min.js');
  await carregarScript('vendor/jspdf.plugin.autotable.min.js');
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const L = doc.internal.pageSize.getWidth();
  const M = 14;
  const p = d.perfil;
  const r = d.resumo;

  // Título
  doc.setFillColor(...VERDE);
  doc.rect(0, 0, L, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(p.tituloRelatorio || 'Relatório de quilometragem', M, 16);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(nomeMes(d.am).replace(/^./, (c) => c.toUpperCase()), L - M, 16, { align: 'right' });

  // Identificação
  doc.setTextColor(30, 36, 32);
  doc.setFontSize(10);
  const carro = [p.carro?.modelo, p.carro?.placa && `placa ${p.carro.placa}`].filter(Boolean).join(', ');
  const linhas = [
    ['Nome', p.nome || '—'], ['Veículo', carro || '—'], ['Consumo médio', `${n(d.consumo, 1)} km/l`],
    ['Período', `${paraBR(inicioMes(d.am))} a ${paraBR(fimMes(d.am))}`], ['Data de entrega', paraBR(d.entrega)],
  ];
  let y = 36;
  linhas.forEach(([k, v], i) => {
    const x = M + (i % 3) * 90;
    if (i === 3) y += 12;
    doc.setFont('helvetica', 'bold'); doc.text(`${k}:`, x, y);
    const largura = doc.getTextWidth(`${k}: `);
    doc.setFont('helvetica', 'normal'); doc.text(String(v), x + largura + 1, y);
  });

  // Resumo
  y += 10;
  const caixas = [
    ['Total a receber', brl(r.total), true], ['Combustível', brl(r.combustivel)], ['Estacionamento', brl(r.estacionamento)],
    ['Km a trabalho', `${n(r.kmTrabalho)} km`], ['Km pessoal', `${n(r.kmPessoal)} km`], ['Viagens', String(r.viagens)],
  ];
  const w = (L - 2 * M - 5 * 4) / 6;
  caixas.forEach(([k, v, destaque], i) => {
    const x = M + i * (w + 4);
    doc.setFillColor(...(destaque ? AMBAR : [230, 241, 237]));
    doc.roundedRect(x, y, w, 18, 2, 2, 'F');
    doc.setTextColor(...(destaque ? [58, 38, 0] : VERDE));
    doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.text(k, x + 3, y + 6);
    doc.setFontSize(12); doc.setFont('helvetica', 'bold'); doc.text(v, x + 3, y + 14);
  });
  doc.setTextColor(30, 36, 32);

  // Viagens
  doc.autoTable({
    startY: y + 26,
    head: [['Data', 'Saída', 'Destino', 'Km inicial', 'Km final', 'Km', 'R$/litro', 'Combustível', 'Estacionamento', 'Total']],
    body: d.viagens.map((v) => [
      paraBR(v.data), v.de, v.para, n(v.kmIni), n(v.kmFim), n(v.km), brl(v.precoLitro), brl(v.custoComb),
      v.estacionamento ? brl(v.estacionamento) : '—', brl((v.custoComb || 0) + (v.estacionamento || 0)),
    ]),
    foot: [['Total', '', '', '', '', n(r.kmTrabalho), '', brl(r.combustivel), brl(r.estacionamento), brl(r.total)]],
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 2 },
    headStyles: { fillColor: VERDE },
    footStyles: { fillColor: [230, 241, 237], textColor: VERDE, fontStyle: 'bold' },
    columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right' } },
    margin: { left: M, right: M },
  });

  // Abastecimentos
  let yA = doc.lastAutoTable.finalY + 10;
  if (yA > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); yA = 20; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
  doc.text('Abastecimentos do mês', M, yA);
  doc.autoTable({
    startY: yA + 3,
    head: [['Data', 'Km do painel', 'Combustível', 'Litros', 'R$/litro', 'Valor pago']],
    body: d.abastecimentos.length
      ? d.abastecimentos.map((a) => [paraBR(a.data), n(a.kmPainel), a.combustivel, n(a.litros, 2), brl(a.precoLitro), brl(a.valor)])
      : [['Nenhum abastecimento neste mês', '', '', '', '', '']],
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 2 },
    headStyles: { fillColor: VERDE },
    margin: { left: M, right: M },
  });

  // Rodapé (só na última página, sem número de página)
  const yF = Math.min(doc.lastAutoTable.finalY + 10, doc.internal.pageSize.getHeight() - 8);
  doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(92, 107, 101);
  doc.text(`Gerado pelo app Rodei em ${paraBR(hojeISO())}`, M, yF);

  const blob = doc.output('blob');
  return new File([blob], nomeArquivo(d, 'pdf'), { type: 'application/pdf' });
}
