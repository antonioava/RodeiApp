import api, { perfil, modoDemo } from '../data/api.js';
import { resumoMes } from '../lib/calc.js';
import { hojeISO, anoMes, somarMeses, nomeMes, dataEntrega, semanaDe, paraBR, deISO, inicioMes } from '../lib/datas.js';
import { reais, km } from '../lib/formato.js';
import { situacaoAssinatura } from '../lib/assinatura.js';
import { esc, icone, quando, folha } from '../lib/ui.js';

const LETRAS = ['S', 'T', 'Q', 'Q', 'S'];
const somarDias = (iso, n) => hojeISO(new Date(deISO(iso).getTime() + n * 86400000));
const ehUtil = (iso) => { const d = deISO(iso).getDay(); return d !== 0 && d !== 6; };

/** Próxima entrega: o relatório do mês passado (se ainda não venceu) ou o deste mês. */
export function proximaEntrega(p, hoje = hojeISO()) {
  let am = somarMeses(anoMes(hoje), -1);
  let entrega = dataEntrega(am, p.diaEntrega || 5);
  if (entrega < hoje || p.enviados?.[am]) { am = anoMes(hoje); entrega = dataEntrega(am, p.diaEntrega || 5); }
  return { am, entrega, dias: Math.round((deISO(entrega) - deISO(hoje)) / 86400000) };
}

function alertaEntrega(p, hoje) {
  const { am, entrega, dias } = proximaEntrega(p, hoje);
  const titulo = dias === 0 ? 'Hoje é dia de entregar' : dias === 1 ? 'Amanhã é dia de entregar' : `Entrega em ${dias} dias`;
  const sub = dias <= 3 ? 'Tá pronto. Só conferir e enviar.' : `Relatório de ${nomeMes(am).split(' de ')[0]} · ${paraBR(entrega).slice(0, 5)}`;
  return `<a class="alerta${dias <= 3 ? '' : ' alerta--neutro'}" href="#/relatorio/${am}">
    <span class="alerta__ic">${icone('calendario')}</span>
    <span class="alerta__txt"><strong>${titulo}</strong><span>${sub}</span></span>${icone('avancar')}</a>`;
}

function alertaAssinatura(p) {
  if (modoDemo()) return '';
  const s = situacaoAssinatura(p);
  if (s.ativa && !s.emFolga) return '';
  const txt = s.ativa
    ? `<strong>Assinatura vencida</strong><span>Dá para registrar até ${new Date(s.limite.getTime() - 1).toLocaleDateString('pt-BR')}.</span>`
    : '<strong>Registros pausados</strong><span>Seus relatórios continuam disponíveis.</span>';
  return `<div class="alerta alerta--erro"><span class="alerta__ic">${icone('cadeado')}</span><span class="alerta__txt">${txt}</span></div>`;
}

const saudacao = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };

