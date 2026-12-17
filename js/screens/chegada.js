import { emConstrucao } from './esqueleto.js';

// Chegada: km do painel na chegada → km rodados, litros (km ÷ consumo) e custo
// (litros × preço do último abastecimento). Estacionamento opcional, com valor e foto.
// Mostra "essa viagem vai te render R$ X".
// Usa: kmRodados, custoCombustivel, totalViagem, parametrosVigentes; salvarViagem; anexarFoto.
export default function chegada(view) {
  emConstrucao(view, 'Chegada', 2, [
    'Km do painel na chegada',
    'Cálculo de km, litros e custo',
    'Estacionamento opcional (valor + foto do cupom)',
    '"Essa viagem vai te render R$ X"',
  ]);
}
