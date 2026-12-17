import { esc } from '../lib/ui.js';

export default function login(view, { entrar, recuperarSenha, abrirDemo }) {
  view.innerHTML = `<div class="login">
    <div class="marca"><img class="marca__logo" src="assets/icons/icon-192.png" alt=""><h1>Rodei</h1>
      <p class="sub">Seus km de trabalho viram reembolso, sem caderno.</p></div>
    <form class="card" id="f">
      <label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="username" required></label>
      <label class="campo"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
      <button class="btn" type="submit">Entrar</button>
      <p class="erro" id="msg" role="alert"></p>
      <button class="btn btn--fantasma" type="button" id="esqueci">Esqueci a senha</button>
    </form>
    <button class="btn btn--secundario" type="button" id="demo">Ver demonstração</button>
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
