import { esc, icone, decoEstrada } from '../lib/ui.js';

export default function login(view, { entrar, recuperarSenha, abrirDemo }) {
  view.className = 'view view--cheia';
  view.innerHTML = `<div class="login">
    <section class="login__marca">
      ${decoEstrada()}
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
        <button class="btn btn--fantasma" type="button" id="esqueci">Esqueci a senha</button>
        <div class="login__ou">ou</div>
        <button class="btn btn--contorno" type="button" id="demo">${icone('carro')} Ver demonstração</button>
      </form>
    </section>
  </div>`;
  const f = view.querySelector('#f');
  const msg = view.querySelector('#msg');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    try { await entrar(f.email.value.trim(), f.senha.value); }
    catch (err) { msg.textContent = err?.code === 'auth/network-request-failed' ? 'Sem internet para entrar agora.' : 'E-mail ou senha incorretos.'; }
  });
  view.querySelector('#esqueci').addEventListener('click', async () => {
    if (!f.email.value) { msg.textContent = 'Digite seu e-mail primeiro.'; return; }
    try { await recuperarSenha(f.email.value.trim()); msg.textContent = `Enviamos um link para ${esc(f.email.value)}.`; }
    catch { msg.textContent = 'Não foi possível enviar o link agora.'; }
  });
  view.querySelector('#demo').addEventListener('click', abrirDemo);
}
