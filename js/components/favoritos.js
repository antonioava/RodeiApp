// Botões de lugares favoritos. Ao tocar, preenche o campo indicado.
import { esc, icone } from '../lib/ui.js';

export function htmlFavoritos(favoritos = []) {
  if (!favoritos.length) return '';
  return `<div class="chips">${favoritos.map((f) => `<button type="button" class="chip" data-fav="${esc(f)}">${icone('estrela')}${esc(f)}</button>`).join('')}</div>`;
}

/** Liga a estrela (favoritar) ao campo de texto. */
export function ligarEstrela(input, botao, { favoritos, alternar }) {
  const atualizar = () => botao.classList.toggle('ativa', favoritos().includes(input.value.trim()));
  input.addEventListener('input', atualizar);
  botao.addEventListener('click', () => {
    const v = input.value.trim();
    if (!v) { input.focus(); return; }
    alternar(v);
    atualizar();
  });
  atualizar();
  return atualizar;
}
