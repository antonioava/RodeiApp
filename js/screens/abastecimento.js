import { emConstrucao } from './esqueleto.js';

// Abastecimento: valor pago, preço do litro e litros (preenche dois, o app calcula o terceiro),
// km do painel, tipo de combustível e foto do cupom (só comprovante).
// Usa: completarAbastecimento, consumoMedio; salvarAbastecimento; anexarFoto.
export default function abastecimento(view) {
  emConstrucao(view, 'Abastecimento', 4, [
    'Valor pago, preço do litro e litros (calcula o terceiro)',
    'Km do painel e tipo de combustível',
    'Foto do cupom',
    'Consumo médio a partir de 2 abastecimentos',
  ]);
}
