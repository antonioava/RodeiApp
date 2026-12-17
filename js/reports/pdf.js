// PDF do relatório mensal (etapa 5), com jsPDF + jspdf-autotable carregados sob demanda.
// Conteúdo: título (Ajustes), nome, veículo e placa, consumo médio, período, data de entrega,
// resumo, tabela de viagens (data, saída, destino, km inicial, km final, km, R$/litro,
// combustível, estacionamento, total), tabela de abastecimentos do mês e
// "Gerado pelo app Rodei em dd/mm/aaaa". Sem assinaturas, sem explicação do cálculo, sem nº de página.
// Retorna um Blob para download ou para navigator.share.
export async function gerarPdf(/* { perfil, am, viagens, abastecimentos, resumo } */) {
  throw new Error('PDF: a construir na etapa 5');
}
