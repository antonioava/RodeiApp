// Roteador por hash (#/inicio, #/viagem, ...). Funciona no GitHub Pages sem configuração de servidor.

const rotas = new Map();
let contexto = {};

export const definirRota = (nome, tela) => rotas.set(nome, tela);
export const definirContexto = (ctx) => { contexto = { ...contexto, ...ctx }; };
export const ir = (nome) => { location.hash = `#/${nome}`; };

export async function renderizar() {
  if (!contexto.uid) return; // ninguém logado: a tela de login fica como está
  const [nome = 'inicio', ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const tela = rotas.get(nome) ?? rotas.get('inicio');
  const view = document.getElementById('view');

  document.querySelectorAll('#tabbar a').forEach((a) => a.classList.toggle('ativo', a.dataset.tab === ({ chegada: 'viagens', 'outro-dia': 'viagens', viagem: 'viagens', abastecimento: 'inicio' }[nome] || nome)));
  view.replaceChildren();
  view.className = 'view';
  document.body.classList.remove('modo-form');
  document.querySelectorAll('dialog.folha').forEach((d) => d.remove());
  try {
    await tela(view, { ...contexto, params });
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="card"><p class="erro">Algo deu errado: ${String(e.message).replace(/</g, '&lt;')}</p><a class="btn" href="#/inicio">Voltar ao início</a></div>`;
  }
  window.scrollTo(0, 0);
}

export function iniciarRoteador() {
  window.addEventListener('hashchange', renderizar);
  return renderizar();
}
