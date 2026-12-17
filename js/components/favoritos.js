// Lugares: chips de favoritos e sugestões ("Última vez em dd/mm") ao digitar o destino.
import { esc, icone } from '../lib/ui.js';
import { paraBR } from '../lib/datas.js';

export function htmlFavoritos(favoritos = []) {
  if (!favoritos.length) return '';
  return `<p class="rotulo">Favoritos</p><div class="chips">${favoritos.map((f) =>
    `<button type="button" class="chip" data-fav="${esc(f)}">${icone('estrela')}${esc(f)}</button>`).join('')}</div>`;
}

const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function destacar(nome, termo) {
  const i = semAcento(nome).indexOf(semAcento(termo));
  if (!termo || i < 0) return esc(nome);
  return `${esc(nome.slice(0, i))}<b>${esc(nome.slice(i, i + termo.length))}</b>${esc(nome.slice(i + termo.length))}`;
}

/**
 * Liga um campo de lugar às sugestões.
 * lugares: [{ nome, ultima }]; favoritos(): string[]; alternar(nome): favorita/desfavorita.
 */
export function ligarSugestoes(input, caixa, { lugares, favoritos, alternar, aoEscolher }) {
  const render = () => {
    const termo = input.value.trim();
    if (!termo || document.activeElement !== input) { caixa.hidden = true; return; }
    const achados = lugares.filter((l) => semAcento(l.nome).includes(semAcento(termo)) && l.nome !== termo).slice(0, 4);
    if (!achados.length) { caixa.hidden = true; return; }
    const favs = favoritos();
    caixa.innerHTML = `<ul class="lista">${achados.map((l) => `<li data-nome="${esc(l.nome)}"><span class="lista__ic lista__ic--cinza">${icone('relogio')}</span>
      <div class="lista__corpo"><div class="lista__t">${destacar(l.nome, termo)}</div><div class="lista__s">Última vez em ${paraBR(l.ultima).slice(0, 5)}</div></div>
      <button type="button" class="estrela-btn${favs.includes(l.nome) ? ' ativa' : ''}" data-estrela aria-label="Favoritar">${icone('estrela')}</button></li>`).join('')}</ul>`;
    caixa.hidden = false;
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) caixa.hidden = true; }, 200));
  caixa.addEventListener('mousedown', (e) => e.preventDefault()); // mantém o foco no campo
  caixa.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    if (e.target.closest('[data-estrela]')) { alternar(li.dataset.nome); render(); return; }
    input.value = li.dataset.nome;
    caixa.hidden = true;
    input.blur();
    aoEscolher?.(li.dataset.nome);
  });
}

/** Estrela dentro do campo: favorita o que estiver digitado. */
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
