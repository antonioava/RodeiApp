import api, { perfil, modoDemo } from '../data/api.js';
import { kmPessoal } from '../lib/calc.js';
import { hojeISO } from '../lib/datas.js';
import { km as fmtKm, lerNumero } from '../lib/formato.js';
import { situacaoAssinatura } from '../lib/assinatura.js';
import { esc, toast, topo, icone } from '../lib/ui.js';
import { htmlFavoritos, ligarEstrela } from '../components/favoritos.js';

export function bloqueada() {
  return !modoDemo() && !situacaoAssinatura(perfil()).ativa;
}

export const htmlBloqueio = () => `<div class="card"><h2>${icone('cadeado')} Registros bloqueados</h2>
  <p class="sub">A assinatura está vencida há mais de 5 dias, então não dá para registrar viagens novas.
  Seus relatórios continuam disponíveis em <a href="#/relatorio">Relatório</a>.</p></div>`;

export const datalistLugares = (lugares) =>
  `<datalist id="lugares">${lugares.map((l) => `<option value="${esc(l)}">`).join('')}</datalist>`;

export default async function novaViagem(view, { uid }) {
  const p = perfil();
  if (p.viagemEmAndamento) { location.hash = '#/chegada'; return; }
  if (bloqueada()) { view.innerHTML = topo('Nova viagem') + htmlBloqueio(); return; }

  const [{ ultimoKm, ultimoDestino }, lugares] = await Promise.all([api.ultimoRegistro(uid), api.lugaresUsados(uid)]);

  view.innerHTML = `${topo('Nova viagem', '', 'Registre a saída agora e a chegada quando chegar.')}
    <form id="f" autocomplete="off" class="layout">
      <div class="layout__principal">
        <div class="card">
          <label class="campo campo--grande"><span>Km do painel na saída</span>
            <input name="kmIni" inputmode="numeric" pattern="[0-9]*" value="${ultimoKm ?? ''}" placeholder="Ex.: 48210" required>
            <small id="info-km">${ultimoKm ? `Último km registrado: ${fmtKm(ultimoKm)}` : 'Primeira viagem: digite o km que aparece no painel.'}</small></label>

          <label class="campo"><span>Saindo de</span><input name="de" list="lugares" value="${esc(ultimoDestino)}" placeholder="Ex.: Escritório" required></label>

          <label class="campo"><span>Indo para</span>
            <div class="campo-linha"><input name="para" list="lugares" placeholder="Para onde você vai?" required>
            <button type="button" class="estrela" id="estrela" aria-label="Salvar nos favoritos">${icone('estrela')}</button></div></label>
          <div id="favs">${htmlFavoritos(p.favoritos)}</div>
          ${datalistLugares(lugares)}
          <button class="btn btn--destaque" type="submit">${icone('carro')} Começar viagem</button>
        </div>
      </div>
      <aside class="layout__lado">
        <div class="card">
          <h2>${icone('calendario')} Esqueceu de registrar?</h2>
          <p class="sub" style="margin-bottom:14px">Se o celular descarregou e você anotou no papel, lance a viagem com a data certa.</p>
          <a class="btn btn--contorno" href="#/outro-dia">Viagem de outro dia</a>
        </div>
        <div class="card dica">${icone('info')}<span>Se o km do painel estiver maior que o último registrado, a diferença conta como <strong>uso pessoal</strong> e fica fora do reembolso.</span></div>
      </aside>
    </form>`;

  const f = view.querySelector('#f');
  const info = view.querySelector('#info-km');

  f.kmIni.addEventListener('input', () => {
    const v = lerNumero(f.kmIni.value);
    const pessoal = kmPessoal(ultimoKm, v);
    if (ultimoKm && v != null && v < ultimoKm) info.innerHTML = `<span class="erro">Menor que o último km registrado (${fmtKm(ultimoKm)}). Confira o painel.</span>`;
    else if (pessoal > 0) info.innerHTML = `<strong>${fmtKm(pessoal)} de uso pessoal</strong> desde o último registro (fica fora do reembolso).`;
    else info.textContent = ultimoKm ? `Último km registrado: ${fmtKm(ultimoKm)}` : '';
  });

  const atualizarEstrela = ligarEstrela(f.para, view.querySelector('#estrela'), {
    favoritos: () => perfil().favoritos || [],
    alternar: (lugar) => {
      api.alternarFavorito(uid, lugar);
      view.querySelector('#favs').innerHTML = htmlFavoritos(perfil().favoritos);
    },
  });
  view.querySelector('#favs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fav]');
    if (b) { f.para.value = b.dataset.fav; atualizarEstrela(); }
  });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const kmIni = lerNumero(f.kmIni.value);
    if (!(kmIni > 0)) { toast('Digite o km do painel.'); return; }
    if (ultimoKm && kmIni < ultimoKm && !confirm(`O km de saída é menor que o último registrado (${ultimoKm}). Continuar assim mesmo?`)) return;
    api.iniciarViagem(uid, {
      data: hojeISO(), de: f.de.value.trim(), para: f.para.value.trim(), kmIni, kmPessoal: kmPessoal(ultimoKm, kmIni),
    });
    toast('Boa viagem! Registre a chegada quando chegar.');
    location.hash = '#/inicio';
  });
}
