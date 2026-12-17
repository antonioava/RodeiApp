import { icone } from '../lib/ui.js';

export default function login(view, { entrar, recuperarSenha, abrirDemo }) {
  view.innerHTML = `<div class="login">
    <div class="login__marca"><img src="assets/icons/icon-192.png" alt=""><h1>Rodei</h1>
      <p>Registro de km, abastecimento e estacionamento em poucos toques. No fim do mês, o relatório sai pronto.</p></div>
    <form class="card" id="f">
      <label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="username" placeholder="voce@email.com" required></label>
      <label class="campo"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
      <button class="btn" type="submit">Entrar</button>
      <p class="erro" id="msg" role="alert"></p>
      <button class="btn-link" type="button" id="esqueci">Esqueci a senha</button>
      <div class="ou">ou</div>
      <button class="btn btn--claro" type="button" id="demo">${icone('carro')} Ver demonstração</button>
    </form>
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
    try { await recuperarSenha(f.email.value.trim()); msg.textContent = `Enviamos um link para ${f.email.value.trim()}.`; }
    catch { msg.textContent = 'Não foi possível enviar o link agora.'; }
  });
  view.querySelector('#demo').addEventListener('click', abrirDemo);
}
