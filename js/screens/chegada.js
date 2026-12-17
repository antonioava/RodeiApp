import api, { perfil } from '../data/api.js';
import { lerNumero, km as fmtKm, reais, kml as fmtKml } from '../lib/formato.js';
import { paraBR } from '../lib/datas.js';
import { esc, toast, topo, ligarVoltar, icone } from '../lib/ui.js';
import { parametros, htmlEstacionamento, htmlResultado, calcular, telaComemoracao } from './viagem-comum.js';

export default async function chegada(view, { uid }) {
  const v = perfil().viagemEmAndamento;
  if (!v) { location.hash = '#/viagem'; return; }
  const params = await parametros(uid);
  const estac = htmlEstacionamento();

  view.innerHTML = `${topo('Chegada', 'inicio', `Saída em ${paraBR(v.data)} com ${fmtKm(v.kmIni)}`)}
    <form id="f" autocomplete="off" class="layout">
      <div class="layout__principal">
        <div class="card">
          <ul class="lista"><li><div class="lista__ic lista__ic--ambar">${icone('rota')}</div>
            <div class="lista__corpo"><div class="t">${esc(v.de)} ${icone('seta')} ${esc(v.para)}</div><div class="s">Viagem em andamento</div></div></li></ul>
        </div>
        <div class="card"><label class="campo campo--grande" style="margin:0"><span>Km do painel na chegada</span>
          <input name="kmFim" inputmode="numeric" pattern="[0-9]*" placeholder="${v.kmIni + 1}" required autofocus></label></div>
        ${estac.html}
      </div>
      <aside class="layout__lado">
        ${htmlResultado()}
        <p class="sub" style="text-align:center;margin-bottom:12px">Consumo ${fmtKml(params.kml)} · combustível a ${reais(params.precoLitro)}/L</p>
        <button class="btn btn--destaque" type="submit">${icone('chegada')} Finalizar viagem</button>
        <button class="btn btn--fantasma" type="button" id="cancelar" style="margin-top:8px;color:var(--cor-erro)">${icone('cancelar')} Cancelar esta viagem</button>
      </aside>
    </form>`;
  ligarVoltar(view);

  const f = view.querySelector('#f');
  let dados = null;
  const atualizar = () => { dados = calcular(view, { kmIni: v.kmIni, kmFim: lerNumero(f.kmFim.value), estacionamento: e.valor() }, params); };
  const e = estac.ligar(view, atualizar);
  f.kmFim.addEventListener('input', atualizar);

  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    atualizar();
    if (!dados) { toast('O km de chegada precisa ser maior que o de saída.'); return; }
    const id = api.salvarViagem(uid, {
      data: v.data, de: v.de, para: v.para, kmIni: v.kmIni, kmFim: lerNumero(f.kmFim.value), km: dados.km,
      kmPessoal: v.kmPessoal || 0, kml: dados.kml, precoLitro: dados.precoLitro, custoComb: dados.custoComb,
      estacionamento: dados.estacionamento, fotoEstacionamento: null,
    });
    const foto = e.arquivo();
    if (foto) api.anexarFoto(uid, 'viagens', id, 'fotoEstacionamento', foto);
    telaComemoracao(view, dados.total);
  });

  view.querySelector('#cancelar').addEventListener('click', () => {
    if (!confirm('Cancelar esta viagem? Ela não será registrada.')) return;
    api.cancelarViagem(uid);
    location.hash = '#/inicio';
  });
}
