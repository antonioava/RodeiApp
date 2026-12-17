// Placeholder das telas ainda não construídas. Some quando todas as etapas estiverem prontas.
export function emConstrucao(view, titulo, etapa, itens) {
  view.innerHTML = `
    <h1>${titulo}</h1>
    <div class="card aviso">
      <strong>Em construção (etapa ${etapa})</strong>
      <ul>${itens.map((i) => `<li>${i}</li>`).join('')}</ul>
    </div>`;
}
