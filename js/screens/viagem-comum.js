// Partes compartilhadas entre "Chegada" e "Viagem de outro dia".
import api, { perfil } from '../data/api.js';
import { parametrosVigentes, kmRodados, litrosGastos, custoCombustivel, totalViagem } from '../lib/calc.js';
import { lerNumero, reais, km as fmtKm, litros as fmtLitros } from '../lib/formato.js';
import { campoFoto, icone } from '../lib/ui.js';

export async function parametros(uid) {
  return parametrosVigentes(perfil(), await api.ultimosAbastecimentos(uid, 10));
}

export function htmlEstacionamento() {
  const foto = campoFoto('foto-estac', 'Foto do cupom (opcional)');
  return {
    html: `<div class="card">
      <label class="interruptor" style="padding:0"><span class="dica" style="color:var(--cor-texto)">${icone('estacionamento')}<span><strong>Teve estacionamento?</strong><br><span class="sub">Opcional, com foto do cupom</span></span></span><input type="checkbox" id="tem-estac"></label>
      <div id="estac" hidden style="margin-top:16px;padding-top:16px;border-top:1px solid var(--cor-borda)">
        <label class="campo"><span>Valor do estacionamento (R$)</span><input id="valor-estac" inputmode="decimal" placeholder="0,00"></label>
        ${foto.html}
      </div></div>`,
    ligar(view, aoMudar) {
      const chk = view.querySelector('#tem-estac');
      chk.addEventListener('change', () => { view.querySelector('#estac').hidden = !chk.checked; aoMudar(); });
      view.querySelector('#valor-estac').addEventListener('input', aoMudar);
      const arquivo = foto.ligar(view);
      return {
        valor: () => (chk.checked ? lerNumero(view.querySelector('#valor-estac').value) || 0 : 0),
        arquivo: () => (chk.checked ? arquivo() : null),
      };
    },
  };
}

export const htmlResultado = () => `<div class="resultado resultado--vazio" id="resultado">
  <p id="res-rotulo">Digite os km para ver quanto essa viagem vai te render.</p><div class="valor-destaque" id="res-valor" hidden></div><small id="res-detalhe"></small></div>`;

/** Calcula e mostra o resultado. Retorna os números da viagem ou null se incompleta. */
export function calcular(view, { kmIni, kmFim, estacionamento }, { kml, precoLitro }) {
  const box = view.querySelector('#resultado');
  let km;
  const vazio = () => {
    box.classList.add('resultado--vazio');
    view.querySelector('#res-rotulo').textContent = 'Digite os km para ver quanto essa viagem vai te render.';
    view.querySelector('#res-valor').hidden = true;
    view.querySelector('#res-detalhe').textContent = '';
    return null;
  };
  try { km = kmRodados(kmIni, kmFim); } catch { return vazio(); }
  if (!(kmFim > 0)) return vazio();
  const custoComb = custoCombustivel(km, kml, precoLitro);
  const total = totalViagem(custoComb, estacionamento);
  box.classList.remove('resultado--vazio');
  view.querySelector('#res-rotulo').textContent = 'Essa viagem vai te render';
  view.querySelector('#res-valor').hidden = false;
  view.querySelector('#res-valor').textContent = reais(total);
  view.querySelector('#res-detalhe').textContent =
    `${fmtKm(km)} · ${fmtLitros(litrosGastos(km, kml))} a ${reais(precoLitro)}/L${estacionamento ? ` + ${reais(estacionamento)} de estacionamento` : ''}`;
  return { km, kml, precoLitro, custoComb, estacionamento, total };
}

export function telaComemoracao(view, total, texto = 'Viagem registrada!') {
  view.innerHTML = `<div class="festa"><div class="festa__icone">${icone('trofeu')}</div><h1>${texto}</h1>
    <p class="sub">Essa viagem vai te render</p><div class="valor-destaque">${reais(total)}</div>
    <div class="botoes" style="margin-top:28px"><a class="btn" href="#/inicio">${icone('inicio')} Ir para o início</a>
    <a class="btn btn--secundario" href="#/viagem">${icone('carro')} Nova viagem</a></div></div>`;
  window.scrollTo(0, 0);
}
