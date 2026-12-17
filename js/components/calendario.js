// Calendário compacto: dias do mês → (toca no mês) meses → (toca no ano) anos.
// Navega por meses passados; datas futuras ficam desabilitadas.
import { hojeISO, somarMeses } from '../lib/datas.js';
import { icone } from '../lib/icones.js';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const pad = (n) => String(n).padStart(2, '0');

export function criarCalendario({ valor = hojeISO(), aoEscolher } = {}) {
  const hoje = hojeISO();
  const el = document.createElement('div');
  el.className = 'cal';
  let selecionado = valor;
  let am = valor.slice(0, 7);
  let modo = 'dias';
  let anoBase = Number(am.slice(0, 4));

  function render() {
    const [ano, mes] = am.split('-').map(Number);
    const amHoje = hoje.slice(0, 7);
    if (modo === 'dias') {
      const primeiro = new Date(ano, mes - 1, 1).getDay();
      const total = new Date(ano, mes, 0).getDate();
      let cels = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<div class="cal__sem">${d}</div>`).join('');
      cels += '<div></div>'.repeat(primeiro);
      for (let d = 1; d <= total; d++) {
        const iso = `${am}-${pad(d)}`;
        cels += `<button type="button" class="cal__cel${iso === hoje ? ' hoje' : ''}${iso === selecionado ? ' sel' : ''}" data-dia="${iso}" ${iso > hoje ? 'disabled' : ''}>${d}</button>`;
      }
      el.innerHTML = `<div class="cal__topo">
          <button type="button" class="cal__seta" data-nav="-1" aria-label="Mês anterior">${icone('anterior')}</button>
          <span class="cal__titulo"><button type="button" data-modo="meses">${MESES_LONGOS[mes - 1]}</button> <button type="button" data-modo="anos">${ano}</button></span>
          <button type="button" class="cal__seta" data-nav="1" aria-label="Próximo mês" ${am >= amHoje ? 'disabled style="opacity:.3"' : ''}>${icone('avancar')}</button>
        </div><div class="cal__grade">${cels}</div>`;
    } else if (modo === 'meses') {
      const cels = MESES.map((m, i) => {
        const v = `${ano}-${pad(i + 1)}`;
        return `<button type="button" class="cal__cel${v === am ? ' sel' : ''}" data-mes="${v}" ${v > amHoje ? 'disabled' : ''}>${m}</button>`;
      }).join('');
      el.innerHTML = `<div class="cal__topo"><span></span><span class="cal__titulo"><button type="button" data-modo="anos">${ano}</button></span><span></span></div>
        <div class="cal__grade cal__grade--3">${cels}</div>`;
    } else {
      const anoHoje = Number(hoje.slice(0, 4));
      const anos = Array.from({ length: 12 }, (_, i) => anoBase - 11 + i);
      const cels = anos.map((a) => `<button type="button" class="cal__cel${a === ano ? ' sel' : ''}" data-ano="${a}" ${a > anoHoje ? 'disabled' : ''}>${a}</button>`).join('');
      el.innerHTML = `<div class="cal__topo"><button type="button" class="cal__seta" data-anos="-12" aria-label="Anos anteriores">${icone('anterior')}</button><span class="cal__titulo">${anos[0]} – ${anos.at(-1)}</span>
        <button type="button" class="cal__seta" data-anos="12" ${anos.at(-1) >= anoHoje ? 'disabled style="opacity:.3"' : ''} aria-label="Próximos anos">${icone('avancar')}</button></div>
        <div class="cal__grade cal__grade--3">${cels}</div>`;
    }
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.nav) am = somarMeses(am, Number(d.nav));
    else if (d.modo) { modo = d.modo; anoBase = Number(am.slice(0, 4)); }
    else if (d.mes) { am = d.mes; modo = 'dias'; }
    else if (d.ano) { am = `${d.ano}-${am.slice(5)}`; if (am > hoje.slice(0, 7)) am = hoje.slice(0, 7); modo = 'meses'; }
    else if (d.anos) anoBase += Number(d.anos);
    else if (d.dia) { selecionado = d.dia; aoEscolher?.(selecionado); }
    render();
  });

  render();
  return el;
}
