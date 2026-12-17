import api, { perfil, modoDemo } from '../data/api.js';
import { resumoMes } from '../lib/calc.js';
import { hojeISO, anoMes, somarMeses, nomeMes, dataEntrega, semanaDe, paraBR, deISO } from '../lib/datas.js';
import { reais, km } from '../lib/formato.js';
import { situacaoAssinatura } from '../lib/assinatura.js';
import { esc } from '../lib/ui.js';

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

function avisoEntrega(p, hoje) {
  const amAtual = anoMes(hoje);
  // Relatório do mês passado vence neste mês; depois disso, o deste mês (no mês que vem).
  let am = somarMeses(amAtual, -1);
  let entrega = dataEntrega(am, p.diaEntrega || 5);
  if (entrega < hoje) { am = amAtual; entrega = dataEntrega(am, p.diaEntrega || 5); }
  const dias = Math.round((deISO(entrega) - deISO(hoje)) / 86400000);
  const quando = dias === 0 ? '<strong>hoje</strong>' : dias === 1 ? '<strong>amanhã</strong>' : `em <strong>${dias} dias</strong> (${paraBR(entrega)})`;
  const classe = dias <= 3 ? 'aviso' : 'aviso aviso--verde';
  return `<a href="#/relatorio/${am}" class="${classe}" style="display:block;text-decoration:none">📅 Entrega do relatório de ${nomeMes(am).split(' de ')[0]}: ${quando}. Toque para gerar.</a>`;
}

function avisoAssinatura(p) {
  if (modoDemo()) return '';
  const s = situacaoAssinatura(p);
  if (s.ativa && !s.emFolga) return '';
  if (s.ativa) return `<div class="aviso aviso--erro">Sua assinatura venceu em ${s.pagoAte.toLocaleDateString('pt-BR')}. Você ainda pode registrar até ${new Date(s.limite.getTime() - 1).toLocaleDateString('pt-BR')}.</div>`;
  return '<div class="aviso aviso--erro">Assinatura inativa: novos registros estão bloqueados. Seus relatórios continuam disponíveis.</div>';
}

export default async function inicio(view, { uid }) {
  const p = perfil();
  const hoje = hojeISO();
  const am = anoMes(hoje);
  const semana = semanaDe(hoje);

  const [doMes, daSemana, ultimas] = await Promise.all([
    api.viagensDoMes(uid, am),
    api.viagensEntre(uid, semana[0], semana[6]),
    api.ultimasViagens(uid, 5),
  ]);
  const r = resumoMes(doMes);
  const diasComRegistro = new Set(daSemana.map((v) => v.data));
  const uteisFeitos = semana.slice(0, 5).filter((d) => diasComRegistro.has(d)).length;

  const andamento = p.viagemEmAndamento;
  const primeiroNome = (p.nome || '').split(' ')[0];

  view.innerHTML = `
    ${modoDemo() ? '<div class="faixa-demo">Modo demonstração: dados de exemplo</div>' : ''}
    <div class="topo"><div><p class="sub">${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>Olá${primeiroNome ? `, ${esc(primeiroNome)}` : ''}!</h1></div></div>
    ${avisoAssinatura(p)}
    ${andamento ? `<a href="#/chegada" class="aviso" style="display:block;text-decoration:none">🚗 Viagem em andamento: ${esc(andamento.de)} → ${esc(andamento.para)}. <strong>Toque para registrar a chegada.</strong></a>` : ''}

    <section class="hero">
      <p class="hero__rotulo">Para receber em ${nomeMes(am).split(' de ')[0]}</p>
      <div class="hero__valor">${reais(r.total)}</div>
      <div class="hero__dados">
        <div><strong>${km(r.kmTrabalho)}</strong>a trabalho</div>
        <div><strong>${r.viagens}</strong>${r.viagens === 1 ? 'viagem' : 'viagens'}</div>
      </div>
    </section>

    <div class="botoes botoes--2">
      <a class="btn btn--destaque" href="#/${andamento ? 'chegada' : 'viagem'}">${andamento ? '🏁 Cheguei' : '🚗 Nova viagem'}</a>
      <a class="btn btn--secundario" href="#/abastecimento">⛽ Abasteci</a>
    </div>

    <section class="card">
      <div class="trofeu"><div class="trofeu__icone">${uteisFeitos >= 5 ? '🏆' : '🎯'}</div>
        <div><strong>${diasComRegistro.size} ${diasComRegistro.size === 1 ? 'dia registrado' : 'dias registrados'} nesta semana</strong>
        <div class="trofeu__dias">${semana.map((d, i) => `<div class="trofeu__dia${diasComRegistro.has(d) ? ' ok' : ''}${d === hoje ? ' hoje' : ''}" title="${paraBR(d)}">${DIAS[i]}</div>`).join('')}</div></div></div>
    </section>

    ${avisoEntrega(p, hoje)}

    <section class="card">
      <h2>Últimas viagens</h2>
      ${ultimas.length ? `<ul class="lista">${ultimas.map((v) => `<li><div><div class="t">${esc(v.de)} → ${esc(v.para)}</div>
        <div class="s">${paraBR(v.data)} · ${km(v.km)}</div></div><div class="v">${reais((v.custoComb || 0) + (v.estacionamento || 0))}</div></li>`).join('')}</ul>`
        : '<p class="vazio">Nenhuma viagem ainda. Toque em <strong>Nova viagem</strong> para começar.</p>'}
    </section>`;
}
