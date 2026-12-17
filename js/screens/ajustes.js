import { emConstrucao } from './esqueleto.js';
import { sair } from '../firebase/auth.js';

// Ajustes: nome, veículo e placa, consumo padrão e preço padrão, título do relatório,
// dia de entrega, "enviar para" e lembretes (ativa notificações via notifications/push.js).
export default function ajustes(view) {
  emConstrucao(view, 'Ajustes', 6, [
    'Nome, veículo e placa',
    'Consumo padrão (km/l) e preço padrão do litro',
    'Título do relatório, dia de entrega e "enviar para"',
    'Lembretes (exige o app na Tela de Início do iPhone)',
  ]);
  const b = document.createElement('button');
  b.className = 'btn btn--secundario';
  b.textContent = 'Sair';
  b.addEventListener('click', sair);
  view.append(b);
}
