import api from '../data/api.js';
import { completarAbastecimento, consumoMedio } from '../lib/calc.js';
import { hojeISO, anoMes, paraBR } from '../lib/datas.js';
import { lerNumero, reais, litros as fmtLitros, kml as fmtKml, km as fmtKm } from '../lib/formato.js';
import { esc, toast, topo, campoFoto } from '../lib/ui.js';
import { bloqueada, htmlBloqueio } from './nova-viagem.js';

const COMBUSTIVEIS = ['Gasolina', 'Etanol', 'Diesel', 'GNV'];
const fmt = (n, casas) => (n == null ? '' : n.toFixed(casas).replace('.', ','));

export default async function abastecimento(view, { uid }) {
  const [recentes, doMes, { ultimoKm }] = await Promise.all([
    api.ultimosAbastecimentos(uid, 10), api.abastecimentosDoMes(uid, anoMes(hojeISO())), api.ultimoRegistro(uid),
  ]);
  const media = consumoMedio(recentes);
  const ultimoComb = recentes[0]?.combustivel || 'Gasolina';
  const foto = campoFoto('foto-cupom', 'Foto do cupom (comprovante)');

  const lista = doMes.length
    ? `<ul class="lista">${doMes.map((a) => `<li><div><div class="t">${paraBR(a.data)} · ${esc(a.combustivel)}</div>
        <div class="s">${fmtLitros(a.litros)} a ${reais(a.precoLitro)} · ${fmtKm(a.kmPainel)}</div></div><div class="v">${reais(a.valor)}</div></li>`).join('')}</ul>`
    : '<p class="vazio">Nenhum abastecimento neste mês.</p>';

  view.innerHTML = `${topo('Abastecimento')}
    <div class="card"><div class="resumo">
      <div><span>Consumo médio</span><strong>${fmtKml(media)}</strong></div>
      <div><span>Último preço</span><strong>${recentes[0] ? reais(recentes[0].precoLitro) : '—'}</strong></div></div>
      ${media ? '' : '<p class="sub" style="margin:10px 0 0">O consumo médio aparece a partir de 2 abastecimentos. Até lá, o app usa o consumo padrão dos Ajustes.</p>'}
    </div>
    ${bloqueada() ? htmlBloqueio() : `
    <form id="f" class="card" autocomplete="off">
      <h2>Novo abastecimento</h2>
      <p class="sub" style="margin:-6px 0 12px">Preencha dois dos três primeiros; o app calcula o outro.</p>
      <label class="campo"><span>Valor pago (R$)</span><input name="valor" inputmode="decimal" placeholder="0,00"></label>
      <div class="grade-2">
        <label class="campo"><span>Preço do litro</span><input name="precoLitro" inputmode="decimal" placeholder="0,00"></label>
        <label class="campo"><span>Litros</span><input name="litros" inputmode="decimal" placeholder="0,00"></label>
      </div>
      <label class="campo"><span>Km do painel</span><input name="kmPainel" inputmode="numeric" pattern="[0-9]*" value="${ultimoKm ?? ''}" required>
        <small>${ultimoKm ? `Último km registrado: ${fmtKm(ultimoKm)}` : ''}</small></label>
      <div class="grade-2">
        <label class="campo"><span>Combustível</span><select name="combustivel">${COMBUSTIVEIS.map((c) => `<option ${c === ultimoComb ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="campo"><span>Data</span><input name="data" type="date" value="${hojeISO()}" max="${hojeISO()}"></label>
      </div>
      ${foto.html}
      <button class="btn" type="submit">⛽ Salvar abastecimento</button>
    </form>`}
    <section class="card"><h2>Abastecimentos do mês</h2>${lista}</section>`;

  const f = view.querySelector('#f');
  if (!f) return;
  const arquivo = foto.ligar(view);

  // Guarda a ordem em que ela mexeu nos campos; o calculado é o que ficou mais tempo sem mexer.
  const campos = ['valor', 'precoLitro', 'litros'];
  let ordem = [];
  let calculado = null;
  const recalcular = (origem) => {
    if (calculado === origem) calculado = null;
    ordem = [origem, ...ordem.filter((c) => c !== origem)];
    const preenchidos = ordem.filter((c) => lerNumero(f[c].value) > 0 && c !== calculado).slice(0, 2);
    if (preenchidos.length < 2) return;
    const alvo = campos.find((c) => !preenchidos.includes(c));
    const entrada = Object.fromEntries(preenchidos.map((c) => [c, lerNumero(f[c].value)]));
    const r = completarAbastecimento(entrada);
    f[alvo].value = fmt(r[alvo], alvo === 'valor' ? 2 : alvo === 'precoLitro' ? 2 : 2);
    calculado = alvo;
  };
  campos.forEach((c) => f[c].addEventListener('input', () => recalcular(c)));

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    let a;
    try {
      a = completarAbastecimento({ valor: lerNumero(f.valor.value), precoLitro: lerNumero(f.precoLitro.value), litros: lerNumero(f.litros.value) });
    } catch (err) { toast(err.message); return; }
    const kmPainel = lerNumero(f.kmPainel.value);
    if (!(kmPainel > 0)) { toast('Digite o km do painel.'); return; }
    const id = api.salvarAbastecimento(uid, { ...a, kmPainel, combustivel: f.combustivel.value, data: f.data.value || hojeISO(), fotoCupom: null });
    const img = arquivo();
    if (img) api.anexarFoto(uid, 'abastecimentos', id, 'fotoCupom', img);
    toast(`Abastecimento de ${reais(a.valor)} salvo!`);
    setTimeout(() => abastecimento(view, { uid }), 300);
  });
}
