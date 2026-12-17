// Botões de lugares favoritos + estrela para favoritar o destino digitado.
// API prevista: criarFavoritos({ favoritos: string[], aoEscolher(lugar), aoAlternar(lugar) }) → HTMLElement
export function criarFavoritos({ favoritos = [], aoEscolher } = {}) {
  const el = document.createElement('div');
  el.className = 'chips';
  favoritos.forEach((lugar) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = lugar;
    b.addEventListener('click', () => aoEscolher?.(lugar));
    el.append(b);
  });
  return el;
}
