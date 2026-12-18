// Ponto de entrada do Rodei.
import { configurado } from './firebase/config.js';
import api, { usarBackend } from './data/api.js';
import * as router from './router.js';
import login from './screens/login.js';
import inicio from './screens/inicio.js';
import novaViagem from './screens/nova-viagem.js';
import chegada from './screens/chegada.js';
import viagemOutroDia from './screens/viagem-outro-dia.js';
import abastecimento from './screens/abastecimento.js';
import relatorio from './screens/relatorio.js';
import viagens from './screens/viagens.js';
import ajustes from './screens/ajustes.js';

const view = document.getElementById('view');
const tabbar = document.getElementById('tabbar');
const mostrarMenu = (sim) => { tabbar.hidden = !sim; document.getElementById('app').classList.toggle('app--sem-menu', !sim); };
const CHAVE_MODO = 'rodei-modo';

// Service worker (cache do app + notificações)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW não registrado', e));
}

// Aviso de offline
const banner = document.getElementById('offline-banner');
const atualizarOnline = () => { banner.hidden = navigator.onLine; };
window.addEventListener('online', atualizarOnline);
window.addEventListener('offline', atualizarOnline);
atualizarOnline();

Object.entries({
  inicio, viagens, viagem: novaViagem, chegada, 'outro-dia': viagemOutroDia, abastecimento, relatorio, ajustes,
}).forEach(([nome, tela]) => router.definirRota(nome, tela));

let roteadorIniciado = false;
async function entrarNoApp(uid, sair) {
  await api.carregarPerfil(uid);
  api.enviarPendentes();
  router.definirContexto({ uid, sair });
  mostrarMenu(true);
  if (!roteadorIniciado) { roteadorIniciado = true; router.iniciarRoteador(); } else router.renderizar();
}

function mostrarLogin(acoes) {
  router.definirContexto({ uid: null });
  mostrarMenu(false);
  view.replaceChildren();
  login(view, acoes);
}

async function abrirDemo() {
  localStorage.setItem(CHAVE_MODO, 'demo');
  usarBackend(await import('./data/demo.js'));
  await entrarNoApp('demo', () => { localStorage.removeItem(CHAVE_MODO); location.hash = ''; location.reload(); });
}

async function iniciar() {
  if (localStorage.getItem(CHAVE_MODO) === 'demo') { await abrirDemo(); return; }

  if (!configurado) {
    mostrarLogin({ entrar: async () => { throw new Error(); }, recuperarSenha: async () => {}, abrirDemo });
    return;
  }

  try {
    const auth = await import('./firebase/auth.js');
    usarBackend(await import('./data/firebase-backend.js'));
    const acoes = { entrar: auth.entrar, recuperarSenha: auth.recuperarSenha, abrirDemo };
    // Sair: desloga e recarrega a página do zero. Sem o recarregamento, a troca de endereço
    // fazia o roteador desenhar o Início por cima do login, já sem usuária (erro de permissão).
    let saindo = false;
    const sairDaConta = async () => {
      if (saindo) return;
      saindo = true;
      try { await auth.sair(); } catch (e) { console.error(e); }
      history.replaceState(null, '', location.pathname);
      location.reload();
    };
    auth.aoMudarUsuario(async (usuario) => {
      if (!usuario) { mostrarLogin(acoes); return; }
      try { await entrarNoApp(usuario.uid, sairDaConta); }
      catch (e) {
        console.error(e);
        mostrarMenu(false);
        view.innerHTML = `<div class="card"><h2>Não foi possível abrir seus dados</h2><p class="erro">${e.message}</p>
          <button class="btn" onclick="location.reload()">Tentar de novo</button></div>`;
      }
    });
  } catch (e) {
    // Sem internet no primeiro acesso (Firebase não carregou): oferece a demonstração.
    console.error(e);
    mostrarLogin({ entrar: async () => { throw Object.assign(new Error(), { code: 'auth/network-request-failed' }); }, recuperarSenha: async () => { throw new Error(); }, abrirDemo });
  }
}

iniciar();
