import api, { perfil } from '../data/api.js';
import { esc, toast, topo, icone, modoFormulario, rodapeAcao, ligarFoto } from '../lib/ui.js';
import { fotoSaida } from './nova-viagem.js';
import { parametros, htmlEstacionamento, ligarEstacionamento, htmlCalculo, calcular, telaComemoracao, lerKm, fmtKmNum } from './viagem-comum.js';

export default async function chegada(view, { uid }) {
  const v = perfil().viagemEmAndamento;
  if (!v) { location.hash = '#/viagem'; return; }
  const params = await parametros(uid);
  modoFormulario(true);
  const hora = v.iniciadaEm ? new Date(v.iniciadaEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';

  view.innerHTML = `${topo('Chegou?', 'inicio', '<button type="button" class="btn-texto" id="cancelar">Cancelar</button>')}
    <form id="f" autocomplete="off" class="colunas">
      <div>
        <section class="card trajeto">
          <span class="trajeto__linha"><i></i></span>
          <strong>${esc(v.de)}</strong><span>${hora ? `${hora} · ` : ''}${fmtKmNum(v.kmIni)}</span>
          <strong>${esc(v.para)}</strong><span class="ambar">chegando agora</span>
        </section>
        <section class="card km-card km-card--foco">
          <p class="rotulo">Km do painel na chegada</p>
          <div class="km-card__linha">
            <input name="kmFim" inputmode="numeric" pattern="[0-9.]*" placeholder="${fmtKmNum(v.kmIni)}" aria-label="Km do painel na chegada" required autofocus>
            <label class="btn-foto" aria-label="Foto do painel">${icone('camera')}<input type="file" accept="image/*" capture="environment" id="foto"></label>
          </div>
        </section>
        ${htmlCalculo(params)}
      </div>
      <div class="lateral">
        ${htmlEstacionamento()}
        ${rodapeAcao(`<button class="btn" type="submit">${icone('check')} Finalizar viagem</button>`)}
      </div>
    </form>`;

  const f = view.querySelector('#f');
  let dados = null;
  const atualizar = () => { dados = calcular(view, { kmIni: v.kmIni, kmFim: lerKm(f.kmFim.value), estacionamento: e.valor() }, params); };
  const e = ligarEstacionamento(view, atualizar);
  f.kmFim.addEventListener('input', atualizar);
  f.kmFim.addEventListener('blur', () => { const n = lerKm(f.kmFim.value); if (n) f.kmFim.value = fmtKmNum(n); });

  const btnFoto = view.querySelector('.btn-foto');
  const fotoChegada = ligarFoto(view.querySelector('#foto'), (url) => {
    btnFoto.querySelector('img')?.remove();
    btnFoto.insertAdjacentHTML('beforeend', `<img src="${url}" alt="">`);
  });

  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    atualizar();
    if (!dados) { toast('O km de chegada precisa ser maior que o de saída.'); return; }
    const id = api.salvarViagem(uid, {
      data: v.data, de: v.de, para: v.para, kmIni: v.kmIni, kmFim: lerKm(f.kmFim.value), km: dados.km,
      kmPessoal: v.kmPessoal || 0, kml: dados.kml, precoLitro: dados.precoLitro, custoComb: dados.custoComb,
      estacionamento: dados.estacionamento, fotoEstacionamento: null,
    });
    const anexos = [['fotoEstacionamento', e.arquivo()], ['fotoPainelChegada', fotoChegada()], ['fotoPainelSaida', fotoSaida.arquivo]];
    anexos.forEach(([campo, arq]) => { if (arq) api.anexarFoto(uid, 'viagens', id, campo, arq); });
    fotoSaida.arquivo = null;
    telaComemoracao(view, dados.total);
  });

  view.querySelector('#cancelar').addEventListener('click', () => {
    if (!confirm('Cancelar esta viagem? Ela não será registrada.')) return;
    api.cancelarViagem(uid);
    location.hash = '#/inicio';
  });
}
