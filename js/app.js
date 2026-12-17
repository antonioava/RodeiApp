// Ponto de entrada do Rodei.
import { configurado } from './firebase/config.js';

const view = document.getElementById('view');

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

async function iniciar() {
  if (!configurado) {
    view.innerHTML = `<div class="card"><h2>Falta configurar o Firebase</h2>
      <p>Preencha <code>js/firebase/config.js</code> seguindo <code>docs/configuracao-firebase.md</code>.</p></div>`;
    return;
  }

  // Imports dinâmicos: só carregam o Firebase depois de confirmar a configuração.
  const { aoMudarUsuario } = await import('./firebase/auth.js');
  const { carregarPerfil, ouvirPerfil } = await import('./data/db.js');
  const { enviarPendentes } = await import('./data/fotos.js');
  const router = await import('./router.js');
  const telas = {
    login: (await import('./screens/login.js')).default,
    inicio: (await import('./screens/inicio.js')).default,
    viagem: (await import('./screens/nova-viagem.js')).default,
    chegada: (await import('./screens/chegada.js')).default,
    'outro-dia': (await import('./screens/viagem-outro-dia.js')).default,
    abastecimento: (await import('./screens/abastecimento.js')).default,
    relatorio: (await import('./screens/relatorio.js')).default,
    ajustes: (await import('./screens/ajustes.js')).default,
  };

  let pararPerfil = null;
  let roteadorIniciado = false;

  aoMudarUsuario(async (usuario) => {
    const tabbar = document.getElementById('tabbar');
    pararPerfil?.();

    if (!usuario) {
      tabbar.hidden = true;
      view.replaceChildren();
      telas.login(view);
      return;
    }

    const perfil = await carregarPerfil(usuario.uid);
    router.definirContexto({ uid: usuario.uid, perfil });
    pararPerfil = ouvirPerfil(usuario.uid, (p) => router.definirContexto({ perfil: p }));
    enviarPendentes();

    tabbar.hidden = false;
    if (!roteadorIniciado) {
      Object.entries(telas).forEach(([nome, tela]) => nome !== 'login' && router.definirRota(nome, tela));
      roteadorIniciado = true;
      router.iniciarRoteador();
    } else {
      router.renderizar();
    }
  });
}

iniciar();
