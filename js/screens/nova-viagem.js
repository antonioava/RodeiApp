import api, { perfil, modoDemo } from '../data/api.js';
import { kmPessoal } from '../lib/calc.js';
import { hojeISO } from '../lib/datas.js';
import { km as fmtKm, lerNumero } from '../lib/formato.js';
import { situacaoAssinatura } from '../lib/assinatura.js';
import { esc, toast, topo, icone, modoFormulario, rodapeAcao, ligarFoto } from '../lib/ui.js';
import { htmlFavoritos, ligarSugestoes, ligarEstrela } from '../components/favoritos.js';

/** Foto do painel na saída: fica guardada até a chegada, quando a viagem é salva. */
export const fotoSaida = { arquivo: null };

export function bloqueada() {
  return !modoDemo() && !situacaoAssinatura(perfil()).ativa;
}

export const htmlBloqueio = () => `<div class="alerta alerta--erro"><span class="alerta__ic">${icone('cadeado')}</span>
  <span class="alerta__txt"><strong>Registros pausados</strong><span>A assinatura venceu há mais de 5 dias. Seus relatórios continuam em <a href="#/relatorio">Relatório</a>.</span></span></div>`;

export const datalistLugares = (lugares) =>
  `<datalist id="lugares">${lugares.map((l) => `<option value="${esc(l.nome || l)}">`).join('')}</datalist>`;

const fmtNum = (n) => (n == null ? '' : Number(n).toLocaleString('pt-BR'));

export default async function novaViagem(view, { uid }) {
  const p = perfil();
  if (p.viagemEmAndamento) { location.hash = '#/chegada'; return; }
  if (bloqueada()) { view.innerHTML = topo('Nova viagem', 'inicio') + htmlBloqueio(); return; }

  const [{ ultimoKm, ultimoDestino }, lugares] = await Promise.all([api.ultimoRegistro(uid), api.lugares(uid)]);
  modoFormulario(true);
  fotoSaida.arquivo = null;

  view.innerHTML = `${topo('Nova viagem', 'inicio')}
    <form id="f" autocomplete="off" class="colunas">
      <div>
        <section class="card km-card">
          <div class="km-card__topo"><p class="rotulo">Km do painel na saída</p><span id="selo-km"></span></div>
          <div class="km-card__linha">
            <input name="kmIni" inputmode="numeric" pattern="[0-9.]*" value="${fmtNum(ultimoKm)}" placeholder="0" aria-label="Km do painel na saída" required>
            <label class="btn-foto" aria-label="Foto do painel">${icone('camera')}<input type="file" accept="image/*" capture="environment" id="foto"></label>
          </div>
          <p class="km-card__ajuda" id="ajuda-km">${ultimoKm ? 'Usou o carro pra algo pessoal? Toque no número e corrija. A diferença fica fora do reembolso.' : 'Primeira viagem: digite o km que aparece no painel.'}</p>
        </section>

        <p class="rotulo">Saindo de</p>
        <label class="lugar">${icone('pin')}<input name="de" value="${esc(ultimoDestino)}" placeholder="De onde você sai?" required>${ultimoDestino ? '<small>seu último destino</small>' : ''}</label>

        <p class="rotulo">Indo para</p>
        <label class="lugar lugar--destino">${icone('pin')}<input name="para" placeholder="Pra onde você vai?" required>
          <button type="button" class="estrela-btn" id="estrela" aria-label="Salvar nos favoritos">${icone('estrela')}</button></label>
        <div class="card sugestoes" id="sugestoes" hidden></div>
      </div>
      <div class="lateral">
        <div id="favs">${htmlFavoritos(p.favoritos)}</div>
        <a class="link-ajuda" href="#/outro-dia">Esqueceu de registrar? Adicionar viagem de outro dia</a>
        ${rodapeAcao(`<button class="btn" type="submit">${icone('carro')} Começar viagem</button>`)}
      </div>
    </form>`;

  const f = view.querySelector('#f');
  const selo = view.querySelector('#selo-km');
  const ajuda = view.querySelector('#ajuda-km');

  const atualizarKm = () => {
    const v = lerNumero(f.kmIni.value.replace(/\./g, ''));
    const pessoal = kmPessoal(ultimoKm, v);
    if (!ultimoKm || v == null) { selo.innerHTML = ''; return; }
    if (v === ultimoKm) {
      selo.innerHTML = `<span class="selo">${icone('check')} Igual ao último</span>`;
      ajuda.textContent = 'Usou o carro pra algo pessoal? Toque no número e corrija. A diferença fica fora do reembolso.';
    } else if (v > ultimoKm) {
      selo.innerHTML = `<span class="selo selo--ambar">+${fmtKm(pessoal)} pessoal</span>`;
      ajuda.innerHTML = `Desde o último registro (${fmtKm(ultimoKm)}) o carro rodou <strong>${fmtKm(pessoal)}</strong> por fora. Esse trecho fica fora do reembolso.`;
    } else {
      selo.innerHTML = `<span class="selo selo--erro">${icone('alerta')} Menor que o último</span>`;
      ajuda.textContent = `O último km registrado foi ${fmtKm(ultimoKm)}. Confira o painel.`;
    }
  };
  f.kmIni.addEventListener('input', atualizarKm);
  f.kmIni.addEventListener('focus', () => f.kmIni.select());
  f.kmIni.addEventListener('blur', () => { const v = lerNumero(f.kmIni.value.replace(/\./g, '')); if (v != null) f.kmIni.value = fmtNum(v); });
  atualizarKm();

  const foto = view.querySelector('.btn-foto');
  ligarFoto(view.querySelector('#foto'), (url, arquivo) => {
    fotoSaida.arquivo = arquivo;
    foto.querySelector('img')?.remove();
    foto.insertAdjacentHTML('beforeend', `<img src="${url}" alt="">`);
  });

  const favoritos = () => perfil().favoritos || [];
  const alternar = (lugar) => { api.alternarFavorito(uid, lugar); view.querySelector('#favs').innerHTML = htmlFavoritos(perfil().favoritos); atualizarEstrela(); };
  const atualizarEstrela = ligarEstrela(f.para, view.querySelector('#estrela'), { favoritos, alternar });
  ligarSugestoes(f.para, view.querySelector('#sugestoes'), { lugares, favoritos, alternar, aoEscolher: () => atualizarEstrela() });

  view.querySelector('#favs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fav]');
    if (!b) return;
    f.para.value = b.dataset.fav;
    atualizarEstrela();
  });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const kmIni = lerNumero(f.kmIni.value.replace(/\./g, ''));
    if (!(kmIni > 0)) { toast('Digite o km do painel.'); return; }
    if (!f.de.value.trim() || !f.para.value.trim()) { toast('Preencha de onde sai e pra onde vai.'); return; }
    if (ultimoKm && kmIni < ultimoKm && !confirm(`O km de saída é menor que o último registrado (${fmtKm(ultimoKm)}). Continuar assim mesmo?`)) return;
    api.iniciarViagem(uid, {
      data: hojeISO(), de: f.de.value.trim(), para: f.para.value.trim(), kmIni, kmPessoal: kmPessoal(ultimoKm, kmIni),
    });
    toast('Boa viagem! Registre a chegada quando chegar.');
    location.hash = '#/inicio';
  });
}
