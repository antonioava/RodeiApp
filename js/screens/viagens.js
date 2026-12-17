// Viagens do mês: lista por dia, abastecimentos e atalhos para registrar.
import api, { perfil } from '../data/api.js';
import { resumoMes } from '../lib/calc.js';
import { hojeISO, anoMes, somarMeses, nomeMes, paraBR, deISO } from '../lib/datas.js';
import { reais, km, litros as fmtLitros } from '../lib/formato.js';
import { esc, topo, icone, folha, toast } from '../lib/ui.js';
import { fmtKmNum } from './viagem-comum.js';

const Mes = (am) => nomeMes(am).replace(/^./, (c) => c.toUpperCase()).replace(' de ', ' ');

export function seletorMes(am, base = 'viagens') {
  const hoje = anoMes(hojeISO());
  const opcoes = Array.from({ length: 13 }, (_, i) => somarMeses(hoje, -i));
  return `<label class="seletor-mes">${Mes(am)} ${icone('abrir')}
    <select data-mes="${base}" aria-label="Escolher mês">${opcoes.map((m) => `<option value="${m}" ${m === am ? 'selected' : ''}>${Mes(m)}</option>`).join('')}</select></label>`;
}
export function ligarSeletorMes(view) {
  view.querySelector('[data-mes]')?.addEventListener('change', (e) => { location.hash = `#/${e.target.dataset.mes}/${e.target.value}`; });
}

export default async function viagens(view, { uid, params }) {
  const amHoje = anoMes(hojeISO());
  const am = /^\d{4}-\d{2}$/.test(params?.[0] || '') ? params[0] : amHoje;
  const [lista, abast] = await Promise.all([api.viagensDoMes(uid, am), api.abastecimentosDoMes(uid, am)]);
  const r = resumoMes(lista);
  const andamento = perfil().viagemEmAndamento;

  const porDia = new Map();
  [...lista].reverse().forEach((v) => { if (!porDia.has(v.data)) porDia.set(v.data, []); porDia.get(v.data).push(v); });
  const nomeDia = (iso) => deISO(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());

  view.innerHTML = `${topo('Viagens', '', seletorMes(am))}
    <div class="colunas">
      <div>
        <div class="acoes">
          <a class="acao acao--verde" href="#/${andamento ? 'chegada' : 'viagem'}"><span class="acao__ic">${icone(andamento ? 'chegada' : 'carro')}</span>${andamento ? 'Cheguei' : 'Nova viagem'}</a>
          <a class="acao acao--branca" href="#/outro-dia"><span class="acao__ic">${icone('calendario')}</span>De outro dia</a>
        </div>
        <section class="card">
          <div class="card__cabeca"><h2>${r.viagens} ${r.viagens === 1 ? 'viagem' : 'viagens'} · ${km(r.kmTrabalho)}</h2><span class="lista__v">${reais(r.total)}</span></div>
          ${lista.length ? [...porDia].map(([dia, vs]) => `<div class="grupo-dia">${nomeDia(dia)}</div>
            <ul class="lista lista--clicavel">${vs.map((v) => `<li data-id="${v.id}"><span class="lista__ic">${icone('carro')}</span>
              <div class="lista__corpo"><div class="lista__t">${esc(v.de)} <span class="seta">→</span> ${esc(v.para)}</div>
              <div class="lista__s">${fmtKmNum(v.kmIni)} → ${fmtKmNum(v.kmFim)} · ${km(v.km)}${v.estacionamento ? ' · estac.' : ''}</div></div>
              <span class="lista__v">+${reais((v.custoComb || 0) + (v.estacionamento || 0))}</span></li>`).join('')}</ul>`).join('')
            : '<p class="vazio">Nenhuma viagem neste mês.</p>'}
        </section>
      </div>
      <aside class="lateral">
        <section class="card">
          <div class="card__cabeca"><h2>Abastecimentos</h2><a href="#/abastecimento">Abasteci</a></div>
          ${abast.length ? `<ul class="lista lista--clicavel">${[...abast].reverse().map((a) => `<li data-abast="${a.id}"><span class="lista__ic lista__ic--ambar">${icone('abastecer')}</span>
            <div class="lista__corpo"><div class="lista__t">${paraBR(a.data).slice(0, 5)} · ${esc(a.combustivel)}</div>
            <div class="lista__s">${fmtLitros(a.litros)} a ${reais(a.precoLitro)}</div></div>
            <span class="lista__v lista__v--escuro">${reais(a.valor)}</span></li>`).join('')}</ul>`
            : '<p class="vazio">Nenhum abastecimento neste mês.</p>'}
        </section>
      </aside>
    </div>`;
  ligarSeletorMes(view);

  view.querySelector('.colunas').addEventListener('click', async (e) => {
    const li = e.target.closest('li[data-id], li[data-abast]');
    if (!li) return;
    if (li.dataset.id) {
      const v = lista.find((x) => x.id === li.dataset.id);
      const foto = v.fotoEstacionamento?.url;
      const ok = await folha({
        titulo: `${v.de} → ${v.para}`,
        html: `<div class="folha__detalhes">
          <div><span>Data</span><strong>${paraBR(v.data)}</strong></div>
          <div><span>Km</span><strong>${fmtKmNum(v.kmIni)} → ${fmtKmNum(v.kmFim)} (${km(v.km)})</strong></div>
          <div><span>Combustível</span><strong>${reais(v.custoComb)} (R$ ${Number(v.precoLitro).toFixed(2).replace('.', ',')}/L)</strong></div>
          <div><span>Estacionamento</span><strong>${v.estacionamento ? reais(v.estacionamento) : '—'}</strong></div>
          <div><span>Total</span><strong class="verde">${reais((v.custoComb || 0) + (v.estacionamento || 0))}</strong></div>
          ${foto ? `<img src="${esc(foto)}" alt="Cupom do estacionamento">` : ''}</div>`,
        ok: 'Excluir viagem', cancelar: 'Fechar', perigo: true,
      });
      if (ok && confirm('Excluir esta viagem? Ela sai do relatório.')) { api.excluirViagem(uid, v.id); toast('Viagem excluída.'); recarregar(); }
    } else {
      const a = abast.find((x) => x.id === li.dataset.abast);
      const foto = a.fotoCupom?.url;
      const ok = await folha({
        titulo: `Abastecimento de ${paraBR(a.data)}`,
        html: `<div class="folha__detalhes">
          <div><span>Valor pago</span><strong>${reais(a.valor)}</strong></div>
          <div><span>Litros</span><strong>${fmtLitros(a.litros)}</strong></div>
          <div><span>Preço do litro</span><strong>${reais(a.precoLitro)}</strong></div>
          <div><span>Km do painel</span><strong>${fmtKmNum(a.kmPainel)}</strong></div>
          ${foto ? `<img src="${esc(foto)}" alt="Cupom">` : ''}</div>`,
        ok: 'Excluir', cancelar: 'Fechar', perigo: true,
      });
      if (ok && confirm('Excluir este abastecimento?')) { api.excluirAbastecimento(uid, a.id); toast('Abastecimento excluído.'); recarregar(); }
    }
  });
}

const recarregar = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
