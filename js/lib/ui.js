// Pequenos utilitários de interface.
import { icone } from './icones.js';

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

/** Cabeçalho da tela, com botão voltar e subtítulo opcionais. */
export const topo = (titulo, voltar, sub = '') =>
  `<header class="topo">${voltar ? `<button class="voltar" data-voltar="${voltar}" aria-label="Voltar">${icone('voltar')}</button>` : ''}
    <div class="topo__textos"><h1>${esc(titulo)}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div></header>`;

/** Desenho decorativo de estrada usado no fundo dos destaques verdes. */
export const decoEstrada = () => `<svg class="hero__deco" viewBox="0 0 240 240" fill="none" aria-hidden="true">
  <path d="M20 250C40 170 120 190 150 130S200 40 260 30" stroke="rgba(255,255,255,.07)" stroke-width="46" stroke-linecap="round"/>
  <path d="M20 250C40 170 120 190 150 130S200 40 260 30" stroke="rgba(245,166,35,.55)" stroke-width="3" stroke-dasharray="10 12" stroke-linecap="round"/></svg>`;

/** Aviso com ícone; se tiver link, vira um bloco clicável com seta. */
export const aviso = (html, { ic = 'info', tipo = '', link = '' } = {}) => {
  const classe = `aviso${tipo ? ` aviso--${tipo}` : ''}`;
  const corpo = `${icone(ic)}<div class="aviso__texto">${html}</div>${link ? icone('avancar', 'aviso__seta') : ''}`;
  return link ? `<a href="${link}" class="${classe}">${corpo}</a>` : `<div class="${classe}">${corpo}</div>`;
};

export function ligarVoltar(view) {
  view.querySelectorAll('[data-voltar]').forEach((b) => b.addEventListener('click', () => { location.hash = `#/${b.dataset.voltar}`; }));
}

/** Campo de foto (cupom). Retorna { html, ligar(view) → () => File|null }. */
export function campoFoto(id, rotulo) {
  return {
    html: `<label class="campo"><span>${rotulo}</span>
      <div class="foto-btn"><label class="btn btn--pequeno" for="${id}">${icone('camera')} Tirar foto</label>
      <input id="${id}" type="file" accept="image/*" capture="environment"><img class="foto-preview" id="${id}-prev" hidden alt=""></div></label>`,
    ligar(view) {
      const input = view.querySelector(`#${id}`);
      const prev = view.querySelector(`#${id}-prev`);
      input.addEventListener('change', () => {
        const f = input.files[0];
        if (f) { prev.src = URL.createObjectURL(f); prev.hidden = false; }
      });
      return () => input.files[0] || null;
    },
  };
}