export default async function inicio(view, { uid }) {
  const p = perfil();
  const hoje = hojeISO();
  const am = anoMes(hoje);
  const semana = semanaDe(hoje).slice(0, 5);

  const [doMes, ultimas] = await Promise.all([api.viagensDoMes(uid, am), api.ultimasViagens(uid, 4)]);
  const r = resumoMes(doMes);
  const dias = new Set(doMes.map((v) => v.data));
  const [daSemana] = await Promise.all([semana[0] < inicioMes(am) ? api.viagensEntre(uid, semana[0], semana[4]) : doMes]);
  const diasSemana = new Set(daSemana.map((v) => v.data));

  // Dias úteis do mês até hoje (hoje só conta se já tiver registro).
  const uteis = [];
  for (let d = inicioMes(am); d <= hoje; d = somarDias(d, 1)) if (ehUtil(d) && (d < hoje || dias.has(d))) uteis.push(d);
  const feitos = uteis.filter((d) => dias.has(d)).length;
  const completo = uteis.length > 0 && feitos === uteis.length;
  const tituloTrofeu = completo ? 'Mês completinho!' : uteis.length - feitos <= 2 ? 'Quase lá!' : 'Bora registrar!';

  const andamento = p.viagemEmAndamento;
  const primeiroNome = (p.nome || '').split(' ')[0];
  const { dias: diasEntrega } = proximaEntrega(p, hoje);
  const dataLonga = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase()).replace('-feira', '');

  const lista = ultimas.length
    ? `<ul class="lista">${ultimas.map((v) => `<li><span class="lista__ic">${icone('carro')}</span>
        <div class="lista__corpo"><div class="lista__t">${esc(v.de)} <span class="seta">→</span> ${esc(v.para)}</div>
        <div class="lista__s">${quando(v.data)} · ${km(v.km)}${v.estacionamento ? ' · estac.' : ''}</div></div>
        <span class="lista__v">+${reais((v.custoComb || 0) + (v.estacionamento || 0))}</span></li>`).join('')}</ul>`
    : '<p class="vazio">Nenhuma viagem ainda. Toque em <strong>Nova viagem</strong> para começar.</p>';

  view.innerHTML = `
    ${modoDemo() ? (p.zerado ? '<span class="faixa-demo">Demonstração com seus dados, salvos só neste aparelho</span>'
      : '<span class="faixa-demo">Demonstração com dados de exemplo · <button type="button" class="faixa-demo__btn" id="zerar-demo">Zerar e testar com meus dados</button></span>') : ''}
    <header class="saudacao">
      <div><p>${dataLonga}</p><h1>${saudacao()}${primeiroNome ? `, ${esc(primeiroNome)}` : ''}</h1></div>
      <a class="btn-quadrado" href="#/ajustes" aria-label="Lembretes">${icone('sino')}${diasEntrega <= 3 ? '<span class="btn-quadrado__ponto"></span>' : ''}</a>
    </header>
    <div class="colunas">
      <div>
        ${alertaAssinatura(p)}
        ${andamento ? `<a class="alerta alerta--verde" href="#/chegada"><span class="alerta__ic">${icone('carro')}</span>
          <span class="alerta__txt"><strong>Viagem em andamento</strong><span>${esc(andamento.de)} → ${esc(andamento.para)}. Toque quando chegar.</span></span>${icone('avancar')}</a>` : ''}
        <div class="so-celular">${alertaEntrega(p, hoje)}</div>

        <section class="hero">
          <p class="hero__rotulo">Pra receber em ${nomeMes(am).split(' de ')[0]}</p>
          <div class="hero__valor">${reais(r.total)}</div>
          <div class="pilulas"><span class="pilula">${icone('rota')}${km(r.kmTrabalho)} a trabalho</span><span class="pilula">${r.viagens} ${r.viagens === 1 ? 'viagem' : 'viagens'}</span></div>
          <div class="hero__divisor"></div>
          <div class="trofeu">
            <span class="trofeu__ic">${icone('trofeu')}</span>
            <span class="trofeu__txt"><strong>${tituloTrofeu}</strong>${feitos} de ${uteis.length} dias de trabalho registrados</span>
            <span class="semana">${semana.map((d, i) => `<span class="${diasSemana.has(d) ? 'ok' : ''}${d === hoje ? ' hoje' : ''}" title="${paraBR(d)}">${diasSemana.has(d) ? icone('check') : LETRAS[i]}</span>`).join('')}</span>
          </div>
        </section>

        <div class="acoes so-celular">${acoes(andamento)}</div>

        <section class="card">
          <div class="card__cabeca"><h2>Últimas viagens</h2><a href="#/viagens">Ver todas</a></div>
          ${lista}
        </section>
      </div>
      <aside class="lateral so-pc">
        ${alertaEntrega(p, hoje)}
        <div class="acoes">${acoes(andamento)}</div>
      </aside>
    </div>`;

  view.querySelector('#zerar-demo')?.addEventListener('click', async () => {
    const ok = await folha({ titulo: 'Zerar tudo?', sub: 'Apaga as viagens, abastecimentos e dados de exemplo para você testar com os seus. Fica só neste aparelho. Depois confira seu nome e carro em Ajustes.', ok: 'Zerar tudo', perigo: true });
    if (!ok) return;
    const { zerarDemo } = await import('../data/demo.js');
    zerarDemo();
    location.reload();
  });
}

const acoes = (andamento) => `
  <a class="acao acao--verde" href="#/${andamento ? 'chegada' : 'viagem'}"><span class="acao__ic">${icone(andamento ? 'chegada' : 'carro')}</span>${andamento ? 'Cheguei' : 'Nova viagem'}</a>
  <a class="acao acao--branca" href="#/abastecimento"><span class="acao__ic">${icone('abastecer')}</span>Abasteci</a>`;
