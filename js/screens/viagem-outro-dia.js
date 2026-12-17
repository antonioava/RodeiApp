import { emConstrucao } from './esqueleto.js';

// Viagem de outro dia: data escolhida no calendário compacto (components/calendario.js),
// favoritos à mão, km inicial e final. Sem mapa e sem distância estimada.
export default function viagemOutroDia(view) {
  emConstrucao(view, 'Viagem de outro dia', 2, [
    'Calendário compacto (mês → meses, ano → anos, meses passados)',
    'Favoritos à mão',
    'Km inicial e final, estacionamento opcional',
  ]);
}
