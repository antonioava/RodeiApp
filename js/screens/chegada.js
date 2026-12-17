import api, { perfil } from '../data/api.js';
import { lerNumero, km as fmtKm, reais, kml as fmtKml } from '../lib/formato.js';
import { paraBR } from '../lib/datas.js';
import { esc, toast, topo, ligarVoltar } from '../lib/ui.js';
import { parametros, htmlEstacionamento, htmlResultado, calcular, telaComemoracao } from './viagem-comum.js';

export default async function chegada(view, { uid }) {
  const v = perfil().viagemEmAndamento;
  if (!v) { location.hash = '#/viagem'; return; }
  const params = await parametros(uid);
  const estac = htmlEstacionamento();

  view.innerHTML = `${topo('Chegada', 'inicio')}
    <div class="card"><div class="t"><strong>${esc(v.de)} → ${esc(v.para)}</strong></div>
      <p class="sub">${paraBR(v.data)} · saída com ${fmtKm(v.kmIni)}</p></div>
    <form id="f" autocomplete="off">
      <div class="card"><label class="campo campo--grande" style="margin:0"><span>Km do painel na chegada</span>
        <input name="kmFim" inputmode="numeric" pattern="[0-9]*" placeholder="${v.kmIni + 1}" required autofocus></label></div>
      ${estac.html}
      ${htmlResultado()}
      <p class="sub" style="text-align:center;margin-bottom:12px">Consumo ${fmtKml(params.kml)} · combustível a ${reais(params.precoLitro)}/L</p>
      <button class="btn btn--destaque" type="submit">🏁 Finalizar viagem</button>
    </form>
    <div class="botoes"><button class="btn btn--perigo" id="cancelar">Cancelar esta viagem</button></div>`;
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
