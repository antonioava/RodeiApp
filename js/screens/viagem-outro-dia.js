import api, { perfil } from '../data/api.js';
import { hojeISO, paraBR } from '../lib/datas.js';
import { toast, topo, icone, modoFormulario, rodapeAcao } from '../lib/ui.js';
import { criarCalendario } from '../components/calendario.js';
import { htmlFavoritos, ligarSugestoes, ligarEstrela } from '../components/favoritos.js';
import { bloqueada, htmlBloqueio } from './nova-viagem.js';
import { parametros, htmlEstacionamento, ligarEstacionamento, htmlCalculo, calcular, telaComemoracao, lerKm, fmtKmNum } from './viagem-comum.js';

export default async function viagemOutroDia(view, { uid }) {
  if (bloqueada()) { view.innerHTML = topo('Viagem de outro dia', 'viagem') + htmlBloqueio(); return; }
  const [lugares, params] = await Promise.all([api.lugares(uid), parametros(uid)]);
  modoFormulario(true);
  let data = hojeISO();

  view.innerHTML = `${topo('Viagem de outro dia', 'viagens')}
    <form id="f" autocomplete="off" class="colunas">
      <div>
        <p class="rotulo">Dia da viagem · <span id="dia" class="verde">${paraBR(data)}</span></p>
        <div id="cal"></div>
        <p class="rotulo">Saindo de</p>
        <label class="lugar">${icone('pin')}<input name="de" placeholder="De onde saiu?" required></label>
        <div class="card sugestoes" id="sug-de" hidden></div>
        <p class="rotulo">Indo para</p>
        <label class="lugar lugar--destino">${icone('pin')}<input name="para" placeholder="Pra onde foi?" required>
          <button type="button" class="estrela-btn" id="estrela" aria-label="Salvar nos favoritos">${icone('estrela')}</button></label>
        <div class="card sugestoes" id="sug-para" hidden></div>
        <div id="favs">${htmlFavoritos(perfil().favoritos)}</div>
      </div>
      <div class="lateral">
        <div class="caixas">
          <label class="caixa"><span>Km inicial</span><input name="kmIni" inputmode="numeric" pattern="[0-9.]*" placeholder="0" required></label>
          <label class="caixa"><span>Km final</span><input name="kmFim" inputmode="numeric" pattern="[0-9.]*" placeholder="0" required></label>
        </div>
        ${htmlCalculo(params)}
        ${htmlEstacionamento()}
        ${rodapeAcao(`<button class="btn" type="submit">${icone('check')} Salvar viagem</button>`)}
      </div>
    </form>`;

  view.querySelector('#cal').append(criarCalendario({
    valor: data,
    aoEscolher: (iso) => { data = iso; view.querySelector('#dia').textContent = paraBR(iso); },
  }));

  const f = view.querySelector('#f');
  let dados = null;
  const atualizar = () => { dados = calcular(view, { kmIni: lerKm(f.kmIni.value), kmFim: lerKm(f.kmFim.value), estacionamento: e.valor() }, params); };
  const e = ligarEstacionamento(view, atualizar);
  for (const c of [f.kmIni, f.kmFim]) {
    c.addEventListener('input', atualizar);
    c.addEventListener('blur', () => { const n = lerKm(c.value); if (n) c.value = fmtKmNum(n); });
  }

  const favoritos = () => perfil().favoritos || [];
  const alternar = (lugar) => { api.alternarFavorito(uid, lugar); view.querySelector('#favs').innerHTML = htmlFavoritos(perfil().favoritos); atualizarEstrela(); };
  const atualizarEstrela = ligarEstrela(f.para, view.querySelector('#estrela'), { favoritos, alternar });
  ligarSugestoes(f.de, view.querySelector('#sug-de'), { lugares, favoritos, alternar });
  ligarSugestoes(f.para, view.querySelector('#sug-para'), { lugares, favoritos, alternar, aoEscolher: () => atualizarEstrela() });

  // Favorito preenche o primeiro campo vazio (saída, depois destino).
  view.querySelector('#favs').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-fav]');
    if (!b) return;
    if (!f.de.value.trim()) f.de.value = b.dataset.fav;
    else f.para.value = b.dataset.fav;
    atualizarEstrela();
  });

  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    atualizar();
    if (!f.de.value.trim() || !f.para.value.trim()) { toast('Preencha de onde saiu e pra onde foi.'); return; }
    if (!dados) { toast('Confira os km: o final precisa ser maior que o inicial.'); return; }
    const id = api.salvarViagem(uid, {
      data, de: f.de.value.trim(), para: f.para.value.trim(), kmIni: lerKm(f.kmIni.value), kmFim: lerKm(f.kmFim.value),
      km: dados.km, kmPessoal: 0, kml: dados.kml, precoLitro: dados.precoLitro, custoComb: dados.custoComb,
      estacionamento: dados.estacionamento, fotoEstacionamento: null,
    }, { limparAndamento: false });
    const foto = e.arquivo();
    if (foto) api.anexarFoto(uid, 'viagens', id, 'fotoEstacionamento', foto);
    telaComemoracao(view, dados.total, `Viagem de ${paraBR(data)} registrada!`);
  });
}
