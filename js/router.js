// Roteador por hash (#/inicio, #/viagem, ...). Funciona no GitHub Pages sem configuração de servidor.

const rotas = new Map();
let contexto = {};

export const definirRota = (nome, tela) => rotas.set(nome, tela);
export const definirContexto = (ctx) => { contexto = { ...contexto, ...ctx }; };
export const ir = (nome) => { location.hash = `#/${nome}`; };

export async function renderizar() {
  const [nome = 'inicio', ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const tela = rotas.get(nome) ?? rotas.get('inicio');
  const view = document.getElementById('view');

  document.querySelectorAll('#tabbar a').forEach((a) => a.classList.toggle('ativo', a.dataset.tab === nome));
  view.replaceChildren();
  try {
    await tela(view, { ...contexto, params });
  } catch (e) {
    console.error(e);
    view.innerHTML = `<p class="erro">Algo deu errado: ${e.message}</p>`;
  }
  window.scrollTo(0, 0);
}

export function iniciarRoteador() {
  window.addEventListener('hashchange', renderizar);
  return renderizar();
}
