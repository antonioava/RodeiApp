// Pequenos utilitários de interface.
import { icone } from './icones.js';
import { paraBR, hojeISO, deISO } from './datas.js';

export { icone };

const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => MAPA[c]);

export function toast(msg, ms = 2600) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), ms);
}

/** Cabeçalho da tela: botão voltar (quadrado) opcional, título e um elemento à direita. */
export const topo = (titulo, voltar = '', direita = '') =>
  `<header class="topo">${voltar ? `<a class="btn-quadrado" href="#/${voltar}" aria-label="Voltar">${icone('voltar')}</a>` : ''}
    <h1>${esc(titulo)}</h1>${direita}</header>`;

/** Mantido por compatibilidade: o botão voltar agora é um link. */
export const ligarVoltar = () => {};

/** Telas de formulário: escondem a barra de abas no celular e usam o botão fixo no rodapé. */
export const modoFormulario = (ativo) => document.body.classList.toggle('modo-form', ativo);

/** Botão de ação fixo no rodapé (celular) ou no fim da coluna (computador). */
export const rodapeAcao = (botaoHtml, infoHtml = '') =>
  `<div class="rodape-acao"><div class="rodape-acao__inner">${infoHtml ? `<p class="rodape-acao__info" id="rodape-info">${infoHtml}</p>` : '<p class="rodape-acao__info" id="rodape-info" hidden></p>'}${botaoHtml}</div></div>`;

/** "Hoje", "Ontem" ou dd/mm. */
export function quando(iso) {
  const hoje = hojeISO();
  if (iso === hoje) return 'Hoje';
  if (iso === hojeISO(new Date(deISO(hoje).getTime() - 86400000))) return 'Ontem';
  return paraBR(iso).slice(0, 5);
}

/** Ligação de um input de foto escondido; mostra a miniatura em `alvo`. Retorna () => File|null. */
export function ligarFoto(input, aoEscolher) {
  let arquivo = null;
  input.addEventListener('change', () => {
    arquivo = input.files[0] || null;
    if (arquivo) aoEscolher(URL.createObjectURL(arquivo), arquivo);
  });
  return () => arquivo;
}

/**
 * Folha (modal) simples. campos: [{ nome, rotulo, valor, tipo, inputmode, placeholder }].
 * Resolve com os valores digitados, ou null se cancelar.
 */
export function folha({ titulo, sub = '', campos = [], html = '', ok = 'Salvar', cancelar = 'Cancelar', perigo = false }) {
  return new Promise((resolver) => {
    const d = document.createElement('dialog');
    d.className = 'folha';
    d.innerHTML = `<form method="dialog" class="folha__caixa">
      <h2>${esc(titulo)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${html}
      ${campos.map((c) => `<input name="${c.nome}" aria-label="${esc(c.rotulo || c.nome)}" value="${esc(c.valor ?? '')}" type="${c.tipo || 'text'}"
        ${c.inputmode ? `inputmode="${c.inputmode}"` : ''} ${c.placeholder ? `placeholder="${esc(c.placeholder)}"` : ''}>`).join('')}
      <div class="folha__botoes"><button type="button" class="btn btn--claro" data-x>${esc(cancelar)}</button>
        <button class="btn${perigo ? ' btn--perigo' : ''}" value="ok">${esc(ok)}</button></div></form>`;
    document.body.append(d);
    const fechar = (v) => { d.close(); d.remove(); resolver(v); };
    d.querySelector('[data-x]').addEventListener('click', () => fechar(null));
    d.addEventListener('cancel', (e) => { e.preventDefault(); fechar(null); });
    d.addEventListener('click', (e) => { if (e.target === d) fechar(null); });
    d.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      fechar(Object.fromEntries(campos.map((c) => [c.nome, d.querySelector(`[name="${c.nome}"]`).value.trim()])));
    });
    d.showModal();
    d.querySelector('input')?.focus();
  });
}
