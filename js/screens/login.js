import { entrar, recuperarSenha } from '../firebase/auth.js';

export default function login(view) {
  view.innerHTML = `
    <h1>Rodei</h1>
    <form class="card" id="f">
      <label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="username" required></label>
      <label class="campo"><span>Senha</span><input name="senha" type="password" autocomplete="current-password" required></label>
      <button class="btn" type="submit">Entrar</button>
      <p class="erro" id="msg"></p>
      <button class="btn btn--secundario" type="button" id="esqueci">Esqueci a senha</button>
    </form>`;
  const f = view.querySelector('#f');
  const msg = view.querySelector('#msg');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    try { await entrar(f.email.value.trim(), f.senha.value); }
    catch { msg.textContent = 'E-mail ou senha incorretos.'; }
  });
  view.querySelector('#esqueci').addEventListener('click', async () => {
    if (!f.email.value) { msg.textContent = 'Digite seu e-mail primeiro.'; return; }
    await recuperarSenha(f.email.value.trim());
    msg.textContent = 'Enviamos um link para redefinir a senha.';
  });
}
