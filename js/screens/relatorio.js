import { emConstrucao } from './esqueleto.js';

// Relatório por mês, com navegação para meses antigos (funciona mesmo com assinatura vencida).
// Total a receber (combustível + estacionamento), km a trabalho e km pessoal.
// Gera PDF (reports/pdf.js) e .xlsx (reports/planilha.js). "Enviar" usa navigator.share({ files }).
export default function relatorio(view) {
  emConstrucao(view, 'Relatório', 5, [
    'Navegação entre meses',
    'Total a receber, km a trabalho e km pessoal',
    'Gerar PDF e planilha (.xlsx)',
    'Botão "Enviar" com o compartilhar do iPhone',
  ]);
}
