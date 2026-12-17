// Fachada de dados usada pelas telas. Aponta para o Firestore (uso real)
// ou para o modo demonstração (dados de exemplo guardados só neste aparelho).
//
// Mantém também uma cópia do perfil em memória, atualizada na hora,
// para as telas não dependerem do retorno do servidor (funciona offline).

const api = {};
let backend = null;
let perfilAtual = null;
const ouvintes = new Set();

export function usarBackend(mod) {
  backend = mod;
}

export const modoDemo = () => backend?.DEMO === true;
export const perfil = () => perfilAtual;
export const aoMudarPerfil = (cb) => { ouvintes.add(cb); return () => ouvintes.delete(cb); };

function definirPerfil(p) {
  perfilAtual = p;
  ouvintes.forEach((cb) => cb(p));
}
const mesclarPerfil = (campos) => definirPerfil({ ...perfilAtual, ...campos });

api.carregarPerfil = async (uid) => {
  definirPerfil(await backend.carregarPerfil(uid));
  backend.ouvirPerfil?.(uid, definirPerfil);
  return perfilAtual;
};

api.salvarAjustes = (uid, campos) => { mesclarPerfil(campos); backend.salvarAjustes(uid, campos); };

api.alternarFavorito = (uid, lugar) => {
  const favs = perfilAtual.favoritos || [];
  if (favs.includes(lugar)) {
    mesclarPerfil({ favoritos: favs.filter((f) => f !== lugar) });
    backend.removerFavorito(uid, lugar);
  } else {
    mesclarPerfil({ favoritos: [...favs, lugar] });
    backend.adicionarFavorito(uid, lugar);
  }
};

api.iniciarViagem = (uid, dados) => {
  mesclarPerfil({ viagemEmAndamento: { ...dados, iniciadaEm: Date.now() } });
  backend.iniciarViagem(uid, dados);
};
api.cancelarViagem = (uid) => { mesclarPerfil({ viagemEmAndamento: null }); backend.cancelarViagem(uid); };

api.salvarViagem = (uid, viagem, opcoes = {}) => {
  if (opcoes.limparAndamento !== false) mesclarPerfil({ viagemEmAndamento: null });
  return backend.salvarViagem(uid, viagem, opcoes);
};

for (const nome of [
  'atualizarViagem', 'excluirViagem', 'excluirAbastecimento', 'lugares', 'viagensDoMes', 'viagensEntre', 'ultimasViagens', 'lugaresUsados',
  'salvarAbastecimento', 'atualizarAbastecimento', 'abastecimentosDoMes', 'ultimosAbastecimentos',
  'ultimoRegistro', 'anexarFoto', 'enviarPendentes',
]) {
  api[nome] = (...args) => backend[nome](...args);
}

export default api;
