import api from '../data/api.js';
import { completarAbastecimento, consumoMedio } from '../lib/calc.js';
import { hojeISO, anoMes, paraBR } from '../lib/datas.js';
import { lerNumero, reais, litros as fmtLitros, kml as fmtKml } from '../lib/formato.js';
import { esc, toast, topo, icone, modoFormulario, rodapeAcao, ligarFoto, quando } from '../lib/ui.js';
import { bloqueada, htmlBloqueio } from './nova-viagem.js';
import { lerKm, fmtKmNum } from './viagem-comum.js';

const COMBUSTIVEIS = ['Gasolina', 'Etanol', 'Diesel'];
const num = (n, c = 2) => (n == null ? '' : Number(n).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }));
const ler = (t) => lerNumero(String(t ?? '').replace(/[^\d,.]/g, ''));

export default async function abastecimento(view, { uid }) {
  const [recentes, doMes, { ultimoKm }] = await Promise.all([
    api.ultimosAbastecimentos(uid, 10), api.abastecimentosDoMes(uid, anoMes(hojeISO())), api.ultimoRegistro(uid),
  ]);
  const media = consumoMedio(recentes);
  let combustivel = recentes[0]?.combustivel || 'Gasolina';

  const lista = doMes.length
    ? `<ul class="lista">${[...doMes].reverse().map((a) => `<li><span class="lista__ic lista__ic--ambar">${icone('abastecer')}</span>
        <div class="lista__corpo"><div class="lista__t">${quando(a.data)} · ${esc(a.combustivel)}</div>
        <div class="lista__s">${fmtLitros(a.litros)} a ${reais(a.precoLitro)} · ${fmtKmNum(a.kmPainel)} km</div></div>
        <span class="lista__v lista__v--escuro">${reais(a.valor)}</span></li>`).join('')}</ul>`
    : '<p class="vazio">Nenhum abastecimento neste mês.</p>';
  const cardLista = `<section class="card"><div class="card__cabeca"><h2>Abastecimentos do mês</h2></div>${lista}</section>`;

  if (bloqueada()) { view.innerHTML = topo('Abastecimento', 'inicio') + htmlBloqueio() + cardLista; return; }
  modoFormulario(true);

  view.innerHTML = `${topo('Abastecimento', 'inicio')}
    <form id="f" autocomplete="off" class="colunas">
      <div>
        <label class="cupom-hero" id="cupom">
          <span class="cupom-hero__papel"><i></i><i style="width:90%"></i><i style="width:80%"></i><i style="width:85%"></i><i style="width:70%"></i><i style="width:88%"></i><i></i></span>
          <span class="selo" id="selo-cupom">${icone('camera')} Tirar foto do cupom</span>
          <span class="cupom-hero__cam">${icone('camera')}</span>
          <input type="file" accept="image/*" capture="environment" id="foto">
        </label>
        <div class="caixas">
          <label class="caixa caixa--grande" data-campo="valor"><span>Valor pago</span><input name="valor" inputmode="decimal" placeholder="R$ 0,00"></label>
          <label class="caixa caixa--grande" data-campo="litros"><span>Litros</span><div class="caixa__linha"><input name="litros" inputmode="decimal" placeholder="0,00"><small class="caixa__auto" hidden>auto</small></div></label>
          <label class="caixa"><span>KM do painel</span><input name="kmPainel" inputmode="numeric" pattern="[0-9.]*" value="${fmtKmNum(ultimoKm)}" placeholder="0"></label>
          <label class="caixa" data-campo="precoLitro"><span>Preço do litro</span><div class="caixa__linha"><input name="precoLitro" inputmode="decimal" placeholder="R$ 0,00"><small class="caixa__auto" hidden>auto</small></div></label>
        </div>
        <p class="rotulo">Combustível</p>
        <div class="chips" id="combustiveis">${COMBUSTIVEIS.map((c) => `<button type="button" class="chip${c === combustivel ? ' chip--ativo' : ''}" data-comb="${c}">${c}</button>`).join('')}</div>
        <div class="caixas">
          <label class="caixa"><span>Data</span><input name="data" type="date" value="${hojeISO()}" max="${hojeISO()}"></label>
        </div>
        <section class="card info"><span class="info__ic">${icone('painel')}</span>
          <div>${media ? `<strong>Seu carro tá fazendo ${fmtKml(media)}</strong><p class="sub">O app usa essa média pra calcular o custo de cada viagem.</p>`
            : '<strong>Consumo médio em breve</strong><p class="sub">Aparece a partir de 2 abastecimentos. Até lá, o app usa o consumo dos Ajustes.</p>'}</div></section>
      </div>
      <div class="lateral">
        <div class="so-pc">${cardLista}</div>
        ${rodapeAcao(`<button class="btn" type="submit">${icone('check')} Salvar abastecimento</button>`)}
      </div>
    </form>
    <div class="so-celular">${cardLista}</div>`;

  const f = view.querySelector('#f');
  const cupom = view.querySelector('#cupom');
  const arquivo = ligarFoto(view.querySelector('#foto'), (url) => {
    cupom.querySelector('img')?.remove();
    cupom.insertAdjacentHTML('afterbegin', `<img src="${url}" alt="">`);
    view.querySelector('#selo-cupom').innerHTML = `${icone('check')} Foto do cupom anexada`;
  });

  view.querySelector('#combustiveis').addEventListener('click', (e) => {
    const b = e.target.closest('[data-comb]');
    if (!b) return;
    combustivel = b.dataset.comb;
    view.querySelectorAll('[data-comb]').forEach((x) => x.classList.toggle('chip--ativo', x === b));
  });

  // Ela preenche dois de (valor, litros, preço) e o app calcula o que ficou mais tempo sem mexer.
  const campos = ['valor', 'litros', 'precoLitro'];
  let ordem = [];
  let calculado = null;
  const marcarAuto = () => campos.forEach((c) => {
    const caixa = view.querySelector(`[data-campo="${c}"]`);
    caixa.classList.toggle('caixa--auto', c === calculado);
    const tag = caixa.querySelector('.caixa__auto');
    if (tag) tag.hidden = c !== calculado;
  });
  const recalcular = (origem) => {
    if (calculado === origem) calculado = null;
    ordem = [origem, ...ordem.filter((c) => c !== origem)];
    const preenchidos = ordem.filter((c) => ler(f[c].value) > 0 && c !== calculado).slice(0, 2);
    if (preenchidos.length === 2) {
      const alvo = campos.find((c) => !preenchidos.includes(c));
      const r = completarAbastecimento(Object.fromEntries(preenchidos.map((c) => [c, ler(f[c].value)])));
      f[alvo].value = alvo === 'litros' ? num(r.litros) : reais(r[alvo]);
      calculado = alvo;
    }
    marcarAuto();
  };
  campos.forEach((c) => {
    f[c].addEventListener('input', () => recalcular(c));
    f[c].addEventListener('blur', () => { const v = ler(f[c].value); if (v) f[c].value = c === 'litros' ? num(v) : reais(v); });
  });
  f.kmPainel.addEventListener('blur', () => { const v = lerKm(f.kmPainel.value); if (v) f.kmPainel.value = fmtKmNum(v); });

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    let a;
    try {
      a = completarAbastecimento({ valor: ler(f.valor.value), precoLitro: ler(f.precoLitro.value), litros: ler(f.litros.value) });
    } catch (err) { toast(err.message); return; }
    const kmPainel = lerKm(f.kmPainel.value);
    if (!(kmPainel > 0)) { toast('Digite o km do painel.'); return; }
    const data = f.data.value || hojeISO();
    const id = api.salvarAbastecimento(uid, { ...a, kmPainel, combustivel, data, fotoCupom: null });
    const img = arquivo();
    if (img) api.anexarFoto(uid, 'abastecimentos', id, 'fotoCupom', img);
    toast(`Abastecimento de ${reais(a.valor)} salvo${data !== hojeISO() ? ` em ${paraBR(data)}` : ''}!`);
    location.hash = '#/inicio';
  });
}
