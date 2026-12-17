// Pequenos utilitários de interface.

const MAPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => MAPA[c]);

export function toast(msg, ms = 2600) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), ms);
}

/** Cabeçalho com botão voltar opcional. */
export const topo = (titulo, voltar) =>
  `<div class="topo">${voltar ? `<button class="voltar" data-voltar="${voltar}" aria-label="Voltar">‹</button>` : ''}<h1 style="flex:1">${esc(titulo)}</h1></div>`;

export function ligarVoltar(view) {
  view.querySelectorAll('[data-voltar]').forEach((b) => b.addEventListener('click', () => { location.hash = `#/${b.dataset.voltar}`; }));
}

/** Campo de foto (cupom). Retorna { html, ligar(view) → () => File|null }. */
export function campoFoto(id, rotulo) {
  return {
    html: `<label class="campo"><span>${rotulo}</span>
      <div class="foto-btn"><label class="btn btn--secundario btn--pequeno" for="${id}">📷 Tirar foto</label>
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
