import { emConstrucao } from './esqueleto.js';

// Nova viagem: km de saída (pré-preenchido com o último km; se ela corrigir para mais,
// a diferença vira kmPessoal), "saindo de" (último destino), "indo para" (texto livre,
// sugestões de lugares usados, estrela para favoritar) e favoritos como botões.
// Se houver perfil.viagemEmAndamento, redireciona para #/chegada.
// Usa: ultimoRegistro, lugaresUsados, iniciarViagem, adicionarFavorito; kmPessoal; components/favoritos.js.
// Bloqueio: se situacaoAssinatura(perfil).ativa === false, mostra aviso e não deixa iniciar.
export default function novaViagem(view) {
  emConstrucao(view, 'Nova viagem', 2, [
    'Km do painel na saída (teclado numérico), já com o último km',
    'Saindo de (último destino) e indo para (com sugestões)',
    'Favoritos como botões e estrela para salvar',
    'Link para "viagem de outro dia"',
  ]);
}
