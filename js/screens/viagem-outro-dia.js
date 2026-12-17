import api, { perfil } from '../data/api.js';
import { lerNumero } from '../lib/formato.js';
import { hojeISO, paraBR } from '../lib/datas.js';
import { toast, topo, ligarVoltar } from '../lib/ui.js';
import { criarCalendario } from '../components/calendario.js';
import { htmlFavoritos, ligarEstrela } from '../components/favoritos.js';
import { bloqueada, htmlBloqueio, datalistLugares } from './nova-viagem.js';
import { parametros, htmlEstacionamento, htmlResultado, calcular, telaComemoracao } from './viagem-comum.js';

export default async function viagemOutroDia(view, { uid }) {
  if (bloqueada()) { view.innerHTML = topo('Viagem de outro dia', 'viagem') + htmlBloqueio(); ligarVoltar(view); return; }
  const [lugares, params] = await Promise.all([api.lugaresUsados(uid), parametros(uid)]);
  const estac = htmlEstacionamento();
  let data = hojeISO();

  view.innerHTML = `${topo('Viagem de outro dia', 'viagem')}
    <p class="sub" style="margin-bottom:12px">Para quando o celular descarregou e você anotou no papel.</p>
    <div id="cal"></div>
    <form id="f" autocomplete="off">
      <div class="card">
        <p style="margin-top:0"><strong>Dia: <span id="dia">${paraBR(data)}</span></strong></p>
        <label class="campo"><span>Saindo de</span><input name="de" list="lugares" required></label>
        <div id="favs-de">${htmlFavoritos(perfil().favoritos)}</div>
        <label class="campo"><span>Indo para</span>
          <div class="campo-linha"><input name="para" list="lugares" required>
          <button type="button" class="estrela" id="estrela" aria-label="Salvar nos favoritos">★</button></div></label>
        <div id="favs-para">${htmlFavoritos(perfil().favoritos)}</div>
        <div class="grade-2">
          <label class="campo"><span>Km inicial</span><input name="kmIni" inputmode="numeric" pattern="[0-9]*" required></label>
          <label class="campo"><span>Km final</span><input name="kmFim" inputmode="numeric" pattern="[0-9]*" required></label>
        </div>
      </div>
      ${datalistLugares(lugares)}
      ${estac.html}
      ${htmlResultado()}
      <button class="btn btn--destaque" type="submit">Salvar viagem</button>
    </form>`;
  ligarVoltar(view);

  view.querySelector('#cal').append(criarCalendario({
    valor: data,
    aoEscolher: (iso) => { data = iso; view.querySelector('#dia').textContent = paraBR(iso); },
  }));

  const f = view.querySelector('#f');
  let dados = null;
  const atualizar = () => {
    dados = calcular(view, { kmIni: lerNumero(f.kmIni.value), kmFim: lerNumero(f.kmFim.value), estacionamento: e.valor() }, params);
  };
  const e = estac.ligar(view, atualizar);
  f.kmIni.addEventListener('input', atualizar);
  f.kmFim.addEventListener('input', atualizar);

  const atualizarEstrela = ligarEstrela(f.para, view.querySelector('#estrela'), {
    favoritos: () => perfil().favoritos || [],
    alternar: (lugar) => {
      api.alternarFavorito(uid, lugar);
      view.querySelector('#favs-de').innerHTML = htmlFavoritos(perfil().favoritos);
      view.querySelector('#favs-para').innerHTML = htmlFavoritos(perfil().favoritos);
    },
  });
  view.querySelector('#favs-de').addEventListener('click', (ev) => { const b = ev.target.closest('[data-fav]'); if (b) f.de.value = b.dataset.fav; });
  view.querySelector('#favs-para').addEventListener('click', (ev) => { const b = ev.target.closest('[data-fav]'); if (b) { f.para.value = b.dataset.fav; atualizarEstrela(); } });

  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    atualizar();
    if (!dados) { toast('Confira os km: o final precisa ser maior que o inicial.'); return; }
    const id = api.salvarViagem(uid, {
      data, de: f.de.value.trim(), para: f.para.value.trim(), kmIni: lerNumero(f.kmIni.value), kmFim: lerNumero(f.kmFim.value),
      km: dados.km, kmPessoal: 0, kml: dados.kml, precoLitro: dados.precoLitro, custoComb: dados.custoComb,
      estacionamento: dados.estacionamento, fotoEstacionamento: null,
    }, { limparAndamento: false });
    const foto = e.arquivo();
    if (foto) api.anexarFoto(uid, 'viagens', id, 'fotoEstacionamento', foto);
    telaComemoracao(view, dados.total, `Viagem de ${paraBR(data)} registrada!`);
  });
}
