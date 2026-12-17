// Partes compartilhadas entre "Chegada" e "Viagem de outro dia".
import api, { perfil } from '../data/api.js';
import { parametrosVigentes, kmRodados, litrosGastos, custoCombustivel, totalViagem } from '../lib/calc.js';
import { lerNumero, reais, litros as fmtLitros, kml as fmtKml } from '../lib/formato.js';
import { icone, ligarFoto } from '../lib/ui.js';

export async function parametros(uid) {
  const abast = await api.ultimosAbastecimentos(uid, 10);
  return { ...parametrosVigentes(perfil(), abast), combustivel: (abast[0]?.combustivel || 'gasolina').toLowerCase() };
}

/** Lê km digitado com ou sem ponto de milhar ("45.651" ou "45651"). */
export const lerKm = (t) => lerNumero(String(t ?? '').replace(/\./g, ''));
export const fmtKmNum = (n) => (n == null ? '' : Number(n).toLocaleString('pt-BR'));

export function htmlCalculo(params) {
  return `<section class="calculo">
    <div class="calculo__grade">
      <div><strong id="c-km">— km</strong><span>rodados</span></div>
      <div><strong id="c-l">— L</strong><span>de combustível</span></div>
      <div><strong class="verde" id="c-r">R$ —</strong><span>custo</span></div>
    </div>
    <p>Seu carro faz ${fmtKml(params.kml)} · ${params.combustivel} a ${reais(params.precoLitro)}</p>
  </section>`;
}

export function htmlEstacionamento() {
  return `<section class="card">
    <label class="opcional__topo"><span class="opcional__ic">${icone('estacionamento')}</span>
      <div><strong>Estacionamento</strong><span>Opcional</span></div>
      <input type="checkbox" class="interruptor" id="tem-estac" aria-label="Teve estacionamento"></label>
    <div class="opcional__corpo" id="estac" hidden>
      <label class="caixa"><span>Valor</span><input id="valor-estac" inputmode="decimal" placeholder="R$ 0,00"></label>
      <label class="cupom-tile" id="cupom-estac"><input type="file" accept="image/*" capture="environment" id="foto-estac">
        <span class="selo">${icone('camera')} Cupom</span></label>
    </div>
  </section>`;
}

export function ligarEstacionamento(view, aoMudar) {
  const chk = view.querySelector('#tem-estac');
  const valor = view.querySelector('#valor-estac');
  chk.addEventListener('change', () => { view.querySelector('#estac').hidden = !chk.checked; if (chk.checked) valor.focus(); aoMudar(); });
  valor.addEventListener('input', aoMudar);
  valor.addEventListener('blur', () => { const v = lerNumero(valor.value.replace(/[^\d,.]/g, '')); if (v) valor.value = reais(v); });
  const tile = view.querySelector('#cupom-estac');
  const arquivo = ligarFoto(view.querySelector('#foto-estac'), (url) => {
    tile.classList.add('tem');
    tile.querySelector('img')?.remove();
    tile.insertAdjacentHTML('afterbegin', `<img src="${url}" alt="">`);
    tile.querySelector('.selo').innerHTML = `${icone('check')} Cupom`;
  });
  return {
    valor: () => (chk.checked ? lerNumero(valor.value.replace(/[^\d,.]/g, '')) || 0 : 0),
    arquivo: () => (chk.checked ? arquivo() : null),
  };
}

/** Atualiza o painel de cálculo e o "vai te render". Retorna os números ou null se incompleto. */
export function calcular(view, { kmIni, kmFim, estacionamento }, { kml, precoLitro }) {
  const info = view.querySelector('#rodape-info');
  const set = (id, t) => { view.querySelector(id).textContent = t; };
  let km;
  try { km = kmRodados(kmIni, kmFim); } catch { km = null; }
  if (km == null || !(kmFim > 0) || !(kmIni > 0)) {
    set('#c-km', '— km'); set('#c-l', '— L'); set('#c-r', 'R$ —');
    info.hidden = true;
    return null;
  }
  const custoComb = custoCombustivel(km, kml, precoLitro);
  const total = totalViagem(custoComb, estacionamento);
  set('#c-km', `${km.toLocaleString('pt-BR')} km`);
  set('#c-l', fmtLitros(litrosGastos(km, kml)));
  set('#c-r', reais(custoComb));
  info.hidden = false;
  info.innerHTML = `Essa viagem vai te render <strong>${reais(total)}</strong>`;
  return { km, kml, precoLitro, custoComb, estacionamento, total };
}

export function telaComemoracao(view, total, texto = 'Viagem registrada!') {
  document.body.classList.remove('modo-form');
  view.innerHTML = `<div class="festa"><div class="festa__ic">${icone('trofeu')}</div><h1>${texto}</h1>
    <p class="sub">Essa viagem vai te render</p><div class="resumo-card__valor">${reais(total)}</div>
    <a class="btn" href="#/inicio">${icone('inicio')} Ir para o início</a>
    <a class="btn btn--claro" href="#/viagem">${icone('carro')} Nova viagem</a></div>`;
  window.scrollTo(0, 0);
}
