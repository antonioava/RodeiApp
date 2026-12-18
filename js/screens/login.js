import { icone } from '../lib/ui.js';

const deco = `<svg class="login__deco" viewBox="0 0 240 240" fill="none" aria-hidden="true">
  <path d="M20 250C40 170 120 190 150 130S200 40 260 30" stroke="rgba(255,255,255,.07)" stroke-width="46" stroke-linecap="round"/>
  <path d="M20 250C40 170 120 190 150 130S200 40 260 30" stroke="rgba(232,150,46,.6)" stroke-width="3" stroke-dasharray="10 12" stroke-linecap="round"/></svg>`;

export default function login(view, { entrar, recuperarSenha, abrirDemo }) {
  view.classList.add('view--cheia');
  view.innerHTML = `<div class="login">
    <section class="login__marca">
      ${deco}
      <img class="login__logo" src="assets/icons/icon-192.png" alt="">
      <h1>Rodei</h1>
      <p>Seus km de trabalho viram reembolso, sem caderno.</p>
      <ul class="login__beneficios">
        <li>${icone('carro')}Registre cada viagem em segundos</li>
        <li>${icone('carteira')}Veja quanto tem para receber no mês</li>
        <li>${icone('relatorio')}Gere o relatório em PDF e planilha</li>
      </ul>
    </section>
    <section class="login__form">
      <form class="card" id="f">
        <h2>Entrar na sua conta</h2>
        <label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="username" placeholder="voce@email.com" required></label>
        <label class="campo"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
        <button class="btn" type="submit">Entrar</button>
        <p class="erro" id="msg" role="alert"></p>
        <button class="btn-link" type="button" id="esqueci">Esqueci a senha</button>
        <div class="ou">ou</div>
        <button class="btn btn--claro" type="button" id="demo">${icone('carro')} Ver demonstração</button>
      </form>
    </section>
  </div>`;
  const f = view.querySelector('#f');
  const msg = view.querySelector('#msg');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = ''; msg.classList.remove('ok');
    try { await entrar(f.email.value.trim(), f.senha.value); }
    catch (err) { msg.textContent = err?.code === 'auth/network-request-failed' ? 'Sem internet para entrar agora.' : 'E-mail ou senha incorretos.'; }
  });
  view.querySelector('#esqueci').addEventListener('click', async () => {
    msg.classList.remove('ok');
    if (!f.email.value) { msg.textContent = 'Digite seu e-mail primeiro.'; return; }
    try { await recuperarSenha(f.email.value.trim()); msg.classList.add('ok'); msg.textContent = `Se esse e-mail tem conta no Rodei, o link chega em alguns minutos em ${f.email.value.trim()}. Confira também a caixa de spam (remetente noreply@rodei-10222.firebaseapp.com).`; }
    catch (err) { msg.textContent = err?.code === 'auth/invalid-email' ? 'Esse e-mail não parece válido.' : err?.code === 'auth/too-many-requests' ? 'Muitas tentativas. Espere alguns minutos e tente de novo.' : 'Não foi possível enviar o link agora.'; }
  });
  view.querySelector('#demo').addEventListener('click', abrirDemo);
}
